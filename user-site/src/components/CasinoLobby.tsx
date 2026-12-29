import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import casinoMark from '../assets/casino.png'
import { lobbyGames, type LobbyGame } from '../lib/lobbyGames'
import { typePicture } from '../lib/pictures'
import { playedIds, recentFirst } from '../lib/recents'
import { LOBBY_PROVIDERS, lobbyProvider } from '../lib/tiles'
import { ArtColours } from './artPieces'
import { LobbyTile } from './CasinoTiles'
import Icon, { type IconName } from './icons'
import { useLayout } from './Layout'

const ALL = 'ALL'
// The games a signed-in player opened, the last one first
const RECENT = 'RECENT'
// A live provider lists thousands of games: tiles are added as they are reached
const PAGE = 96

// The lobby's game types, in mastan99.com's order: `id` is also the name shown
interface GameType {
    id: string
    icon: IconName
    // Shown in place of the id
    name?: string
}
const GAME_TYPES: GameType[] = [
    { id: 'others', icon: 'cards' },
    { id: 'lightning', icon: 'bolt' },
    { id: 'teenpatti', icon: 'teenpatti' },
    { id: 'baccarat', icon: 'baccarat' },
    { id: 'dragon tiger', icon: 'dragon' },
    { id: 'sicbo', icon: 'sicbo' },
    { id: 'lucky7', icon: 'seven' },
    { id: 'roulette', icon: 'wheel' },
    { id: 'poker', icon: 'spade' },
    { id: 'andarbahar', icon: 'andar' },
    { id: '32cards', icon: 'cards32' },
    { id: 'lottery', icon: 'lottery' },
    { id: 'cricketwar', icon: 'cricketwar' },
    { id: 'hi low', icon: 'swap' },
    { id: 'live game show', icon: 'show' },
    { id: 'aviator', icon: 'plane' },
    { id: 'mini', icon: 'mini' },
    { id: 'crash', icon: 'crash' },
    { id: 'fun games', icon: 'pad' },
    { id: 'slots', icon: 'slots' },
    { id: 'mines', icon: 'mines' },
    { id: 'blackjack', icon: 'blackjack' },
    { id: '7 up and 7 down', icon: 'dice2' },
    { id: 'color prediction', icon: 'colour' },
    { id: 'craps', icon: 'craps' },
    { id: 'rummy', icon: 'rummy' },
    { id: 'virtual', icon: 'virtual' },
    { id: 'live', icon: 'live' },
    { id: 'amar akbar anthony', icon: 'amar' },
    { id: 'chicken games', icon: 'drumstick' },
    { id: 'casual games', icon: 'screen' },
    { id: 'fun', icon: 'ferris' },
    { id: 'card', icon: 'card' },
    { id: 'crash-instant game', icon: 'crashInstant' },
    { id: 'casino-bingo', icon: 'bingo' },
    { id: 'matching lace', icon: 'knot' },
    { id: 'lightning baccarat', icon: 'felt' },
    { id: 'crash type', icon: 'burst' },
    { id: 'lucky lace', icon: 'bow' },
    { id: 'live baccarat', icon: 'baccarat' },
    { id: 'fastgames', icon: 'fast' },
    { id: 'football goddess', icon: 'fast' },
    { id: 'football goddess lite', icon: 'fast' },
    { id: 'prediction', icon: 'chart' },
    { id: 'video slots', icon: 'slots' },
    { id: 'crash games', icon: 'crash' },
    { id: 'lobby', icon: 'sofa' },
    { id: 'live roulette', icon: 'wheel' },
    { id: 'classic', icon: 'pillar' },
    { id: 'andar bahar', icon: 'andar' },
    { id: 'teen patti', icon: 'fan' },
    { id: '32 cards', icon: 'cards32' },
    { id: 'slot', icon: 'slots' },
    { id: 'instant game', icon: 'crashInstant' },
    { id: 'card game', icon: 'cardStack' },
    { id: 'crazy pachinko', icon: 'pachinko' },
    { id: 'scratch cards', icon: 'scratch' },
    { id: 'video poker', icon: 'laptop' },
]
const EVERYTHING = { id: 'all', icon: 'grid' } as const
const NO_GAMES: LobbyGame[] = []

// The Recent tab always shows these. mastan99.com has Others twice: the second
// one holds the games of every type that has no tab of its own here.
const REST = 'rest'
const RECENT_TYPES: GameType[] = [
    { id: 'baccarat', icon: 'baccarat' },
    { id: 'teenpatti', icon: 'teenpatti' },
    { id: 'chicken games', icon: 'drumstick' },
    { id: 'others', icon: 'cards' },
    { id: 'lightning', icon: 'bolt' },
    { id: 'crash', icon: 'crash' },
    { id: REST, name: 'others', icon: 'cards' },
    { id: 'aviator', icon: 'plane' },
    { id: 'roulette', icon: 'wheel' },
]

function inType(g: LobbyGame, id: string): boolean {
    if (id === REST) return !RECENT_TYPES.some((t) => g.types.includes(t.id))
    return id === EVERYTHING.id || g.types.includes(id)
}

// The game types these games have. As on mastan99.com the whole lobby opens on
// Others; one provider opens on all of its games.
function typesOf(provider: string, games: LobbyGame[]): GameType[] {
    if (provider === RECENT) return [EVERYTHING, ...RECENT_TYPES]
    const known = GAME_TYPES.filter((t) => games.some((g) => g.types.includes(t.id)))
    const more = [...new Set(games.flatMap((g) => g.types))].filter((id) => !GAME_TYPES.some((t) => t.id === id))
    const types = [...known, ...more.map((id) => ({ id, icon: 'dice2' as const }))]
    return provider === ALL ? types : [EVERYTHING, ...types]
}

// Letters and digits only, so "teen patti" also finds Teenpatti
const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

export default function CasinoLobby() {
    const { tables, tablesError } = useLayout()
    const [params, setParams] = useSearchParams()
    const accountId = useAuth().account?.id
    const wanted = params.has('provider') ? lobbyProvider(params.get('provider')!) : ALL
    const provider = wanted === RECENT && !accountId ? ALL : wanted
    const query = params.get('q') ?? ''
    const text = plain(query)

    const games = useMemo(() => (tables ? lobbyGames(tables) : NO_GAMES), [tables])
    const providers = useMemo(() => [...new Set([ALL, ...(accountId ? [RECENT] : []), ...LOBBY_PROVIDERS, ...games.map((g) => g.provider)])], [games, accountId])
    const own = useMemo(() => {
        if (provider === ALL) return games
        if (provider === RECENT && accountId) return playedIds(accountId).flatMap((id) => games.find((g) => g.table?.id === id) ?? [])
        return games.filter((g) => g.provider === provider)
    }, [games, provider, accountId])
    const types = useMemo(() => (tables ? typesOf(provider, own) : GAME_TYPES), [tables, provider, own])
    const type = types.find((t) => t.id === params.get('category'))?.id ?? types[0]?.id ?? ''
    // A search looks through every game type
    const shown = useMemo(
        () => {
            const found = own.filter((g) => (text ? plain(g.name).includes(text) : inType(g, type)))
            return provider === RECENT ? found : recentFirst('lobby', found, (g) => g.id)
        },
        [own, provider, text, type],
    )

    const [count, setCount] = useState(PAGE)
    useEffect(() => setCount(PAGE), [provider, type, text])
    const more = useRef<HTMLButtonElement>(null)
    const hasMore = shown.length > count
    useEffect(() => {
        if (!hasMore || !more.current) return
        const seen = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setCount((n) => n + PAGE), { rootMargin: '600px' })
        seen.observe(more.current)
        return () => seen.disconnect()
    }, [hasMore, count])

    // The open provider can sit past the end of the row (Predix is last)
    const providerRow = useRef<HTMLDivElement>(null)
    useEffect(() => {
        const row = providerRow.current
        const button = row?.querySelector('.active')
        if (!row || !button) return
        const [r, b] = [row.getBoundingClientRect(), button.getBoundingClientRect()]
        if (b.left < r.left || b.right > r.right) row.scrollLeft += b.left - r.left - (r.width - b.width) / 2
    }, [provider, providers])

    // Other parameters, such as the home page's open tab, stay as they are
    const update = (changes: Record<string, string>) => {
        const next = new URLSearchParams(params)
        for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value)
            else next.delete(key)
        }
        setParams(next, { replace: true })
    }

    let message = `${provider} games are not available yet.`
    if (!tables) message = tablesError ?? 'Loading games…'
    else if (text) message = `No game found for "${query.trim()}".`
    else if (provider === RECENT) message = 'The games you open will be listed here.'

    return (
        <div className="casino">
            <ArtColours />
            <div className="casino-bar">
                <b><img src={casinoMark} alt="" className="icon" width={14} height={14} />CASINO</b>
                <label>
                    <input value={query} onChange={(e) => update({ q: e.target.value })} placeholder="Search Game..." aria-label="Search game" />
                    <span><Icon name="search" size={14} /></span>
                </label>
            </div>
            <div className="casino-providers scroll-x" ref={providerRow} role="group" aria-label="Providers">
                {providers.map((p) => (
                    <button
                        key={p}
                        type="button"
                        className={provider === p ? 'active' : ''}
                        aria-pressed={provider === p}
                        onClick={() => update({ provider: p === ALL ? '' : p, category: '', q: '' })}
                    >
                        {p}
                    </button>
                ))}
            </div>
            <div className="casino-categories scroll-x" role="group" aria-label="Game types">
                {types.map((t) => {
                    const active = !text && type === t.id
                    const name = t.name ?? t.id
                    const picture = typePicture(name)
                    return (
                        <button key={t.id} type="button" className={active ? 'active' : ''} aria-pressed={active} onClick={() => update({ category: t.id, q: '' })}>
                            {picture ? <img src={picture} alt="" className="icon" width={30} height={30} /> : <Icon name={t.icon} size={30} wide />}
                            {name}
                        </button>
                    )
                })}
            </div>
            <div className="game-grid">{shown.slice(0, count).map((g) => <LobbyTile key={g.id} game={g} />)}</div>
            {hasMore && <button type="button" ref={more} className="more-games" onClick={() => setCount((n) => n + PAGE)}>More games</button>}
            {!shown.length && <p className="empty">{message}</p>}
        </div>
    )
}
