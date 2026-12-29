// The tile a player opened last comes first in the section it was opened from.
// Kept on this device, one list per section.
const KEY = 'recent-tiles'
const MAX = 24

function readAll(): Record<string, string[]> {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
        return saved && typeof saved === 'object' && !Array.isArray(saved) ? (saved as Record<string, string[]>) : {}
    } catch {
        return {}
    }
}

export function rememberTile(section: string, id: string) {
    const all = readAll()
    const before = Array.isArray(all[section]) ? all[section] : []
    all[section] = [id, ...before.filter((x) => x !== id)].slice(0, MAX)
    try {
        localStorage.setItem(KEY, JSON.stringify(all))
    } catch {
        // Storage blocked: the tiles just keep their usual order
    }
}

const recentIds = (section: string): string[] => {
    const saved = readAll()[section]
    return Array.isArray(saved) ? saved : []
}

// The casino games an account has opened, for the lobby's Recent tab
const playedBy = (accountId: number) => `played-${accountId}`
export const rememberPlayed = (accountId: number, tableId: string) => rememberTile(playedBy(accountId), tableId)
export const playedIds = (accountId: number) => recentIds(playedBy(accountId))

export function recentFirst<T>(section: string, items: T[], idOf: (item: T) => string): T[] {
    const saved = recentIds(section)
    if (!saved.length) return items
    const rank = (item: T) => {
        const i = saved.indexOf(idOf(item))
        return i < 0 ? saved.length : i
    }
    return [...items].sort((a, b) => rank(a) - rank(b))
}
