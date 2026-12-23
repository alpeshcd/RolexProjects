import { useMemo } from 'react'
import { Link, NavLink, useParams, useSearchParams } from 'react-router-dom'
import { usePageTitle } from '../components/Layout'
import MatchTicker from '../components/MatchTicker'
import { EventList } from '../components/odds'
import { api } from '../lib/api'
import { menuSports, SPORTS_BOOK_ID, sportPath } from '../lib/sports'
import { usePolling } from '../lib/usePolling'

const ODDS_REFRESH_MS = 2000

// "/home" lists everything in play; "/sport/:id" one sport, optionally
// narrowed to a tournament with ?competition=
export default function Home() {
    const { sportId } = useParams()
    const sid = sportId ? Number(sportId) : undefined
    const competition = useSearchParams()[0].get('competition')
    const { data, error, loading } = usePolling(
        () => (sid ? api.events({ sport_id: sid }) : api.events({ inplay: true })),
        ODDS_REFRESH_MS,
        sid ?? 'inplay',
    )
    const { data: feedSports } = usePolling(api.sports, 60000)
    const sports = useMemo(() => menuSports(feedSports ?? []), [feedSports])
    const sportName = sports.find((s) => s.id === sid)?.name ?? 'Sport'
    usePageTitle('')

    const sportOrder = useMemo(() => new Map(sports.map((s, i) => [s.id, i])), [sports])
    const events = useMemo(
        () => (data ?? []).filter((e) => !competition || e.competition === competition),
        [data, competition],
    )
    const featured = useMemo(
        () => [...events].sort((a, b) => (sportOrder.get(a.sport_id) ?? 99) - (sportOrder.get(b.sport_id) ?? 99)),
        [events, sportOrder],
    )

    return (
        <>
            <MatchTicker events={featured} className="d-only" />
            <nav className="sub-tabs d-only" aria-label="Sports">
                {sid ? (
                    <NavLink to={sportPath(sid)}>{sportName}</NavLink>
                ) : (
                    <>
                        <NavLink to="/home">Inplay</NavLink>
                        {sports.filter((s) => s.id !== SPORTS_BOOK_ID).map((s) => <NavLink key={s.id} to={sportPath(s.id)}>{s.name}</NavLink>)}
                    </>
                )}
            </nav>
            {competition && sid && (
                <div className="competition-bar">
                    <b>{competition}</b>
                    <Link to={sportPath(sid)}>Show all</Link>
                </div>
            )}
            {error && data && <div className="stale-note">Live update failed: {error}. Showing the last prices.</div>}
            <EventList
                events={events}
                sportOrder={sid ? undefined : sportOrder}
                empty={loading ? 'Loading matches…' : error ?? undefined}
            />
        </>
    )
}
