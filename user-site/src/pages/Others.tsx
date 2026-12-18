import { Link } from 'react-router-dom'
import Icon, { type IconName } from '../components/icons'
import { usePageTitle } from '../components/Layout'
import { BINARY_ID, sportPath } from '../lib/nav'

const TILES: { name: string; to: string; icon: IconName; hue: number }[] = [
    { name: 'BINARY', to: sportPath(BINARY_ID), icon: 'predix', hue: 205 },
    { name: 'Worli Matka', to: '/casino?q=worli', icon: 'cards', hue: 28 },
]

// The phone menu's OTHERS tab: big picture links, as on mastan99.com
export default function Others() {
    usePageTitle('Others')
    return (
        <div className="others">
            {TILES.map((t) => (
                <Link key={t.name} to={t.to} style={{ '--hue': t.hue } as React.CSSProperties}>
                    <Icon name={t.icon} size={96} />
                    <b>{t.name}</b>
                </Link>
            ))}
        </div>
    )
}
