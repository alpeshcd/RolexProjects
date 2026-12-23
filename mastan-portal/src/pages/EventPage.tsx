import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import BetsPanel from '../components/BetsPanel'
import Icon from '../components/icons'
import { usePageTitle } from '../components/Layout'
import { BookmakerTable, FancyTable, LastDigitTable, MatchOddsTable } from '../components/markets'
import Scoreboard from '../components/Scoreboard'
import { api } from '../lib/api'
import { fmtSlashDate } from '../lib/format'
import { usePins } from '../lib/pins'
import { usePolling } from '../lib/usePolling'

const MARKET_REFRESH_MS = 1000

export default function EventPage() {
    const eventId = Number(useParams().eventId)
    const { data: event, error } = usePolling(() => api.event(eventId), MARKET_REFRESH_MS, eventId)
    const { pins, toggle } = usePins()
    const { data: bets } = usePolling(() => api.bets(eventId), 5000, eventId)
    // On a phone the prices and the bets take turns; wider screens show both
    const [tab, setTab] = useState<'odds' | 'bets'>('odds')
    usePageTitle('')

    if (!event) {
        return error ? (
            <div className="error-box">
                {error}. <Link to="/home">Back to In-Play</Link>
            </div>
        ) : (
            <div className="loading">Loading match…</div>
        )
    }

    const { match_odds, bookmaker, fancy, last_digit } = event.markets
    const pinned = pins.includes(event.event_id)
    const hasMarkets = match_odds || bookmaker || fancy.length || last_digit

    return (
        <div className={`event-page show-${tab}`}>
            <div className="event-tabs m-only" role="tablist">
                <button type="button" role="tab" aria-selected={tab === 'odds'} onClick={() => setTab('odds')}>
                    ODDS
                </button>
                <button type="button" role="tab" aria-selected={tab === 'bets'} onClick={() => setTab('bets')}>
                    MATCHED BET ({bets?.length ?? 0})
                </button>
            </div>
            <div className="event-title">
                <button
                    type="button"
                    className={`event-pin${pinned ? ' on' : ''}`}
                    onClick={() => toggle(event.event_id)}
                    aria-pressed={pinned}
                    aria-label={pinned ? 'Remove from Multi Market' : 'Add to Multi Market'}
                    title={pinned ? 'Remove from Multi Market' : 'Add to Multi Market'}
                >
                    <Icon name="pin" size={16} />
                </button>
                <h1>{event.name}</h1>
                <span className="event-date">{fmtSlashDate(event.open_date, true)}</span>
            </div>
            {error && <div className="stale-note">Live update failed: {error}. Showing the last prices.</div>}
            <div className="event-layout">
                <div className="event-main">
                    <Scoreboard event={event} />
                    {match_odds && <MatchOddsTable market={match_odds} />}
                    {bookmaker && <BookmakerTable market={bookmaker} />}
                    {fancy.length > 0 && <FancyTable lines={fancy} />}
                    {last_digit && <LastDigitTable market={last_digit} />}
                    {!hasMarkets && <div className="empty-panel">No markets are open for this event right now.</div>}
                </div>
                <div className="event-side">
                    <BetsPanel bets={bets ?? []} />
                </div>
            </div>
        </div>
    )
}
