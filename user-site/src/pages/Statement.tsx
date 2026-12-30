import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../components/Layout'
import Report from '../components/Report'
import { api } from '../lib/api'
import { fmtMoney, fmtStamp, lastDays } from '../lib/format'
import { usePolling } from '../lib/usePolling'
import type { StatementRow } from '../types'

type Kind = 'transfer' | 'sports' | 'casino'

function kindOf(row: StatementRow): Kind {
    if (row.type === 'Deposit' || row.type === 'Withdraw') return 'transfer'
    return row.type === 'Profit & Loss' ? 'sports' : 'casino'
}

// A settled market's entry reads "Cricket / match / market / Winner: …"
function sportOf(row: StatementRow): string {
    const kind = kindOf(row)
    if (kind === 'casino') return 'Casino'
    return kind === 'sports' ? (row.description ?? '').split(' / ')[0] : ''
}

// Chips moved by the upline read as they do on mastan99.com
function remarkOf(row: StatementRow): string {
    if (row.type === 'Deposit') return 'B-Deposit From Up-line'
    if (row.type === 'Withdraw') return 'B-Withdraw From Up-line'
    return row.description || row.type || ''
}

const COLUMNS = ['Sr No', 'Date', 'Credit', 'Debit', 'Balance', 'Sports', 'Remark']

export default function Statement() {
    usePageTitle('Account Statement')
    const [form, setForm] = useState(() => ({ ...lastDays(14), kind: '' as Kind | '' }))
    const [shown, setShown] = useState(form)
    const { start_date, end_date, kind } = shown
    const { data, error, loading, reload } = usePolling(() => api.statement({ start_date, end_date }), 30000, `${start_date}|${end_date}`)
    const list = (data ?? []).filter((r) => !kind || kindOf(r) === kind)

    const submit = (e: FormEvent) => {
        e.preventDefault()
        setShown(form)
        reload()
    }

    const rows = list.map((r, i) => (
        <tr key={r.id}>
            <td>{i + 1}</td>
            <td>{fmtStamp(r.date)}</td>
            <td>{r.debit ? '-' : <span className="pos">{fmtMoney(r.credit)}</span>}</td>
            <td>{r.debit ? <span className="neg">{fmtMoney(r.debit)}</span> : '-'}</td>
            <td><span className={r.balance < 0 ? 'neg' : 'pos'}>{fmtMoney(r.balance)}</span></td>
            <td>{sportOf(r)}</td>
            <td className="report-remark">{kindOf(r) === 'sports' ? <Link to="/bet-history">{r.description || r.type}</Link> : remarkOf(r)}</td>
        </tr>
    ))

    return (
        <Report title="Account Statement" columns={COLUMNS} rows={rows} loading={loading} error={error} striped>
            <form className="report-filter" onSubmit={submit}>
                <input type="date" value={form.start_date} max={form.end_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} aria-label="From" required />
                <input type="date" value={form.end_date} min={form.start_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} aria-label="To" required />
                <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Kind | '' })} aria-label="Entries">
                    <option value="">All</option>
                    <option value="transfer">Deposit/Withdraw</option>
                    <option value="sports">Sports</option>
                    <option value="casino">Casino</option>
                </select>
                <button type="submit">Submit</button>
            </form>
        </Report>
    )
}
