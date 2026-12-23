import { Link } from 'react-router-dom'
import { fmtSlashDate } from '../lib/format'
import { sportIcon } from '../lib/sports'
import type { ExchangeEvent } from '../types'
import Icon from './icons'

const MAX_CARDS = 12

export default function MatchTicker({ events, className = '' }: { events: ExchangeEvent[]; className?: string }) {
    if (!events.length) return null
    return (
        <div className={`match-cards ${className}`} aria-label="Featured matches">
            {events.slice(0, MAX_CARDS).map((e) => (
                <Link key={e.event_id} to={`/event/${e.event_id}`} className="match-card">
                    <Icon name={sportIcon(e.sport_id, e.sport_name)} size={18} className="fade" />
                    <span className="match-card-info fade">
                        <b className="match-card-name">{e.name.replace(/ v /i, ' V ')}</b>
                        <b className="match-card-date">{fmtSlashDate(e.open_date)}</b>
                    </span>
                </Link>
            ))}
        </div>
    )
}
