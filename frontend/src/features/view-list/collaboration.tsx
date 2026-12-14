import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { addParticipant } from './api'
import ListDialog from './list-dialog'
import ParticipantAvatar from './participant-avatar'
import ShareButton from './ShareButton'

export default function Collaboration({ listId, participants, currentUser, onParticipantAdded }: {
    listId: string
    participants: string[]
    currentUser: string
    onParticipantAdded: () => void
}) {
    const { t } = useTranslation()
    const [open, setOpen] = useState(false)
    return <>
        <button type="button" className="participant-stack" aria-haspopup="dialog"
            aria-label={t('compact.collaboration')} onClick={() => setOpen(true)}>
            {participants.slice(0, 3).map(name => <ParticipantAvatar key={name} name={name} decorative />)}
            {participants.length > 3 && <span className="participant-avatar" aria-hidden="true">+{participants.length - 3}</span>}
            <span className="participant-avatar participant-plus" aria-hidden="true">+</span>
        </button>
        {open && <CollaborationDialog listId={listId} participants={participants} currentUser={currentUser}
            onParticipantAdded={onParticipantAdded} onClose={() => setOpen(false)} />}
    </>
}

function CollaborationDialog({ listId, participants, currentUser, onParticipantAdded, onClose }: {
    listId: string
    participants: string[]
    currentUser: string
    onParticipantAdded: () => void
    onClose: () => void
}) {
    const { t } = useTranslation()
    const [name, setName] = useState('')
    const [confirmed, setConfirmed] = useState<string[]>([])
    const [error, setError] = useState<'' | 'compact.nameRequired' | 'compact.duplicateName' |
        'compact.participantOffline' | 'compact.participantError'>('')
    const [saving, setSaving] = useState(false)
    const retryKey = useRef<{ name: string; key: string } | null>(null)
    const input = useRef<HTMLInputElement>(null)
    const roster = [...new Set([...participants, ...confirmed])]
    const lastAdded = confirmed.at(-1)

    const submit = async (event: FormEvent) => {
        event.preventDefault()
        if (saving) return
        const trimmed = name.trim()
        if (!trimmed) { setError('compact.nameRequired'); input.current?.focus(); return }
        if (roster.some(person => person.trim().toLowerCase() === trimmed.toLowerCase())) {
            setError('compact.duplicateName')
            input.current?.focus()
            return
        }
        if (!navigator.onLine) { setError('compact.participantOffline'); return }
        if (retryKey.current?.name !== trimmed) retryKey.current = { name: trimmed, key: crypto.randomUUID() }
        setError('')
        setSaving(true)
        try {
            const result = await addParticipant(listId, trimmed, currentUser, retryKey.current.key)
            if (result === 'duplicate') {
                setError('compact.duplicateName')
                onParticipantAdded()
                return
            }
            setConfirmed(previous => [...previous, trimmed])
            setName('')
            retryKey.current = null
            onParticipantAdded()
        } catch {
            setError('compact.participantError')
        } finally {
            setSaving(false)
        }
    }

    return <ListDialog title={t('compact.collaboration')} onClose={onClose}>
        {() => <>
            <ul className="participant-roster" aria-label={t('compact.roster')}>
                {roster.map(person => <li key={person}><ParticipantAvatar name={person} decorative /><span>{person}</span></li>)}
            </ul>
            <form className="compact-fields" onSubmit={submit}>
                <label htmlFor="participant-add-name">{t('compact.participantName')}</label>
                <input ref={input} id="participant-add-name" value={name} maxLength={80}
                    aria-invalid={error === 'compact.nameRequired' || error === 'compact.duplicateName'}
                    aria-describedby={error ? 'participant-add-error' : undefined}
                    onChange={event => { setName(event.target.value); setError('') }} readOnly={saving} />
                <button className="list-control list-primary" type="submit" disabled={saving}>
                    {t(saving ? 'compact.addingParticipant' : 'compact.addParticipant')}
                </button>
            </form>
            {error && <p id="participant-add-error" role="alert" className="text-error mt-2 text-sm">{t(error)}</p>}
            {lastAdded && !error && <p role="status" className="mt-2 text-sm">{t('compact.participantAdded', { name: lastAdded })}</p>}
            <div className="list-share">
                <ShareButton listId={listId} />
                <p className="text-sm text-text-secondary mt-2">{t('compact.shareAccess')}</p>
            </div>
        </>}
    </ListDialog>
}
