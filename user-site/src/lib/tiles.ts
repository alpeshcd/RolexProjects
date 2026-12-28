import type { CasinoTable } from '../types'
import { tablePath } from './nav'

// The tiles under the match list: mastan99.com's own set, in its order. They
// stay the same whatever the casino provider lists.
export interface HomeTile {
    // Also picks the picture (see TileArt)
    id: string
    name: string
    // A provider's page, or a game type of the lobby
    provider?: string
    category?: string
    // One game: opened straight away once the provider lists it
    game?: RegExp
}

export const TOP_TILES: HomeTile[] = [
    { id: 'creed', name: 'Creed Roomz', provider: 'CREEDROOMZ' },
    { id: 'lightning', name: 'Lightning', category: 'lightning' },
    { id: 'insta', name: 'Insta Live', provider: 'INSTA LIVE' },
    { id: 'sexy', name: 'Sexy', provider: 'SEXY' },
    { id: 'aviator', name: 'Aviator', category: 'aviator' },
    { id: 'mines', name: 'Mines', category: 'mines' },
    { id: 'bikini', name: 'Bikini Games', provider: 'BIKINI GAMES' },
    { id: 'chicken', name: 'Chicken Road Cross and Color Prediction', provider: 'COLOR AND CHICKEN GAMES' },
]

export const LAUNCH_TILES: HomeTile[] = [
    { id: 'jili', name: 'Jili', provider: 'JILI' },
    { id: 'dhamaka', name: 'Dhamaka', game: /dhamaka/i },
    { id: 'jhandi', name: 'Jhandi Munda', game: /jhandi/i },
    { id: 'rooster', name: 'Rooster Knockout', game: /rooster/i },
    { id: 'heist', name: 'Money Heist Expanded Bets', game: /money ?heist/i },
    { id: '7up', name: '7Up & 7Down', game: /7 ?up/i },
    { id: 'twist', name: 'TwistX', game: /twist ?x/i },
    { id: 'rummy', name: 'Instant Rummy', game: /instant ?rummy/i },
    { id: 'garuda', name: 'Golden Garuda 1000', game: /golden ?garuda/i },
    { id: 'skyward', name: 'Skyward Storm', game: /skyward/i },
    { id: 'fishing', name: 'Ice Fishing', game: /ice ?fishing/i },
    { id: 'kick', name: 'Golden Kick', game: /golden ?kick/i },
]

export const PROVIDER_TILES: HomeTile[] = [
    { id: 'mac88-virtual', name: 'Mac88 Virtual Game', provider: 'MAC88 VIRTUALS' },
    { id: 'mac88', name: 'Mac88 Casino', provider: 'MAC88 LIVE' },
    { id: 'mac-excite', name: 'Mac Excite', provider: 'MAC EXCITE' },
    { id: 'creed', name: 'Creed Roomz', provider: 'CREEDROOMZ' },
    { id: 'ezugi', name: 'Ezugi', provider: 'EZUGI GAMING' },
    { id: 'smartsoft', name: 'Smart Soft Gaming', provider: 'SMARTSOFT' },
    { id: 'turbo', name: 'Turbo Games', provider: 'TURBOGAMES' },
    { id: 'spribe', name: 'Spribe', provider: 'SPRIBE' },
    { id: 'insta', name: 'Insta Live', provider: 'INSTA LIVE' },
    { id: 'evolution', name: 'Evolution', provider: 'EVOLUTION' },
    { id: 'jili', name: 'Jili', provider: 'JILI' },
    { id: 'mac-sexy', name: 'Mac Sexy', provider: 'MACSEXY' },
    { id: 'gamzix', name: 'Gamzix', provider: 'GAMZIX' },
    { id: 'midas', name: 'King Midas', provider: 'KING MIDAS' },
    { id: 'sexy', name: 'Sexy', provider: 'SEXY' },
    { id: '101bet', name: '101 Bet Games', provider: 'BETGAMES' },
    { id: 'popok', name: 'Popok', provider: 'POPOK' },
    { id: 'bikini', name: 'Bikini Games', provider: 'BIKINI GAMES' },
]

// The provider row over the casino lobby, in mastan99.com's order
export const LOBBY_PROVIDERS = [
    'FANTASY11', 'MAC88 LIVE', 'MAC88 FUN GAMES', 'MAC88 VIRTUALS', 'COLOR AND CHICKEN GAMES', 'MAC88 LIVE PREDICTION',
    'MACSEXY', 'TURBOGAMES', 'EZUGI GAMING', 'JILI', 'BIKINI GAMES', 'GAMZIX', 'PASCAL', 'BETGAMES', 'KING MIDAS', 'TRISTAR',
    'CREEDROOMZ', 'SMARTSOFT', 'POPOK', 'EVOLUTION', 'SPRIBE', 'EVOPLAY ENTERTAINMENT', 'MARBLE', 'SEXY', 'MILLION GAMES',
    'MAC EXCITE', 'INSTA LIVE', 'COCK FIGHT', 'PREDIX', 'WORLI MATKA',
]

const key = (name: string) => name.toUpperCase().replace(/\b(GAMING|GAMES|ENTERTAINMENT|STUDIOS?)\b|[^A-Z0-9]/g, '')

// The lobby's name for a provider as the catalog writes it: "Ezugi" is listed
// under EZUGI GAMING. One the row doesn't have keeps its own name.
export function lobbyProvider(name: string): string {
    const wanted = key(name)
    return LOBBY_PROVIDERS.find((p) => key(p) === wanted) ?? name.toUpperCase()
}

// Where a tile leads, or null for a game the provider doesn't list
export function tileLink(tile: HomeTile, tables: CasinoTable[]): string | null {
    if (tile.provider) return `/casino?provider=${encodeURIComponent(tile.provider)}`
    if (tile.category) return `/casino?category=${tile.category}`
    const table = tile.game && tables.find((t) => tile.game!.test(t.name))
    return table ? tablePath(table.id) : null
}
