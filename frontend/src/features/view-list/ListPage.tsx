import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { isDeleted, ListDeleted, cachedList, offlineEvent, replay } from '../offline/store'
import { PullToRefresh } from './pull-to-refresh'
import AddItemForm from './AddItemForm'
import IdentityPicker from './IdentityPicker'
import ListHeader from './ListHeader'
import ListToolbar from './list-toolbar'
import './compact-list.css'
import { ListItem } from './ListItem'
import { useUserIdentity } from './useUserIdentity'
import { fetchListState } from './api'
import { DEFAULT_SORT_MODE, getStoredSortMode, persistSortMode, sortActiveItems, type SortMode } from './sorting'
import type { ListState, Item } from './types'

type Theme = 'light' | 'dark'
const themeKey = 'togetherlist:theme'

function useListTheme() {
    const [theme, setTheme] = useState<Theme>(() => {
        try { return localStorage.getItem(themeKey) === 'dark' ? 'dark' : 'light' } catch { return 'light' }
    })

    useEffect(() => {
        try { localStorage.setItem(themeKey, theme) } catch { /* The preference still applies for this visit. */ }
    }, [theme])

    return { theme, setTheme }
}

function ListPage() {
    const { id = '' } = useParams<{ id: string }>()
    return <ListContent key={id} id={id} />
}

function ListContent({ id }: { id: string }) {
    const theme = useListTheme()
    const { t, i18n } = useTranslation()
    const currentId = useRef(id)
    currentId.current = id
    const syncInFlight = useRef<{ id: string, promise: Promise<void> } | null>(null)
    const initialReadDone = useRef(false)
    const inFlight = useRef<{ id: string, promise: Promise<void> } | null>(null)
    const [listState, setListState] = useState<ListState | null>(null)
    const [loading, setLoading] = useState(true)
    const [deleted, setDeleted] = useState(() => isDeleted(id))
    const [error, setError] = useState(false)
    const [sessionToggledIds, setSessionToggledIds] = useState<Set<string>>(new Set())
    const [sortMode, setSortMode] = useState<SortMode>(DEFAULT_SORT_MODE)

    // Per-list identity management
    const { selectedName, selectName, clearName } = useUserIdentity(id || '')

    const refreshList = useCallback((): Promise<void> => {
        if (!id) return Promise.resolve()
        if (inFlight.current?.id === id) return inFlight.current.promise
        const promise = (async () => {
            try {
                const data = await fetchListState(id)
                if (currentId.current !== id) return
                setListState(data)
                setError(false)
            } catch (err) {
                if (err instanceof ListDeleted) { setDeleted(true); return }
                if (currentId.current === id) setError(true)
                throw err
            } finally {
                initialReadDone.current = true
                if (currentId.current === id) setLoading(false)
            }
        })().finally(() => { if (inFlight.current?.promise === promise) inFlight.current = null })
        inFlight.current = { id, promise }
        return promise
    }, [id])

    const syncList = useCallback((): Promise<void> => {
        if (!id) return Promise.resolve()
        if (syncInFlight.current?.id === id) return syncInFlight.current.promise
        const promise = replay().catch(err => {
            window.dispatchEvent(new Event('togetherlist:storage-error'))
            throw err
        }).then(() => {
            if (currentId.current === id) return refreshList()
        }).finally(() => { if (syncInFlight.current?.promise === promise) syncInFlight.current = null })
        syncInFlight.current = { id, promise }
        return promise
    }, [id, refreshList])

    const handleManualRefresh = useCallback(async (): Promise<void> => {
        await syncList()
        if (currentId.current === id) setSessionToggledIds(new Set())
    }, [id, syncList])

    const refreshAfterEdit = () => { void refreshList().catch(() => {}) }

    useEffect(() => {
        if (deleted) return
        void refreshList().catch(() => {})
        const update = () => {
            if (isDeleted(id)) { setDeleted(true); return }
            // Let the first read check for deletion before showing a saved identity or list.
            if (inFlight.current && !initialReadDone.current) return
            const data = cachedList(id)
            if (data) { setListState(data); setError(false); setLoading(false) }
        }
        const poll = setInterval(() => { if (!document.hidden) { void syncList().catch(() => {}) } }, 3000)
        window.addEventListener(offlineEvent, update)
        window.addEventListener('storage', update)
        return () => { clearInterval(poll); window.removeEventListener(offlineEvent, update); window.removeEventListener('storage', update) }
    }, [deleted, id, refreshList, syncList])

    useEffect(() => {
        if (!id) {
            setSortMode(DEFAULT_SORT_MODE)
            return
        }

        setSortMode(getStoredSortMode(id))
    }, [id])

    const handleSortModeChange = (mode: SortMode) => {
        if (!id) return

        setSortMode(mode)
        persistSortMode(id, mode)
    }

    const handleIdentitySelect = (name: string) => {
        selectName(name)
    }

    const handleItemToggled = (itemId: string) => {
        setSessionToggledIds(prev => new Set(prev).add(itemId))
    }

    if (deleted) return <main className="compact-list py-12 text-center" data-theme={theme.theme} data-testid="deleted">
        <h1 className="text-xl font-bold mb-4">{t('management.deleted')}</h1>
        <a className="list-control" href="/">{t('privacy.home')}</a>
    </main>

    const allItems = listState?.items ? Object.values(listState.items) : []

    // Split items: active items + session-toggled completed items stay in place
    // Completed items NOT toggled this session go to the "Completed" section
    const activeItems: Item[] = []
    const completedSectionItems: Item[] = []

    for (const item of allItems) {
        if (!item.completed || sessionToggledIds.has(item.id)) {
            activeItems.push(item)
        } else {
            completedSectionItems.push(item)
        }
    }

    const sortedActiveItems = sortActiveItems(activeItems, sortMode, i18n.language)

    // Sort completed section by completed_at descending (latest first)
    completedSectionItems.sort((a, b) => {
        const aTime = a.completed_at ? new Date(a.completed_at).getTime() : 0
        const bTime = b.completed_at ? new Date(b.completed_at).getTime() : 0
        return bTime - aTime
    })

    return (
        <PullToRefresh key={id} onRefresh={handleManualRefresh}>
            <main className="compact-list" data-theme={theme.theme}>
                <ListToolbar id={id} name={listState?.name} selectedName={selectedName} clearName={clearName} {...theme} />
                {loading && <p role="status" className="py-12 text-center text-text-secondary">{t('list.loading')}</p>}
                {error && <div role="alert" className="text-error py-2">{t('list.error')}</div>}
                {listState && !selectedName && <IdentityPicker participants={listState.participants} onSelect={handleIdentitySelect} />}
                {listState && selectedName && <>
                    <ListHeader
                        listId={id}
                        currentName={listState.name}
                        participants={listState.participants}
                        currentUser={selectedName}
                        onNameUpdated={refreshAfterEdit}
                    />

                    <AddItemForm listId={id} createdBy={selectedName} onItemAdded={refreshAfterEdit} />

                    {activeItems.length > 0 && (
                        <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
                            <label htmlFor="active-sort" className="text-sm text-text-secondary">
                                {t('list.sort.label')}
                            </label>
                            <select
                                id="active-sort"
                                value={sortMode}
                                onChange={(e) => handleSortModeChange(e.target.value as SortMode)}
                                className="text-sm rounded-md border border-border-light bg-bg-card text-text-primary px-2 py-1"
                                aria-label={t('list.sort.label')}
                            >
                                <option value="created_desc">{t('list.sort.options.newestFirst')}</option>
                                <option value="created_asc">{t('list.sort.options.oldestFirst')}</option>
                                <option value="title_asc">{t('list.sort.options.aToZ')}</option>
                                <option value="title_desc">{t('list.sort.options.zToA')}</option>
                            </select>
                        </div>
                    )}

                    {activeItems.length === 0 && completedSectionItems.length === 0 ? (
                        <div className="text-center py-12 text-text-secondary text-base">
                            {t('list.emptyList')}
                        </div>
                    ) : (
                        <>
                            <div className="flex flex-col gap-2">
                                {sortedActiveItems.map((item) => (
                                    <ListItem
                                        key={item.id}
                                        item={item}
                                        listId={id}
                                        locale={i18n.language}
                                        currentUser={selectedName}
                                        onItemUpdated={refreshAfterEdit}
                                        onItemToggled={handleItemToggled}
                                        participants={listState.participants}
                                    />
                                ))}
                            </div>

                            {completedSectionItems.length > 0 && (
                                <div className="mt-8">
                                    <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3 flex items-center gap-2">
                                        {t('list.completed.section')}
                                        <span className="text-xs font-normal">
                                            {t('list.completed.count', { count: completedSectionItems.length })}
                                        </span>
                                    </h2>
                                    <div className="flex flex-col gap-2">
                                        {completedSectionItems.map((item) => (
                                            <ListItem
                                                key={item.id}
                                                item={item}
                                                listId={id}
                                                locale={i18n.language}
                                                currentUser={selectedName}
                                                onItemUpdated={refreshAfterEdit}
                                                onItemToggled={handleItemToggled}
                                                participants={listState.participants}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </>}
            </main>
        </PullToRefresh>
    )
}

export default ListPage
