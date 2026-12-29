import type { IconName } from '../components/icons'
import type { CasinoTable, ExchangeEvent } from '../types'

export interface SportNav {
    id: number
    name: string
    icon: IconName
    // Shown on a blinking red background, as on mastan99.com
    highlight?: boolean
}

// The sports every menu shows, in mastan99.com's order. Ids the feed doesn't
// cover open an empty list instead of breaking.
export const SPORTS: SportNav[] = [
    { id: 4, name: 'Cricket', icon: 'cricket' },
    { id: 1, name: 'Football', icon: 'football' },
    { id: 2, name: 'Tennis', icon: 'tennis' },
    { id: 99911, name: 'Fantasy 11', icon: 'fantasy', highlight: true },
    { id: 99912, name: 'Cock Fight', icon: 'cock' },
    { id: 99913, name: 'Predix', icon: 'predix', highlight: true },
    { id: 7, name: 'Horse Racing', icon: 'horse' },
    { id: 4339, name: 'Greyhound Racing', icon: 'dog' },
    { id: 99999, name: 'Other', icon: 'other' },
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

export const SPORTS_BOOK_ID = 99990
export const CASINO_ID = 99998
export const PREDIX_ID = 99913
export const BINARY_ID = 99991
export const POLITICS_ID = 2378961
export const CRICKET_ID = 4
const TENNIS_ID = 2
export const HORSE_ID = 7
export const GREYHOUND_ID = 4339

// Listed by country, meeting and race time instead of by match
export const RACING = [HORSE_ID, GREYHOUND_ID]

// Predix is a provider with its own page in the casino lobby
export const PREDIX = 'PREDIX'
export const sportPath = (id: number) =>
    id === PREDIX_ID ? `/casino?provider=${PREDIX}` : id === CASINO_ID ? '/casino' : `/sport/${id}`

// As on mastan99.com, these ask a signed-out visitor to log in first
export const LOGIN_FIRST = [99911, 99912, SPORTS_BOOK_ID]

const isSimulated = (e: ExchangeEvent) => /\bSRL\b/i.test(`${e.name} ${e.competition}`)

// The cricket list also carries computer games. mastan99.com puts a picture
// before their names: T10 games, super overs ("SO") and fights.
export function videoGame(e: ExchangeEvent): { emoji: string } | null {
    if (e.sport_id !== CRICKET_ID || isSimulated(e)) return null
    if (/^\p{Extended_Pictographic}/u.test(e.name)) return { emoji: '' }
    if (/\bT10\b/.test(e.name)) return { emoji: '🎮' }
    if (/\bSO\b/.test(e.name)) return { emoji: '🏏' }
    const names = e.name.split(/ vs?\.? /i)
    if (names.length === 2 && names.every((n) => /[A-Z]{2}/.test(n) && n === n.toUpperCase())) return { emoji: '🥊' }
    return null
}

const hasPrices = (e: ExchangeEvent) => e.odds.some((o) => o?.back || o?.lay)

// What the pills over a match list tell apart: real matches, computer games,
// and matches with nothing but the premium markets
export type EventKind = 'LIVE' | 'VIRTUAL' | 'PREMIUM'
export function eventKind(e: ExchangeEvent): EventKind {
    if (isSimulated(e) || videoGame(e)) return 'VIRTUAL'
    return e.badges.premium && !e.badges.fancy && !e.badges.bookmaker && !hasPrices(e) ? 'PREMIUM' : 'LIVE'
}

// The green P. mastan99.com has it on its tennis matches; our feed sends no premium
// flag yet, so tennis gets the mark here whatever the feed says
export const showsPremium = (e: ExchangeEvent) => e.badges.premium || e.sport_id === TENNIS_ID

// The green dot: in play, or a coming cricket match that already has prices
export const isOpen = (e: ExchangeEvent) => e.inplay || (e.sport_id === CRICKET_ID && hasPrices(e))

// As on mastan99.com, INPLAY also lists the cricket of the next two days, and
// Binary and Politics markets for as long as they run
const SOON_MS = 48 * 3600 * 1000
export function listedInplay(e: ExchangeEvent): boolean {
    if (e.inplay || e.sport_id === BINARY_ID || e.sport_id === POLITICS_ID) return true
    return e.sport_id === CRICKET_ID && Date.parse(e.open_date) - Date.now() < SOON_MS
}

// The cricket everyone comes for: matches shown on TV, the big leagues and
// national teams playing in the next day. mastan99.com lists these on top.
const BIG_LEAGUE = /big bash|indian premier league|^ipl\b|pakistan super league/i
const NATIONS =
    /^(india|australia|england|pakistan|south africa|new zealand|sri lanka|bangladesh|west indies|afghanistan|ireland|zimbabwe|netherlands|scotland)( w| women)?$/i
const DAY_MS = 24 * 3600 * 1000
function headline(e: ExchangeEvent): number {
    if (e.sport_id !== CRICKET_ID || eventKind(e) !== 'LIVE') return 0
    if (!e.inplay && Date.parse(e.open_date) - Date.now() > DAY_MS) return 0
    if (e.badges.tv || BIG_LEAGUE.test(e.competition)) return 2
    const teams = e.name.split(/ vs?\.? /i)
    return teams.length === 2 && teams.every((t) => NATIONS.test(t.trim())) ? 1 : 0
}

// The big matches, then in play, then the ones with prices, then by start time
export const byImportance = (a: ExchangeEvent, b: ExchangeEvent) =>
    headline(b) - headline(a) ||
    Number(b.inplay) - Number(a.inplay) ||
    Number(isOpen(b)) - Number(isOpen(a)) ||
    Date.parse(a.open_date) - Date.parse(b.open_date)

export function sportIcon(id: number): IconName {
    return SPORTS.find((s) => s.id === id)?.icon ?? 'other'
}

// Sports in the sidebar's "All Sports" tree, in mastan99.com's order
const TREE_IDS = [CRICKET_ID, 1, 2, HORSE_ID, GREYHOUND_ID, BINARY_ID, 99994, POLITICS_ID, 7522, 7511, 99995, 99996, 99997, 99988, 99987, 99986, 99985, 99999]
export const TREE_SPORTS = TREE_IDS.flatMap((id) => SPORTS.filter((s) => s.id === id))

// The tournament the menu promotes: the first of these with matches listed.
// VITE_FEATURED_COMPETITION overrides the list with one tournament's name.
const FEATURED: { label: string; match: RegExp }[] = [
    { label: 'Indian Premier League', match: /indian premier league|^ipl\b/i },
    { label: 'Big Bash League', match: /big bash/i },
    { label: 'Pakistan Super League', match: /pakistan super league/i },
    { label: 'Vijay Hazare Trophy', match: /vijay hazare/i },
]

export function featuredCompetition(events: ExchangeEvent[]): { label: string; name: string } | null {
    const counts = new Map<string, number>()
    for (const e of events) {
        if (e.sport_id !== 4 || e.competition === 'Others' || /SRL|simulated/i.test(e.competition)) continue
        counts.set(e.competition, (counts.get(e.competition) ?? 0) + 1)
    }
    const names = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name)
    const chosen = (import.meta.env.VITE_FEATURED_COMPETITION || '').trim().toLowerCase()
    const own = chosen && names.find((n) => n.toLowerCase() === chosen)
    if (own) return { label: own, name: own }
    for (const { label, match } of FEATURED) {
        const name = names.find((n) => match.test(n))
        if (name) return { label, name }
    }
    return names.length ? { label: names[0], name: names[0] } : null
}

// The sidebar's "Others" list: each one opens its own table. `q` is what the
// lobby is searched for when the provider doesn't list that table.
const CASINO_SHORTCUTS: { name: string; match: RegExp; q: string }[] = [
    { name: 'TP T20', match: /^teen ?patti (t ?20|20[- –]?20)$/i, q: 'teen patti' },
    { name: 'TP 1 DAY', match: /^teen ?patti (1|one) ?day$/i, q: 'teen patti' },
    { name: 'TP TEST', match: /^teen ?patti test$/i, q: 'teen patti' },
    { name: 'DT 1 DAY', match: /^((1|one) day dragon tiger|dragon tiger (1|one) day)$/i, q: 'dragon tiger' },
    { name: '32 CARDS', match: /^32 ?cards?$/i, q: '32 cards' },
    { name: 'HI LOW', match: /^hi[- ]?low?$/i, q: 'hi' },
    { name: 'POKER', match: /^poker( 20-?20)?$/i, q: 'poker' },
    { name: 'QUEEN', match: /^queen( race)?$/i, q: 'queen' },
    { name: 'BACCARAT', match: /^baccarat$/i, q: 'baccarat' },
    { name: 'AMAR AKBAR ANTHONY', match: /^amar akbar anthony$/i, q: 'amar' },
    { name: 'BOLLYWOOD', match: /^bollywood( casino| table)?$/i, q: 'bollywood' },
    { name: 'TRIO', match: /^trio$/i, q: 'trio' },
    { name: 'ANDAR BAHAR', match: /^andar ?bahar$/i, q: 'andar' },
    { name: 'MUFLIS TP', match: /^muflis (teen ?patti|tp)$/i, q: 'muflis' },
    { name: 'ROULETTE', match: /^roulette$/i, q: 'roulette' },
    { name: 'WORLI MATKA', match: /^worli matka$/i, q: 'worli' },
]

export const tablePath = (id: string) => `/casino/${encodeURIComponent(id)}`

export function casinoShortcuts(tables: CasinoTable[]): { name: string; to: string }[] {
    return CASINO_SHORTCUTS.map(({ name, match, q }) => {
        const table = tables.find((t) => match.test(t.name.trim()))
        return { name, to: table ? tablePath(table.id) : `/casino?q=${encodeURIComponent(q)}` }
    })
}
