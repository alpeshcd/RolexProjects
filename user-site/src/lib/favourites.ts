// Casino games the player has starred, kept on this device
const KEY = 'favourite-games'

export function readFavourites(): string[] {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
        return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []
    } catch {
        return []
    }
}

export function toggleFavourite(id: string): string[] {
    const current = readFavourites()
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    try {
        localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
        // Storage blocked: the star lasts until the page is closed
    }
    return next
}
