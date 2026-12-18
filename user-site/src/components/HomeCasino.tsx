import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { readFavourites } from '../lib/favourites'
import type { CasinoTable } from '../types'
import { GameTile, ProviderTile } from './CasinoTiles'

const TOP_GAMES = 8
const NEW_GAMES = 12

// Casino tiles under the match list on the home page
export default function HomeCasino() {
    const [tables, setTables] = useState<CasinoTable[]>([])
    const [favourites] = useState(readFavourites)

    useEffect(() => {
        let cancelled = false
        // The match list is the point of the page: no casino, no section
        api.casinoTables().then((list) => !cancelled && setTables(list)).catch(() => undefined)
        return () => {
            cancelled = true
        }
    }, [])

    if (!tables.length) return null
    const more = tables.slice(TOP_GAMES, TOP_GAMES + NEW_GAMES)
    const starred = tables.filter((t) => favourites.includes(t.id))
    const providers = [...new Set(tables.map((t) => t.provider))]

    return (
        <section className="home-casino">
            <div className="top-games">{tables.slice(0, TOP_GAMES).map((t) => <GameTile key={t.id} table={t} plain />)}</div>
            {more.length > 0 && (
                <>
                    <h2 className="casino-heading">NEW LAUNCH</h2>
                    <div className="launch-grid">{more.map((t) => <GameTile key={t.id} table={t} />)}</div>
                </>
            )}
            <h2 className="casino-heading">MY FAVOURITES</h2>
            {starred.length > 0 && <div className="launch-grid">{starred.map((t) => <GameTile key={t.id} table={t} />)}</div>}
            <h2 className="casino-heading">OUR PROVIDERS</h2>
            <div className="provider-grid">{providers.map((p) => <ProviderTile key={p} name={p} />)}</div>
        </section>
    )
}
