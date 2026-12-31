import { expect, it } from 'vitest'
import { webkit } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { connect, type AddressInfo } from 'node:net'
import { createServer } from 'node:tls'
import { BASE_URL } from './browser-helper'
import { state } from './fixtures'

it('creates a solo list in WebKit and verifies ownership after reload and private link transfer', { timeout: 150_000 }, async () => {
    // WebKit requires TLS for the Secure management cookie. Forward HTTP unchanged to Go.
    const pem = execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes',
        '-subj', '/CN=localhost', '-keyout', '-', '-out', '-'], { stdio: ['ignore', 'pipe', 'pipe'] })
    const tls = createServer({ key: pem, cert: pem }, socket => {
        const upstream = connect(Number(new URL(BASE_URL).port), '127.0.0.1')
        socket.on('error', () => upstream.destroy())
        upstream.on('error', () => socket.destroy())
        socket.on('close', () => upstream.destroy())
        socket.pipe(upstream).pipe(socket)
    })
    const browser = await webkit.launch()
    try {
        tls.listen(0, '127.0.0.1')
        await once(tls, 'listening')
        const origin = 'https://127.0.0.1:' + (tls.address() as AddressInfo).port
        const options = { ignoreHTTPSErrors: true, isMobile: true, viewport: { width: 390, height: 844 } }
        const page = await browser.newPage(options)
        page.setDefaultTimeout(60_000)
        await page.goto(origin + '/list/new', { waitUntil: 'domcontentloaded' })
        await page.locator('#creator-name-input').fill('Solo trip')
        await page.getByText('Continue', { exact: true }).click()
        await page.getByPlaceholder('Enter your name').fill('Alex')
        await page.getByText('Continue', { exact: true }).click()
        await page.locator('#participant-name-input').waitFor()
        const creation = page.waitForResponse('**/api/v1/list/create')
        await page.locator('#create-list-button').click()
        const response = await creation
        expect(await response.request().allHeaders()).toMatchObject({ origin, referer: origin + '/' })
        expect(response.status()).toBe(201)
        const { listId } = await response.json()
        expect(await state(listId)).toMatchObject({ name: 'Solo trip', participants: ['Alex'] })
        await page.getByTestId('list-title').waitFor()
        const status = page.waitForResponse('**/management/status')
        await page.reload({ waitUntil: 'domcontentloaded' })
        const owner = await status
        expect(await owner.request().allHeaders()).toMatchObject({ origin, referer: origin + '/' })
        expect(await owner.json()).toEqual({ owner: true })
        const link = page.waitForResponse('**/management/link')
        await page.getByRole('button', { name: 'List actions' }).click()
        await page.getByRole('button', { name: 'Copy private management link' }).click()
        const { token } = await (await link).json()
        await page.close()

        // A fresh context has neither the creator's cookie nor their local storage.
        const holder = await browser.newPage(options)
        const exchange = holder.waitForResponse('**/management/exchange')
        const url = origin + '/list/' + listId
        await holder.goto(url + '#manage=' + token, { waitUntil: 'domcontentloaded' })
        const transfer = await exchange
        expect(transfer.status()).toBe(204)
        expect(await transfer.request().allHeaders()).toMatchObject({ origin, referer: origin + '/' })
        expect(holder.url()).toBe(url)
        await holder.getByRole('button', { name: 'Alex', exact: true }).click()
        await holder.getByRole('button', { name: 'List actions' }).waitFor()
        const transferred = holder.waitForResponse('**/management/status')
        await holder.reload({ waitUntil: 'domcontentloaded' })
        expect(await (await transferred).json()).toEqual({ owner: true })
    } finally {
        tls.close()
        await browser.close()
    }
})
