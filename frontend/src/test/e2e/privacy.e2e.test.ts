import { loadEnv } from 'vite'
import { beforeEach, afterEach, expect, it } from 'vitest'
import type { Browser } from 'webdriverio'
import { createBrowser, closeBrowser, BASE_URL, cdp } from './browser-helper'
import { seed, join, add, state, settled } from './fixtures'
let browser: Browser
beforeEach(async () => { browser = await createBrowser() })
afterEach(async () => { if (browser) await closeBrowser(browser) })
const key = 'togetherlist:clarity-consent:v1'
async function noAnalytics() {
    await browser.$('footer a[href="/privacy"]').waitForDisplayed()
    await browser.$('footer a[href="/imprint"]').waitForDisplayed()
    expect(await browser.$('[role="dialog"], .privacy-footer button, [data-clarity-mask]').isExisting()).toBe(false)
    expect(await browser.$('meta[name="referrer"]').getAttribute('content')).toBe('no-referrer')
    expect(await browser.execute(() => ({
        sdk: 'clarity' in window || 'appInsights' in window,
        scripts: [...document.scripts].filter(s => s.src && new URL(s.src).origin !== location.origin).map(s => s.src),
        requests: performance.getEntriesByType('resource').map(e => e.name).filter(url => /clarity\.|applicationinsights|visualstudio\.com|monitor\.azure/i.test(url)),
    }))).toEqual({ sdk: false, scripts: [], requests: [] })
}

it('shows server metrics disclosure without tracking or consent even after prior opt-in', async () => {
    await browser.url(BASE_URL)
    await noAnalytics()
    expect(await browser.execute(k => localStorage.getItem(k), key)).toBeNull()
    await browser.execute(k => localStorage.setItem(k, 'accepted'), key)
    await browser.refresh()
    await noAnalytics()
    await browser.$('footer a[href="/privacy"]').click()
    await browser.$('h1=Privacy').waitForDisplayed()
    expect(await browser.execute(() => document.referrer)).toBe('')
    expect(await browser.$('main').getText()).toContain('Application Insights')
    expect(await browser.$('a=Microsoft Privacy Statement').getAttribute('href')).toBe('https://privacy.microsoft.com/privacystatement')
    await noAnalytics()
})

it('keeps private list edits and offline privacy navigation free of tracking', async () => {
    const id = await seed('Private list name')
    await join(browser, id)
    await add(browser, 'Private item content')
    await settled(browser)
    expect(Object.values((await state(id)).items)).toEqual([expect.objectContaining({ title: 'Private item content', created_by: 'Alex' })])
    await noAnalytics()
    await browser.$('footer').$('a=Privacy').click()
    await browser.$('h1=Privacy').waitForDisplayed()
    await noAnalytics()
    await browser.url(`${BASE_URL}/list/${id}`)
    await browser.$('[data-testid="list-title"]').waitForDisplayed()
    await settled(browser)
    await browser.waitUntil(async () => browser.execute(() => !!navigator.serviceWorker.controller))
    await cdp(browser, 'Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
    await browser.$('footer').$('a=Privacy').click()
    await browser.$('h1=Privacy').waitForDisplayed()
    await browser.refresh()
    await browser.$('h1=Privacy').waitForDisplayed()
    expect(await browser.$('main').getText()).toContain('Application Insights')
    await noAnalytics()
    await browser.$('footer a[href="/imprint"]').click()
    await browser.$('h1=Legal notice').waitForDisplayed()
    await browser.refresh()
    await browser.$('h1=Legal notice').waitForDisplayed()
    expect(await browser.$('#usage').getText()).toContain('at least seven days')
    expect(await browser.execute(() => document.referrer)).toBe('')
    expect(await browser.$('main').getText()).not.toContain('Private item content')
    expect(await state(id)).toMatchObject({ name: 'Private list name' })
})

it('opens the imprint from creation and reloads usage and controller details offline', async () => {
    await browser.url(BASE_URL + '/list/new')
    await noAnalytics()
    await browser.$('footer a[href="/imprint"]').click()
    await browser.$('h1=Legal notice').waitForDisplayed()
    expect(await browser.execute(() => document.referrer)).toBe('')
    expect(await browser.$('main').getText()).toContain('sensitive')
    await browser.waitUntil(async () => browser.execute(() => !!navigator.serviceWorker.controller))
    await cdp(browser, 'Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
    await browser.refresh()
    await browser.$('h1=Legal notice').waitForDisplayed()
    const env = loadEnv('production', process.cwd())
    const email = env.VITE_IMPRINT_EMAIL?.trim()
    const lines = env.VITE_IMPRINT_ADDRESS?.split(/[|\n]/).map(line => line.trim()).filter(Boolean) ?? []
    const expected = {
        addresses: lines.length || email ? [[...lines, email].filter(Boolean).join('\n')] : [],
        links: email ? [`mailto:${email}`] : [],
    }
    const contact = () => browser.execute(() => ({
        addresses: Array.from(document.querySelectorAll('address'), node => node.innerText),
        links: Array.from(document.querySelectorAll('a[href^="mailto:"]'), node => node.getAttribute('href')),
    }))
    expect(await contact()).toEqual(expected)
    await browser.$('footer a[href="/privacy"]').click()
    await browser.$('h1=Privacy').waitForDisplayed()
    expect(await contact()).toEqual(expected)
    const policy = await browser.$('main').getText()
    for (const term of ['Azure', 'MCP', 'GDPR', 'erasure', 'management link']) expect(policy).toContain(term)
    await noAnalytics()
})
