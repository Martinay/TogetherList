import { useTranslation } from 'react-i18next'
import './privacy-controls.css'

export default function PrivacyControls() {
    const { t } = useTranslation()
    return <footer className="privacy-footer">
        <a href="/privacy" referrerPolicy="no-referrer">{t('privacy.title')}</a>
        <a href="/imprint" referrerPolicy="no-referrer">{t('privacy.imprintLink')}</a>
    </footer>
}
