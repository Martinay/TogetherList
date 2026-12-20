import { createContext, useEffect, useState } from 'react'
import { failedEdits, offlineEvent, replay, syncStatus } from './store'

function snapshot() {
    try {
        const status = syncStatus()
        return { ...status, readError: false, edits: status.failed ? failedEdits() : [] }
    } catch {
        return { pending: 0, failed: false, offline: !navigator.onLine, unavailable: true, edits: [], readError: true }
    }
}

export const SyncContext = createContext<ReturnType<typeof useSyncStatus> | null>(null)

export function useSyncStatus() {
    const [status, setStatus] = useState(snapshot)
    const [storageError, setStorageError] = useState(false)
    useEffect(() => {
        const update = () => setStatus(snapshot())
        const storageFailed = () => setStorageError(true)
        window.addEventListener('togetherlist:storage-error', storageFailed)
        const sync = () => { update(); void replay().catch(() => setStorageError(true)) }
        window.addEventListener('online', sync)
        window.addEventListener('offline', update)
        window.addEventListener('storage', update)
        window.addEventListener(offlineEvent, update)
        sync()
        const timer = setInterval(sync, 3000)
        return () => {
            clearInterval(timer)
            window.removeEventListener('togetherlist:storage-error', storageFailed)
            window.removeEventListener('online', sync)
            window.removeEventListener('offline', update)
            window.removeEventListener('storage', update)
            window.removeEventListener(offlineEvent, update)
        }
    }, [])
    return { status, storageError: storageError || !!status.readError, setStorageError }
}
