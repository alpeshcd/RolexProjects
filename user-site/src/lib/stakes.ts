// The quick buttons on the bet slip: the text a button shows and the amount it
// fills in. A player can change them; they are kept in this browser only.
export interface Stake {
    label: string
    value: number
}

const KEY = 'quick-stakes'
// Eight buttons, as on mastan99.com
export const DEFAULT_STAKES: Stake[] = [100, 200, 500, 1000, 2000, 5000, 10000, 25000].map((value) => ({ label: String(value), value }))

const isStake = (s: Partial<Stake> | null): s is Stake => !!s && typeof s.label === 'string' && s.label !== '' && Number.isInteger(s.value) && s.value! > 0

export function quickStakes(): Stake[] {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
        // Lists saved when there were ten buttons keep their first eight
        if (Array.isArray(saved) && saved.length >= DEFAULT_STAKES.length && saved.every(isStake)) return saved.slice(0, DEFAULT_STAKES.length)
    } catch {
        // Storage is blocked or holds something else: the usual amounts
    }
    return DEFAULT_STAKES
}

// False when the browser keeps no data for this site
export function saveStakes(stakes: Stake[]): boolean {
    try {
        localStorage.setItem(KEY, JSON.stringify(stakes))
        return true
    } catch {
        return false
    }
}
