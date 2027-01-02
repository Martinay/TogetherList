import { useState, useRef, useEffect, useLayoutEffect, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { assignItemParticipants, renameItemTitle, toggleItemCompleted, editItemDescription } from './api'
import { FiChevronDown, FiEdit2 } from 'react-icons/fi'
import ParticipantAvatar from './participant-avatar'
import type { Item } from './types'

interface ListItemProps {
    item: Item
    listId: string
    locale: string
    currentUser: string
    participants: string[]
    onItemUpdated: () => void
    onItemToggled?: (itemId: string) => void
}

function formatTimestamp(isoString: string, locale: string): string {
    try {
        const date = new Date(isoString)
        return date.toLocaleString(locale, {
            dateStyle: 'medium',
            timeStyle: 'short',
        })
    } catch {
        return isoString
    }
}

export function ListItem({ item, listId, locale, currentUser, participants, onItemUpdated, onItemToggled }: ListItemProps) {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [editTitle, setEditTitle] = useState(item.title)
    const [isSaving, setIsSaving] = useState(false)
    const [isToggling, setIsToggling] = useState(false)
    const [isAssigning, setIsAssigning] = useState(false)

    const [editDescription, setEditDescription] = useState(item.description || '')
    const [isSavingDesc, setIsSavingDesc] = useState(false)
    const [saveDescStatus, setSaveDescStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
    const descTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const descriptionRef = useRef<HTMLTextAreaElement>(null)

    useLayoutEffect(() => {
        const textarea = descriptionRef.current
        if (!isExpanded || !textarea) return

        const fitContent = () => {
            textarea.style.height = `${textarea.scrollHeight + textarea.offsetHeight - textarea.clientHeight}px`
        }
        const resize = () => {
            // Reset first so deleting text or widening the editor can shrink it too.
            textarea.style.height = 'auto'
            fitContent()
            // Growing the editor can introduce a page scrollbar and wrap the text again.
            if (textarea.scrollHeight > textarea.clientHeight) fitContent()
        }
        resize()
        let width = textarea.clientWidth
        const observer = new ResizeObserver(() => {
            if (textarea.clientWidth === width) return
            width = textarea.clientWidth
            resize()
        })
        observer.observe(textarea)
        return () => observer.disconnect()
    }, [isExpanded, editDescription])

    const inputRef = useRef<HTMLInputElement>(null)
    const [assignedTo, setAssignedTo] = useState<string[]>(item.assigned_to || [])

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus()
            inputRef.current.select()
        }
    }, [isEditing])

    useEffect(() => {
        setAssignedTo(item.assigned_to || [])
    }, [item.id, item.assigned_to])

    const startEditing = () => {
        setEditTitle(item.title)
        setIsEditing(true)
    }

    const cancelEditing = () => {
        setIsEditing(false)
        setEditTitle(item.title)
    }

    const saveEdit = async () => {
        const trimmedTitle = editTitle.trim()
        if (!trimmedTitle || trimmedTitle === item.title) {
            cancelEditing()
            return
        }

        setIsSaving(true)
        try {
            await renameItemTitle(listId, item.id, trimmedTitle)
            setIsEditing(false)
            onItemUpdated()
        } catch (error) {
            console.error('Failed to update item:', error)
        } finally {
            setIsSaving(false)
        }
    }

    const handleToggleCompleted = async () => {
        if (isToggling) return
        setIsToggling(true)
        try {
            await toggleItemCompleted(listId, item.id, !item.completed, currentUser)
            onItemToggled?.(item.id)
            onItemUpdated()
        } catch (error) {
            console.error('Failed to toggle item completion:', error)
        } finally {
            setIsToggling(false)
        }
    }

    const saveDescription = async (newDesc: string) => {
        if (newDesc === item.description) return

        setIsSavingDesc(true)
        setSaveDescStatus('saving')
        try {
            await editItemDescription(listId, item.id, newDesc)
            setSaveDescStatus('saved')
            onItemUpdated()

            if (descTimeoutRef.current) clearTimeout(descTimeoutRef.current)
            descTimeoutRef.current = setTimeout(() => {
                setSaveDescStatus('idle')
            }, 2000)
        } catch (error) {
            console.error('Failed to update description:', error)
            setSaveDescStatus('error')
        } finally {
            setIsSavingDesc(false)
        }
    }

    const handleDescriptionBlur = () => {
        saveDescription(editDescription)
    }

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault()
            e.currentTarget.blur()
        } else if (e.key === 'Escape') {
            cancelEditing()
        }
    }

    const handleToggleAssignee = async (participant: string) => {
        if (isAssigning || isCompleted) return

        const previous = assignedTo
        const next = assignedTo.includes(participant)
            ? assignedTo.filter((name) => name !== participant)
            : [...assignedTo, participant]

        setAssignedTo(next)
        setIsAssigning(true)
        try {
            await assignItemParticipants(listId, item.id, next)
            await onItemUpdated()
        } catch (error) {
            console.error('Failed to update assignees:', error)
            setAssignedTo(previous)
        } finally {
            setIsAssigning(false)
        }
    }

    const handleClearAssignment = async () => {
        if (isAssigning || isCompleted || assignedTo.length === 0) return

        const previous = assignedTo
        setAssignedTo([])
        setIsAssigning(true)
        try {
            await assignItemParticipants(listId, item.id, [])
            await onItemUpdated()
        } catch (error) {
            console.error('Failed to clear assignees:', error)
            setAssignedTo(previous)
        } finally {
            setIsAssigning(false)
        }
    }

    const isCompleted = item.completed

    return (
        <div className={`flex flex-col rounded-xl border shadow-[0_1px_3px_rgba(0,0,0,0.02)] overflow-hidden transition-all duration-200 ${isCompleted ? 'bg-bg-secondary border-border-light' : 'bg-bg-card border-border-light hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)]'}`}>
            <div className="flex items-center gap-1">
                <button
                    type="button"
                    className={`item-completion flex items-center self-stretch gap-3 px-3 py-2 text-start cursor-pointer ${isEditing ? 'flex-none' : 'min-w-0 flex-1'}`}
                    onClick={handleToggleCompleted}
                    disabled={isEditing}
                    aria-disabled={isToggling || undefined}
                    aria-label={t(isCompleted ? 'list.completeItem.uncomplete' : 'list.completeItem.complete')}
                    aria-description={assignedTo.length ? t('list.itemDetails.assignmentDescription', { title: item.title, names: assignedTo.join(', ') }) : item.title}
                    title={t(isCompleted ? 'list.completeItem.uncomplete' : 'list.completeItem.complete')}
                >
                    <span aria-hidden="true" className={`flex-none w-5 h-5 rounded-md border-2 grid place-items-center ${isCompleted ? 'bg-accent-primary border-accent-primary' : 'border-text-secondary'}`}>
                        {isCompleted && <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                            <path d="M2 6L5 9L10 3" stroke="var(--color-bg-card)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>}
                    </span>
                    {!isEditing && <span className="min-w-0 flex-1">
                        <span className={`block [overflow-wrap:anywhere] ${isCompleted ? 'line-through text-text-secondary' : 'text-text-primary'}`}>
                            {item.title}
                        </span>
                        {isCompleted && item.completed_at && (
                            <time className="block text-xs text-text-secondary mt-1" dateTime={item.completed_at}>
                                {t('list.completed.section')} · {new Date(item.completed_at).toLocaleDateString(locale, { month: 'short', day: 'numeric' })}
                            </time>
                        )}
                        {!isExpanded && item.description && (
                            <span data-testid="item-description-preview" className="text-xs text-text-secondary mt-1 line-clamp-2 whitespace-pre-wrap [overflow-wrap:anywhere]">
                                {item.description}
                            </span>
                        )}
                        {!isExpanded && assignedTo.length > 0 && (
                            <span className="item-avatars mt-1" aria-hidden="true">
                                {assignedTo.map(name => <ParticipantAvatar key={name} name={name} decorative />)}
                            </span>
                        )}
                    </span>}
                </button>

                {isEditing ? (
                    <input
                        ref={inputRef}
                        type="text"
                        aria-label={t('list.editItem.button')}
                        className="min-w-0 min-h-11 flex-1 px-2 py-2 text-base bg-bg-card border border-accent-primary rounded-lg"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onBlur={saveEdit}
                        disabled={isSaving}
                    />
                ) : (
                    <>
                        <button
                            type="button"
                            className="list-icon text-text-secondary"
                            onClick={() => setIsExpanded(expanded => !expanded)}
                            aria-expanded={isExpanded}
                            aria-label={t('compact.itemDetails', { title: item.title })}
                            data-testid="item-details-toggle"
                        >
                            <FiChevronDown className={isExpanded ? 'rotate-180' : undefined} aria-hidden="true" />
                        </button>
                        {!isCompleted && (
                            <button
                                type="button"
                                className="list-icon text-text-secondary"
                                onClick={startEditing}
                                aria-label={t('list.editItem.button')}
                                title={t('list.editItem.button')}
                            >
                                <FiEdit2 aria-hidden="true" />
                            </button>
                        )}
                    </>
                )}
            </div>
            <div inert={!isExpanded} className={`overflow-hidden bg-bg-secondary border-t flex flex-col ${isExpanded ? 'p-3 border-t-border-light' : 'max-h-0 px-3 py-0 border-t-transparent'}`}>
                <div className="mb-4">
                    <div className="mb-2 text-sm text-text-secondary">{t('list.itemDetails.assignedTo')}</div>
                    <div className="flex flex-wrap gap-2 mb-2">
                        {participants.map((participant) => {
                            const checked = assignedTo.includes(participant)
                            return (
                                <label key={participant} className="inline-flex items-center gap-2 min-h-11 text-sm [overflow-wrap:anywhere] bg-bg-card border border-border-light rounded-md px-2 py-1 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => handleToggleAssignee(participant)}
                                        disabled={isAssigning || isCompleted}
                                    />
                                    <span>{participant}</span>
                                </label>
                            )
                        })}
                    </div>
                    <button
                        type="button"
                        className="min-h-11 text-xs px-2 py-1 rounded border border-border-light text-text-secondary hover:text-text-primary disabled:opacity-50"
                        onClick={handleClearAssignment}
                        disabled={isAssigning || isCompleted || assignedTo.length === 0}
                    >
                        {t('list.itemDetails.clearAssignment')}
                    </button>
                </div>

                <div className="mb-4 relative">
                    <textarea
                        ref={descriptionRef}
                        className={`w-full bg-bg-card border rounded-lg p-3 text-sm text-text-primary min-h-[80px] resize-none overflow-hidden outline-none transition-colors
                            ${isCompleted ? 'opacity-60 cursor-not-allowed' : 'focus:border-accent-primary focus:ring-1 focus:ring-accent-primary'}
                            ${saveDescStatus === 'error' ? 'border-error' : 'border-border-light'}`}
                        placeholder={t('list.itemDetails.descriptionPlaceholder')}
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        onBlur={handleDescriptionBlur}
                        disabled={isCompleted || isSavingDesc}
                        aria-label={t('compact.itemDescription')}
                    />

                    {saveDescStatus !== 'idle' && (
                        <div className={`absolute right-3 bottom-3 text-xs flex items-center gap-1 bg-bg-card px-2 py-1 rounded shadow-sm border border-border-light
                            ${saveDescStatus === 'error' ? 'text-error' : 'text-text-secondary'}`}>
                            {saveDescStatus === 'saving' && <span className="w-3 h-3 border-2 border-text-secondary border-t-transparent rounded-full animate-spin" />}
                            {saveDescStatus === 'saved' && <span>✓</span>}
                            <span>
                                {saveDescStatus === 'saving' && t('list.itemDetails.saving')}
                                {saveDescStatus === 'saved' && t('list.itemDetails.saved')}
                                {saveDescStatus === 'error' && t('list.itemDetails.saveError')}
                            </span>
                        </div>
                    )}
                </div>

                <div className="flex flex-wrap gap-x-6 gap-y-2 mt-auto pt-2 border-t border-border-light border-opacity-50">
                    <div className="flex gap-2 items-baseline text-sm min-w-0 [overflow-wrap:anywhere]">
                        <span className="text-text-secondary">{t('list.itemDetails.createdBy')}</span>
                        <span className="text-text-primary font-medium">{item.created_by}</span>
                    </div>
                    <div className="flex gap-2 items-baseline text-sm">
                        <span className="text-text-secondary">{t('list.itemDetails.createdAt')}</span>
                        <span className="text-text-primary font-medium">{formatTimestamp(item.created_at, locale)}</span>
                    </div>
                    {item.completed && item.completed_by && (
                        <div className="flex gap-2 items-baseline text-sm min-w-0 [overflow-wrap:anywhere]">
                            <span className="text-text-secondary">{t('list.itemDetails.completedBy')}</span>
                            <span className="text-text-primary font-medium">{item.completed_by}</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
