import { useRef, useState } from 'react'
import stadium from '../assets/score-stadium.svg'
import type { BallGameScore, CricketScore, EventDetail } from '../types'
import Icon from './icons'
import { useIsMobile } from '../lib/useIsMobile'

function RunRateChart({ series, maxOvers }: { series: number[]; maxOvers: number }) {
    // Scales with the panel width; label sizes are in these units
    const W = 1000
    const H = 150
    const pad = { l: 40, r: 16, t: 14, b: 30 }
    const xMax = Math.min(maxOvers, Math.max(20, Math.ceil((series.length + 5) / 10) * 10))
    const yMax = Math.max(5, Math.ceil(Math.max(0, ...series)) + 1)
    const x = (over: number) => pad.l + (over / xMax) * (W - pad.l - pad.r)
    const y = (rr: number) => pad.t + (1 - rr / yMax) * (H - pad.t - pad.b)
    const points = series.map((rr, i) => `${x(i + 1)},${y(rr)}`)
    const ticks = Array.from({ length: Math.floor(xMax / 10) }, (_, i) => (i + 1) * 10)

    return (
        <svg className="rr-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Run rate by over">
            {ticks.map((t) => (
                <g key={t}>
                    <line x1={x(t)} x2={x(t)} y1={pad.t} y2={H - pad.b} className="rr-grid" />
                    <text x={x(t)} y={H - 8} className="rr-label" textAnchor="middle">
                        {t}
                    </text>
                </g>
            ))}
            <text x={8} y={y(yMax) + 14} className="rr-label">
                {yMax}
            </text>
            <text x={8} y={H - pad.b} className="rr-label">
                0
            </text>
            {points.length > 1 && (
                <>
                    <polygon
                        className="rr-area"
                        points={`${x(1)},${y(0)} ${points.join(' ')} ${x(series.length)},${y(0)}`}
                    />
                    <polyline className="rr-line" points={points.join(' ')} />
                </>
            )}
        </svg>
    )
}

function CricketBoard({ score }: { score: CricketScore }) {
    const [showChart, setShowChart] = useState(false)
    // Left is the side that batted first
    const firstBatting = score.innings === 1
    const left = firstBatting ? score.batting : score.bowling
    const right = firstBatting ? score.bowling : score.batting
    const leftSub = firstBatting ? `${score.crr} CRR` : score.first_innings_rr ? `${score.first_innings_rr} RR` : ''
    const rightSub = firstBatting ? 'Yet to bat' : `${score.crr} CRR`
    const current = `${score.runs}/${score.wickets}`

    return (
        <div className="scoreboard">
            <div className="score-pill">
                INN {score.innings} | {score.overs} OV
            </div>
            <div className="score-row">
                <div className="score-team">
                    <b>{left}</b>
                    <small>{leftSub}</small>
                </div>
                <div className="score-center">
                    <b>{score.first_innings ? `${score.first_innings} : ${current}` : current}</b>
                    <small>{score.message}</small>
                </div>
                <div className="score-team right">
                    <b>{right}</b>
                    <small>{rightSub}</small>
                </div>
            </div>
            <button type="button" className="rr-toggle" onClick={() => setShowChart((s) => !s)} aria-expanded={showChart}>
                RUN RATE {showChart ? '▴' : '▾'}
            </button>
            {showChart && <RunRateChart series={score.rr_series} maxOvers={score.max_overs} />}
        </div>
    )
}

type Side = NonNullable<CricketScore['teams']>[number]

// A side's runs and overs on the dark band
function ScorePill({ side }: { side: Side }) {
    const sc = side.score!
    return (
        <div className="sc-pill">
            <b>{sc.runs}/{sc.wickets}</b>
            <small>({sc.overs})</small>
        </div>
    )
}

const Rate = ({ label, value }: { label: string; value: number }) => (
    <div>
        <small>
            {label}: <span>{value}</span>
        </small>
    </div>
)

// The scoreboard over the stadium picture, laid out as on mastan99.com
function StadiumBoard({ score, teams }: { score: CricketScore; teams: Side[] }) {
    const [left, right] = teams
    const [latest, previous] = score.recent_overs ?? []
    const bowler = score.bowler
    const batters = [...score.batters].sort((a, b) => Number(!!b.striker) - Number(!!a.striker))
    const over = (o: { number: number; balls: string[] }, gap: boolean) => (
        <div className="sc-over" style={gap ? { marginRight: 20 } : undefined}>
            <div className="sc-over-name">Over {o.number}</div>
            <div className="sc-balls">
                {o.balls.map((b, i) => (
                    <span key={i}>{b}</span>
                ))}
            </div>
        </div>
    )

    return (
        <div className="sc-board" style={{ backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.3)), url(${stadium})` }}>
            <div className="sc-head">
                <div className="sc-team"><span>{left.short}</span></div>
                <div className="sc-mid">
                    <div className="sc-call">{score.last_ball}</div>
                    <div className="sc-target">{score.target_text}</div>
                </div>
                <div className="sc-team right"><span>{right.short}</span></div>
                <div className="sc-score">
                    {left.score && (
                        <>
                            <ScorePill side={left} />
                            {/* An empty slot, as on mastan99.com: it puts a second gap before the rate */}
                            <div />
                            <Rate label="CRR" value={left.score.crr} />
                        </>
                    )}
                </div>
                <div className="sc-score right">
                    {right.score && (
                        <>
                            {score.rrr != null && <Rate label="RRR" value={score.rrr} />}
                            <Rate label="CRR" value={right.score.crr} />
                            <ScorePill side={right} />
                        </>
                    )}
                </div>
            </div>
            <div className="sc-info">
                <div>
                    {score.partnership && (
                        <>
                            <span>Partnership:&nbsp;</span>
                            <span>{score.partnership.runs}&nbsp;({score.partnership.balls})</span>
                        </>
                    )}
                </div>
                <div />
                <div>
                    {score.last_wicket && (
                        <>
                            <span>Last Wicket:&nbsp;</span>
                            <span>{score.last_wicket.name} {score.last_wicket.runs} ({score.last_wicket.balls})</span>
                        </>
                    )}
                </div>
            </div>
            <div className="sc-overs">
                {latest && over(latest, true)}
                {previous && over(previous, false)}
            </div>
            <div className="sc-table">
                <table>
                    <thead>
                        <tr>
                            <th>Batsmen</th>
                            <th>R</th>
                            <th>B</th>
                            <th>4s</th>
                            <th>6s</th>
                            <th>SR</th>
                        </tr>
                    </thead>
                    <tbody>
                        {batters.map((b) => (
                            <tr key={b.name}>
                                <td>
                                    <Icon name="helmet" size={12} />
                                    <span>{b.name}</span>
                                    {b.striker && <Icon name="bat" size={12} />}
                                </td>
                                <td>{b.runs}</td>
                                <td>{b.balls ?? 0}</td>
                                <td>{b.fours ?? 0}</td>
                                <td>{b.sixes ?? 0}</td>
                                <td>{b.sr ?? 0}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="sc-table">
                <table>
                    <thead>
                        <tr>
                            <th>Bowler</th>
                            <th>O</th>
                            <th>R</th>
                            <th>M</th>
                            <th>W</th>
                            <th>Eco</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>
                                <Icon name="ball" size={12} />
                                <span>{bowler?.name}</span>
                            </td>
                            <td>{bowler?.overs ?? '0.0'}</td>
                            <td>{bowler?.runs ?? 0}</td>
                            <td>{bowler?.maidens ?? 0}</td>
                            <td>{bowler?.wickets ?? 0}</td>
                            <td>{bowler?.eco ?? 0}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    )
}

// The phone layout of the same board: rates and the target under the last
// ball call, a strip for notes, arrows either side of the overs, full-width tables
function StadiumBoardMobile({ score, teams }: { score: CricketScore; teams: Side[] }) {
    const [left, right] = teams
    const [latest, previous] = score.recent_overs ?? []
    const bowler = score.bowler
    const batters = [...score.batters].sort((a, b) => Number(!!b.striker) - Number(!!a.striker))
    // Two full overs are wider than the row: the arrows scroll it
    const oversRef = useRef<HTMLDivElement>(null)
    const scrollOvers = (by: number) => oversRef.current?.scrollBy({ left: by, behavior: 'smooth' })
    const pill = (side: Side) =>
        side.score && (
            <div className="scm-pill">
                <b>{side.score.runs}/{side.score.wickets}</b> <small>({side.score.overs})</small>
            </div>
        )
    const over = (o: { number: number; balls: string[] }) => (
        <div className="scm-over">
            <div className="scm-over-name">Over {o.number}</div>
            {o.balls.map((b, i) => (
                <span key={i}>{b}</span>
            ))}
        </div>
    )

    return (
        <div className="scm-frame">
            <div className="scm-board" style={{ backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.3)), url(${stadium})` }}>
                <div className="scm-head">
                    <div className="scm-name">{left.short}</div>
                    <div className="scm-mid">
                        <div className="scm-call">{score.last_ball}</div>
                        <div className="scm-rates">
                            <span>CRR: <span>{score.crr}</span></span>
                            {score.rrr != null && <> <span>RRR: <span>{score.rrr}</span></span></>}
                        </div>
                        <div className="scm-target">{score.target_text}</div>
                    </div>
                    <div className="scm-name right">{right.short}</div>
                    <div className="scm-score">{pill(left)}</div>
                    <div className="scm-score right">{pill(right)}</div>
                </div>
                <div className="scm-note" />
                <div className="scm-info">
                    <div>
                        {score.partnership && (
                            <>
                                <span>Partnership:&nbsp;</span> <span>{score.partnership.runs} ({score.partnership.balls})</span>
                            </>
                        )}
                    </div>
                    <div>
                        {score.last_wicket && (
                            <>
                                <span>Last Wicket:&nbsp;</span> <span>{score.last_wicket.name} {score.last_wicket.runs} ({score.last_wicket.balls})</span>
                            </>
                        )}
                    </div>
                </div>
                <div className="scm-overs">
                    <button type="button" className="scm-arrow" onClick={() => scrollOvers(-120)} aria-label="Scroll overs left">
                        <Icon name="chevronLeft" size={16} />
                    </button>
                    <div className="scm-overs-inner" ref={oversRef}>
                        {latest && over(latest)}
                        {previous && over(previous)}
                    </div>
                    <button type="button" className="scm-arrow right" onClick={() => scrollOvers(120)} aria-label="Scroll overs right">
                        <Icon name="chevronRight" size={16} />
                    </button>
                </div>
                <table className="scm-table">
                    <thead>
                        <tr><th>Batsmen</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr>
                    </thead>
                    <tbody>
                        {batters.map((b) => (
                            <tr key={b.name}>
                                <td>
                                    <Icon name="helmet" size={12} />
                                    <span>{b.name}</span>
                                    {b.striker && <Icon name="bat" size={12} />}
                                </td>
                                <td>{b.runs}</td>
                                <td>{b.balls ?? 0}</td>
                                <td>{b.fours ?? 0}</td>
                                <td>{b.sixes ?? 0}</td>
                                <td>{b.sr ?? 0}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <table className="scm-table">
                    <thead>
                        <tr><th>Bowler</th><th>O</th><th>R</th><th>M</th><th>W</th><th>Eco</th></tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>
                                <Icon name="ball" size={12} />
                                <span>{bowler?.name}</span>
                            </td>
                            <td>{bowler?.overs ?? '0.0'}</td>
                            <td>{bowler?.runs ?? 0}</td>
                            <td>{bowler?.maidens ?? 0}</td>
                            <td>{bowler?.wickets ?? 0}</td>
                            <td>{bowler?.eco ?? 0}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    )
}

// Games in each set, the current set and points in green, as on mastan99.com
function TennisBoard({ event, score }: { event: EventDetail; score: BallGameScore }) {
    const home = score.home.split(' ')
    const away = score.away.split(' ')
    // The columns float right: points first, then the sets from the latest back
    const row = (name: string, games: string[], point: string | undefined) => (
        <div className="tn-row">
            <span className="tn-name">{name}</span>
            <span className="tn-set current">{point ?? ''}</span>
            {[...games].reverse().map((g, i) => (
                <span key={i} className={`tn-set${i === 0 ? ' current' : ''}`}>{g}</span>
            ))}
        </div>
    )
    return (
        <div className="tn-card">
            {row(event.home, home, score.points?.[0])}
            {row(event.away, away, score.points?.[1])}
            <div className="tn-row">
                <span className="tn-name tn-status">{score.status}</span>
                <span className="tn-set tn-count tn-point">POINT</span>
                {home.map((_, i) => (
                    <span key={i} className="tn-set tn-count">{home.length - i}</span>
                ))}
            </div>
        </div>
    )
}

function BallGameBoard({ event, score }: { event: EventDetail; score: BallGameScore }) {
    return (
        <div className="scoreboard">
            <div className="score-pill">{score.status}</div>
            <div className="score-row">
                <div className="score-team">
                    <b>{event.home}</b>
                    <span className="score-big">{score.home}</span>
                </div>
                <div className="score-center">
                    <small>{event.competition}</small>
                </div>
                <div className="score-team right">
                    <b>{event.away}</b>
                    <span className="score-big">{score.away}</span>
                </div>
            </div>
        </div>
    )
}

export default function Scoreboard({ event }: { event: EventDetail }) {
    const mobile = useIsMobile()
    const score = event.score
    if (!score) return null
    if (score.type === 'cricket') {
        const cricket = score as CricketScore
        if (cricket.teams?.length !== 2) return <CricketBoard score={cricket} />
        const Board = mobile ? StadiumBoardMobile : StadiumBoard
        return <Board score={cricket} teams={cricket.teams} />
    }
    if (score.type === 'tennis') return <TennisBoard event={event} score={score as BallGameScore} />
    return <BallGameBoard event={event} score={score as BallGameScore} />
}
