export interface Item {
    id: string
    title: string
    description?: string
    completed: boolean
    completed_by?: string
    completed_at?: string
    assigned_to?: string[]
    created_by: string
    created_at: string
}

export interface ListState {
    completed_count?: number
    revision?: string
    name: string
    participants: string[]
    items: Record<string, Item>
}
