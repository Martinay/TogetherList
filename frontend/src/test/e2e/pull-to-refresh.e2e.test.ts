import { beforeEach, afterEach, it, expect } from 'vitest'
import type { Browser } from 'webdriverio'
import { closeBrowser, createBrowser, cdp } from './browser-helper'
import { seed, join, request, add, settled, state } from './fixtures'
let browser: Browser
beforeEach(async () => { browser = await createBrowser(); await browser.setWindowSize(390, 844) })
afterEach(async () => { if (browser) await closeBrowser(browser) })
async function gesture(distance: number, selector = '[data-testid="list-title"]') {
    const element = await browser.$(selector)
    const pos = await element.getLocation()
    const x = Math.round(pos.x + 10), y = Math.round(pos.y + 10)
    await cdp(browser, 'Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await cdp(browser, 'Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + distance }] })
    if (distance >= 72 && selector === '[data-testid="list-title"]') {
        await browser.$('div=Release to refresh').waitForDisplayed()
    }
    await cdp(browser, 'Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}
it('refreshes real shared state with a touch gesture without navigating or losing identity', async () => {
    const id = await seed()
    await join(browser, id)
    // Blocking GETs makes the gesture deterministic against the independent 3-second poll.
    await cdp(browser, 'Network.enable')
    await cdp(browser, 'Network.setBlockedURLs', { urls: ['*/api/v1/list/*'] })
    expect((await request(`/list/${id}/name`, 'PUT', { name: 'Updated by Sam', renamedBy: 'Sam' })).status).toBe(200)
    await cdp(browser, 'Network.setBlockedURLs', { urls: [] })
    const url = await browser.getUrl()
    await gesture(110)
    await browser.waitUntil(async () => (await browser.$('[data-testid="list-title"]').getText()) === 'Updated by Sam')
    expect(await browser.getUrl()).toBe(url)
    expect(await browser.$('[data-testid="profile-trigger"]').getAttribute('aria-label')).toContain('Alex')
})
it('ignores short pulls and input gestures and shows failure then recovers on another pull', async () => {
    const id = await seed()
    await join(browser, id)
    await gesture(25)
    expect(await browser.$('div=Release to refresh').isExisting()).toBe(false)
    await gesture(110, 'input[placeholder="What needs to be done?"]')
    expect(await browser.$('div=Release to refresh').isExisting()).toBe(false)
    await cdp(browser, 'Network.enable')
    await cdp(browser, 'Network.setBlockedURLs', { urls: ['*/api/v1/list/*'] })
    await gesture(110)
    await browser.$('[data-state="unavailable"]').waitForDisplayed()
    await browser.$('[data-state="unavailable"]').click()
    await browser.$('[role="status"]=Failed to load list').waitForDisplayed()
    await browser.keys('Escape')
    await cdp(browser, 'Network.setBlockedURLs', { urls: [] })
    await gesture(110)
    await browser.$('[data-state="synced"]').waitForDisplayed()
    await browser.waitUntil(async () => !(await browser.$('[role="status"]=Failed to load list').isExisting()))
    expect(await browser.$('[data-testid="list-title"]').getText()).toBe('Shared groceries')
})


it('regroups checked items only on a successful pull and persists the refreshed shared state', async () => {
    const id = await seed()
    await join(browser, id)
    await add(browser, 'Milk')
    await browser.$('button[aria-label="Mark complete"]').click()
    await settled(browser)
    expect(await browser.$('h2').isExisting()).toBe(false)
    // Ordinary polling must preserve delayed grouping.
    await browser.pause(3200)
    expect(await browser.$('h2').isExisting()).toBe(false)
    // A cached fallback resolves successfully; remove it to exercise rejection.
    await browser.execute((listId: string) => localStorage.removeItem('togetherlist:offline:v1:' + listId), id)
    await cdp(browser, 'Network.setBlockedURLs', { urls: ['*/api/v1/list/*'] })
    await gesture(110)
    await browser.$('[role="status"]=Failed to load list').waitForDisplayed()
    expect(await browser.$('h2').isExisting()).toBe(false)
    await cdp(browser, 'Network.setBlockedURLs', { urls: [] })
    const url = await browser.getUrl()
    await gesture(110)
    await browser.$('h2').waitForDisplayed()
    expect(await browser.$('h2').getText()).toContain('(1)')
    expect(await browser.getUrl()).toBe(url)
    expect(await browser.$('[data-testid="profile-trigger"]').getAttribute('aria-label')).toContain('Alex')
    expect(Object.values((await state(id)).items)[0]).toMatchObject({ title: 'Milk', completed: true })
    await browser.refresh()
    await browser.$('h2').waitForDisplayed()
    await browser.$('h2 button').click()
    await browser.$('span=Milk').waitForDisplayed()
    expect(await browser.$('span=Milk').isDisplayed()).toBe(true)
})

it('regroups a durable offline check on pull without losing the queued edit', async () => {
    const id = await seed()
    await join(browser, id)
    await add(browser, 'Offline milk')
    await settled(browser)
    await cdp(browser, 'Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
    await browser.$('button[aria-label="Mark complete"]').click()
    await browser.$('[data-testid="sync-status"]').click()
    await browser.waitUntil(async () => (await browser.$('body').getText()).includes('Pending edits: 1'))
    await browser.keys('Escape')
    expect(await browser.$('h2').isExisting()).toBe(false)
    await gesture(110)
    await browser.$('h2').waitForDisplayed()
    await browser.$('[data-testid="sync-status"]').click()
    expect(await browser.$('body').getText()).toContain('Pending edits: 1')
    expect(Object.values((await state(id)).items)[0]!.completed).toBe(false)
    await cdp(browser, 'Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
    await settled(browser)
    expect(Object.values((await state(id)).items)[0]!.completed).toBe(true)
})

it('loads completed pages only on disclosure, retries independently and remembers global history order', async () => {
    const id = await seed()
    for (let i = 0; i < 21; i++) {
        const title = 'Done ' + String(i).padStart(2, '0')
        const { itemId } = await (await request(`/list/${id}/items`, 'POST', { title, createdBy: 'Sam' })).json()
        expect((await request(`/list/${id}/items/${itemId}/completed`, 'PUT', { isCompleted: true, completedBy: 'Sam' })).ok).toBe(true)
    }
    await join(browser, id)
    expect(await (await request(`/list/${id}?view=active`)).json()).toMatchObject({ completed_count: 21, items: {} })
    expect(Object.keys((await (await request(`/list/${id}?view=active`)).json()).items)).toHaveLength(0)
    await browser.$('div=All caught up').waitForDisplayed()
    const disclosure = 'h2 button'
    expect(await browser.$(disclosure).getAttribute('aria-expanded')).toBe('false')
    expect(await browser.execute(() => performance.getEntriesByType('resource').filter(r => r.name.includes('view=completed')).length)).toBe(0)
    await cdp(browser, 'Network.enable')
    await cdp(browser, 'Network.emulateNetworkConditions', { offline: false, latency: 1500, downloadThroughput: -1, uploadThroughput: -1 })
    await browser.$(disclosure).click()
    await browser.$('p=Loading completed items…').waitForDisplayed()
    expect(await browser.$('input[placeholder="What needs to be done?"]').isEnabled()).toBe(true)
    await browser.$(disclosure).click()
    await cdp(browser, 'Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
    await cdp(browser, 'Network.setBlockedURLs', { urls: ['*view=completed*'] })
    await browser.$(disclosure).click()
    await browser.$('button=Retry').waitForDisplayed()
    await add(browser, 'Still active')
    await settled(browser)
    await cdp(browser, 'Network.setBlockedURLs', { urls: [] })
    await browser.$('button=Retry').click()
    await browser.$('span=Done 20').waitForDisplayed()
    expect(await browser.$('span=Done 00').isExisting()).toBe(false)
    await cdp(browser, 'Network.setBlockedURLs', { urls: ['*view=completed*'] })
    await browser.$('button=Load more').click()
    await browser.$('button=Retry').waitForDisplayed()
    expect(await browser.$('span=Done 20').isDisplayed()).toBe(true)
    await cdp(browser, 'Network.setBlockedURLs', { urls: [] })
    await browser.$('button=Retry').click()
    await browser.$('span=Done 00').waitForDisplayed()
    await browser.$('#completed-sort').selectByVisibleText('A–Z')
    await browser.waitUntil(async () => !(await browser.$('span=Done 20').isExisting()))
    await browser.$('span=Done 00').waitForDisplayed()
    expect(await browser.$('#active-sort').getValue()).toBe('created_desc')
    await browser.refresh()
    await browser.$(disclosure).waitForDisplayed()
    expect(await browser.$(disclosure).getAttribute('aria-expanded')).toBe('false')
    await browser.$(disclosure).click()
    expect(await browser.$('#completed-sort').getValue()).toBe('title_asc')
    await browser.$('span=Done 00').waitForDisplayed()
})

it('sorts shared history six ways per list and reopens downloaded items offline', async () => {
    const id = await seed()
    const other = await seed('Other')
    for (const list of [id, other]) {
        const ids = []
        for (const title of ['Zebra', 'Apple']) {
            const response = await request(`/list/${list}/items`, 'POST', { title, createdBy: 'Sam' })
            ids.push((await response.json()).itemId)
        }
        for (const item of ids.reverse()) {
            expect((await request(`/list/${list}/items/${item}/completed`, 'PUT',
                { isCompleted: true, completedBy: 'Sam' })).status).toBe(200)
        }
    }
    await join(browser, id)
    await browser.$('h2 button').click()
    const sort = '#completed-sort'
    const titles = () => browser.execute(() => Array.from(
        document.querySelectorAll('#completed-items span.line-through'), el => el.textContent))
    for (const [mode, first] of [
        ['completed_desc', 'Zebra'], ['completed_asc', 'Apple'],
        ['created_asc', 'Zebra'], ['created_desc', 'Apple'],
        ['title_desc', 'Zebra'], ['title_asc', 'Apple'],
    ] as const) {
        await browser.$(sort).selectByAttribute('value', mode)
        await browser.waitUntil(async () => (await titles())[0] === first)
        expect(await titles()).toEqual(first === 'Apple' ? ['Apple', 'Zebra'] : ['Zebra', 'Apple'])
    }
    const original = await browser.getUrl()
    await join(browser, other, 'Sam')
    expect(await browser.$('h2 button').getAttribute('aria-expanded')).toBe('false')
    await browser.$('h2 button').click()
    expect(await browser.$(sort).getValue()).toBe('completed_desc')
    await browser.url(original)
    await browser.$('h2 button').waitForDisplayed()
    await cdp(browser, 'Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
    await browser.$('h2 button').click()
    expect(await browser.$(sort).getValue()).toBe('title_asc')
    expect(await titles()).toEqual(['Apple', 'Zebra'])
    await browser.$('button[aria-label="Mark incomplete"]').click()
    await browser.$('#active-sort').waitForDisplayed()
    expect(await titles()).toEqual(['Zebra'])
    await cdp(browser, 'Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
    await settled(browser)
    expect(Object.values((await state(id)).items).find(item => item.title === 'Apple')?.completed).toBe(false)
})
