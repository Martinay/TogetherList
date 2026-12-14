import { readFileSync, readdirSync } from 'node:fs'
import { resolve, relative } from 'node:path'
import ts from 'typescript'
import { LANGUAGES } from '../src/i18n/languages'

const root = resolve(import.meta.dir, '..')
const catalogRoot = resolve(process.argv[2] ?? resolve(root, 'public/locales'))
const issues: string[] = []
function readCatalog(locale: string) {
    const entries = new Map<string, string>()
    function flatten(value: unknown, key: string) {
        if (value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length) {
            for (const [part, child] of Object.entries(value)) {
                if (part.includes('.')) issues.push(`${locale}: unexpected dot in key ${part}`)
                flatten(child, key ? `${key}.${part}` : part)
            }
        } else if (key) {
            if (typeof value !== 'string' || !value.trim()) {
                issues.push(`${locale}: ${key} must be a nonempty string`)
            }
            entries.set(key, typeof value === 'string' ? value : '')
        } else issues.push(`${locale}: catalog must be a nonempty object`)
    }
    flatten(JSON.parse(readFileSync(resolve(catalogRoot, locale, 'translation.json'), 'utf8')), '')
    return entries
}

const config = ts.readConfigFile(resolve(root, 'tsconfig.json'), ts.sys.readFile)
const project = ts.parseJsonConfigFileContent(config.config, ts.sys, root)
const program = ts.createProgram(project.fileNames, project.options)
const types = program.getTypeChecker()

function literalKeys(expression: ts.Expression): string[] {
    if (ts.isStringLiteralLike(expression)) return [expression.text]
    if (ts.isConditionalExpression(expression)) {
        const yes = literalKeys(expression.whenTrue)
        const no = literalKeys(expression.whenFalse)
        return yes.length && no.length ? [...yes, ...no] : []
    }
    if (ts.isTemplateExpression(expression)) {
        let keys = [expression.head.text]
        for (const span of expression.templateSpans) {
            keys = keys.flatMap(prefix => literalKeys(span.expression).map(key => prefix + key + span.literal.text))
        }
        return keys
    }
    const type = types.getTypeAtLocation(expression)
    const members = type.isUnion() ? type.types : [type]
    return members.every(member => member.isStringLiteral()) ? members.map(member => member.value) : []
}

const directories = readdirSync(catalogRoot, { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort()
const supported = LANGUAGES.map(({ code }) => code).sort()
if (JSON.stringify(supported) !== JSON.stringify(directories)) issues.push('Locale directories must match the supported language registry')

const catalogs = new Map(directories.map(locale => [locale, readCatalog(locale)]))
const orderedLocales = ['en', ...directories.filter(locale => locale !== 'en')]
const messages = new Set([...catalogs.values()].flatMap(catalog => [...catalog.keys()]))
const sharedEnglish = new Map([
    ['landing.title', 'TogetherList'],
    ['list.completed.count', '({{count}})'],
    ['list.greeting.suffix', '!'],
    ['list.sort.options.aToZ', 'A–Z'],
    ['list.sort.options.zToA', 'Z–A'],
])
const sharedLocaleTerms = new Set(['fr:compact.roster:Participants', 'nl:privacy.title:Privacy'])
const placeholders = (value: string) => [...new Set(
    [...value.matchAll(/{{\s*(-?\s*[\w.]+)(?:\s*,[^}]+)?\s*}}/g)].map(match => match[1]!.replace(/\s/g, ''))
)].sort().join(', ')
const pluralKey = /^(.*?)(_ordinal)?_(zero|one|two|few|many|other)$/
const familyOf = (key: string) => key.replace(pluralKey, '$1$2')
const families = new Set([...messages].filter(key => pluralKey.test(key)).map(familyOf))
const usage = new Set<string>()

function validateCatalogs() {
    const required = new Set([...messages, ...usage].filter(key => !pluralKey.test(key)))
    for (const key of usage) {
        if (pluralKey.test(key)) families.add(familyOf(key))
    }
    const reference = (key: string) => orderedLocales.map(lang => catalogs.get(lang)?.get(key)).find(value => value?.trim())
    const withoutCount = (tokens: string) => tokens.split(', ').filter(token => token !== 'count').join(', ')
    for (const locale of directories) {
        const catalog = catalogs.get(locale)!
        const expected = new Set(required)
        for (const family of families) {
            const ordinal = family.endsWith('_ordinal')
            const options = new Intl.PluralRules(locale, { type: ordinal ? 'ordinal' : 'cardinal' }).resolvedOptions()
            for (const category of options.pluralCategories) expected.add(`${family}_${category}`)
            const zero = `${family}_zero`
            if (!ordinal && catalog.has(zero)) expected.add(zero)
        }
        for (const key of catalog.keys()) {
            if (!expected.has(key)) issues.push(`${locale}: unexpected plural variant ${key}`)
        }
        for (const key of expected) {
            const value = catalog.get(key)
            if (value === undefined) {
                issues.push(`${locale}: missing ${key}`)
                continue
            }
            if (!value.trim()) continue
            const family = familyOf(key)
            // Plural forms may omit {{count}} (for example Arabic dual or a dedicated zero).
            const contract = family === key ? reference(key) : reference(`${family}_other`)
            const expectedTokens = placeholders(contract ?? value)
            const actualTokens = placeholders(value)
            const matches = family === key || key.endsWith('_other')
                ? actualTokens === expectedTokens
                : withoutCount(actualTokens) === withoutCount(expectedTokens)
            if (!matches) issues.push(`${locale}: placeholder mismatch in ${key} (expected ${expectedTokens})`)
            const english = catalogs.get('en')?.get(key)
            if (locale !== 'en' && english && value.trim() === english.trim() &&
                sharedEnglish.get(key) !== value.trim() && !sharedLocaleTerms.has(`${locale}:${key}:${value.trim()}`)) {
                issues.push(`${locale}: English copy in ${key}`)
            }
        }
    }
}

const attributes = new Set([
    'aria-label', 'aria-description', 'aria-placeholder', 'aria-roledescription', 'aria-valuetext',
    'alt', 'title', 'placeholder',
])
const hasWords = (text: string) => /\p{L}/u.test(text) && text.trim() !== 'TogetherList'

for (const file of program.getSourceFiles()) {
    const path = relative(root, file.fileName).replaceAll('\\', '/')
    if (!path.startsWith('src/') || path.startsWith('src/test/') || file.isDeclarationFile) continue
    const report = (node: ts.Node, message: string) =>
        issues.push(`${path}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}: ${message}`)
    function checkText(node: ts.Node) {
        if (ts.isStringLiteralLike(node) || ts.isJsxText(node) || ts.isTemplateLiteralToken(node)) {
            if (hasWords(node.text)) report(node, `hardcoded UI copy ${JSON.stringify(node.text.trim())}`)
        } else if (ts.isTemplateExpression(node)) {
            for (const part of [node.head, ...node.templateSpans.map(span => span.literal)]) checkText(part)
        } else if (ts.isConditionalExpression(node)) {
            checkText(node.whenTrue)
            checkText(node.whenFalse)
        } else if (ts.isBinaryExpression(node)) {
            if (node.operatorToken.kind === ts.SyntaxKind.PlusToken) checkText(node.left)
            if ([ts.SyntaxKind.PlusToken, ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(node.operatorToken.kind)) checkText(node.right)
        } else if (ts.isParenthesizedExpression(node)) checkText(node.expression)
        else if (ts.isIdentifier(node)) {
            for (const value of literalKeys(node).filter(hasWords)) {
                report(node, `hardcoded UI copy ${JSON.stringify(value)}`)
            }
        }
    }
    function visit(node: ts.Node) {
        if (ts.isCallExpression(node) && ['t', 'i18n.t'].includes(node.expression.getText()) && node.arguments[0]) {
            const keys = literalKeys(node.arguments[0])
            if (!keys.length) report(node, 'translation key must resolve to a finite set of strings')
            for (const key of new Set(keys)) {
                if (!messages.has(key) && !families.has(key) && !families.has(`${key}_ordinal`)) {
                    report(node, `uncatalogued key ${key}`)
                    usage.add(key)
                }
            }
            const options = node.arguments[1]
            if (options && (ts.isStringLiteralLike(options) || (ts.isObjectLiteralExpression(options) &&
                options.properties.some(prop => /^defaultValue(?:_|$)/.test(prop.name?.getText().replace(/['"]/g, '') ?? ''))))) {
                report(node, 'use the catalog for translation defaults')
            }
        }
        if (ts.isCallExpression(node) && /^(?:window\.)?(?:alert|confirm|prompt)$/.test(node.expression.getText())) {
            for (const argument of node.arguments) checkText(argument)
        }
        if (ts.isJsxText(node)) checkText(node)
        if (ts.isJsxExpression(node) && node.expression && !ts.isJsxAttribute(node.parent)) checkText(node.expression)
        if (ts.isJsxAttribute(node) && attributes.has(node.name.getText()) && node.initializer) {
            if (ts.isJsxExpression(node.initializer)) {
                if (node.initializer.expression) checkText(node.initializer.expression)
            } else checkText(node.initializer)
        }
        ts.forEachChild(node, visit)
    }
    visit(file)
}
validateCatalogs()
if (issues.length) {
    for (const issue of issues) console.error(issue)
    console.error(`${issues.length} localization violations`)
    process.exitCode = 1
} else console.log(`Localization checks passed for ${directories.length} locales and ${messages.size} catalog variants`)
