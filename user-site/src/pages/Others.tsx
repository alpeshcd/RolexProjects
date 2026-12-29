import { Link } from 'react-router-dom'
import { ArtColours } from '../components/artPieces'
import { usePageTitle } from '../components/Layout'
import TileArt from '../components/TileArt'
import { BINARY_ID, sportPath } from '../lib/nav'

const POSTERS = [
    { id: 'binary', name: 'BINARY', to: sportPath(BINARY_ID) },
    { id: 'matka', name: 'Worli Matka', to: '/casino?q=worli' },
]

// The phone menu's OTHERS tab: big picture links, as on mastan99.com
export default function Others() {
    usePageTitle('Others')
    return (
        <div className="others">
            <ArtColours />
            {POSTERS.map((p) => (
                <Link key={p.id} to={p.to}>
                    <TileArt kind="poster" id={p.id} />
                    <b>{p.name}</b>
                </Link>
            ))}
        </div>
    )
}
