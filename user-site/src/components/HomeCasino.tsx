import { useMemo, useState } from 'react'
import { readFavourites } from '../lib/favourites'
import { recentFirst } from '../lib/recents'
import type { CasinoTable } from '../types'
import { GameTile, ProviderTile } from './CasinoTiles'
import { useLayout } from './Layout'

const TOP_GAMES = 8
const NEW_GAMES = 12

// The games mastan99.com promotes, in its order. The ones the provider lists
// take these places by themselves; its other games fill what is left.
const TOP: RegExp[] = [/lightning/i, /insta ?live/i, /aviator/i, /mines/i, /chicken ?road/i, /colou?r ?prediction/i]
const NEW: RegExp[] = [
    /dhamaka/i, /patang/i, /rooster/i, /money ?heist/i, /7 ?up/i, /twist ?x/i, /instant ?rummy/i, /golden ?garuda/i,
    /skyward/i, /ice ?fishing/i, /golden ?kick/i, /fantasy/i, /muflis/i, /aviabet/i, /super ?over/i, /christmas/i,
    /dragon ?tiger ?lion/i, /cock ?fight/i,
]

function promoted(tables: CasinoTable[], names: RegExp[], count: number): CasinoTable[] {
    const found = names.flatMap((name) => tables.find((t) => name.test(t.name)) ?? [])
    return [...new Set([...found, ...tables])].slice(0, count)
}

const id = (t: CasinoTable) => t.id

// Casino tiles under the match list. No casino, no section: the matches are
// the point of the page.
export default function HomeCasino() {
    const { tables } = useLayout()
    const [favourites] = useState(readFavourites)

    const lists = useMemo(() => {
        const all = tables ?? []
        const wanted = all.filter((t) => NEW.some((n) => n.test(t.name)))
        const top = promoted(all.filter((t) => !wanted.includes(t)), TOP, TOP_GAMES)
        const launch = promoted(all.filter((t) => !top.includes(t)), NEW, NEW_GAMES)
        return {
            top: recentFirst('top', top, id),
            launch: recentFirst('launch', launch, id),
            starred: recentFirst('favourites', all.filter((t) => favourites.includes(t.id)), id),
            providers: recentFirst('providers', [...new Set(all.map((t) => t.provider))], (p) => p),
        }
    }, [tables, favourites])

    if (!tables?.length) return null
    return (
        <section className="home-casino">
            <div className="top-games">{lists.top.map((t) => <GameTile key={t.id} table={t} section="top" plain />)}</div>
            {lists.launch.length > 0 && (
                <>
                    <h2 className="casino-heading">NEW LAUNCH</h2>
                    <div className="launch-grid">{lists.launch.map((t) => <GameTile key={t.id} table={t} section="launch" />)}</div>
                </>
            )}
            <h2 className="casino-heading">MY FAVOURITES</h2>
            {lists.starred.length > 0 && (
                <div className="launch-grid">{lists.starred.map((t) => <GameTile key={t.id} table={t} section="favourites" />)}</div>
            )}
            <h2 className="casino-heading">OUR PROVIDERS</h2>
            <div className="provider-grid">{lists.providers.map((p) => <ProviderTile key={p} name={p} />)}</div>
        </section>
    )
}
