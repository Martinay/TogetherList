import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { API_V1 } from '../../api/client'
import { cacheCompleted, forgetList } from '../offline/store'
import { itemSortOptions, historySort, orderedIds, type HistorySort } from './sorting'
import type { Item, ListState } from './types'

interface Props {
    id: string
    state: ListState
    pinned: Set<string>
    count: number
    renderItem: (item: Item) => ReactNode
}

export function CompletedSection(props: Props) {
    const { t, i18n } = useTranslation()
    const [expanded, setExpanded] = useState(false)
    const [mode, setMode] = useState(() => historySort(props.id))
    const [online, setOnline] = useState(navigator.onLine)
    useEffect(() => {
        const update = () => setOnline(navigator.onLine)
        window.addEventListener('online', update)
        window.addEventListener('offline', update)
        return () => {
            window.removeEventListener('online', update)
            window.removeEventListener('offline', update)
        }
    }, [])
    const change = (next: HistorySort) => {
        setMode(next)
        try { localStorage.setItem('togetherlist:completed-sort:' + props.id, next) } catch { /* Keep the visit preference. */ }
    }
    const label = t('list.completed.section')
    const key = [props.state.revision, props.count, mode, i18n.language, online, ...props.pinned].join(':')
    return <section className="mt-6 border-t border-border-light">
        <h2>
            <button type="button" className="flex items-center gap-2 w-full py-3 text-sm font-semibold text-text-secondary"
                aria-expanded={expanded} aria-controls="completed-items" onClick={() => setExpanded(!expanded)}>
                <span aria-hidden="true">{expanded ? '⌄' : '›'}</span>
                {label} {t('list.completed.count', { count: props.count })}
            </button>
        </h2>
        <div id="completed-items" hidden={!expanded}>
            {expanded && <>
                <label className="flex flex-wrap items-center justify-end gap-2 mb-3 text-sm text-text-secondary">
                    {t('list.sort.label')}
                    <select id="completed-sort" aria-label={label + ' · ' + t('list.sort.label')} value={mode}
                        className="max-w-full rounded-md border border-border-light bg-bg-card text-text-primary px-2 py-1"
                        onChange={event => change(event.target.value as HistorySort)}>
                        <option value="completed_desc">{t('list.completed.recent')}</option>
                        <option value="completed_asc">{t('list.completed.earliest')}</option>
                        {itemSortOptions.map(([value, key]) => <option key={value} value={value}>{t(key)}</option>)}
                    </select>
                </label>
                <History key={key} {...props} mode={mode} online={online} />
            </>}
        </div>
    </section>
}

const pageSize = 20

async function readHistory(id: string, query: URLSearchParams, signal: AbortSignal) {
    const response = await fetch(`${API_V1}/list/${id}?view=completed&${query}`, {
        cache: 'no-store', signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
    })
    if (response.status === 410) await forgetList(id)
    if (!response.ok) throw new Error('History unavailable')
    return response.json()
}

function History({ id, state, pinned, count, renderItem, mode, online }: Props & { mode: HistorySort, online: boolean }) {
    const { t, i18n } = useTranslation()
    const locale = i18n.language
    const [ids, setIds] = useState<string[]>()
    const [rows, setRows] = useState<Item[]>([])
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
    const field = mode.startsWith('title') ? 'title' : mode.startsWith('created') ? 'created_at' : 'completed_at'
    const local = !online || state.completed_count === undefined

    useEffect(() => {
        if (local || status !== 'loading') return
        const controller = new AbortController()
        const signal = controller.signal
        async function load() {
            let order = ids
            if (!order) {
                const index = await readHistory(id, new URLSearchParams({ key: field.replace('_at', '') }), signal)
                if (index.revision !== state.revision) throw new Error('List changed')
                order = orderedIds(index.keys, mode, locale).filter(item => !pinned.has(item))
            }
            const batch = order.slice(rows.length, rows.length + pageSize)
            if (!batch.length) throw new Error('History pending sync')
            const page: ListState = await readHistory(id, new URLSearchParams(batch.map(item => ['item', item])), signal)
            if (page.revision !== state.revision || batch.some(item => !page.items[item]?.completed)) throw new Error('List changed')
            await cacheCompleted(id, page, signal)
            if (signal.aborted) return
            setIds(order)
            setRows([...rows, ...batch.map(item => page.items[item]!)])
            setStatus('ready')
        }
        void load().catch(() => { if (!signal.aborted) setStatus('error') })
        return () => controller.abort()
    }, [id, local, field, mode, locale, pinned, state.revision, status, ids, rows])

    const [limit, setLimit] = useState(pageSize)
    const cached = Object.values(state.items).filter(item => item.completed && !pinned.has(item.id))
    const keys = Object.fromEntries(cached.map(item => [item.id, item[field] || '']))
    const visible = local ? orderedIds(keys, mode, locale).slice(0, limit).map(id => state.items[id]!) : rows
    return <div className="flex flex-col gap-2">
        {visible.map(renderItem)}
        {!local && status === 'loading' && <p role="status">{t('list.completed.loading')}</p>}
        {((local && cached.length < count) || status === 'error') && <div role="alert">
            {t('list.completed.error')}
            {!local && <button className="list-control" onClick={() => setStatus('loading')}>{t('list.completed.retry')}</button>}
        </div>}
        {(local ? limit < cached.length : status === 'ready' && rows.length < (ids?.length || 0)) &&
            <button className="list-control" onClick={() => local ? setLimit(limit + pageSize) : setStatus('loading')}>{t('list.completed.more')}</button>}
    </div>
}
