import type { IconName } from '../components/icons'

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
export const PREDIX_ID = 99913
export const BINARY_ID = 99991

// Predix games are part of the casino lobby
export const sportPath = (id: number) => (id === PREDIX_ID ? '/casino' : `/sport/${id}`)

// As on mastan99.com, these ask a signed-out visitor to log in first
export const LOGIN_FIRST = [99911, 99912, SPORTS_BOOK_ID]

export function sportIcon(id: number): IconName {
    return SPORTS.find((s) => s.id === id)?.icon ?? 'other'
}

// Sports in the sidebar's "All Sports" tree
export const TREE_SPORTS = SPORTS.filter((s) => ![99911, 99912, 99913, 99999, 2378961].includes(s.id))

// The sidebar's "Others" list: shortcuts into the casino lobby
export const CASINO_SHORTCUTS: { name: string; query: string }[] = [
    { name: 'TP T20', query: 'category=teen_patti' },
    { name: 'TP 1 DAY', query: 'category=teen_patti' },
    { name: 'TP TEST', query: 'category=teen_patti' },
    { name: 'DT 1 DAY', query: 'category=dragon_tiger' },
    { name: '32 CARDS', query: 'q=32+cards' },
    { name: 'HI LOW', query: 'q=hi+low' },
    { name: 'POKER', query: 'category=poker' },
    { name: 'QUEEN', query: 'q=queen' },
    { name: 'BACCARAT', query: 'category=baccarat' },
    { name: 'AMAR AKBAR ANTHONY', query: 'q=amar' },
    { name: 'BOLLYWOOD', query: 'q=bollywood' },
    { name: 'TRIO', query: 'q=trio' },
    { name: 'ANDAR BAHAR', query: 'category=andar_bahar' },
    { name: 'MUFLIS TP', query: 'q=muflis' },
    { name: 'ROULETTE', query: 'category=roulette' },
    { name: 'WORLI MATKA', query: 'q=worli' },
]
