import type { IconName } from '../components/icons'
import type { ExchangeEvent, Sport } from '../types'

export interface SportNav {
    id: number
    name: string
    icon: IconName
    // Blinks in the menus, as on mastan99.com
    highlight?: boolean
}

export const CRICKET_ID = 4
export const CASINO_ID = 99998
export const SPORTS_BOOK_ID = 99990
export const PREDIX_ID = 99913
export const OTHER_ID = 99999

// The menu on mastan99.com, in its order. A sport the feed doesn't cover opens
// an empty list.
export const SPORTS: SportNav[] = [
    { id: CRICKET_ID, name: 'Cricket', icon: 'cricket' },
    { id: 1, name: 'Football', icon: 'football' },
    { id: 2, name: 'Tennis', icon: 'tennis' },
    { id: 99911, name: 'Fantasy 11', icon: 'fantasy', highlight: true },
    { id: 99912, name: 'Cock Fight', icon: 'cock' },
    { id: CASINO_ID, name: 'Casino', icon: 'other' },
    { id: SPORTS_BOOK_ID, name: 'Sports Book', icon: 'other' },
    { id: PREDIX_ID, name: 'Predix', icon: 'predix', highlight: true },
    { id: 7, name: 'Horse Racing', icon: 'horse' },
    { id: 4339, name: 'Greyhound Racing', icon: 'dog' },
    { id: OTHER_ID, name: 'Other', icon: 'other' },
    { id: 99991, name: 'Binary', icon: 'binary' },
    { id: 99994, name: 'Kabaddi', icon: 'kabaddi' },
    { id: 2378961, name: 'Politics', icon: 'politics' },
    { id: 7522, name: 'Basketball', icon: 'basketball' },
    { id: 7511, name: 'Baseball', icon: 'baseball' },
    { id: 99995, name: 'Table Tennis', icon: 'tabletennis' },
    { id: 99996, name: 'Volleyball', icon: 'volleyball' },
    { id: 99997, name: 'Ice Hockey', icon: 'hockey' },
    { id: 99988, name: 'Rugby', icon: 'rugby' },
    { id: 99987, name: 'Mixed Martial Arts', icon: 'mma' },
    { id: 99986, name: 'Darts', icon: 'darts' },
    { id: 99985, name: 'Futsal', icon: 'football' },
]

// The sidebar's "All Sports" tree
const TREE_IDS = [CRICKET_ID, 1, 2, 7, 4339, 99991, 2378961, 7522, 7511, 99995, 99996, 99997, 99986, 99985]
export const TREE_SPORTS = TREE_IDS.flatMap((id) => SPORTS.filter((s) => s.id === id))

// Sports the feed adds later still get a matching icon by name
const ICONS_BY_NAME: [RegExp, IconName][] = [
    [/cricket/i, 'cricket'],
    [/soccer|football|futsal/i, 'football'],
    [/table tennis/i, 'tabletennis'],
    [/tennis/i, 'tennis'],
    [/basketball/i, 'basketball'],
    [/baseball/i, 'baseball'],
    [/volleyball/i, 'volleyball'],
    [/hockey/i, 'hockey'],
    [/rugby/i, 'rugby'],
    [/boxing|martial|mma/i, 'mma'],
    [/horse/i, 'horse'],
    [/greyhound/i, 'dog'],
    [/darts/i, 'darts'],
    [/kabaddi/i, 'kabaddi'],
    [/politic/i, 'politics'],
]

export function sportIcon(id: number, name = ''): IconName {
    return SPORTS.find((s) => s.id === id)?.icon ?? ICONS_BY_NAME.find(([pattern]) => pattern.test(name))?.[1] ?? 'other'
}

// The fixed menu, plus any sport the feed has matches for that it doesn't name
export function menuSports(feed: Sport[]): SportNav[] {
    const extra = feed.filter((s) => s.event_count > 0 && !SPORTS.some((n) => n.id === s.id))
    return [...SPORTS, ...extra.map((s) => ({ id: s.id, name: s.name, icon: sportIcon(s.id, s.name) }))]
}

export const sportPath = (id: number) => `/sport/${id}`
export const competitionPath = (id: number, name: string) => `${sportPath(id)}?competition=${encodeURIComponent(name)}`

// Simulated-reality and T10 e-sports matches
export const isVirtual = (e: ExchangeEvent) => /SRL|T10/.test(`${e.name} ${e.competition}`)

// The cricket tournament with the most matches listed
export function featuredCompetition(events: ExchangeEvent[]): string | null {
    const counts = new Map<string, number>()
    for (const e of events) {
        if (e.competition === 'Others' || isVirtual(e)) continue
        counts.set(e.competition, (counts.get(e.competition) ?? 0) + 1)
    }
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null
}
