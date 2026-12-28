import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import BetSlip from '../components/BetSlip'
import { useLayout, usePageTitle } from '../components/Layout'
import { Bookmaker, FancyMarkets, MatchOdds, NoMarkets, type SlipPreview } from '../components/markets'
import Scoreboard from '../components/Scoreboard'
import { api } from '../lib/api'
import { useAuth } from '../auth/AuthContext'
import { fmtAmount, fmtSlashDate } from '../lib/format'
import { HORSE_ID, RACING } from '../lib/nav'
import { useIsMobile } from '../lib/useIsMobile'
import { usePolling } from '../lib/usePolling'
import type { Bet, Selection } from '../types'

const MARKET_REFRESH_MS = 1000

function OpenBets({ bets }: { bets: Bet[] }) {
    return (
        <div className="open-bets-container">
            {bets.length ? (
                <table className="mini-table">
                    <thead>
                        <tr>
                            <th>Runner</th>
                            <th className="num">Rate</th>
                            <th className="num">Stake</th>
                        </tr>
                    </thead>
                    <tbody>
                        {bets.map((b) => (
                            <tr key={b.id} className={b.side}>
                                <td>
                                    {b.runner}
                                    <small>{b.market === 'bookmaker' ? 'Bookmaker' : 'Match Odds'}</small>
                                </td>
                                <td className="num">{b.rate}</td>
                                <td className="num">{fmtAmount(b.stake)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <div className="side-empty-panel">No open bets on this match</div>
            )}
        </div>
    )
}

export default function EventPage() {
    const eventId = Number(useParams().eventId)
    const { account } = useAuth()
    const { toast, events } = useLayout()
    const mobile = useIsMobile()
    const { data: event, error, reload } = usePolling(() => api.event(eventId), MARKET_REFRESH_MS, eventId)
    // Signed-out visitors have no bets, and asking would only be refused
    const { data: bets, reload: reloadBets } = usePolling(
        () => (account ? api.bets({ status: 'open', event_id: eventId }) : Promise.resolve([])),
        5000,
        `${eventId}|${account?.id ?? ''}`,
    )
    const [selection, setSelection] = useState<Selection | null>(null)
    const [amounts, setAmounts] = useState<{ win: number; lose: number } | null>(null)
    const [tab, setTab] = useState<'odds' | 'bets'>('odds')

    const race = !!event && RACING.includes(event.sport_id)
    // "HR - RANDWICK (AUS) 26TH DEC"
    const title = event ? `${race ? `${event.sport_id === HORSE_ID ? 'HR' : 'GR'} - ` : ''}${event.name}` : 'Match'
    usePageTitle(title)

    const closeSlip = useCallback(() => {
        setSelection(null)
        setAmounts(null)
    }, [])
    // Another match opened from the ticker or search: its slip must not carry over
    useEffect(() => closeSlip(), [eventId, closeSlip])
    const onPlaced = useCallback(() => {
        closeSlip()
        reload()
        reloadBets()
    }, [closeSlip, reload, reloadBets])

    if (!event) {
        return error ? (
            <p className="empty">
                {error}. <Link to="/home">Back to matches</Link>
            </p>
        ) : (
            <p className="empty">Loading match…</p>
        )
    }

    const { match_odds, bookmaker, toss, fancy } = event.markets
    const others = events.filter((e) => e.event_id !== event.event_id && e.badges.bookmaker)
    const started = others.find((e) => e.inplay)
    const upcoming = others.find((e) => !e.inplay)
    const preview: SlipPreview | null =
        selection && amounts ? { marketId: selection.marketId, runner: selection.runner, ...amounts } : null
    const common = { canBet: event.betting_open, onPick: setSelection, preview }

    const slip = selection && (
        <>
            <div className={`slip-title ${selection.side}`}>
                <span>{selection.side}</span>
                <b>{selection.runner}</b>
                <button type="button" onClick={closeSlip} aria-label="Close bet slip">✕</button>
            </div>
            <BetSlip
                key={`${selection.marketId}|${selection.runner}|${selection.side}|${selection.rate}`}
                eventId={event.event_id}
                selection={selection}
                inplay={event.inplay}
                onChange={setAmounts}
                onCancel={closeSlip}
                onPlaced={onPlaced}
            />
        </>
    )

    return (
        <div className="event">
            <div className="event-tabs m-only">
                <button type="button" className={tab === 'odds' ? 'active' : ''} onClick={() => setTab('odds')}>ODDS</button>
                <button type="button" className={tab === 'bets' ? 'active' : ''} onClick={() => setTab('bets')}>
                    MATCHED BET ({bets?.length ?? 0})
                </button>
            </div>
            <div className="event-main">
                <div className="event-title">
                    <b>{title}</b>
                    <span>{fmtSlashDate(event.open_date, true)}</span>
                </div>
                {mobile && tab === 'bets' ? (
                    <OpenBets bets={bets ?? []} />
                ) : (
                    <>
                        {!event.betting_open && (
                            <p className="warning">Betting is paused: live odds are temporarily unavailable.</p>
                        )}
                        <Scoreboard event={event} />
                        {match_odds && (
                            <MatchOdds
                                market={match_odds}
                                raceStart={race ? event.open_date : undefined}
                                remark={race ? undefined : `${(upcoming ?? event).name} : ${(upcoming ?? event).inplay ? '' : 'Advance '}Match Bets Started`}
                                positions={event.positions[match_odds.id]}
                                {...common}
                            />
                        )}
                        {bookmaker && (
                            <Bookmaker
                                market={bookmaker}
                                remark={`${(started ?? event).name} : ${(started ?? event).inplay ? '' : 'Advance '}Match Bets Started`}
                                positions={event.positions[bookmaker.id]}
                                {...common}
                            />
                        )}
                        {toss && <Bookmaker market={toss} title="TOSS" positions={undefined} {...common} onPick={() => toast('Toss betting is not open yet', 'error')} />}
                        <FancyMarkets fancy={fancy} onPick={() => toast('Fancy betting is not open yet', 'error')} />
                        {!match_odds && !bookmaker && !toss && !fancy.length && <NoMarkets />}
                    </>
                )}
            </div>

            {!mobile && (
                <div className="event-side">
                    <div className="side-card">
                        <h2>Place Bet</h2>
                        {slip}
                    </div>
                    <div className="side-card">
                        <h2>My Bet</h2>
                        {!!bets?.length && <OpenBets bets={bets} />}
                    </div>
                </div>
            )}
            {mobile && selection && (
                <div className="slip-overlay" onClick={closeSlip}>
                    <div className="slip-sheet" onClick={(e) => e.stopPropagation()}>{slip}</div>
                </div>
            )}
        </div>
    )
}
