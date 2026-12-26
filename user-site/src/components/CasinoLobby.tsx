import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PREDIX } from '../lib/nav'
import { recentFirst } from '../lib/recents'
import type { CasinoTable } from '../types'
import { GameTile } from './CasinoTiles'
import Icon, { type IconName } from './icons'
import { useLayout } from './Layout'

const ALL = 'ALL'
// A live provider lists thousands of games: tiles are added as they are reached
const PAGE = 96

// The game types the backend sorts tables into (CATEGORY_KEYWORDS), in
// mastan99.com's order. Only the ones that have a table are offered.
const CATEGORIES: { id: string; label: string; icon: IconName }[] = [
    { id: 'lightning', label: 'Lightning', icon: 'bolt' },
    { id: 'teen_patti', label: 'Teenpatti', icon: 'teenpatti' },
    { id: 'baccarat', label: 'Baccarat', icon: 'chip' },
    { id: 'dragon_tiger', label: 'Dragon Tiger', icon: 'dragon' },
    { id: 'sic_bo', label: 'Sicbo', icon: 'grid' },
    { id: 'lucky7', label: 'Lucky7', icon: 'seven' },
    { id: 'roulette', label: 'Roulette', icon: 'wheel' },
    { id: 'poker', label: 'Poker', icon: 'spade' },
    { id: 'andar_bahar', label: 'AndarBahar', icon: 'swap' },
    { id: '32_cards', label: '32Cards', icon: 'cards' },
    { id: 'lottery', label: 'Lottery', icon: 'grid' },
    { id: 'hi_low', label: 'Hi Low', icon: 'swap' },
    { id: 'game_show', label: 'Live Game Show', icon: 'wheel' },
    { id: 'aviator', label: 'Aviator', icon: 'plane' },
    { id: 'crash', label: 'Crash', icon: 'plane' },
    { id: 'instant', label: 'Instant Games', icon: 'game' },
    { id: 'slots', label: 'Slots', icon: 'seven' },
    { id: 'mines', label: 'Mines', icon: 'grid' },
    { id: 'blackjack', label: 'Blackjack', icon: 'cards' },
    { id: '7_up_down', label: '7 Up and 7 Down', icon: 'seven' },
    { id: 'color_prediction', label: 'Color Prediction', icon: 'predix' },
    { id: 'prediction', label: 'Prediction', icon: 'predix' },
    { id: 'craps', label: 'Craps', icon: 'grid' },
    { id: 'dice', label: 'Dice', icon: 'grid' },
    { id: 'rummy', label: 'Rummy', icon: 'cards' },
    { id: 'virtual', label: 'Virtual', icon: 'game' },
]
const EVERYTHING = { id: 'all', label: 'All', icon: 'grid' } as const
const OTHERS = { id: 'other', label: 'Others', icon: 'cards' } as const
const PREDICTION = CATEGORIES.filter((c) => c.id === 'prediction')

// The game types a provider has. As on mastan99.com the whole lobby opens on
// Others; one provider opens on all of its games.
function categoriesOf(provider: string, tables: CasinoTable[]) {
    const has = (id: string) => tables.some((t) => t.category === id)
    const named = CATEGORIES.filter((c) => has(c.id))
    const others = tables.some((t) => !CATEGORIES.some((c) => c.id === t.category)) ? [OTHERS] : []
    if (provider === ALL) return [...others, ...named]
    if (provider === PREDIX && !named.length) return [EVERYTHING, ...PREDICTION, ...others]
    return [EVERYTHING, ...named, ...others]
}

const inCategory = (t: CasinoTable, id: string) =>
    id === EVERYTHING.id || (id === OTHERS.id ? !CATEGORIES.some((c) => c.id === t.category) : t.category === id)

// `home` is the provider shown until another one is picked
export default function CasinoLobby({ home = ALL }: { home?: string }) {
    const { tables, tablesError } = useLayout()
    const [params, setParams] = useSearchParams()
    const provider = params.get('provider') ?? home
    const query = params.get('q') ?? ''
    const text = query.trim().toLowerCase()

    const providers = useMemo(() => [...new Set([ALL, ...(tables ?? []).map((t) => t.provider), PREDIX])], [tables])
    const own = useMemo(() => (tables ?? []).filter((t) => provider === ALL || t.provider === provider), [tables, provider])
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

    let message = 'No games found. Try another provider or game type.'
    if (!tables) message = tablesError ?? 'Loading games…'
    else if (provider === PREDIX && !own.length) message = 'Predix games are not available yet.'

    return (
        <div className="casino">
            <div className="casino-bar">
                <b><Icon name={provider === PREDIX ? 'predix' : 'chip'} size={18} /> {provider === PREDIX ? 'PREDIX' : 'CASINO'}</b>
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
