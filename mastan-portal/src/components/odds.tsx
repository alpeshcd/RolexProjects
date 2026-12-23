import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { fmtAmount, fmtEventDate, fmtPrice } from '../lib/format'
import { usePins } from '../lib/pins'
import { isVirtual, sportIcon } from '../lib/sports'
import type { ExchangeEvent, PriceSize } from '../types'
import Icon from './icons'

// True for a moment after `value` changes, to flash a moved price
function useFlash(value: unknown): boolean {
    const prev = useRef(value)
    const [flash, setFlash] = useState(false)
    useEffect(() => {
        if (prev.current === value) return
        const changed = prev.current !== undefined && value !== undefined
        prev.current = value
        if (!changed) return
        setFlash(true)
        const t = window.setTimeout(() => setFlash(false), 600)
        return () => window.clearTimeout(t)
    }, [value])
    return flash
}

// A price on the match page. depth 0 is the best price, 1 and 2 are paler.
export function PriceBox({ side, ps, depth = 0 }: { side: 'back' | 'lay'; ps: PriceSize | null | undefined; depth?: number }) {
    const flash = useFlash(ps?.price)
    return (
        <div className={`mk-cell ${side} d${depth}${depth ? ' depth' : ''}${flash ? ' flash' : ''}`}>
            <b>{ps ? fmtPrice(ps.price) : '-'}</b>
            <small>{ps ? String(Number(ps.size.toFixed(2))) : '0.0'}</small>
        </div>
    )
}

// A price in the match list: rate only, with the available amount on hover
function OddsCell({ side, ps }: { side: 'back' | 'lay'; ps: PriceSize | null | undefined }) {
    const flash = useFlash(ps?.price)
    return (
        <span className={`odd ${side}${flash ? ' flash' : ''}`} title={ps ? `Available: ${fmtAmount(ps.size)}` : undefined}>
            {ps && ps.price > 0 ? fmtPrice(ps.price) : '-'}
        </span>
    )
}

function EventRow({ event, showSport, pinned, onPin }: {
    event: ExchangeEvent
    showSport: boolean
    pinned: boolean
    onPin: () => void
}) {
    const { badges, event_id: id } = event
    return (
        <div className="ev-row">
            <div className="ev-game">
                {showSport && <Icon name={sportIcon(event.sport_id, event.sport_name)} size={15} className="ev-sport" />}
                <Link to={`/event/${id}`} className="ev-name" title={`${event.name} (${event.competition})`}>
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
                        aria-label={`${pinned ? 'Remove' : 'Add'} ${event.name} ${pinned ? 'from' : 'to'} Multi Market`}
                        title={pinned ? 'Remove from Multi Market' : 'Add to Multi Market'}
                    >
                        <Icon name="pin" size={14} />
                    </button>
                </span>
            </div>
            <div className="ev-cols m-only" aria-hidden="true"><b>1</b><b>X</b><b>2</b></div>
            <div className="ev-odds" aria-label="1 / X / 2 back and lay">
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

export function EventList({ events, sportOrder, empty = 'No real-time records found' }: {
    events: ExchangeEvent[]
    // Sport id -> position, when the list mixes sports
    sportOrder?: Map<number, number>
    empty?: string
}) {
    const { pins, toggle } = usePins()
    const [live, setLive] = useState(false)
    const [virtual, setVirtual] = useState(false)
    const [premium, setPremium] = useState(false)
    const [viewBy, setViewBy] = useState<'TIME' | 'COMPETITIONS'>('TIME')

    const rows = useMemo(() => {
        const rank = (e: ExchangeEvent) => sportOrder?.get(e.sport_id) ?? 99
        return events
            .filter((e) => (!live || e.inplay) && (!virtual || isVirtual(e)) && (!premium || e.badges.premium))
            .sort(
                (a, b) =>
                    rank(a) - rank(b) ||
                    (viewBy === 'COMPETITIONS' ? a.competition.localeCompare(b.competition) : 0) ||
                    Date.parse(a.open_date) - Date.parse(b.open_date),
            )
    }, [events, sportOrder, live, virtual, premium, viewBy])

    const pill = (label: string, on: boolean, set: (v: boolean) => void) => (
        <button type="button" className={`pill ${on ? 'on' : ''}`} onClick={() => set(!on)} aria-pressed={on}>
            {on ? '✓' : '-'} {label}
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
                        <option value="COMPETITIONS">COMPETITIONS</option>
                        <option value="TIME">TIME</option>
                    </select>
                </label>
            </div>
            <div className="ev-head d-only">
                <b>Game</b>
                <span className="ev-cols"><b>1</b><b>X</b><b>2</b></span>
            </div>
            {rows.map((e, i) => (
                <Fragment key={e.event_id}>
                    {viewBy === 'COMPETITIONS' && rows[i - 1]?.competition !== e.competition && (
                        <div className="competition-row">{e.competition}</div>
                    )}
                    <EventRow event={e} showSport={!!sportOrder} pinned={pins.includes(e.event_id)} onPin={() => toggle(e.event_id)} />
                </Fragment>
            ))}
            {!rows.length && <p className="no-records">{empty}</p>}
        </>
    )
}
