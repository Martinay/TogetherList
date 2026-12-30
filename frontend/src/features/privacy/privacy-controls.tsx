import { useTranslation } from 'react-i18next'
import './privacy-controls.css'

export default function PrivacyControls() {
    const { t } = useTranslation()
    return <footer className="privacy-footer" aria-label={t('privacy.title')}>
        <a href="/privacy" referrerPolicy="no-referrer">{t('privacy.title')}</a>
    </footer>
}
