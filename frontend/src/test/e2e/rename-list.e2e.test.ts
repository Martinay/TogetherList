import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { closeBrowser, createBrowser, BASE_URL, setText, cdp } from './browser-helper'
import { add } from './fixtures'
import type { Browser } from 'webdriverio'

describe('Rename List E2E', () => {
    let browser: Browser

    beforeAll(async () => {
        browser = await createBrowser()
    })

    afterAll(async () => {
        if (browser) {
            await closeBrowser(browser)
        }
    })

    const createListAndJoin = async () => {
        await browser.url(BASE_URL)

        // Click create list
        const createBtn = await browser.$('button=Create New List')
        await createBtn.waitForDisplayed({ timeout: 5000 })
        await createBtn.click()

        // Step 1: Name list
        const listNameInput = await browser.$('input[placeholder="e.g., Weekend Trip"]')
        await listNameInput.waitForDisplayed({ timeout: 5000 })
        await listNameInput.setValue('Test E2E List')
        const continueBtn1 = await browser.$('button=Continue')
        await continueBtn1.click()

        // Step 2: Name creator
        const creatorNameInput = await browser.$('input[placeholder="Enter your name"]')
        await creatorNameInput.waitForDisplayed({ timeout: 5000 })
        await creatorNameInput.setValue('E2E User')
        const continueBtn2 = await browser.$('button=Continue')
        await continueBtn2.click()

        // Step 3: Participants — click create
        const createListBtn = await browser.$('button=Create List')
        await createListBtn.waitForDisplayed({ timeout: 5000 })
        await createListBtn.click()

        // Wait for list page to load with the correct list name
        await browser.waitUntil(
            async () => {
                const h1 = await browser.$('[data-testid="list-title"]')
                if (!await h1.isDisplayed()) return false
                const text = await h1.getText()
                return text === 'Test E2E List'
            },
            { timeout: 10000, timeoutMsg: 'h1 did not show list name "Test E2E List"' }
        )
    }

    async function renameList(newName: string) {
        // Click the edit button
        await browser.$('button[aria-label="List actions"]').click()
        const editBtn = await browser.$('[data-testid="edit-list-name"]')
        await editBtn.waitForDisplayed({ timeout: 5000 })
        await editBtn.click()

        // Edit title in input
        const input = await browser.$('[data-testid="edit-list-input"]')
        await input.waitForDisplayed({ timeout: 5000 })
        await setText(browser, '[data-testid="edit-list-input"]', newName)

        // Save using JS click to prevent overlay interception
        await browser.execute(() => {
            const btn = document.querySelector('[data-testid="save-list-name"]') as HTMLButtonElement | null;
            if (btn) btn.click();
        });

        // Verify the new title is displayed
        const title = await browser.$('[data-testid="list-title"]')
        await title.waitForDisplayed({ timeout: 5000 })
        expect(await title.getText()).toBe(newName)
    }

    it('creates a list and verifies initial title', async () => {
        await createListAndJoin()

        // Check initial title
        const title = await browser.$('[data-testid="list-title"]')
        await title.waitForDisplayed({ timeout: 5000 })
        expect(await title.getText()).toBe('Test E2E List')
    })

    it('allows renaming the list to standard text', async () => {
        // Relies on the previous test having created the list
        await renameList('Renamed E2E List')
    })

    it('allows renaming the list with emojis and special characters', async () => {
        // Relies on the previous test having created the list
        await renameList('Renamed E2E List 😊❤️🛳️')
    })
    it('transfers management privately and deletes for everyone after an offline failure', async () => {
        await createListAndJoin()
        const url = await browser.getUrl()
        const id = url.split('/').pop()!
        const peer = await createBrowser()
        const holder = await createBrowser()
        try {
            await peer.url(url)
            await peer.$('button=E2E User').click()
            await peer.$('[data-testid="edit-list-name"]').waitForDisplayed()
            await cdp(browser, 'Browser.grantPermissions', { origin: BASE_URL, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] })
            await browser.$('button[aria-label="List actions"]').click()
            expect(await browser.$('body').getText()).toContain('Anyone with this link can delete the list.')
            await browser.$('button=Copy private management link').click()
            await browser.$('button=Copied!').waitForDisplayed()
            const link = await browser.execute(() => navigator.clipboard.readText())
            expect(link.startsWith(url + '#manage=')).toBe(true)
            await browser.keys('Escape')
            await cdp(browser, 'Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
            await add(browser, 'Queued before deletion')
            await holder.url(link)
            await holder.$('button=E2E User').click()
            const actions = holder.$('button[aria-label="List actions"]')
            await actions.waitForDisplayed()
            expect(await holder.getUrl()).toBe(url)
            const secret = link.split('#manage=')[1]!
            expect(await holder.execute(async token => {
                const keys = await Promise.all((await caches.keys()).map(async key => (await caches.open(key)).keys()))
                return [JSON.stringify(localStorage), document.cookie, document.documentElement.outerHTML,
                    ...keys.flat().map(request => request.url)].some(value => value.includes(token))
            }, secret)).toBe(false)
            expect((await (await fetch(BASE_URL + '/api/v1/list/' + id)).text()).includes(secret)).toBe(false)
            await holder.refresh()
            await holder.$('.participant-stack').click()
            await holder.execute(() => { Object.defineProperty(navigator, 'share', { value: (data: ShareData) => { document.title = data.url! } }) })
            await holder.$('button[aria-label="Share"]').click()
            expect(await holder.getTitle()).toBe(url)
            await holder.keys('Escape')
            await actions.click()
            await holder.$('button=Delete list').click()
            expect(await holder.$('dialog').getText()).toContain('Test E2E List')
            expect(await holder.execute(() => document.activeElement?.textContent)).toBe('Cancel')
            await holder.keys('Enter')
            await actions.click()
            await holder.$('button=Delete list').click()
            const network = (offline: boolean) => cdp(holder, 'Network.emulateNetworkConditions', { offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
            await network(true)
            await holder.$('button=Delete list').click()
            await holder.$('dialog [role="alert"]').waitForDisplayed()
            expect((await fetch(BASE_URL + '/api/v1/list/' + id)).status).toBe(200)
            await network(false)
            await holder.$('button=Delete list').click()
            await holder.waitUntil(async () => await holder.getUrl() === BASE_URL + '/')
            await peer.$('[data-testid="deleted"]').waitForDisplayed({ timeout: 10000 })
            expect(await peer.execute(key => localStorage.getItem(key), 'togetherlist:offline:v1:' + id)).toBeNull()
            await cdp(browser, 'Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
            await browser.$('[data-testid="deleted"]').waitForDisplayed({ timeout: 10000 })
            expect(await browser.execute(key => localStorage.getItem(key), 'togetherlist:offline:v1:' + id)).toBeNull()
            await holder.execute(() => localStorage.clear())
            await holder.url(url)
            await holder.$('[data-testid="deleted"] a').click()
            await holder.waitUntil(async () => await holder.getUrl() === BASE_URL + '/')
            for (const name of ['get_list', 'rename_list']) {
                const response = await fetch(BASE_URL + '/api/v1/mcp', { method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: { list_id: id, name: 'Again', renamed_by: 'E2E User' } } }) })
                expect((await response.json()).result.isError).toBe(true)
            }
            expect((await fetch(BASE_URL + '/api/v1/list/' + id)).status).toBe(410)
        } finally { await closeBrowser(peer); await closeBrowser(holder) }
    })
})
