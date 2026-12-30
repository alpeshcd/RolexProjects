import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import BetSlip, { decimalOdds } from '../components/BetSlip'
import Icon from '../components/icons'
import { useLayout, usePageTitle } from '../components/Layout'
import { Bookmaker, FancyMarkets, MatchOdds, NoMarkets, type SlipPreview } from '../components/markets'
import Scoreboard from '../components/Scoreboard'
import { api } from '../lib/api'
import { useAuth } from '../auth/AuthContext'
import { fmtAmount, fmtSlashDate } from '../lib/format'
import { CRICKET_ID, HORSE_ID, RACING, sportPath } from '../lib/nav'
import { quickStakes } from '../lib/stakes'
import { useIsMobile } from '../lib/useIsMobile'
import { usePolling } from '../lib/usePolling'
import type { Bet, Selection } from '../types'

const MARKET_REFRESH_MS = 1000
const COCK_FIGHT_ID = 99912

// The bets list beside the markets, as on mastan99.com
function MyBets({ bets }: { bets: Bet[] }) {
    return (
        <table className="my-bets">
            <thead>
                <tr>
                    <th>Nation</th>
                    <th>Odds</th>
                    <th>Stake</th>
                </tr>
            </thead>
            <tbody>
                {bets.length ? (
                    bets.map((b) => (
                        <tr key={b.id} className={b.side}>
                            <td>{b.runner}</td>
                            <td>{b.rate}</td>
                            <td>{fmtAmount(b.stake)}</td>
                        </tr>
                    ))
                ) : (
                    <tr>
                        <td colSpan={3}>No records Found</td>
                    </tr>
                )}
            </tbody>
        </table>
    )
}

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
    const { account, setAccount } = useAuth()
    const { toast, events, openAuth, guardSport } = useLayout()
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
    const [tv, setTv] = useState(false)
    // Phone only: the SCORE button in the tab bar hides and shows the scoreboard
    const [showScore, setShowScore] = useState(true)
    // 1 Click Betting: with a stake chosen, a click on a rate places the bet at once
    const [oneClick, setOneClick] = useState(false)
    const [oneClickStake, setOneClickStake] = useState<number | null>(null)
    const [stakes] = useState(quickStakes)
    const [placing, setPlacing] = useState(false)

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

    const placeAtOnce = async (sel: Selection) => {
        if (!account) {
            openAuth('login')
            return
        }
        if (!oneClickStake) {
            toast('Choose a 1 Click Betting stake first', 'error')
            return
        }
        if (oneClickStake < sel.min || oneClickStake > sel.max) {
            toast(`Stake must be between ${fmtAmount(sel.min)} and ${fmtAmount(sel.max)}`, 'error')
            return
        }
        if (placing) return
        setPlacing(true)
        try {
            const res = await api.placeBet({
                event_id: event.event_id,
                market_type: sel.marketType,
                market_id: sel.marketId,
                selection: sel.runner,
                side: sel.side,
                odds: Number(decimalOdds(sel, sel.rate).toFixed(2)),
                stake: oneClickStake,
            })
            setAccount(res.account)
            toast(`Bet placed: ${sel.side === 'back' ? 'Back' : 'Lay'} ${sel.runner} @ ${sel.rate} for ${fmtAmount(oneClickStake)}`)
            onPlaced()
        } catch (err) {
            toast(err instanceof Error ? err.message : 'Bet could not be placed', 'error')
        } finally {
            setPlacing(false)
        }
    }

    const { match_odds, bookmaker, toss, fancy } = event.markets
    const others = events.filter((e) => e.event_id !== event.event_id && e.badges.bookmaker)
    const started = others.find((e) => e.inplay)
    const upcoming = others.find((e) => !e.inplay)
    const preview: SlipPreview | null =
        selection && amounts ? { marketId: selection.marketId, runner: selection.runner, ...amounts } : null
    const onPick = (sel: Selection) => (oneClick && !mobile ? void placeAtOnce(sel) : setSelection(sel))
    const common = { canBet: event.betting_open, onPick, preview }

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
            <Link to={sportPath(COCK_FIGHT_ID)} onClick={guardSport(COCK_FIGHT_ID)} className="side-cockfight m-cockfight m-only">
                <Icon name="pointRight" size={20.84} /> CockFight
            </Link>
            <div className="event-tabs m-only">
                <button type="button" className={tab === 'odds' ? 'active' : ''} onClick={() => setTab('odds')}>ODDS</button>
                <button type="button" className={tab === 'bets' ? 'active' : ''} onClick={() => setTab('bets')}>
                    MATCHED BET ({bets?.length ?? 0})
                </button>
                {event.score && (
                    <button type="button" className="event-tab-icon tab-score" onClick={() => setShowScore((v) => !v)} aria-pressed={showScore} aria-label="Scoreboard">
                        <Icon name="scoreChart" size={30} />
                    </button>
                )}
                {event.badges.tv && (
                    <button type="button" className="event-tab-icon tab-tv" onClick={() => setTv((v) => !v)} aria-pressed={tv} aria-label="Live stream">
                        <Icon name="liveTv" size={22.5} />
                    </button>
                )}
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
                        {mobile && tv && <div className="side-live-tv">The live stream is not available right now.</div>}
                        {(!mobile || showScore) && <Scoreboard event={event} />}
                        {match_odds && (
                            <MatchOdds
                                market={match_odds}
                                raceStart={race ? event.open_date : undefined}
                                cashout={event.sport_id === CRICKET_ID}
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
                    <Link to={sportPath(COCK_FIGHT_ID)} onClick={guardSport(COCK_FIGHT_ID)} className="side-cockfight">
                        <Icon name="pointRight" size={20.76} /> CockFight
                    </Link>
                    {event.badges.tv && (
                        <div className="side-card side-live">
                            <h2>
                                Live Match
                                <button type="button" onClick={() => setTv((v) => !v)} aria-expanded={tv}>
                                    <Icon name="liveTv" size={20} /> live stream started
                                </button>
                            </h2>
                            {tv && <div className="side-live-tv">The live stream is not available right now.</div>}
                        </div>
                    )}
                    <div className="side-card">
                        <h2>
                            <label className="side-one-click">
                                <input
                                    type="checkbox"
                                    checked={oneClick}
                                    onChange={(e) => {
                                        setOneClick(e.target.checked)
                                        if (e.target.checked) closeSlip()
                                    }}
                                />
                                1 Click Betting
                            </label>
                        </h2>
                        {oneClick && (
                            <div className="quick-stakes one-click-stakes">
                                {stakes.map((st, i) => (
                                    <button type="button" key={i} className={oneClickStake === st.value ? 'active' : ''} onClick={() => setOneClickStake(st.value)}>
                                        {st.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="side-card">
                        <h2>Place Bet</h2>
                        {slip}
                    </div>
                    <div className="side-card">
                        <h2>My Bet</h2>
                        <MyBets bets={bets ?? []} />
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
