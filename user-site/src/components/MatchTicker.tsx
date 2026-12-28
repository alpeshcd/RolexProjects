import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { fmtSlashDate } from '../lib/format'
import { byImportance, CRICKET_ID, eventKind, listedInplay, sportIcon } from '../lib/nav'
import type { ExchangeEvent } from '../types'
import Icon from './icons'

const MAX_CARDS = 15

export default function MatchTicker({ events, className = '' }: { events: ExchangeEvent[]; className?: string }) {
    // The cricket of the day, as on mastan99.com; any sport when there is none
    const cards = useMemo(() => {
        const cricket = events.filter((e) => e.sport_id === CRICKET_ID && eventKind(e) === 'LIVE' && listedInplay(e))
        return (cricket.length ? cricket : events.filter((e) => eventKind(e) === 'LIVE')).sort(byImportance).slice(0, MAX_CARDS)
    }, [events])
    if (!cards.length) return null
    return (
        <div className={`ticker scroll-x ${className}`} aria-label="Featured matches">
            {cards.map((ev) => (
                <Link key={ev.event_id} to={`/event/${ev.event_id}`} className="ticker-card">
                    <Icon name={sportIcon(ev.sport_id)} size={16} />
                    <span className="ticker-info">
                        <b className="ticker-name">{ev.name.replace(/ v /i, ' V ')}</b>
                        <b className="ticker-date">{fmtSlashDate(ev.open_date)}</b>
                    </span>
                </Link>
            ))}
        </div>
    )
}
