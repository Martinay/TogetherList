import type { Item } from './types'

export type SortMode = 'created_desc' | 'created_asc' | 'title_asc' | 'title_desc'

export const itemSortOptions = [
    ['created_desc', 'list.sort.options.newestFirst'],
    ['created_asc', 'list.sort.options.oldestFirst'],
    ['title_asc', 'list.sort.options.aToZ'],
    ['title_desc', 'list.sort.options.zToA'],
] as const

export const DEFAULT_SORT_MODE: SortMode = 'created_desc'

export function getSortStorageKey(listId: string): string {
    return `togetherlist:sort:${listId}`
}

export function isSortMode(value: string | null): value is SortMode {
    return value === 'created_desc'
        || value === 'created_asc'
        || value === 'title_asc'
        || value === 'title_desc'
}

export function getStoredSortMode(listId: string): SortMode {
    try {
        const storedValue = localStorage.getItem(getSortStorageKey(listId))
        return isSortMode(storedValue) ? storedValue : DEFAULT_SORT_MODE
    } catch {
        return DEFAULT_SORT_MODE
    }
}

export function persistSortMode(listId: string, mode: SortMode): void {
    try {
        localStorage.setItem(getSortStorageKey(listId), mode)
    } catch {
        // Ignore storage write failures and keep in-memory selection
    }
}

function compareCreatedAt(a: Item, b: Item): number {
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
}

function compareTitle(a: Item, b: Item, collator: Intl.Collator): number {
    return collator.compare(a.title, b.title)
}

export function sortActiveItems(items: Item[], mode: SortMode, locale: string): Item[] {
    const collator = new Intl.Collator(locale, {
        sensitivity: 'base',
        usage: 'sort',
    })

    const sorted = [...items]

    sorted.sort((a, b) => {
        if (mode === 'created_desc') {
            return compareCreatedAt(b, a)
        }

        if (mode === 'created_asc') {
            return compareCreatedAt(a, b)
        }

        if (mode === 'title_asc') {
            return compareTitle(a, b, collator)
        }

        return compareTitle(b, a, collator)
    })

    return sorted
}

export type HistorySort = SortMode | 'completed_desc' | 'completed_asc'

export function historySort(id: string): HistorySort {
    try {
        const mode = localStorage.getItem('togetherlist:completed-sort:' + id)
        if (isSortMode(mode) || mode === 'completed_asc') return mode
    } catch { /* Storage is optional for preferences. */ }
    return 'completed_desc'
}

export function orderedIds(keys: Record<string, string>, mode: HistorySort, locale: string) {
    const collator = new Intl.Collator(locale, { sensitivity: 'base', usage: 'sort' })
    const direction = mode.endsWith('_asc') ? 1 : -1
    return Object.entries(keys).sort(([a, x], [b, y]) => {
        const order = mode.startsWith('title') ? collator.compare(x, y)
            : Date.parse(x) - Date.parse(y) || x.localeCompare(y)
        return direction * order || a.localeCompare(b)
    }).map(([id]) => id)
}
