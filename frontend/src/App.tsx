import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { Routes, Route } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { SyncContext, useSyncStatus } from './features/offline/sync-context'
import './features/offline/sync-status.css'
import LandingPage from './features/create-list/LandingPage'
import CreateListPage from './features/create-list/CreateListPage'

import PrivacyControls from './features/privacy/privacy-controls'
import ImprintPage from './features/privacy/imprint-page'
import PrivacyPage from './features/privacy/privacy-page'

const ListPage = lazy(() => import('./features/view-list/ListPage'))

function SyncProvider({ children }: { children: ReactNode }) {
    return <SyncContext value={useSyncStatus()}>{children}</SyncContext>
}

function App() {
    const { t, i18n } = useTranslation()

    useEffect(() => {
        const rtlLanguages = ['ar']
        const currentLang = i18n.resolvedLanguage || i18n.language || 'en'
        document.documentElement.lang = currentLang
        document.documentElement.dir = rtlLanguages.includes(currentLang) ? 'rtl' : 'ltr'
    }, [i18n.language, i18n.resolvedLanguage])

    return (
        <SyncProvider>
            <Routes>
                <Route path="/imprint" element={<ImprintPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/" element={<LandingPage />} />
                <Route path="/list/new" element={<CreateListPage />} />
                <Route path="/list/:id" element={
                    <Suspense fallback={<p role="status" className="p-8 text-center">{t('list.loading')}</p>}>
                        <ListPage />
                    </Suspense>
                } />
            </Routes>
            <PrivacyControls />
        </SyncProvider>
    )
}

export default App
