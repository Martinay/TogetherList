import { useContext, useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FiAlertCircle, FiCheck, FiRefreshCw, FiWifiOff, FiX } from 'react-icons/fi'
import { discardFailed, supportsOfflineEdits, retryFailed } from './store'
import { SyncContext } from './sync-context'
import './sync-status.css'

function rejectionReason(detail?: string) {
    switch (detail?.trim()) {
        case 'offline.fieldConflict': return 'offline.fieldConflict'
        case 'Title is required':
        case 'NewTitle is required': return 'offline.itemTitleRequired'
        case 'List name is required': return 'list.name.required'
    }
}

export default function OfflineStatus() {
    const { t } = useTranslation()
    const sync = useContext(SyncContext)
    const [open, setOpen] = useState(false)
    const root = useRef<HTMLDivElement>(null)
    const trigger = useRef<HTMLButtonElement>(null)
    const id = useId()
    useEffect(() => {
        if (!open) return
        const dismiss = (event: Event) => {
            if (!root.current?.contains(event.target as Node)) setOpen(false)
        }
        document.addEventListener('pointerdown', dismiss)
        document.addEventListener('focusin', dismiss)
        return () => {
            document.removeEventListener('pointerdown', dismiss)
            document.removeEventListener('focusin', dismiss)
        }
    }, [open])
    if (!sync) return null
    const { status, storageError, setStorageError } = sync
    const state = !supportsOfflineEdits() ? 'unsupported' : storageError ? 'unavailable'
        : status.failed ? 'failed' : status.offline ? 'offline' : status.unavailable ? 'unavailable'
        : status.pending ? 'syncing' : 'synced'
    const label = t(`offline.status.${state}`)
    const Icon = state === 'synced' ? FiCheck : state === 'syncing' ? FiRefreshCw : state === 'offline' ? FiWifiOff : FiAlertCircle
    const { edits } = status
    const close = () => {
        setOpen(false)
        trigger.current?.focus({ preventScroll: true })
    }
    return <div ref={root} onKeyDown={event => {
        if (open && event.key === 'Escape') close()
    }}>
        <button type="button" ref={trigger} className="sync-trigger" data-testid="sync-status" data-state={state}
            aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? id : undefined}
            title={label} onClick={() => setOpen(!open)}>
            <Icon aria-hidden="true" />
            <span aria-live="polite">{label}</span>
        </button>
        {open && <div id={id} role="dialog" aria-label={label} className="sync-panel">
            <div className="flex items-center justify-between gap-2">
                <strong>{label}</strong>
                <button type="button" className="p-3 cursor-pointer" aria-label={t('compact.close')} onClick={close}><FiX /></button>
            </div>
            <div role={state === 'synced' ? undefined : 'status'}>
                {state === 'unsupported' ? t('offline.unsupported') : storageError ? t('offline.storageError')
                    : status.failed ? t('offline.failed') : status.offline ? t('offline.offline')
                    : status.unavailable ? t('list.error') : status.pending ? t('offline.syncing') : null}
                {status.pending > 0 && <span> {t('offline.pending', { count: status.pending })}</span>}
            </div>
            {status.failed && <details className="mt-2">
                <summary>{t('offline.review')}</summary>
                {edits.map(edit => {
                    const reason = rejectionReason(edit.detail)
                    return <div key={edit.id} className="mt-2">
                        <strong>{edit.list}</strong>
                        <div>{t('offline.rejected', { status: edit.status })}{reason && <>: {t(reason)}</>}</div>
                        <div>{t('offline.savedValue')}: {String(Array.isArray(edit.local) ? edit.local.join(', ') : edit.local ?? '—')}</div>
                        <div>{t('offline.serverValue')}: {String(Array.isArray(edit.remote) ? edit.remote.join(', ') : edit.remote ?? '—')}</div>
                        <p>{t('offline.recovery')}</p>
                        <button className="underline" onClick={() => {
                            if (window.confirm(t('offline.discardConfirm'))) void discardFailed(edit.listId, edit.id).catch(() => setStorageError(true))
                        }}>{t('offline.discard')}</button>
                    </div>
                })}
            </details>}
            {status.failed && edits.some(edit => edit.status === 409) && <button className="underline mt-3" onClick={() => { void retryFailed().catch(() => setStorageError(true)) }}>{t('offline.retry')}</button>}
        </div>}
    </div>
}
