import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import OfflineStatus from '../offline/OfflineStatus'
import { LanguageSwitcher } from '../../components/LanguageSwitcher'

export default function Notice({ title, children }: { title: string; children: ReactNode }) {
    const { t } = useTranslation()
    const email = import.meta.env.VITE_IMPRINT_EMAIL?.trim()
    const address = import.meta.env.VITE_IMPRINT_ADDRESS?.split(/[|\n]/).map((line: string) => line.trim()).filter(Boolean).join('\n')
    return <main className="notice relative mx-auto max-w-[760px] p-6 text-text-primary">
        <header className="sync-header"><OfflineStatus /><LanguageSwitcher /></header>
        <h1 className="text-3xl font-bold my-6">{title}</h1>
        {(email || address) && <>
            <h2>{t('privacy.controller')}</h2>
            <address className="not-italic" dir="auto">
                {address && <div className="whitespace-pre-line">{address}</div>}
                {email && <a href={`mailto:${email}`} dir="ltr">{email}</a>}
            </address>
        </>}
        {children}
        <p className="mt-8"><a href="/" referrerPolicy="no-referrer">{t('privacy.home')}</a></p>
    </main>
}
