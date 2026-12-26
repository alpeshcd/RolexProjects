import { Fragment, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { fmtEventDate, fmtPrice } from '../lib/format'
import { BINARY_ID, sportIcon, sportPath } from '../lib/nav'
import { usePolling } from '../lib/usePolling'
import type { ExchangeEvent, PriceSize } from '../types'
import Icon from './icons'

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

const isSimulated = (e: ExchangeEvent) => /\bSRL\b/.test(`${e.name} ${e.competition}`)

// The cricket list also carries computer games. mastan99.com puts a picture
// before their names: T10 games, super overs ("SO") and fights.
function videoGame(e: ExchangeEvent): { emoji: string } | null {
    if (e.sport_id !== 4 || isSimulated(e)) return null
    if (/^\p{Extended_Pictographic}/u.test(e.name)) return { emoji: '' }
    if (/\bT10\b/.test(e.name)) return { emoji: '🎮' }
    if (/\bSO\b/.test(e.name)) return { emoji: '🏏' }
    const names = e.name.split(/ vs?\.? /i)
    if (names.length === 2 && names.every((n) => /[A-Z]{2}/.test(n) && n === n.toUpperCase())) return { emoji: '🥊' }
    return null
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
                {showSport && <Icon name={sportIcon(event.sport_id)} size={14} className="ev-sport" />}
                <Link to={`/event/${id}`} className="ev-name">
                    <b>{game?.emoji && <span className="ev-emoji" aria-hidden="true">{game.emoji} </span>}{event.name}</b>
                    <span className="ev-slash"> / </span>
                    <span className="ev-date">{fmtEventDate(event.open_date)}</span>
                </Link>
                {event.sport_id === BINARY_ID && <Link to={`/event/${id}`} className="ev-click" tabIndex={-1} aria-hidden="true">☚ Click here</Link>}
                <div className="ev-icons">
                    {event.inplay && <span title="In play"><i className="live-dot" /></span>}
                    {badges.tv && <span title="Live TV"><Icon name="tv" size={15} /></span>}
                    {badges.fancy && <span title="Fancy"><b className="ev-f">f</b></span>}
                    {badges.bookmaker && <span title="Bookmaker"><b className="ev-bm">BM</b></span>}
                    {badges.premium && <span title="Premium"><b className="ev-p">P</b></span>}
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

interface Props {
    // 0 lists every sport
    sportId: number
    inplay: boolean
    // As on mastan99.com, a phone's in-play list scrolls inside its own box
    boxed: boolean
}

export default function MatchList({ sportId, inplay, boxed }: Props) {
    const [searchParams] = useSearchParams()
    const competition = searchParams.get('competition')
    const [live, setLive] = useState(false)
    const [virtual, setVirtual] = useState(false)
    const [premium, setPremium] = useState(false)
    const [viewBy, setViewBy] = useState<'TIME' | 'COMPETITIONS'>('TIME')
    const [pins, setPins] = useState(readPins)

    // One in-play answer covers every sport, so moving between them stays instant
    const { data, error, loading } = usePolling(
        () => api.events(inplay ? { inplay } : { sport_id: sportId }),
        ODDS_REFRESH_MS,
        inplay ? 'inplay' : sportId,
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
        const list = (data ?? []).filter(
            (e) =>
                (!sportId || e.sport_id === sportId) &&
                (!competition || e.competition === competition) &&
                (!live || e.inplay) &&
                (!virtual || isSimulated(e) || videoGame(e)) &&
                (!premium || e.badges.premium),
        )
        const pinRank = (e: ExchangeEvent) => (pins.includes(e.event_id) ? 0 : 1)
        // With every sport in one list, cricket comes first
        const sportRank = (e: ExchangeEvent) => (e.sport_id === 4 ? 0 : 1)
        return list.sort(
            (a, b) =>
                (viewBy === 'COMPETITIONS' ? a.competition.localeCompare(b.competition) : pinRank(a) - pinRank(b) || sportRank(a) - sportRank(b)) ||
                Date.parse(a.open_date) - Date.parse(b.open_date),
        )
    }, [data, sportId, competition, live, virtual, premium, viewBy, pins])

    const pill = (label: string, on: boolean, set: (v: boolean) => void) => (
        <button type="button" className={`pill ${on ? 'on' : ''}`} onClick={() => set(!on)} aria-pressed={on}>
            {on ? '+' : '-'} {label}
        </button>
    )

    return (
        <>
            <div className="filters">
                {pill('LIVE', live, setLive)}
                {pill('VIRTUAL', virtual, setVirtual)}
                {pill('PREMIUM', premium, setPremium)}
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
            <div className={`ev-list ${boxed ? 'boxed' : ''}`}>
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
        </>
    )
}
