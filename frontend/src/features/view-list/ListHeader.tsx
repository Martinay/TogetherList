import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import ListActions from './list-actions'
import { manage } from './management'
import { FiMoreHorizontal, FiEdit2, FiCheck, FiX } from 'react-icons/fi'
import { renameList } from './api'
import Collaboration from './collaboration'

interface ListHeaderProps {
    listId: string
    currentName: string
    participants: string[]
    currentUser: string
    onNameUpdated: () => void
}

export default function ListHeader({ listId, currentName, participants, currentUser, onNameUpdated }: ListHeaderProps) {
    const { t } = useTranslation()
    const [owner, setOwner] = useState(false)
    const [open, setOpen] = useState(false)
    useEffect(() => {
        let active = true
        const check = async () => {
            try {
                const response = await manage(listId, 'status')
                const result = response.ok && await response.json()
                if (active) setOwner(result?.owner === true)
            } catch { /* An offline check cannot establish ownership. */ }
        }
        void check()
        window.addEventListener('online', check)
        window.addEventListener('management-change', check)
        return () => {
            active = false
            window.removeEventListener('online', check)
            window.removeEventListener('management-change', check)
        }
    }, [listId])
    const [isEditing, setIsEditing] = useState(false)
    const [name, setName] = useState(currentName)
    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState<'' | 'list.name.required' | 'list.name.failed'>('')
    const pencil = useRef<HTMLButtonElement>(null)
    const restoreFocus = useRef(false)
    const inputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (!isEditing && restoreFocus.current) {
            pencil.current?.focus()
            restoreFocus.current = false
        }
        if (isEditing && inputRef.current) {
            inputRef.current.focus()
            // Select all text when editing starts
            inputRef.current.select()
        }
    }, [isEditing])

    // Update local state if the external state changes while not editing
    useEffect(() => {
        if (!isEditing) {
            setName(currentName)
        }
    }, [currentName, isEditing])

    const handleSave = async () => {
        if (isSaving) return
        const trimmedName = name.trim()
        if (!trimmedName) {
            setError('list.name.required')
            return
        }

        if (trimmedName === currentName) {
            setIsEditing(false)
            return
        }

        setIsSaving(true)
        setError('')

        try {
            await renameList(listId, trimmedName, currentUser)
            setIsEditing(false)
            onNameUpdated()
        } catch (err) {
            console.error('Failed to rename list:', err)
            setError('list.name.failed')
        } finally {
            setIsSaving(false)
        }
    }

    const handleCancel = () => {
        setName(currentName)
        setError('')
        setIsEditing(false)
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault()
            handleSave()
        } else if (e.key === 'Escape') {
            e.preventDefault()
            handleCancel()
        }
    }

    return (
        <div className="compact-title">
            {isEditing ? (
                <div className="flex flex-col min-w-0 flex-1">
                    <div className="flex w-full items-center gap-2">
                        <input
                            ref={inputRef}
                            type="text"
                            aria-label={t('compact.listName')}
                            aria-describedby={error ? 'list-rename-error' : undefined}
                            className={`min-w-0 min-h-11 flex-1 p-2 text-base font-bold bg-bg-card border rounded-lg outline-none transition-colors ${error ? 'border-error' : 'border-accent-primary'}`}
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value)
                                if (error) setError('')
                            }}
                            onKeyDown={handleKeyDown}
                            disabled={isSaving}
                            data-testid="edit-list-input"
                        />
                        <button
                            onClick={handleSave}
                            disabled={isSaving || !name.trim()}
                            className="list-icon text-accent-primary hover:bg-accent-primary hover:text-white border border-accent-primary rounded-lg transition-colors disabled:opacity-50"
                            aria-label={t('list.name.save')}
                            title={t('list.name.save')}
                            data-testid="save-list-name"
                        >
                            <FiCheck size={20} />
                        </button>
                        <button
                            onClick={handleCancel}
                            disabled={isSaving}
                            className="list-icon text-text-secondary hover:text-error hover:bg-error-light rounded-lg transition-colors disabled:opacity-50"
                            aria-label={t('list.name.cancel')}
                            title={t('list.name.cancel')}
                            data-testid="cancel-list-name"
                        >
                            <FiX size={20} />
                        </button>
                    </div>
                    {error && <span id="list-rename-error" role="alert" className="text-error text-sm mt-1">{t(error)}</span>}
                </div>
            ) : (
                <div className="flex items-center min-w-0 gap-1">
                    <h1 data-testid="list-title">
                        {currentName}
                    </h1>
                    {owner ? <>
                        <button ref={pencil} className="list-icon text-text-secondary" aria-label={t('management.actions')}
                            aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
                            <FiMoreHorizontal aria-hidden="true" size={20} />
                        </button>
                        {open && <ListActions id={listId} name={currentName}
                            close={() => { setOpen(false); pencil.current?.focus() }}
                            rename={() => { setOpen(false); restoreFocus.current = true; setIsEditing(true) }} />}
                    </> : <button
                        ref={pencil}
                        onClick={() => { restoreFocus.current = true; setIsEditing(true) }}
                        className="list-icon text-text-secondary"
                        aria-label={t('list.name.edit')}
                        title={t('list.name.edit')}
                        data-testid="edit-list-name"
                    >
                        <FiEdit2 size={16} />
                    </button>}
                </div>
            )}
            {!isEditing && <Collaboration listId={listId} participants={participants} currentUser={currentUser}
                onParticipantAdded={onNameUpdated} />}
        </div>
    )
}
