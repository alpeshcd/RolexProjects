import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import type { LobbyGame } from '../lib/lobbyGames'
import { tablePath } from '../lib/nav'
import { gamePicture } from '../lib/pictures'
import { rememberTile } from '../lib/recents'
import type { CasinoTable } from '../types'
import GameArt from './GameArt'
import { useLayout } from './Layout'

// The provider's own picture goes first, then the file for that game
function Picture({ name, category, image }: { name: string; category: string; image?: string | null }) {
    const [broken, setBroken] = useState(false)
    const src = image && !broken ? image : gamePicture(name)
    return src ? <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} /> : <GameArt name={name} category={category} />
}

// `section` is where the tile sits: the last game opened from it is listed
// there first.
export function GameTile({ table, section, name = table.name }: { table: CasinoTable; section: string; name?: string }) {
    const { pathname, search } = useLocation()
    return (
        <Link to={tablePath(table.id)} state={{ from: pathname + search }} className="game-tile" aria-label={name} onClick={() => rememberTile(section, table.id)}>
            <Picture name={name} category={table.category} image={table.image} />
            <span className="game-name">{name}</span>
        </Link>
    )
}

// What a tile does for a game the casino provider doesn't list: as on
// mastan99.com a visitor is asked to log in first, a player is told.
export function useMissingGame() {
    const { account } = useAuth()
    const { openAuth, toast } = useLayout()
    return (name: string) => (account ? toast(`${name} is not available yet.`, 'error') : openAuth('login'))
}

export function LobbyTile({ game }: { game: LobbyGame }) {
    const missing = useMissingGame()
    if (game.table) return <GameTile table={game.table} section="lobby" name={game.name} />
    return (
        <button type="button" className="game-tile" aria-label={game.name} onClick={() => missing(game.name)}>
            <Picture name={game.name} category={game.types[0]} />
            <span className="game-name">{game.name}</span>
        </button>
    )
}
