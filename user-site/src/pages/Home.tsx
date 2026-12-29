import type { ReactNode } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import HomeCasino from '../components/HomeCasino'
import { useLayout, usePageTitle } from '../components/Layout'
import MatchList from '../components/MatchList'
import MatchTicker from '../components/MatchTicker'
import RaceList from '../components/RaceList'
import { CASINO_ID, RACING, SPORTS, SPORTS_BOOK_ID, sportPath } from '../lib/nav'
import { useIsMobile } from '../lib/useIsMobile'

// The tabs over the match list; 0 is everything in play
const TABS = [
    { id: 0, name: 'Inplay' },
    ...SPORTS.slice(0, 5),
    { id: CASINO_ID, name: 'Casino' },
    ...SPORTS.slice(5),
]

// The lists with the casino games under them, as on mastan99.com: everything in
// play, cricket, football and tennis
const CASINO_BELOW = [0, 4, 1, 2]

export default function Home() {
    const params = useParams()
    const [searchParams] = useSearchParams()
    const { events, guardSport } = useLayout()
    const mobile = useIsMobile()
    // The address is the only record of the open sport, so menus, tabs and the
    // back button always agree with the list. /sport/4 is a sport's own page,
    // /home?sport=4 the same sport under the home page's tabs.
    const pageSport = Number(params.sportId) || 0
    const home = !pageSport
    // A phone's in-play page lists one sport at a time, cricket first
    const sportId = pageSport || Number(searchParams.get('sport')) || (mobile ? 4 : 0)
    const name = sportId === SPORTS_BOOK_ID ? 'Sports Book' : TABS.find((t) => t.id === sportId)?.name ?? 'Sport'
    usePageTitle(sportId && !(home && mobile) ? name : 'In-Play')

    // The casino is a page of its own, without the ticker and the tabs
    if (sportId === CASINO_ID) return <Navigate to={sportPath(CASINO_ID)} replace />

    let body: ReactNode
    if (RACING.includes(sportId)) body = <RaceList key={sportId} sportId={sportId} />
    else {
        body = (
            <MatchList sportId={sportId} inplay={home && (mobile || !sportId)} boxed={home}>
                {CASINO_BELOW.includes(sportId) && <HomeCasino />}
            </MatchList>
        )
    }

    return (
        <div className="home">
            <MatchTicker events={events} className="d-only" />
            <nav className="sub-tabs scroll-x d-only" aria-label="Sports">
                {home ? (
                    TABS.map((t) => (
                        <Link
                            key={t.id}
                            to={t.id === CASINO_ID ? sportPath(CASINO_ID) : t.id ? `/home?sport=${t.id}` : '/home'}
                            onClick={guardSport(t.id)}
                            className={t.id === sportId ? 'active' : ''}
                            aria-current={t.id === sportId ? 'page' : undefined}
                        >
                            {t.name}
                        </Link>
                    ))
                ) : (
                    <Link to={`/sport/${sportId}`} className="active" aria-current="page">{name}</Link>
                )}
            </nav>
            {body}
        </div>
    )
}
