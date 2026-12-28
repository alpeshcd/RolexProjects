import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { readFavourites } from '../lib/favourites'
import { recentFirst, rememberTile } from '../lib/recents'
import { LAUNCH_TILES, PROVIDER_TILES, tileLink, TOP_TILES, type HomeTile } from '../lib/tiles'
import type { CasinoTable } from '../types'
import { GameTile } from './CasinoTiles'
import { useLayout } from './Layout'
import TileArt, { TileArtColours, type TileKind } from './TileArt'

const NO_TABLES: CasinoTable[] = []

function Tile({ tile, kind }: { tile: HomeTile; kind: TileKind }) {
    const { account } = useAuth()
    const { tables, openAuth } = useLayout()
    const { pathname, search } = useLocation()
    const navigate = useNavigate()
    const to = tileLink(tile, tables ?? NO_TABLES)
    const remember = () => rememberTile(kind, tile.id)
    const body = (
        <>
            <TileArt kind={kind} id={tile.id} />
            {kind === 'launch' && <span className="game-name">{tile.name}</span>}
        </>
    )
    if (to) return <Link to={to} state={{ from: pathname + search }} className="game-tile" aria-label={tile.name} onClick={remember}>{body}</Link>
    // As on mastan99.com a visitor is asked to log in first. After that the
    // lobby says whether the provider has the game yet.
    const open = () => {
        if (!account) return openAuth('login')
        remember()
        navigate(`/casino?q=${encodeURIComponent(tile.name)}`)
    }
    return <button type="button" className="game-tile" aria-label={tile.name} onClick={open}>{body}</button>
}

const Tiles = ({ list, kind, className }: { list: HomeTile[]; kind: TileKind; className: string }) => (
    <div className={className}>{recentFirst(kind, list, (t) => t.id).map((t) => <Tile key={t.id} tile={t} kind={kind} />)}</div>
)

// The casino tiles under the match list
export default function HomeCasino() {
    const { tables } = useLayout()
    const [favourites] = useState(readFavourites)
    const starred = useMemo(
        () => recentFirst('favourites', (tables ?? NO_TABLES).filter((t) => favourites.includes(t.id)), (t) => t.id),
        [tables, favourites],
    )
    return (
        <section className="home-casino">
            <TileArtColours />
            <Tiles list={TOP_TILES} kind="top" className="top-games" />
            <h2 className="casino-heading">New Launch</h2>
            <Tiles list={LAUNCH_TILES} kind="launch" className="launch-grid" />
            <h2 className="casino-heading">My Favourites</h2>
            {starred.length > 0 && <div className="launch-grid">{starred.map((t) => <GameTile key={t.id} table={t} section="favourites" />)}</div>}
            <h2 className="casino-heading">Our Providers</h2>
            <Tiles list={PROVIDER_TILES} kind="provider" className="provider-grid" />
        </section>
    )
}
