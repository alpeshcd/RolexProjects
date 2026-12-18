import { Fragment, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import HomeCasino from '../components/HomeCasino'
import Icon from '../components/icons'
import { useLayout, usePageTitle } from '../components/Layout'
import MatchTicker from '../components/MatchTicker'
import { api } from '../lib/api'
import { fmtEventDate, fmtPrice } from '../lib/format'
import { SPORTS, SPORTS_BOOK_ID, sportIcon, sportPath } from '../lib/nav'
import { useIsMobile } from '../lib/useIsMobile'
import { usePolling } from '../lib/usePolling'
import type { ExchangeEvent, PriceSize } from '../types'

const ODDS_REFRESH_MS = 3000
const PINS_KEY = 'pinned-matches'

function readPins(): number[] {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(PINS_KEY) ?? '[]')
        return Array.isArray(saved) ? saved.filter((n): n is number => typeof n === 'number') : []
    } catch {
        return []
    }
}

const isVirtual = (e: ExchangeEvent) => /SRL|T10/.test(`${e.name} ${e.competition}`)

function OddsCell({ side, ps, eventId }: { side: 'back' | 'lay'; ps: PriceSize | null | undefined; eventId: number }) {
    return (
        <Link to={`/event/${eventId}`} className={`odd ${side}`} tabIndex={-1}>
            {ps && ps.price > 0 ? fmtPrice(ps.price) : '-'}
        </Link>
    )
}

function EventRow({ event, pinned, onPin, showSport }: { event: ExchangeEvent; pinned: boolean; onPin: () => void; showSport: boolean }) {
    const { badges, event_id: id } = event
    return (
        <div className="ev-row">
            <div className="ev-game">
                {showSport && <Icon name={sportIcon(event.sport_id)} size={15} className="ev-sport" />}
                <Link to={`/event/${id}`} className="ev-name">
                    <b>{event.name}</b>
                    <span className="ev-slash"> / </span>
                    <span className="ev-date">{fmtEventDate(event.open_date)}</span>
                </Link>
                <span className="ev-icons">
                    {event.inplay && <span className="live-dot" title="In play" />}
                    {badges.tv && <Icon name="tv" size={15} />}
                    {badges.fancy && <b className="ev-f" title="Fancy">f</b>}
                    {badges.bookmaker && <b className="ev-bm" title="Bookmaker">BM</b>}
                    {badges.premium && <b className="ev-p" title="Premium">P</b>}
                    {isVirtual(event) && <Icon name="game" size={16} />}
                    <button
                        type="button"
                        className={`ev-pin ${pinned ? 'on' : ''}`}
                        onClick={onPin}
                        aria-pressed={pinned}
                        aria-label={`${pinned ? 'Unpin' : 'Pin'} ${event.name}`}
                    >
                        <Icon name="pin" size={14} />
                    </button>
                </span>
            </div>
            <div className="ev-cols m-only"><b>1</b><b>X</b><b>2</b></div>
            <div className="ev-odds">
                {[0, 1, 2].map((i) => (
                    <Fragment key={i}>
                        <OddsCell side="back" ps={event.odds[i]?.back} eventId={id} />
                        <OddsCell side="lay" ps={event.odds[i]?.lay} eventId={id} />
                    </Fragment>
                ))}
            </div>
        </div>
    )
}

export default function Home() {
    const params = useParams()
    const [searchParams] = useSearchParams()
    const { events: tickerEvents, guardSport } = useLayout()
    const mobile = useIsMobile()
    // The address is the only record of the open sport, so menus, tabs and the
    // back button always agree with the list
    const sportId = Number(params.sportId) || undefined
    const competition = searchParams.get('competition')

    const [live, setLive] = useState(false)
    const [virtual, setVirtual] = useState(false)
    const [premium, setPremium] = useState(false)
    const [viewBy, setViewBy] = useState<'TIME' | 'COMPETITIONS'>('TIME')
    const [pins, setPins] = useState(readPins)

    const inplay = !sportId
    // A phone lists one in-play sport at a time, picked in the icon tabs
    const inplaySport = inplay && mobile ? Number(searchParams.get('sport')) || 4 : undefined
    const { data, error, loading } = usePolling(
        () => api.events({ sport_id: sportId, inplay }),
        ODDS_REFRESH_MS,
        sportId ?? 'inplay',
    )
    const sportName = sportId === SPORTS_BOOK_ID ? 'Sports Book' : SPORTS.find((s) => s.id === sportId)?.name
    usePageTitle(sportName ?? 'In-Play')

    const togglePin = (id: number) => {
        const next = pins.includes(id) ? pins.filter((p) => p !== id) : [...pins, id]
        setPins(next)
        try {
            localStorage.setItem(PINS_KEY, JSON.stringify(next))
        } catch {
            // Storage blocked: the pin lasts until the page is closed
        }
    }

    const events = useMemo(() => {
        const list = (data ?? []).filter(
            (e) =>
                (!inplaySport || e.sport_id === inplaySport) &&
                (!competition || e.competition === competition) &&
                (!live || e.inplay) &&
                (!virtual || isVirtual(e)) &&
                (!premium || e.badges.premium),
        )
        const pinRank = (e: ExchangeEvent) => (pins.includes(e.event_id) ? 0 : 1)
        return list.sort(
            (a, b) =>
                (viewBy === 'COMPETITIONS' ? a.competition.localeCompare(b.competition) : pinRank(a) - pinRank(b)) ||
                Date.parse(a.open_date) - Date.parse(b.open_date),
        )
    }, [data, inplaySport, competition, live, virtual, premium, viewBy, pins])

    const sportTab = (s: (typeof SPORTS)[number]) => (
        <Link key={s.id} to={sportPath(s.id)} onClick={guardSport(s.id)}>{s.name}</Link>
    )
    const pill = (label: string, on: boolean, set: (v: boolean) => void) => (
        <button type="button" className={`pill ${on ? 'on' : ''}`} onClick={() => set(!on)} aria-pressed={on}>
            {on ? '✓' : '-'} {label}
        </button>
    )

    return (
        <div className="home">
            <MatchTicker events={tickerEvents} className="d-only" />

            <nav className="sub-tabs d-only" aria-label="Sports">
                {inplay ? (
                    <>
                        <Link to="/home" className="active">INPLAY</Link>
                        {SPORTS.slice(0, 5).map(sportTab)}
                        <Link to="/casino">Casino</Link>
                        {SPORTS.slice(5).map(sportTab)}
                    </>
                ) : (
                    <Link to={sportPath(sportId)} className="active">{sportName ?? 'Sport'}</Link>
                )}
            </nav>

            <div className="filters">
                {pill('LIVE', live, setLive)}
                {pill('VIRTUAL', virtual, setVirtual)}
                {pill('PREMIUM', premium, setPremium)}
                <label>
                    <b>View by:</b>
                    <select value={viewBy} onChange={(e) => setViewBy(e.target.value as typeof viewBy)}>
                        <option value="COMPETITIONS">Competitions</option>
                        <option value="TIME">TIME</option>
                    </select>
                </label>
            </div>

            {competition && (
                <div className="competition-bar">
                    <b>{competition}</b>
                    <Link to={sportId ? sportPath(sportId) : '/home'}>Show all</Link>
                </div>
            )}

            <div className="ev-head d-only">
                <b>Game</b>
                <span className="ev-cols"><b>1</b><b>X</b><b>2</b></span>
            </div>
            <div className={`ev-list ${inplay ? 'boxed' : ''}`}>
                {events.map((e, i) => (
                    <Fragment key={e.event_id}>
                        {viewBy === 'COMPETITIONS' && events[i - 1]?.competition !== e.competition && (
                            <div className="competition-row">{e.competition}</div>
                        )}
                        <EventRow event={e} showSport={inplay} pinned={pins.includes(e.event_id)} onPin={() => togglePin(e.event_id)} />
                    </Fragment>
                ))}
                {!events.length && (
                    <p className="no-records">{loading ? 'Loading matches…' : error ?? 'No real-time records found'}</p>
                )}
            </div>

            {inplay && <HomeCasino />}
        </div>
    )
}
