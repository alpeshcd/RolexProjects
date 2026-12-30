import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../components/Layout'
import Report from '../components/Report'
import { api } from '../lib/api'
import { fmtMoney, fmtStamp } from '../lib/format'
import { usePolling } from '../lib/usePolling'

const COLUMNS = ['No', 'Event Name', 'Nation', 'Event Type', 'Market Name', 'Side', 'Rate', 'Amount', 'Place Date', 'Match Date']
const STATES = ['Matched', 'Un-Matched', 'Deleted']

// Bets waiting for a result. Each is matched the moment it is placed, so the
// other two lists stay empty.
export default function UnsettledBets() {
    usePageTitle('Un-Settled Bet')
    const [state, setState] = useState(STATES[0])
    const { data, error, loading } = usePolling(() => api.bets({ status: 'open' }), 10000)
    const list = state === STATES[0] ? (data ?? []) : []

    const rows = list.map((b, i) => (
        <tr key={b.id} className={`row-${b.side}`}>
            <td>{i + 1}</td>
            <td><Link to={`/event/${b.event_id}`}>{b.event_name}</Link></td>
            <td>{b.runner}</td>
            <td>{b.sport_name}</td>
            <td>{b.market_name}</td>
            <td className="report-side">{b.side}</td>
            <td>{b.rate}</td>
            <td>{fmtMoney(b.stake)}</td>
            <td>{fmtStamp(b.placed_at)}</td>
            <td>{fmtStamp(b.placed_at)}</td>
        </tr>
    ))

    return (
        <Report title="Un-Settled Bet" className="report-open" columns={COLUMNS} rows={rows} loading={loading} error={error}>
            <div className="report-states" role="radiogroup" aria-label="Bets">
                {STATES.map((s) => (
                    <label key={s}><input type="radio" name="bet-state" checked={state === s} onChange={() => setState(s)} />{s}</label>
                ))}
            </div>
        </Report>
    )
}
