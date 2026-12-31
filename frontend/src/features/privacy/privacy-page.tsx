import { useTranslation } from 'react-i18next'
import Notice from './notice'
import german from './policy.de.json'
import english from './policy.en.json'

export default function PrivacyPage() {
    const { t, i18n } = useTranslation()
    const language = (i18n.resolvedLanguage || i18n.language) === 'de' ? 'de' : 'en'
    const sections = language === 'de' ? german : english
    return <Notice title={t('privacy.title')}>
        <h2>{t('privacy.storage')}</h2>
        <p>{t('privacy.localData')}</p>
        <p>{t('privacy.statement')}</p>
        <a href="https://privacy.microsoft.com/privacystatement" referrerPolicy="no-referrer">{t('privacy.microsoft')}</a>
        <div lang={language} dir="ltr">
            {sections.map(([heading, ...paragraphs]) => <section key={heading}>
                <h2>{heading}</h2>
                {paragraphs.map(text => <p key={text}>{text}</p>)}
            </section>)}
        </div>
    </Notice>
}
