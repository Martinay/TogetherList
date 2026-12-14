import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { expect, it } from 'vitest'

const frontend = resolve(import.meta.dirname, '../..')
const catalogs = join(frontend, 'public/locales')
const locales = readdirSync(catalogs).sort()

function checkWithCatalogs(update: (locale: string, catalog: Record<string, unknown>) => void) {
    const fixture = mkdtempSync(join(frontend, 'node_modules/.localization-'))
    try {
        cpSync(catalogs, fixture, { recursive: true })
        for (const locale of locales) {
            const path = join(fixture, locale, 'translation.json')
            const catalog = JSON.parse(readFileSync(path, 'utf8'))
            update(locale, catalog)
            writeFileSync(path, JSON.stringify(catalog))
        }
        return spawnSync('bun', ['scripts/check-localization.ts', fixture], { cwd: frontend, encoding: 'utf8', timeout: 15_000 })
    } finally {
        rmSync(fixture, { recursive: true, force: true })
    }
}

it.each([
    ['de', 'onlyGerman', 'Nur auf Deutsch'],
    ['ja', 'onlyJapanese', '日本語のみ'],
])('reports every missing locale when a key originates in %s', (origin, key, message) => {
    const result = checkWithCatalogs((locale, catalog) => {
        if (locale === origin) catalog[key] = message
    })
    expect(result.status).toBe(1)
    const missing = result.stderr.split('\n').filter(line => line.endsWith(`missing ${key}`)).sort()
    expect(missing).toEqual(locales.filter(locale => locale !== origin).map(locale => `${locale}: missing ${key}`))
}, 20_000)

it('requires each locale’s cardinal and ordinal categories and permits a locale-only cardinal zero', () => {
    const result = checkWithCatalogs((locale, catalog) => {
        if (locale === 'de') {
            catalog.draftItems_zero = 'Keine Einträge'
            catalog.draftItems_other = '{{count}} Einträge'
            catalog.draftPlace_ordinal_other = 'Platz {{count}}'
        }
    })
    expect(result.status).toBe(1)
    const missing = result.stderr.split('\n').filter(line => line.includes('missing draft'))
    expect(missing.filter(line => line.startsWith('ja:'))).toEqual([
        'ja: missing draftItems_other', 'ja: missing draftPlace_ordinal_other',
    ])
    expect(missing).toContain('de: missing draftItems_one')
    expect(missing).toContain('ar: missing draftItems_zero')
    expect(missing).toContain('ar: missing draftItems_two')
    expect(missing).toContain('cs: missing draftItems_few')
    expect(missing).toContain('en: missing draftPlace_ordinal_two')
    expect(missing).not.toContain('en: missing draftItems_zero')
    expect(result.stderr).not.toContain('unexpected plural variant')
}, 20_000)

it('rejects whitespace-only translations and changed interpolation variables', () => {
    const result = checkWithCatalogs((locale, catalog) => {
        if (locale !== 'es') return
        const compact = catalog.compact as Record<string, string>
        compact.close = '   '
        compact.participantAdded = 'Se añadió a {{person}}.'
    })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('es: compact.close must be a nonempty string')
    expect(result.stderr).toContain('es: placeholder mismatch in compact.participantAdded (expected name)')
}, 20_000)
