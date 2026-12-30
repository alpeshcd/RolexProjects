import { Fragment, useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { fmtEventDate, fmtPrice } from '../lib/format'
import { BINARY_ID, byImportance, CRICKET_ID, eventKind, isOpen, listedInplay, showsPremium, sportIcon, sportPath, videoGame, type EventKind } from '../lib/nav'
import { usePolling } from '../lib/usePolling'
import type { ExchangeEvent, PriceSize } from '../types'
import Icon from './icons'
import { useLayout } from './Layout'
import ListLoader from './ListLoader'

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

// Prices are only for reading here, as on mastan99.com: the name opens the match
function OddsCell({ side, ps }: { side: 'back' | 'lay'; ps: PriceSize | null | undefined }) {
    return <span className={`odd ${side}`}>{ps && ps.price > 0 ? fmtPrice(ps.price) : '-'}</span>
}

function EventRow({ event, pinned, onPin, showSport }: { event: ExchangeEvent; pinned: boolean; onPin: () => void; showSport: boolean }) {
    const { badges, event_id: id } = event
    const game = videoGame(event)
    return (
        <div className="ev-row">
            <div className="ev-game">
                <div className="ev-title">
                    {showSport && <Icon name={sportIcon(event.sport_id)} size={14} className="ev-sport" />}
                    <Link to={`/event/${id}`} className="ev-name">
                        <b>{game?.emoji && <span className="ev-emoji" aria-hidden="true">{game.emoji} </span>}{event.name}</b>
                        <span className="ev-slash"> / </span>
                        <span className="ev-date">{fmtEventDate(event.open_date)}</span>
                    </Link>
                    {event.sport_id === BINARY_ID && <Link to={`/event/${id}`} className="ev-click" tabIndex={-1} aria-hidden="true">☚ Click here</Link>}
                </div>
                <div className="ev-icons">
                    {isOpen(event) && <span title={event.inplay ? 'In play' : 'Betting open'}><i className="live-dot" /></span>}
                    {badges.tv && <span title="Live TV"><Icon name="tv" size={15} /></span>}
                    {badges.fancy && <span title="Fancy"><b className="ev-f">f</b></span>}
                    {badges.bookmaker && <span title="Bookmaker"><b className="ev-bm">BM</b></span>}
                    {showsPremium(event) && <span title="Premium"><b className="ev-p">P</b></span>}
                    {badges.toss && <span title="Toss"><b className="ev-t">T</b></span>}
                    {game && <span title="Virtual game"><Icon name="game" size={20} /></span>}
                    <button
                        type="button"
                        className={`ev-pin ${pinned ? 'on' : ''}`}
                        onClick={onPin}
                        aria-pressed={pinned}
                        aria-label={`${pinned ? 'Unpin' : 'Pin'} ${event.name}`}
                    >
                        <Icon name="pin" size={14} />
                    </button>
                </div>
            </div>
            <div className="ev-cols m-only"><b>1</b><b>X</b><b>2</b></div>
            <div className="ev-odds">
                {[0, 1, 2].map((i) => (
                    <Fragment key={i}>
                        <OddsCell side="back" ps={event.odds[i]?.back} />
                        <OddsCell side="lay" ps={event.odds[i]?.lay} />
                    </Fragment>
                ))}
            </div>
        </div>
    )
}

// Its sign makes one full turn anticlockwise on every press, whichever way it changes
function Pill({ kind, on, onToggle }: { kind: EventKind; on: boolean; onToggle: () => void }) {
    const [turns, setTurns] = useState(0)
    const press = () => {
        setTurns((t) => t + 1)
        onToggle()
    }
    return (
        <button type="button" className={`pill ${on ? 'on' : ''}`} onClick={press} aria-pressed={on}>
            <span aria-hidden="true" style={{ transform: `rotate(${-360 * turns}deg)` }}>{on ? '+' : '-'}</span>{kind}
        </button>
    )
}

interface Props {
    // 0 lists every sport
    sportId: number
    inplay: boolean
    // As on mastan99.com, a phone's in-play list scrolls inside its own box
    boxed: boolean
    // What follows the list waits for it, so it never jumps up into its place
    children?: ReactNode
}

export default function MatchList({ sportId, inplay, boxed, children }: Props) {
    const [searchParams] = useSearchParams()
    const competition = searchParams.get('competition')
    const { events: everything } = useLayout()
    // Pills switched on add up; none of them shows every match
    const [kinds, setKinds] = useState<EventKind[]>([])
    const [viewBy, setViewBy] = useState<'TIME' | 'COMPETITIONS'>('TIME')
    const [pins, setPins] = useState(readPins)

    const { data, error, loading } = usePolling(
        async () => {
            if (sportId) return api.events({ sport_id: sportId })
            const [running, cricket] = await Promise.all([api.events({ inplay }), api.events({ sport_id: CRICKET_ID })])
            return [...cricket, ...running.filter((e) => e.sport_id !== CRICKET_ID)]
        },
        ODDS_REFRESH_MS,
        sportId,
    )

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
        const loaded = data ?? []
        // Markets that run for days don't come with the in-play answer
        const known = new Set(loaded.map((e) => e.event_id))
        const lasting = data && !sportId ? everything.filter((e) => !known.has(e.event_id) && !e.inplay && e.sport_id !== CRICKET_ID && listedInplay(e)) : []
        const list = [...loaded, ...lasting].filter(
            (e) =>
                (!sportId || e.sport_id === sportId) &&
                (!inplay || listedInplay(e)) &&
                (!competition || e.competition === competition) &&
                (!kinds.length || kinds.includes(eventKind(e))),
        )
        const pinRank = (e: ExchangeEvent) => (pins.includes(e.event_id) ? 0 : 1)
        // With every sport in one list, cricket comes first
        const sportRank = (e: ExchangeEvent) => (e.sport_id === CRICKET_ID ? 0 : 1)
        const virtualRank = (e: ExchangeEvent) => (eventKind(e) === 'VIRTUAL' ? 1 : 0)
        return list.sort(
            (a, b) =>
                (viewBy === 'COMPETITIONS'
                    ? a.competition.localeCompare(b.competition)
                    : pinRank(a) - pinRank(b) || sportRank(a) - sportRank(b) || virtualRank(a) - virtualRank(b)) || byImportance(a, b),
        )
    }, [data, everything, inplay, sportId, competition, kinds, viewBy, pins])

    const pill = (kind: EventKind) => (
        <Pill kind={kind} on={kinds.includes(kind)} onToggle={() => setKinds((k) => (k.includes(kind) ? k.filter((x) => x !== kind) : [...k, kind]))} />
    )

    return (
        <>
            <div className="filters">
                <div className="pills">
                    {pill('LIVE')}
                    {pill('VIRTUAL')}
                    {pill('PREMIUM')}
                </div>
                <label>
                    <b>View by:</b>
                    <select value={viewBy} onChange={(e) => setViewBy(e.target.value as typeof viewBy)}>
                        <option value="COMPETITIONS">Competitions</option>
                        <option value="TIME">Time</option>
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
            {loading && <ListLoader label="Loading matches" />}
            {!loading && <div className={`ev-list ${boxed ? 'boxed' : ''}`}>
                {events.map((e, i) => (
                    <Fragment key={e.event_id}>
                        {viewBy === 'COMPETITIONS' && events[i - 1]?.competition !== e.competition && (
                            <h3 className="competition-row">{e.competition || 'Others'}</h3>
                        )}
                        <EventRow event={e} showSport={inplay} pinned={pins.includes(e.event_id)} onPin={() => togglePin(e.event_id)} />
                    </Fragment>
                ))}
                {!events.length && <p className="no-records">{error ?? 'No real-time records found'}</p>}
            </div>}
            {!loading && children}
        </>
    )
}
