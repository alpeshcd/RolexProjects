import { useState, type ReactNode } from 'react'
import { fmtAmount, fmtK, fmtPrice } from '../lib/format'
import type { BookmakerMarket, FancyLine, LastDigitMarket, MarketStatus, MatchOddsMarket } from '../types'
import Icon from './icons'
import { PriceBox } from './odds'

// Covers a row's prices while the market is not open
function Closed({ status }: { status: MarketStatus }) {
    return status === 'OPEN' ? null : <div className="mk-closed">{status.replace(/_/g, ' ')}</div>
}

function MarketTitle({ children, info }: { children: ReactNode; info: string }) {
    return (
        <div className="mk-title">
            <h2>{children}</h2>
            <span title={info}>
                <Icon name="info" size={15} />
            </span>
        </div>
    )
}

// Title bar plus the BACK / LAY header row shared by Match Odds and Bookmaker.
// bestOnly drops the outer price columns on a phone.
function BackLayMarket({ name, min, max, bestOnly, children }: {
    name: string
    min: number
    max: number
    bestOnly?: boolean
    children: ReactNode
}) {
    return (
        <section className={`market${bestOnly ? ' best-only' : ''}`}>
            <MarketTitle info={`Stake ${fmtAmount(min)} to ${fmtAmount(max)}`}>{name}</MarketTitle>
            <div className="mk-row mk-head">
                <b className="mk-limits">
                    Min: {fmtK(min)} Max: {fmtK(max)}
                </b>
                <div className="mk-cells">
                    <span className="depth" />
                    <span className="depth" />
                    <b className="back">BACK</b>
                    <b className="lay">LAY</b>
                    <span className="depth" />
                    <span className="depth" />
                </div>
            </div>
            {children}
        </section>
    )
}

export function MatchOddsTable({ market }: { market: MatchOddsMarket }) {
    return (
        <BackLayMarket name={market.name} min={market.min} max={market.max} bestOnly>
            {market.runners.map((r) => (
                <div className="mk-row" key={r.name}>
                    <b className="mk-runner">{r.name}</b>
                    <div className="mk-cells">
                        {[2, 1, 0].map((lv) => <PriceBox key={`b${lv}`} side="back" ps={r.back[lv]} depth={lv} />)}
                        {[0, 1, 2].map((lv) => <PriceBox key={`l${lv}`} side="lay" ps={r.lay[lv]} depth={lv} />)}
                        <Closed status={market.status} />
                    </div>
                </div>
            ))}
        </BackLayMarket>
    )
}

export function BookmakerTable({ market }: { market: BookmakerMarket }) {
    // One rate a side: the outer columns stay empty, as on the exchange
    const rate = (side: 'back' | 'lay', value: number) => (
        <div className={`mk-cell ${side} d0`}>
            <b>{value > 0 ? value : '-'}</b>
            <small>{value > 0 ? fmtK(market.max) : '0.0'}</small>
        </div>
    )
    return (
        <BackLayMarket name="BOOKMAKER" min={market.min} max={market.max}>
            {market.runners.map((r) => (
                <div className="mk-row" key={r.name}>
                    <b className="mk-runner">{r.name}</b>
                    <div className="mk-cells">
                        <PriceBox side="back" ps={null} depth={2} />
                        <PriceBox side="back" ps={null} depth={1} />
                        {rate('back', r.back)}
                        {rate('lay', r.lay)}
                        <PriceBox side="lay" ps={null} depth={1} />
                        <PriceBox side="lay" ps={null} depth={2} />
                        <Closed status={market.status} />
                    </div>
                </div>
            ))}
        </BackLayMarket>
    )
}

const FANCY_GROUPS = ['SESSIONS', 'W/P MARKET', 'ODD/EVEN', 'XTRA MARKET', 'METER', 'KHADDA', 'OVER BY OVER'] as const
type FancyGroup = (typeof FANCY_GROUPS)[number]

// Same grouping as user-site, so a line sits under the same tab on both sites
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

function FancyRow({ line, oddEven }: { line: FancyLine; oddEven: boolean }) {
    const [info, setInfo] = useState(false)
    const cell = (side: 'back' | 'lay', quote: FancyLine['no']) => (
        <div className={`mk-cell ${side} d0`}>
            <b>{oddEven ? fmtPrice(quote.value) : quote.value || '-'}</b>
            <small>{oddEven ? fmtK(line.max) : quote.rate}</small>
        </div>
    )
    return (
        <div className="fancy-row">
            <div className="fancy-name">
                <span>
                    {line.name}
                    {info && <small>Min: {fmtK(line.min)} Max: {fmtK(line.max)}</small>}
                </span>
                <button
                    type="button"
                    className="m-only"
                    onClick={() => setInfo((i) => !i)}
                    aria-expanded={info}
                    aria-label={`Limits for ${line.name}`}
                >
                    <Icon name="info" size={12} />
                </button>
            </div>
            <div className="fancy-odds">
                {cell(oddEven ? 'back' : 'lay', line.no)}
                {cell('back', line.yes)}
                <span className="fancy-limits d-only">
                    <i>Min: {fmtK(line.min)}</i> <i>Max: {fmtK(line.max)}</i>
                </span>
                <Closed status={line.status} />
            </div>
        </div>
    )
}

export function FancyTable({ lines }: { lines: FancyLine[] }) {
    const [tab, setTab] = useState<'ALL' | FancyGroup>('ALL')
    const groups = FANCY_GROUPS.map((name) => ({ name, lines: lines.filter((l) => fancyGroup(l) === name) })).filter(
        (g) => g.lines.length && (tab === 'ALL' || tab === g.name),
    )
    // Two columns that fill independently, so a short group leaves no gap
    const columns = [groups.filter((_, i) => i % 2 === 0), groups.filter((_, i) => i % 2 === 1)]

    return (
        <section className="fancy">
            <div className="fancy-title">
                <h2>FANCY</h2>
            </div>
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
                                    {g.lines.map((l) => <FancyRow key={l.id} line={l} oddEven={oddEven} />)}
                                </div>
                            )
                        })}
                    </div>
                ))}
            </div>
            {!groups.length && <p className="no-records">No real-time records found</p>}
        </section>
    )
}

export function LastDigitTable({ market }: { market: LastDigitMarket }) {
    return (
        <section className="market">
            <MarketTitle info="Last digit of the runs scored">{market.name}</MarketTitle>
            <div className="digit-grid">
                {market.runners.map((r) => (
                    <div className="mk-row" key={r.name}>
                        <b className="mk-runner">{r.name}</b>
                        <div className="mk-cells single">
                            <div className="mk-cell back d0">
                                <b>{fmtPrice(r.back.price)}</b>
                                <small>{fmtK(Number(r.back.size))}</small>
                            </div>
                            <Closed status={market.status} />
                        </div>
                    </div>
                ))}
            </div>
        </section>
    )
}
