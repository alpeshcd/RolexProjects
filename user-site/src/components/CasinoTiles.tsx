import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { CasinoTable } from '../types'
import Icon, { type IconName } from './icons'

export const CASINO_CATEGORIES: { id: string; label: string; icon: IconName }[] = [
    { id: 'all', label: 'All Games', icon: 'grid' },
    { id: 'teen_patti', label: 'Teenpatti', icon: 'teenpatti' },
    { id: 'baccarat', label: 'Baccarat', icon: 'chip' },
    { id: 'dragon_tiger', label: 'Dragon Tiger', icon: 'dragon' },
    { id: 'lucky7', label: 'Lucky7', icon: 'seven' },
    { id: 'roulette', label: 'Roulette', icon: 'wheel' },
    { id: 'poker', label: 'Poker', icon: 'spade' },
    { id: 'andar_bahar', label: 'Andar Bahar', icon: 'swap' },
    { id: 'blackjack', label: 'Blackjack', icon: 'cards' },
    { id: 'other', label: 'Others', icon: 'cards' },
]

const HUES = [262, 210, 330, 190, 285, 14, 230, 150]

// `plain` leaves out the name strip under the picture
export function GameTile({ table, plain = false }: { table: CasinoTable; plain?: boolean }) {
    const [broken, setBroken] = useState(false)
    const icon = CASINO_CATEGORIES.find((c) => c.id === table.category)?.icon ?? 'cards'
    // A steady colour per game, for tables the provider has no picture for
    const hue = HUES[[...table.id].reduce((n, c) => n + c.charCodeAt(0), 0) % HUES.length]

    return (
        <Link to={`/casino/${encodeURIComponent(table.id)}`} className="game-tile" aria-label={table.name}>
            {table.image && !broken ? (
                <img src={table.image} alt="" loading="lazy" onError={() => setBroken(true)} />
            ) : (
                <span className="game-art" style={{ '--hue': hue } as React.CSSProperties}>
                    <Icon name={icon} size={64} />
                    <b>{table.name}</b>
                </span>
            )}
            {!plain && <span className="game-name">{table.name}</span>}
        </Link>
    )
}

export function ProviderTile({ name }: { name: string }) {
    return (
        <Link to={`/casino?provider=${encodeURIComponent(name)}`} className="provider-tile">
            <b>{name}</b>
            <Icon name="spade" size={44} />
        </Link>
    )
}
