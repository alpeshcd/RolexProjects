import { useState, type ReactNode } from 'react'
import { fmtAmount, fmtK, fmtPrice } from '../lib/format'
import { useIsMobile } from '../lib/useIsMobile'
import type { BookmakerMarket, FancyLine, MarketType, MatchOddsMarket, PriceSize, Selection, Side } from '../types'
import Icon from './icons'

export interface SlipPreview {
    marketId: string
    runner: string
    win: number
    lose: number
}

interface MarketProps {
    positions: Record<string, number> | undefined
    canBet: boolean
    onPick: (sel: Selection) => void
    preview: SlipPreview | null
}

// The red line that runs under a market
function Remark({ text }: { text?: string }) {
    return text ? <div className="mk-remark"><span>{text}</span></div> : null
}

function signed(v: number): string {
    return `${v > 0 ? '+' : ''}${fmtAmount(v)}`
}

function Position({ runner, positions, preview, marketId }: Pick<MarketProps, 'positions' | 'preview'> & { runner: string; marketId: string }) {
    const current = positions?.[runner]
    const next =
        preview && preview.marketId === marketId
            ? (current ?? 0) + (preview.runner === runner ? preview.win : preview.lose)
            : undefined
    if (current === undefined && next === undefined) return null
    return (
        <span className="mk-pos">
            {current !== undefined && <span className={current < 0 ? 'neg' : 'pos'}>{signed(current)}</span>}
            {next !== undefined && <span className={next < 0 ? 'neg' : 'pos'}> » {signed(next)}</span>}
        </span>
    )
}

// null when the market takes bets, otherwise what to print over the prices
function closedLabel(status: string | undefined): string | null {
    return !status || status === 'OPEN' ? null : status.replace(/_/g, ' ')
}

function MarketTitle({ children, info, cashout = false }: { children: ReactNode; info?: string; cashout?: boolean }) {
    return (
        <div className="mk-title">
            <b>{children}</b>
            {cashout && (
                <span className="mk-actions">
                    {['Cashout', 'Loss Cut'].map((name) => <button key={name} type="button" disabled title={`${name} is not open yet`}>{name}</button>)}
                </span>
            )}
            {info && <span title={info}><Icon name="info" size={13} /></span>}
        </div>
    )
}

interface Cell {
    side: Side
    depth: 0 | 1 | 2
    // What is printed, and the rate the slip opens with
    level: { rate: number; note: string } | null
}

// Back prices run best-to-worst outwards to the left, lay prices to the right
const LADDER: { side: Side; depth: 0 | 1 | 2 }[] = [
    { side: 'back', depth: 2 },
    { side: 'back', depth: 1 },
    { side: 'back', depth: 0 },
    { side: 'lay', depth: 0 },
    { side: 'lay', depth: 1 },
    { side: 'lay', depth: 2 },
]

function RunnerTable({
    type,
    market,
    cellsOf,
    positions,
    canBet,
    onPick,
    preview,
    race = false,
}: MarketProps & {
    type: MarketType
    race?: boolean
    market: { id: string; status: string; min: number; max: number; runners: { name: string }[] }
    cellsOf: (index: number) => Cell[]
}) {
    const names = market.runners.map((r) => r.name)
    const closed = closedLabel(market.status)
    const gap = useIsMobile() ? '' : ' '

    return (
        <div className={`mk-table ${type === 'match_odds' ? 'best-only' : ''} ${race ? 'race' : ''}`}>
            <div className="mk-row mk-head">
                <span className="mk-limits">{!race && `Min:${gap}${fmtK(market.min)} `}Max:{gap}{fmtK(market.max)}</span>
                <div className="mk-cells">
                    <i className="depth" /><i className="depth" />
                    <b className="back">BACK</b>
                    <b className="lay">LAY</b>
                    <i className="depth" /><i className="depth" />
                </div>
            </div>
            {market.runners.map((r, index) => (
                <div className="mk-row" key={r.name}>
                    <div className="mk-runner">
                        <b>{r.name}</b>
                        <Position runner={r.name} positions={positions} preview={preview} marketId={market.id} />
                    </div>
                    <div className="mk-cells">
                        {cellsOf(index).map(({ side, depth, level }) => (
                            <button
                                key={`${side}${depth}`}
                                type="button"
                                className={`mk-cell ${side} d${depth} ${depth ? 'depth' : ''}`}
                                disabled={!canBet || !!closed || !level}
                                aria-label={`${side} ${r.name}${level ? ` at ${level.rate}` : ''}`}
                                onClick={() =>
                                    level &&
                                    onPick({
                                        marketType: type,
                                        marketId: market.id,
                                        runner: r.name,
                                        runners: names,
                                        side,
                                        rate: level.rate,
                                        min: market.min,
                                        max: market.max,
                                    })
                                }
                            >
                                <b>{level ? fmtPrice(level.rate) : '-'}</b>
                                <small>{level?.note ?? '0.0'}</small>
                            </button>
                        ))}
                        {closed && <span className="mk-closed">{closed}</span>}
                    </div>
                </div>
            ))}
        </div>
    )
}

// Whether a race takes bets, or how long until it does. The match page renders
// again with every answer from the feed, which keeps the countdown running.
function RaceState({ closed, start }: { closed: string | null; start: string }) {
    const left = Math.floor((Date.parse(start) - Date.now()) / 1000)
    if (!closed) return <span className="mk-state">BETTING OPEN</span>
    if (!(left > 0)) return <span className="mk-state closed">{closed}</span>
    const two = (n: number) => String(n).padStart(2, '0')
    return <span className="mk-state">BET STARTS IN ({Math.floor(left / 3600)}:{two(Math.floor(left / 60) % 60)}:{two(left % 60)})</span>
}

// `raceStart` marks a race: its title is the race's own (distance and class)
// `cashout` adds the Cashout and Loss Cut buttons, which mastan99.com shows on cricket only
export function MatchOdds({ market, remark, raceStart, cashout = false, ...props }: MarketProps & { market: MatchOddsMarket; remark?: string; raceStart?: string; cashout?: boolean }) {
    const closed = closedLabel(market.status)
    const toLevel = (ps: PriceSize | undefined) => (ps ? { rate: ps.price, note: String(Number(ps.size.toFixed(2))) } : null)
    return (
        <section className="market">
            {raceStart ? (
                <MarketTitle>{market.name} <RaceState closed={closed} start={raceStart} /></MarketTitle>
            ) : (
                <MarketTitle cashout={cashout} info={`Stake ${fmtAmount(market.min)} to ${fmtAmount(market.max)}`}>Match Odds</MarketTitle>
            )}
            <RunnerTable
                type="match_odds"
                race={!!raceStart}
                market={market}
                cellsOf={(i) => LADDER.map((c) => ({ ...c, level: toLevel(market.runners[i][c.side][c.depth]) }))}
                {...props}
            />
            <Remark text={remark} />
        </section>
    )
}

export function Bookmaker({ market, remark, title = 'BOOKMAKER', ...props }: MarketProps & { market: BookmakerMarket; remark?: string; title?: string }) {
    const note = fmtK(market.max)
    return (
        <section className="market">
            <MarketTitle cashout={title === 'BOOKMAKER'} info={`Stake ${fmtAmount(market.min)} to ${fmtAmount(market.max)}`}>{title}</MarketTitle>
            <RunnerTable
                type="bookmaker"
                market={market}
                cellsOf={(i) =>
                    LADDER.map((c) => {
                        const rate = market.runners[i][c.side]
                        return { ...c, level: c.depth === 0 && rate > 0 ? { rate, note } : null }
                    })
                }
                {...props}
            />
            <Remark text={remark} />
        </section>
    )
}

// A match whose markets the provider hasn't opened: the page keeps asking, so
// they take this one's place without a reload
export function NoMarkets() {
    return (
        <section className="market">
            <MarketTitle info="Shown once the provider opens the market">Match Odds</MarketTitle>
            <div className="mk-row mk-head">
                <span className="mk-limits">Min: - Max: -</span>
                <div className="mk-cells best">
                    <b className="back">BACK</b>
                    <b className="lay">LAY</b>
                </div>
            </div>
            <p className="mk-empty">The markets for this match are not open yet. They will show here as soon as they open.</p>
        </section>
    )
}

/* ---------------- FANCY ---------------- */
const FANCY_GROUPS = ['SESSIONS', 'W/P MARKET', 'ODD/EVEN', 'XTRA MARKET', 'METER', 'KHADDA', 'OVER BY OVER'] as const
type FancyGroup = (typeof FANCY_GROUPS)[number]

function fancyGroup(line: FancyLine): FancyGroup {
    const text = `${line.type} ${line.category ?? ''}`.toLowerCase()
    if (text.includes('odd')) return 'ODD/EVEN'
    if (text.includes('meter')) return 'METER'
    if (text.includes('khad')) return 'KHADDA'
    if (text.includes('over')) return 'OVER BY OVER'
    if (line.type !== 'session') return 'XTRA MARKET'
    // Wicket / player lines are the ones quoted with a spread in the rate
    return line.no.rate === line.yes.rate ? 'SESSIONS' : 'W/P MARKET'
}

function FancyRow({ line, oddEven, onPick }: { line: FancyLine; oddEven: boolean; onPick: () => void }) {
    const [info, setInfo] = useState(false)
    const closed = closedLabel(line.status)
    const limits = `Min: ${fmtK(line.min)} Max: ${fmtK(line.max)}`
    return (
        <div className="fancy-row">
            <div className="fancy-name">
                <span>{line.name}{info && <small>{limits}</small>}</span>
                <button type="button" className="m-only" onClick={() => setInfo((i) => !i)} aria-expanded={info} aria-label={`Limits for ${line.name}`}>
                    <Icon name="info" size={12} />
                </button>
            </div>
            <div className="fancy-odds">
                {([['lay', line.no], ['back', line.yes]] as const).map(([side, q]) => (
                    <button key={side} type="button" className={`mk-cell ${oddEven ? 'back' : side} d0`} disabled={!!closed} onClick={onPick}>
                        <b>{q.value || '-'}</b>
                        <small>{oddEven ? line.max : q.rate}</small>
                    </button>
                ))}
                <span className="fancy-limits d-only"><i>Min: {fmtK(line.min)}</i> <i>Max: {fmtK(line.max)}</i></span>
                {closed && <span className="mk-closed">{closed}</span>}
            </div>
        </div>
    )
}

export function FancyMarkets({ fancy, onPick }: { fancy: FancyLine[]; onPick: () => void }) {
    const mobile = useIsMobile()
    const [tab, setTab] = useState<'ALL' | FancyGroup>('ALL')
    const [view, setView] = useState<'fancy' | 'premium'>('fancy')
    if (!fancy.length) return null

    const groups = FANCY_GROUPS.map((name) => ({ name, lines: fancy.filter((l) => fancyGroup(l) === name) })).filter(
        (g) => g.lines.length && (tab === 'ALL' || tab === g.name),
    )
    // Two columns that fill independently, so a short group leaves no gap
    const columns = mobile ? [groups] : [groups.filter((_, i) => i % 2 === 0), groups.filter((_, i) => i % 2 === 1)]

    return (
        <section className="fancy">
            <div className="fancy-title">
                <button type="button" className={view === 'fancy' ? 'active' : ''} aria-pressed={view === 'fancy'} onClick={() => setView('fancy')}>
                    <span>Fancy</span>
                </button>
                <button type="button" className={view === 'premium' ? 'active' : ''} aria-pressed={view === 'premium'} onClick={() => setView('premium')}>
                    <span>
                        Premium<em>new</em>
                    </span>
                </button>
            </div>
            {view === 'premium' ? (
                <p className="no-records">No premium markets are open for this match right now.</p>
            ) : (
            <>
            <div className="fancy-tabs">
                {(['ALL', ...FANCY_GROUPS] as const).map((t) => (
                    <button key={t} type="button" className={tab === t ? 'active' : ''} aria-pressed={tab === t} onClick={() => setTab(t)}>
                        {t}
                    </button>
                ))}
            </div>
            <div className="fancy-groups">
                {columns.map((column, i) => (
                    <div key={i}>
                        {column.map((g) => {
                            const oddEven = g.name === 'ODD/EVEN'
                            return (
                                <div key={g.name} className="fancy-group">
                                    <MarketTitle info="Yes: the runs are scored. No: they are not.">{g.name}</MarketTitle>
                                    <div className="fancy-row fancy-head">
                                        <span className="fancy-name" />
                                        <div className="fancy-odds">
                                            <b>{oddEven ? 'Odd' : 'No'}</b>
                                            <b>{oddEven ? 'Even' : 'Yes'}</b>
                                        </div>
                                    </div>
                                    {g.lines.map((l) => <FancyRow key={l.id} line={l} oddEven={oddEven} onPick={onPick} />)}
                                </div>
                            )
                        })}
                    </div>
                ))}
            </div>
            {!groups.length && <p className="no-records">No real-time records found</p>}
            </>
            )}
        </section>
    )
}
