import { render, screen } from '@testing-library/react'
import ImprintPage from '../features/privacy/imprint-page'
import { afterEach, expect, it, vi } from 'vitest'
import PrivacyControls from '../features/privacy/privacy-controls'
import PrivacyPage from '../features/privacy/privacy-page'

it('links to server metrics disclosure without browser analytics controls', () => {
    render(<><PrivacyControls /><PrivacyPage /></>)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('referrerpolicy', 'no-referrer')
    expect(screen.getByText(/Application Insights/)).toHaveTextContent('aggregate')
})

afterEach(() => vi.unstubAllEnvs())

it('supports email-only builds without placeholder address lines', () => {
    vi.stubEnv('VITE_IMPRINT_EMAIL', 'info@example.org')
    vi.stubEnv('VITE_IMPRINT_ADDRESS', '  ')
    render(<ImprintPage />)
    expect(screen.getByRole('link', { name: 'info@example.org' })).toHaveAttribute('href', 'mailto:info@example.org')
    expect(document.querySelector('address')?.textContent).toBe('info@example.org')
})

it('renders public address lines as plain text in both notices', () => {
    vi.stubEnv('VITE_IMPRINT_EMAIL', '')
    vi.stubEnv('VITE_IMPRINT_ADDRESS', 'Example Name|Test Street 1|12345 Town|<Country>')
    render(<><ImprintPage /><PrivacyPage /></>)
    expect(screen.getAllByText(/Example Name Test Street 1 12345 Town <Country>/)).toHaveLength(2)
    expect(document.querySelector('a[href^="mailto:"]')).toBeNull()
    expect(document.querySelector('country')).toBeNull()
})

it.each([undefined, '', '  '])('omits empty contact details for email %s', email => {
    vi.stubEnv('VITE_IMPRINT_EMAIL', email)
    vi.stubEnv('VITE_IMPRINT_ADDRESS', '')
    render(<><ImprintPage /><PrivacyPage /></>)
    expect(document.querySelector('a[href^="mailto:"]')).toBeNull()
    expect(document.querySelector('address')).toBeNull()
    expect(screen.queryByText('Provider and data controller')).toBeNull()
})

it('keeps the usage terms in the legal notice with a single footer link', () => {
    render(<><PrivacyControls /><ImprintPage /></>)
    const link = screen.getByRole('link', { name: 'Legal notice & usage guidelines' })
    expect(link).toHaveAttribute('href', '/imprint')
    expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
    expect(document.querySelectorAll('footer a')).toHaveLength(2)
    expect(document.querySelector('#usage')).toHaveTextContent('at least seven days')
    expect(document.querySelector('#usage')).toHaveTextContent('statutory rights')
})
