import type { ReactNode } from 'react'

interface Props {
    title: string
    // The filters over the table
    children: ReactNode
    columns: string[]
    rows: ReactNode[]
    loading: boolean
    error: string | null
    striped?: boolean
    footer?: ReactNode
    // Names the report for the stylesheet
    className?: string
}

// A signed-in player's report: a titled card with filters over a table
export default function Report({ title, children, columns, rows, loading, error, striped, footer, className }: Props) {
    return (
        <div className={`account-card report ${className ?? ''}`}>
            <h1>{title}</h1>
            {children}
            <div className="report-scroll">
                <table className={striped ? 'striped' : ''}>
                    <thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
                    <tbody>
                        {rows.length ? rows : <tr><td colSpan={columns.length} className="report-empty">{loading ? 'Loading…' : error ?? 'No Data To Display'}</td></tr>}
                    </tbody>
                </table>
            </div>
            {footer}
        </div>
    )
}
