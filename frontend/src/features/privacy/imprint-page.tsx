import { useTranslation } from 'react-i18next'
import Notice from './notice'

export default function ImprintPage() {
    const { t } = useTranslation()
    return <Notice title={t('privacy.imprint')}>
        <h2>{t('privacy.usage')}</h2>
        <p>{t('privacy.rules')}</p>
        <p>{t('landing.mcp.privacy')}</p>
        {import.meta.env.VITE_IMPRINT_EMAIL?.trim() && <p>{t('privacy.report')}</p>}
    </Notice>
}
