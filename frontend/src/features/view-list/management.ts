import { API_V1, protectedRequest } from '../../api/client'

declare global { interface Window { managementReady?: Promise<void> } }

export async function manage(id: string, action: 'status' | 'link' | 'delete') {
    await window.managementReady
    const path = action === 'delete' ? '' : '/' + action
    return fetch(`${API_V1}/list/${encodeURIComponent(id)}/management${path}`, {
        method: action === 'delete' ? 'DELETE' : 'POST',
        ...protectedRequest, signal: AbortSignal.timeout(10000),
    })
}
