import { useEffect, useId, useRef, type ReactNode } from 'react'
import { FiX } from 'react-icons/fi'
import { useTranslation } from 'react-i18next'

export default function ListDialog({ title, onClose, children, drawer = false }: {
    title: string
    onClose: () => void
    children: (close: () => void) => ReactNode
    drawer?: boolean
}) {
    const { t } = useTranslation()
    const heading = useId()
    const ref = useRef<HTMLDialogElement>(null)
    useEffect(() => {
        const dialog = ref.current!
        dialog.showModal()
        return () => { if (dialog.open) dialog.close() }
    }, [])

    const close = () => {
        ref.current?.close()
        onClose()
    }

    return (
        <dialog ref={ref} aria-labelledby={heading} className={drawer ? 'list-dialog list-drawer' : 'list-dialog'}
            onCancel={event => { event.preventDefault(); close() }}>
            <header className="dialog-heading">
                <h2 id={heading}>{title}</h2>
                <button type="button" className="list-icon" aria-label={t('compact.close')} onClick={close}>
                    <FiX aria-hidden="true" />
                </button>
            </header>
            {children(close)}
        </dialog>
    )
}
