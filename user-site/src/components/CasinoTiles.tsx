import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { tablePath } from '../lib/nav'
import { rememberTile } from '../lib/recents'
import type { CasinoTable } from '../types'
import GameArt from './GameArt'

// `section` is where the tile sits: the last game opened from it is listed
// there first. `plain` leaves out the name strip under the picture.
export function GameTile({ table, section, plain = false }: { table: CasinoTable; section: string; plain?: boolean }) {
    const [broken, setBroken] = useState(false)
    const { pathname, search } = useLocation()
    return (
        <Link to={tablePath(table.id)} state={{ from: pathname + search }} className="game-tile" aria-label={table.name} onClick={() => rememberTile(section, table.id)}>
            {table.image && !broken ? (
                <img src={table.image} alt="" loading="lazy" onError={() => setBroken(true)} />
            ) : (
                <GameArt name={table.name} category={table.category} />
            )}
            {!plain && <span className="game-name">{table.name}</span>}
        </Link>
    )
}

// Providers send no logos, so each one gets one of the game pictures
const PROVIDER_ART = ['roulette', 'poker', 'dragon tiger', 'baccarat', 'dice', 'blackjack', 'trio']

export function ProviderTile({ name }: { name: string }) {
    const art = PROVIDER_ART[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % PROVIDER_ART.length]
    return (
        <Link
            to={`/casino?provider=${encodeURIComponent(name)}`}
            className="game-tile provider-tile"
            aria-label={name}
            onClick={() => rememberTile('providers', name)}
        >
            <GameArt name={name} category={art} />
        </Link>
    )
}
