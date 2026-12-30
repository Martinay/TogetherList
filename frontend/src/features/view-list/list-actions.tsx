import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { manage } from './management'
import { forgetList } from '../offline/store'

export default function ListActions({ id, name, rename, close }: {
    id: string, name: string, rename: () => void, close: () => void
}) {
    const { t } = useTranslation()
    const dialog = useRef<HTMLDialogElement>(null)
    const cancel = useRef<HTMLButtonElement>(null)
    const [confirm, setConfirm] = useState(false)
    const [pending, setPending] = useState(false)
    const [copied, setCopied] = useState(false)
    const [error, setError] = useState<'' | 'management.failed' | 'management.uncertain'>('')
    useEffect(() => {
        const node = dialog.current!
        node.showModal()
        return () => node.close()
    }, [])
    useEffect(() => { if (confirm) cancel.current?.focus() }, [confirm])

    async function copy() {
        setPending(true)
        setError('')
        try {
            const response = await manage(id, 'link')
            if (!response.ok) throw new Error()
            const { token } = await response.json()
            await navigator.clipboard.writeText(`${location.origin}/list/${encodeURIComponent(id)}#manage=${token}`)
            setCopied(true)
        } catch { setError('management.failed') }
        finally { setPending(false) }
    }

    async function remove() {
        setPending(true)
        setError('')
        try {
            const response = await manage(id, 'delete')
            if (response.status === 204 || response.status === 410) {
                await forgetList(id)
                location.replace('/')
                return
            }
            setError(response.status === 403 ? 'management.failed' : 'management.uncertain')
        } catch { setError('management.uncertain') }
        setPending(false)
    }

    return <dialog ref={dialog} className="list-dialog" aria-labelledby="actions-title"
        aria-describedby={confirm ? 'delete-warning' : undefined}
        onCancel={event => { event.preventDefault(); if (!pending) close() }}>
        <h2 className="text-xl font-bold mb-3" id="actions-title">{confirm ? name : t('management.actions')}</h2>
        {confirm ? <>
            <p id="delete-warning" className="mb-4">{t('management.confirm')}</p>
            <div className="dialog-actions">
                <button ref={cancel} className="list-control" disabled={pending} onClick={close}>{t('list.name.cancel')}</button>
                <button className="list-control text-error font-bold" disabled={pending} onClick={remove}>
                    {t(pending ? 'management.pending' : 'management.delete')}
                </button>
            </div>
        </> : <div className="grid gap-2">
            <button disabled={pending} className="list-control" onClick={rename} data-testid="edit-list-name">{t('list.name.edit')}</button>
            <button disabled={pending} className="list-control" aria-describedby="private-warning" onClick={copy} aria-live="polite">
                {t(copied ? 'share.copied' : 'management.copy')}
            </button>
            <p className="text-sm text-text-secondary" id="private-warning">{t('management.warning')}</p>
            <hr className="my-1 border-border-light" />
            <button disabled={pending} className="list-control text-error" onClick={() => { setError(''); setConfirm(true) }}>
                {t('management.delete')}
            </button>
            <button className="list-control" onClick={close}>{t('compact.close')}</button>
        </div>}
        {error && <p role="alert" className="mt-3 text-error">{t(error)}</p>}
    </dialog>
}
