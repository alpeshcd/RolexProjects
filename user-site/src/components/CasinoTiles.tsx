import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { tablePath } from '../lib/nav'
import { rememberTile } from '../lib/recents'
import type { CasinoTable } from '../types'
import GameArt from './GameArt'

// `section` is where the tile sits: the last game opened from it is listed
// there first.
export function GameTile({ table, section }: { table: CasinoTable; section: string }) {
    const [broken, setBroken] = useState(false)
    const { pathname, search } = useLocation()
    return (
        <Link to={tablePath(table.id)} state={{ from: pathname + search }} className="game-tile" aria-label={table.name} onClick={() => rememberTile(section, table.id)}>
            {table.image && !broken ? (
                <img src={table.image} alt="" loading="lazy" onError={() => setBroken(true)} />
            ) : (
                <GameArt name={table.name} category={table.category} />
            )}
            <span className="game-name">{table.name}</span>
        </Link>
    )
}
