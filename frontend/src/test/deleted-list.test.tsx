import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ListPage from '../features/view-list/ListPage'

it('checks an online link before revealing a cached identity picker and purges a deleted snapshot', async () => {
    const key = 'togetherlist:offline:v1:old'
    localStorage.setItem(key, JSON.stringify({ base: { name: 'Old', participants: ['Alice'], items: {} }, queue: [] }))
    const result = Promise.withResolvers<Response>()
    vi.stubGlobal('fetch', vi.fn(() => result.promise))
    try {
        render(<MemoryRouter initialEntries={['/list/old']}><Routes>
            <Route path="/list/:id" element={<ListPage />} />
        </Routes></MemoryRouter>)
        expect(screen.queryByText('Alice')).toBeNull()
        result.resolve(new Response(null, { status: 410 }))
        expect(await screen.findByTestId('deleted')).toHaveTextContent('This list was deleted.')
        expect(localStorage.getItem(key)).toBeNull()
    } finally { vi.unstubAllGlobals(); localStorage.clear() }
})
