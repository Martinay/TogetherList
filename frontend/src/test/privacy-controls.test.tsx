import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import PrivacyControls from '../features/privacy/privacy-controls'
import PrivacyPage from '../features/privacy/privacy-page'

it('links to server metrics disclosure without browser analytics controls', () => {
    render(<><PrivacyControls /><PrivacyPage /></>)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('referrerpolicy', 'no-referrer')
    expect(screen.getByText(/Application Insights/)).toHaveTextContent('aggregate')
})
