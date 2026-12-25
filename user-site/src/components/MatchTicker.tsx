import { Link } from 'react-router-dom'
import { fmtSlashDate } from '../lib/format'
import { sportIcon } from '../lib/nav'
import type { ExchangeEvent } from '../types'
import Icon from './icons'

const MAX_CARDS = 15

export default function MatchTicker({ events, className = '' }: { events: ExchangeEvent[]; className?: string }) {
    if (!events.length) return null
    return (
        <div className={`ticker scroll-x ${className}`} aria-label="Featured matches">
            {events.slice(0, MAX_CARDS).map((ev) => (
                <Link key={ev.event_id} to={`/event/${ev.event_id}`} className="ticker-card">
                    <Icon name={sportIcon(ev.sport_id)} size={18} />
                    <span className="ticker-info">
                        <b className="ticker-name">{ev.name.replace(/ v /i, ' V ')}</b>
                        <b className="ticker-date">{fmtSlashDate(ev.open_date)}</b>
                    </span>
                </Link>
            ))}
        </div>
    )
}
