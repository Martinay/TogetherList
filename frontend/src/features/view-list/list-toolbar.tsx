import OfflineStatus from '../offline/OfflineStatus'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FiMenu, FiUser } from 'react-icons/fi'
import { LanguageSwitcher } from '../../components/LanguageSwitcher'
import { storedLists } from '../offline/store'
import ListDialog from './list-dialog'
import ParticipantAvatar from './participant-avatar'

type Theme = 'light' | 'dark'
function ListMenu({ id, name, onClose }: { id: string; name?: string; onClose: () => void }) {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [lists] = useState(() => {
        try { return storedLists() } catch { return [] }
    })
    const [newList, setNewList] = useState(false)
    const [draft, setDraft] = useState('')
    const [returnToMenu, setReturnToMenu] = useState(false)
    useEffect(() => {
        if (newList) document.getElementById('new-list-name')?.focus()
        else if (returnToMenu) document.getElementById('new-list-trigger')?.focus()
    }, [newList, returnToMenu])
    const entries = name ? [{ id, name }, ...lists.filter(list => list.id !== id)] : lists

    return <ListDialog title={t(newList ? 'compact.newList' : 'compact.openLists')} onClose={onClose} drawer>
        {close => newList ? (
            <form className="compact-fields" onSubmit={event => {
                event.preventDefault()
                if (!draft.trim()) return
                close()
                navigate('/list/new', { state: { listName: draft.trim() } })
            }}>
                <label htmlFor="new-list-name">{t('compact.listName')}</label>
                <input id="new-list-name" value={draft} maxLength={80} onChange={event => setDraft(event.target.value)} />
                <div className="dialog-actions">
                    <button className="list-control" type="button" onClick={() => { setReturnToMenu(true); setNewList(false) }}>{t('compact.back')}</button>
                    <button className="list-control list-primary" type="submit" disabled={!draft.trim()}>{t('createList.step0Next')}</button>
                </div>
            </form>
        ) : (
            <>
                <p className="text-sm text-text-secondary">{t('compact.localLists')}</p>
                <ul className="list-menu-entries">
                    {entries.map(list => (
                        <li key={list.id}>
                            <Link className="list-control" to={`/list/${encodeURIComponent(list.id)}`}
                                aria-current={list.id === id ? 'page' : undefined} onClick={event => {
                                    if (list.id === id) event.preventDefault()
                                    close()
                                }}>
                                {list.name}
                            </Link>
                        </li>
                    ))}
                </ul>
                <button id="new-list-trigger" className="list-control list-primary w-full" type="button" onClick={() => setNewList(true)}>
                    {t('compact.newList')}
                </button>
            </>
        )}
    </ListDialog>
}

export default function ListToolbar({ id, name, selectedName, clearName, theme, setTheme }: {
    id: string
    name?: string
    selectedName: string | null
    clearName: () => void
    theme: Theme
    setTheme: (theme: Theme) => void
}) {
    const { t } = useTranslation()
    const [panel, setPanel] = useState<'lists' | 'profile' | null>(null)
    const closePanel = () => setPanel(null)

    return <>
        <header className="list-toolbar">
            <button type="button" className="list-icon" aria-label={t('compact.openLists')} aria-haspopup="dialog"
                onClick={() => setPanel('lists')}>
                <FiMenu aria-hidden="true" />
            </button>
            <span className="list-wordmark">TogetherList</span>
            {name !== undefined && <OfflineStatus />}
            <button type="button" className="list-icon list-profile" aria-haspopup="dialog" data-testid="profile-trigger"
                aria-label={selectedName ? t('compact.profileWithName', { name: selectedName }) : t('compact.profile')}
                onClick={() => setPanel('profile')}>
                {selectedName ? <ParticipantAvatar name={selectedName} decorative /> : <FiUser aria-hidden="true" />}
            </button>
        </header>
        {panel === 'lists' && <ListMenu id={id} name={name} onClose={closePanel} />}
        {panel === 'profile' && <ListDialog title={t('compact.profile')} onClose={closePanel}>
            {close => (
                <div className="compact-fields">
                    {selectedName && <>
                        <p>{t('compact.currentIdentity', { name: selectedName })}</p>
                        <button className="list-control" type="button" onClick={() => { close(); clearName() }}>
                            {t('compact.switchIdentity')}
                        </button>
                    </>}
                    <LanguageSwitcher native />
                    <label htmlFor="list-theme">{t('compact.theme')}</label>
                    <select id="list-theme" value={theme} onChange={event => setTheme(event.target.value as Theme)}>
                        <option value="light">{t('compact.light')}</option>
                        <option value="dark">{t('compact.dark')}</option>
                    </select>
                </div>
            )}
        </ListDialog>}
    </>
}
