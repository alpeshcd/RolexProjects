import { Link, NavLink, useLocation } from 'react-router-dom'
import {
    CASINO_ID,
    competitionPath,
    CRICKET_ID,
    OTHER_ID,
    PREDIX_ID,
    sportPath,
    SPORTS_BOOK_ID,
    type SportNav,
} from '../lib/sports'
import Icon from './icons'

// On a phone these have their own tab in the row above the icons
const TAB_SPORTS = [CASINO_ID, SPORTS_BOOK_ID]

// Teal bar under the header on wide screens
export function SportBar({ sports, featured }: { sports: SportNav[]; featured: string | null }) {
    return (
        <nav className="sport-nav d-only" aria-label="Sports">
            <Link to="/home">Home</Link>
            {featured && (
                <Link to={competitionPath(CRICKET_ID, featured)} className="fade">
                    {featured}
                </Link>
            )}
            {sports.map((s) => (
                <Link key={s.id} to={sportPath(s.id)} className={s.highlight ? 'blink' : undefined}>
                    {s.name}
                </Link>
            ))}
        </nav>
    )
}

// The same menu on a phone: a row of main tabs, then the sports with icons
export function SportTabs({ sports, icons }: { sports: SportNav[]; icons: boolean }) {
    const { pathname } = useLocation()
    const own = [...TAB_SPORTS, PREDIX_ID, OTHER_ID].map(sportPath)
    const tab = (to: string, label: string, active = pathname === to) => (
        <Link to={to} className={`${active ? 'active' : ''} ${to === sportPath(PREDIX_ID) ? 'blink' : ''}`}>
            <span>{label}</span>
        </Link>
    )
    return (
        <>
            <nav className="main-tabs m-only" aria-label="Main tabs">
                {tab('/home', 'INPLAY')}
                {tab(sportPath(CRICKET_ID), 'SPORTS', pathname.startsWith('/sport/') && !own.includes(pathname))}
                {tab(sportPath(CASINO_ID), 'CASINO')}
                {tab(sportPath(SPORTS_BOOK_ID), 'SPORTS BOOK')}
                {tab(sportPath(PREDIX_ID), 'PREDIX')}
                {tab(sportPath(OTHER_ID), 'OTHERS')}
            </nav>
            {icons && (
                <nav className="sport-tabs m-only" aria-label="Sports">
                    {sports.filter((s) => !TAB_SPORTS.includes(s.id)).map((s) => (
                        <NavLink key={s.id} to={sportPath(s.id)} className={({ isActive }) => `${isActive ? 'active' : ''} ${s.highlight ? 'blink' : ''}`}>
                            <Icon name={s.icon} size={20} />
                            <span>{s.name}</span>
                            {s.highlight && <em>NEW</em>}
                        </NavLink>
                    ))}
                </nav>
            )}
        </>
    )
}
