import { describe, it, expect } from 'vitest'
import { cdp, closeBrowser, createBrowser, BASE_URL } from './browser-helper'
import { join, seed, state } from './fixtures'
import { LANGUAGES } from '../../i18n/languages'

it('hides sync during a direct client-side list switch and after an uncached failure', async () => {
    const browser = await createBrowser()
    try {
        const sync = '[data-testid="sync-status"]'
        await join(browser, await seed())
        await browser.$(sync).waitForDisplayed()
        await cdp(browser, 'Network.emulateNetworkConditions', {
            offline: false, latency: 1500, downloadThroughput: -1, uploadThroughput: -1,
        })
        await browser.execute((id: string) => {
            history.pushState(null, '', '/list/' + id)
            window.dispatchEvent(new PopStateEvent('popstate'))
        }, crypto.randomUUID())
        await browser.$('main p[role="status"]').waitForDisplayed()
        expect(await browser.$(sync).isExisting()).toBe(false)
        await browser.$('main [role="alert"]').waitForDisplayed()
        expect(await browser.$(sync).isExisting()).toBe(false)
        await browser.back()
        await browser.$('[data-testid="list-title"]').waitForDisplayed()
        await browser.$(sync).waitForDisplayed()
    } finally {
        await closeBrowser(browser)
    }
})

it('shows sync only on an open list and keeps the global language control when leaving', async () => {
    const browser = await createBrowser()
    try {
        const id = await seed()
        const sync = '[data-testid="sync-status"]'
        await join(browser, id)
        await browser.$(sync).waitForDisplayed()
        await browser.url(BASE_URL)
        const link = `a[href="/list/${id}"]`
        await browser.$(link).waitForClickable()
        expect(await browser.$(sync).isExisting()).toBe(false)
        await browser.$(link).click()
        await browser.$('[data-testid="list-title"]').waitForDisplayed()
        await browser.$(sync).waitForDisplayed()
        await browser.back()
        await browser.$('.language-switcher-trigger').waitForDisplayed()
        expect(await browser.$(sync).isExisting()).toBe(false)
        for (const path of ['/privacy', '/imprint']) {
            await browser.url(BASE_URL + path)
            await browser.$('.language-switcher-trigger').waitForDisplayed()
            expect(await browser.$(sync).isExisting()).toBe(false)
        }
        await browser.url(BASE_URL + '/list/new')
        await browser.$('input[placeholder="e.g., Weekend Trip"]').waitForDisplayed()
        expect(await browser.$(sync).isExisting()).toBe(false)
        await browser.url(BASE_URL + '/list/' + crypto.randomUUID())
        await browser.$('[role="alert"]').waitForDisplayed()
        expect(await browser.$(sync).isExisting()).toBe(false)
    } finally {
        await closeBrowser(browser)
    }
})

describe('Language Support Core Features', () => {

    it('falls back to English when an unsupported browser language is used', async () => {
        const browser = await createBrowser({
            capabilities: {
                browserName: 'chrome',
                'goog:chromeOptions': {
                    args: ['--headless', '--no-sandbox', '--disable-gpu', '--lang=xx-XX'],
                    prefs: {
                        'intl.accept_languages': 'xx-XX'
                    }
                },
            }
        })
        try {
            await browser.url(BASE_URL)
            // Wait for hydration/suspense
            const select = await browser.$('#landing-language')
            await select.waitForDisplayed({ timeout: 5000 })
            const val = await select.getValue()
            expect(val).toBe('en')
        } finally {
            await closeBrowser(browser)
        }
    })

    it('persists manual language selection in localStorage', async () => {
        const browser = await createBrowser()
        try {
            await browser.url(BASE_URL)
            const select = await browser.$('#landing-language')
            await select.waitForDisplayed({ timeout: 5000 })
            
            // Change language to Spanish
            await select.selectByAttribute('value', 'es')
            
            // Verify localStorage
            const storedLang = await browser.execute(() => window.localStorage.getItem('i18nextLng'))
            expect(storedLang).toBe('es')
            
            // Reload and verify persistence
            await browser.url(BASE_URL)
            const newSelect = await browser.$('#landing-language')
            await newSelect.waitForDisplayed({ timeout: 5000 })
            expect(await newSelect.getValue()).toBe('es')

        } finally {
            await closeBrowser(browser)
        }
    })

    it('sets RTL layout stability for Arabic', async () => {
        const browser = await createBrowser()
        try {
            await browser.url(BASE_URL)
            const select = await browser.$('#landing-language')
            await select.waitForDisplayed({ timeout: 5000 })
            
            // Change language to Arabic
            await select.selectByAttribute('value', 'ar')
            
            // Wait a tick for React to update DOM
            await browser.pause(500)
            
            // Check HTML dir attribute
            const dir = await browser.execute(() => document.documentElement.dir)
            expect(dir).toBe('rtl')
            
            // Switch back to English and check LTR
            await select.selectByAttribute('value', 'en')
            await browser.pause(500)
            const dirEn = await browser.execute(() => document.documentElement.dir)
            expect(dirEn).toBe('ltr')

        } finally {
            await closeBrowser(browser)
        }
    })
})

describe('Browser Language Detection (all supported languages)', () => {
    // We launch a dedicated browser for each language to ensure detection works perfectly
    for (const { code: lang } of LANGUAGES) {
        it(`detects browser language: ${lang}`, async () => {
            const browser = await createBrowser({
                capabilities: {
                    browserName: 'chrome',
                    'goog:chromeOptions': {
                        args: ['--headless', '--no-sandbox', '--disable-gpu', `--lang=${lang}`, `--accept-lang=${lang}`],
                        prefs: {
                            'intl.accept_languages': lang
                        }
                    },
                }
            })
            try {
                // Clear any stored state just in case
                await browser.url(BASE_URL)
                await browser.execute(() => window.localStorage.clear())
                await browser.url(BASE_URL) // Reload with clean storage
                
                const select = await browser.$('#landing-language')
                await select.waitForDisplayed({ timeout: 5000 })
                
                const currentVal = await select.getValue()
                // Browsers might return dialect (e.g. 'en-US' for 'en') so i18next usually resolves the base.
                // Our detector is configured to fallback to the supported language.
                expect(currentVal).toBe(lang)
                const translation = await (await fetch(`${BASE_URL}/locales/${lang}/translation.json`)).json() as {
                    offline: { status: { synced: string } }
                    language: { select: string }
                    landing: { pageTitle: string; subtitle: string; mcp: { title: string }; faq: { q7: string } }
                    privacy: { title: string; statement: string; imprint: string; imprintLink: string }
                }
                expect(await browser.getTitle()).toBe(translation.landing.pageTitle)
                expect(await browser.$('[data-testid="sync-status"]').isExisting()).toBe(false)
                expect(await select.getAttribute('aria-label')).toBe(translation.language.select)
                await browser.waitUntil(async () => (await browser.$('#hero h1 + p').getText()) === translation.landing.subtitle,
                    { timeoutMsg: `The ${lang} landing subtitle did not become visible` })
                expect(await browser.$('#mcp-title').getText()).toBe(translation.landing.mcp.title)
                await browser.waitUntil(async () => (await browser.$('#faq details:nth-child(7) summary').getText()) === translation.landing.faq.q7,
                    { timeoutMsg: `The ${lang} MCP FAQ question did not become visible` })
                const footer = await browser.$(".privacy-footer")
                expect(await footer.$$('a').map(link => link.getText())).toEqual([translation.privacy.title, translation.privacy.imprintLink])
                expect(await browser.$(".privacy-banner").isExisting()).toBe(false)
                await footer.$('a[href="/privacy"]').click()
                await browser.$('h1').waitForDisplayed()
                expect(await browser.$('h1').getText()).toBe(translation.privacy.title)
                expect(await browser.$('main').getText()).toContain(translation.privacy.statement)
                expect(await browser.$('main div[lang]').getAttribute('lang')).toBe(lang === 'de' ? 'de' : 'en')
                await join(browser, await seed())
                expect(await browser.$('[data-testid="sync-status"]').getAttribute('title')).toBe(translation.offline.status.synced)
            } finally {
                await closeBrowser(browser)
            }
        })
    }
})

it('localizes compact shopping, participant validation and sharing after a Spanish language change', async () => {
    const browser = await createBrowser()
    try {
        const id = await seed('Groceries')
        await join(browser, id)
        await browser.$('[data-testid="profile-trigger"]').click()
        await browser.$('#list-language').selectByAttribute('value', 'es')
        await browser.$('dialog[open] button[aria-label="Cerrar"]').waitForClickable({ timeout: 5000 })
        await browser.$('dialog[open] button[aria-label="Cerrar"]').click()
        expect(await browser.$('[data-testid="profile-trigger"]').getAttribute('aria-label')).toBe('Perfil y ajustes de Alex')
        await browser.refresh()
        await browser.$('button[aria-label="Participantes y uso compartido"]').waitForClickable({ timeout: 5000 })
        await browser.$('button[aria-label="Participantes y uso compartido"]').click()
        await browser.$('button=Añadir participante').click()
        expect(await browser.$('#participant-add-error').getText()).toBe('Introduce un nombre para el participante.')
        await browser.$('#participant-add-name').setValue('Carmen')
        await cdp(browser, 'Network.overrideNetworkState', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
        await browser.waitUntil(async () => !(await browser.execute(() => navigator.onLine)))
        await browser.$('button=Añadir participante').click()
        expect(await browser.$('#participant-add-error').getText()).toBe('Vuelve a conectarte para añadir un participante.')
        expect((await state(id)).participants).not.toContain('Carmen')
        await cdp(browser, 'Network.overrideNetworkState', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
        await browser.waitUntil(async () => await browser.execute(() => navigator.onLine))
        await browser.$('button=Añadir participante').click()
        await browser.waitUntil(async () => (await browser.$('dialog [role="status"]').getText()).includes('Carmen'))
        expect(await browser.$('dialog [role="status"]').getText()).toBe('Se añadió a Carmen. Ya puedes compartir el enlace de la lista.')
        expect((await state(id)).participants).toContain('Carmen')

        await browser.waitUntil(async () => browser.execute(listId => {
            const snapshot = JSON.parse(localStorage.getItem(`togetherlist:offline:v1:${listId}`) ?? 'null')
            return snapshot?.base.participants.includes('Carmen') === true
        }, id))
        await browser.waitUntil(async () => browser.execute(() => !!navigator.serviceWorker.controller), { timeout: 15000 })
        await cdp(browser, 'Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
        await browser.refresh()
        const roster = browser.$('button[aria-label="Participantes y uso compartido"]')
        await roster.waitForClickable()
        await roster.click()
        expect(await browser.$('dialog .participant-roster').getText()).toContain('Carmen')
    } finally {
        await closeBrowser(browser)
    }
})
