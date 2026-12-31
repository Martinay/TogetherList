import { useTranslation } from 'react-i18next'
import Notice from './notice'

export default function ImprintPage() {
    const { t } = useTranslation()
    return <Notice title={t('privacy.imprint')}>
        <section id="usage" aria-labelledby="usage-heading">
            <h2 id="usage-heading">{t('privacy.usage')}</h2>
            <p>{t('privacy.rules')}</p>
            {import.meta.env.VITE_IMPRINT_EMAIL?.trim() && <p>{t('privacy.report')}</p>}
            <p>{t('landing.mcp.privacy')}</p>
            <p>{t('privacy.availability')}</p>
            <p>{t('privacy.advanceNotice')}</p>
            <p>{t('privacy.exceptions')}</p>
        </section>
    </Notice>
}
