import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './i18n'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Suspense fallback={
            <div aria-hidden="true" className="min-h-screen flex items-center justify-center">
                <span className="size-6 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />
            </div>
        }>
            <BrowserRouter>
                <App />
            </BrowserRouter>
        </Suspense>
    </StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        void navigator.serviceWorker.register('/sw.js').catch(console.error)
    })
}
