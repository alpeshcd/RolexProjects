import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PREDIX } from '../lib/nav'
import { LOBBY_PROVIDERS, lobbyProvider } from '../lib/tiles'
import { recentFirst } from '../lib/recents'
import type { CasinoTable } from '../types'
import { GameTile } from './CasinoTiles'
import Icon, { type IconName } from './icons'
import { useLayout } from './Layout'

const ALL = 'ALL'
// A live provider lists thousands of games: tiles are added as they are reached
const PAGE = 96

// The lobby's game types, in mastan99.com's order. `id` is the category the
// backend sorts tables into (CATEGORY_KEYWORDS); a type with `game` picks its
// tables by name instead. The whole lobby offers them all, one provider only
// the ones it has.
interface GameType {
    id: string
    label: string
    icon: IconName
    game?: RegExp
}
const CATEGORIES: GameType[] = [
    { id: 'lightning', label: 'Lightning', icon: 'bolt' },
    { id: 'teen_patti', label: 'Teenpatti', icon: 'teenpatti' },
    { id: 'baccarat', label: 'Baccarat', icon: 'baccarat' },
    { id: 'dragon_tiger', label: 'Dragon Tiger', icon: 'dragon' },
    { id: 'sic_bo', label: 'Sicbo', icon: 'sicbo' },
    { id: 'lucky7', label: 'Lucky7', icon: 'seven' },
    { id: 'roulette', label: 'Roulette', icon: 'wheel' },
    { id: 'poker', label: 'Poker', icon: 'spade' },
    { id: 'andar_bahar', label: 'Andarbahar', icon: 'andar' },
    { id: '32_cards', label: '32cards', icon: 'cards32' },
    { id: 'lottery', label: 'Lottery', icon: 'lottery' },
    { id: 'cricket_war', label: 'Cricketwar', icon: 'cricketwar', game: /cricket ?war/i },
    { id: 'hi_low', label: 'Hi Low', icon: 'swap' },
    { id: 'game_show', label: 'Live Game Show', icon: 'show' },
    { id: 'aviator', label: 'Aviator', icon: 'plane' },
    { id: 'mini', label: 'Mini', icon: 'mini', game: /\bmini\b/i },
    { id: 'crash', label: 'Crash', icon: 'crash' },
    { id: 'instant', label: 'Fun Games', icon: 'game' },
    { id: 'slots', label: 'Slots', icon: 'slots' },
    { id: 'mines', label: 'Mines', icon: 'mines' },
    { id: 'blackjack', label: 'Blackjack', icon: 'blackjack' },
    { id: '7_up_down', label: '7 Up And 7 Down', icon: 'dice2' },
    { id: 'color_prediction', label: 'Color Prediction', icon: 'colour' },
    { id: 'craps', label: 'Craps', icon: 'dice2' },
    { id: 'rummy', label: 'Rummy', icon: 'rummy' },
    { id: 'virtual', label: 'Virtual', icon: 'virtual' },
    { id: 'dice', label: 'Dice', icon: 'dice2' },
    { id: 'amar', label: 'Amar Akbar Anthony', icon: 'cards', game: /amar akbar/i },
    { id: 'chicken', label: 'Chicken Games', icon: 'game', game: /chicken/i },
    { id: 'bingo', label: 'Casino-Bingo', icon: 'lottery', game: /bingo/i },
    { id: 'lightning_baccarat', label: 'Lightning Baccarat', icon: 'baccarat', game: /lightning baccarat/i },
    { id: 'goddess', label: 'Football Goddess', icon: 'football', game: /football goddess/i },
    { id: 'prediction', label: 'Prediction', icon: 'chart' },
    { id: 'pachinko', label: 'Crazy Pachinko', icon: 'show', game: /pachinko/i },
    { id: 'scratch', label: 'Scratch Cards', icon: 'cards', game: /scratch/i },
    { id: 'video_poker', label: 'Video Poker', icon: 'spade', game: /video poker/i },
]
const EVERYTHING = { id: 'all', label: 'All', icon: 'grid' } as const
const OTHERS = { id: 'other', label: 'Others', icon: 'cards' } as const
const PREDICTION = CATEGORIES.filter((c) => c.id === 'prediction')

function inCategory(t: CasinoTable, id: string): boolean {
    if (id === EVERYTHING.id) return true
    if (id === OTHERS.id) return !CATEGORIES.some((c) => c.id === t.category)
    return CATEGORIES.find((c) => c.id === id)?.game?.test(t.name) ?? t.category === id
}

// The game types a provider has. As on mastan99.com the whole lobby opens on
// Others; one provider opens on all of its games.
function categoriesOf(provider: string, tables: CasinoTable[]) {
    const has = (id: string) => tables.some((t) => inCategory(t, id))
    const named = CATEGORIES.filter((c) => has(c.id))
    const others = has(OTHERS.id) ? [OTHERS] : []
    if (provider === ALL) return [OTHERS, ...CATEGORIES]
    if (provider === PREDIX && !named.length) return [EVERYTHING, ...PREDICTION, ...others]
    return [EVERYTHING, ...named, ...others]
}

// `home` is the provider shown until another one is picked
export default function CasinoLobby({ home = ALL }: { home?: string }) {
    const { tables, tablesError } = useLayout()
    const [params, setParams] = useSearchParams()
    const provider = params.has('provider') ? lobbyProvider(params.get('provider')!) : home
    const query = params.get('q') ?? ''
    const text = query.trim().toLowerCase()

    const providers = useMemo(() => [...new Set([ALL, ...LOBBY_PROVIDERS, ...(tables ?? []).map((t) => lobbyProvider(t.provider))])], [tables])
    const own = useMemo(() => (tables ?? []).filter((t) => provider === ALL || lobbyProvider(t.provider) === provider), [tables, provider])
    const categories = useMemo(() => categoriesOf(provider, own), [provider, own])
    const category = categories.find((c) => c.id === params.get('category'))?.id ?? categories[0]?.id ?? ''
    // A search looks through every game type
    const shown = useMemo(
        () => recentFirst('lobby', own.filter((t) => (text ? t.name.toLowerCase().includes(text) : inCategory(t, category))), (t) => t.id),
        [own, text, category],
    )

    const [count, setCount] = useState(PAGE)
    useEffect(() => setCount(PAGE), [provider, category, text])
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

    let message = `${categories.find((c) => c.id === category)?.label} games are not available yet.`
    if (!tables) message = tablesError ?? 'Loading games…'
    else if (text) message = `No game found for "${query.trim()}".`
    else if (!own.length) message = `${provider} games are not available yet.`

    return (
        <div className="casino">
            <div className="casino-bar">
                <b><Icon name="slotmachine" size={14} /> CASINO</b>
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
                        onClick={() => update({ provider: p === home ? '' : p, category: '', q: '' })}
                    >
                        {p}
                    </button>
                ))}
            </div>
            <div className="casino-categories scroll-x" role="group" aria-label="Game types">
                {categories.map((c) => {
                    const active = !text && category === c.id
                    return (
                        <button key={c.id} type="button" className={active ? 'active' : ''} aria-pressed={active} onClick={() => update({ category: c.id, q: '' })}>
                            <Icon name={c.icon} size={30} />
                            {c.label}
                        </button>
                    )
                })}
            </div>
            <div className="game-grid">{shown.slice(0, count).map((t) => <GameTile key={t.id} table={t} section="lobby" />)}</div>
            {hasMore && <button type="button" ref={more} className="more-games" onClick={() => setCount((n) => n + PAGE)}>More games</button>}
            {!shown.length && <p className="empty">{message}</p>}
        </div>
    )
}
