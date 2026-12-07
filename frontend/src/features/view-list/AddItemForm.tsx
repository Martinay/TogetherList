import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { FiPlus } from 'react-icons/fi'
import { addItem } from './api'

interface AddItemFormProps {
    listId: string
    createdBy: string
    onItemAdded: () => void
}

function AddItemForm({ listId, createdBy, onItemAdded }: AddItemFormProps) {
    const { t } = useTranslation()
    const [title, setTitle] = useState('')
    const [error, setError] = useState(false)
    const [isAdding, setIsAdding] = useState(false)

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()

        const trimmedTitle = title.trim()
        if (!trimmedTitle || isAdding) return

        setIsAdding(true)
        setError(false)
        try {
            await addItem(listId, trimmedTitle, createdBy)
            setTitle('')
            onItemAdded()
        } catch (error) {
            console.error('Failed to add item:', error)
            setError(true)
        } finally {
            setIsAdding(false)
        }
    }

    return (
        <>
        {error && <p role="alert" className="text-error mb-2">{t('offline.storageError')}</p>}
        <form className="flex gap-2 mb-6" onSubmit={handleSubmit}>
            <input
                type="text"
                aria-label={t('list.addItem.placeholder')}
                className="min-w-0 min-h-11 flex-1 px-3 py-2 text-base font-[inherit] bg-bg-card border border-border-medium rounded-xl text-text-primary outline-none transition-all duration-150 shadow-[0_1px_2px_rgba(0,0,0,0.05)] placeholder:text-stone-400 focus:border-accent-primary focus:shadow-[0_0_0_3px_var(--color-accent-glow)]"
                placeholder={t('list.addItem.placeholder')}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isAdding}
            />
            <button
                type="submit"
                className="list-icon list-primary"
                aria-label={t('list.addItem.button')}
                aria-busy={isAdding}
                disabled={!title.trim() || isAdding}
            >
                {isAdding
                    ? <span aria-hidden="true" className="size-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />
                    : <FiPlus size={20} aria-hidden="true" />}
            </button>
        </form>
        </>
    )
}

export default AddItemForm
