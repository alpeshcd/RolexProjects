import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { readFavourites } from '../lib/favourites'
import { gamePicture } from '../lib/pictures'
import { recentFirst, rememberTile } from '../lib/recents'
import { LAUNCH_TILES, PROVIDER_TILES, tileLink, TOP_TILES, type HomeTile } from '../lib/tiles'
import type { CasinoTable } from '../types'
import { ArtColours } from './artPieces'
import { GameTile, useMissingGame } from './CasinoTiles'
import { useLayout } from './Layout'
import TileArt, { type TileKind } from './TileArt'

const NO_TABLES: CasinoTable[] = []

function Tile({ tile, kind }: { tile: HomeTile; kind: TileKind }) {
    const { tables } = useLayout()
    const { pathname, search } = useLocation()
    const missing = useMissingGame()
    // A tile that stands for one game wears that game's picture
    const picture = tile.game && gamePicture(tile.name)
    const to = tileLink(tile, tables ?? NO_TABLES)
    const body = (
        <>
            {picture ? <img src={picture} alt="" loading="lazy" /> : <TileArt kind={kind} id={tile.id} />}
            {kind === 'launch' && <span className="game-name">{tile.name}</span>}
        </>
    )
    if (to) return <Link to={to} state={{ from: pathname + search }} className="game-tile" aria-label={tile.name} onClick={() => rememberTile(kind, tile.id)}>{body}</Link>
    return <button type="button" className="game-tile" aria-label={tile.name} onClick={() => missing(tile.name)}>{body}</button>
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
            <ArtColours />
            <Tiles list={TOP_TILES} kind="top" className="top-games" />
            <h2 className="casino-heading"><span>New Launch</span></h2>
            <Tiles list={LAUNCH_TILES} kind="launch" className="launch-grid" />
            <h2 className="casino-heading"><span>My Favourites</span></h2>
            {starred.length > 0 && <div className="launch-grid">{starred.map((t) => <GameTile key={t.id} table={t} section="favourites" />)}</div>}
            <h2 className="casino-heading"><span>Our Providers</span></h2>
            <Tiles list={PROVIDER_TILES} kind="provider" className="provider-grid" />
        </section>
    )
}
