import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../components/Layout'
import Report from '../components/Report'
import { api } from '../lib/api'
import { fmtMoney, fmtStamp, lastDays } from '../lib/format'
import { SPORTS } from '../lib/nav'
import { usePolling } from '../lib/usePolling'

const COLUMNS = ['Event Name', 'Nation', 'Bet Type', 'User Rate', 'Amount', 'Profit/loss', 'Place Date', 'Match Date']
const PAGE = 20

// Bets whose market has a result. A bet is matched the moment it is placed, so
// none are listed as unmatched; one whose market was cancelled counts as deleted.
export default function BetHistory() {
    usePageTitle('Bet History')
    const [form, setForm] = useState(() => ({ ...lastDays(3), sport: '', state: 'matched' }))
    const [shown, setShown] = useState(form)
    const [page, setPage] = useState(1)
    const { data, error, loading, reload } = usePolling(() => api.bets({ status: 'settled' }), 30000)

    const list = (data ?? []).filter((b) => {
        const day = fmtStamp(b.placed_at).slice(0, 10)
        const state = b.status === 'void' ? 'deleted' : 'matched'
        return state === shown.state && (!shown.sport || b.sport_name === shown.sport) && day >= shown.start_date && day <= shown.end_date
    })
    const pages = Math.max(1, Math.ceil(list.length / PAGE))
    const current = Math.min(page, pages)
    // Up to five page numbers around the open one
    const first = Math.max(1, Math.min(current - 2, pages - 4))
    const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => first + i)

    const submit = (e: FormEvent) => {
        e.preventDefault()
        setShown(form)
        setPage(1)
        reload()
    }

    const rows = list.slice((current - 1) * PAGE, current * PAGE).map((b) => (
        <tr key={b.id} className={`row-${b.side}`}>
            <td><Link to={`/event/${b.event_id}`}>{b.event_name}</Link></td>
            <td>{b.runner}</td>
            <td className="report-side">{b.side}</td>
            <td>{b.rate}</td>
            <td>{fmtMoney(b.stake)}</td>
            <td className={b.pl < 0 ? 'neg' : 'pos'}>{fmtMoney(b.pl)}</td>
            <td>{fmtStamp(b.placed_at)}</td>
            <td>{fmtStamp(b.placed_at)}</td>
        </tr>
    ))

    const pager = (
        <nav className="report-pages" aria-label="Pages">
            <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)}>« Previous</button>
            {numbers.map((n) => <button key={n} type="button" className={n === current ? 'active' : ''} aria-current={n === current ? 'page' : undefined} onClick={() => setPage(n)}>{n}</button>)}
            <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)}>Next »</button>
        </nav>
    )

    return (
        <Report title="Bet History" className="report-history" columns={COLUMNS} rows={rows} loading={loading} error={error} striped footer={pager}>
            <form className="report-filter low" onSubmit={submit}>
                <select value={form.sport} onChange={(e) => setForm({ ...form, sport: e.target.value })} aria-label="Sport">
                    <option value="">All Sports</option>
                    {SPORTS.map((s) => <option key={s.id}>{s.name}</option>)}
                </select>
                <select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} aria-label="Bets">
                    <option value="matched">Matched</option>
                    <option value="unmatched">Un-Matched</option>
                    <option value="deleted">Deleted</option>
                </select>
                <input type="date" value={form.start_date} max={form.end_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} aria-label="From" required />
                <input type="date" value={form.end_date} min={form.start_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} aria-label="To" required />
                <button type="submit">Submit</button>
            </form>
        </Report>
    )
}
