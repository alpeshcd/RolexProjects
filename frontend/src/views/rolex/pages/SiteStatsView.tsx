import { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import { apiGetSiteStats } from '@/services/StatementsService'
import type { SiteStatRow } from '@/@types/statement'
import {
    RpPage,
    RpFilterCard,
    RpField,
    RpFilterButton,
    RpTable,
} from '@/components/rolexpanel'
import type { RpColumn } from '@/components/rolexpanel'
import './SiteStatsView.css'

type NumKey = Exclude<keyof SiteStatRow, 'id' | 'master_id' | 'username'>

/** Numeric columns in table order, with their cell colour. */
const NUM_COLUMNS: { key: NumKey; title: string; className: string }[] = [
    {
        key: 'total_clients',
        title: 'Total clients',
        className: 'rp-stat-clients',
    },
    {
        key: 'total_approved_deposit',
        title: 'Total Approved deposit',
        className: 'rp-stat-approved',
    },
    {
        key: 'number_approved_deposit',
        title: 'Number Approved deposit',
        className: 'rp-stat-count',
    },
    {
        key: 'total_rejected_deposit',
        title: 'Total Rejected deposit',
        className: 'rp-stat-rejected',
    },
    {
        key: 'number_rejected_deposit',
        title: 'Number Rejected deposit',
        className: 'rp-stat-count',
    },
    {
        key: 'total_approved_withdraw',
        title: 'Total Approved Withdraw',
        className: 'rp-stat-approved',
    },
    {
        key: 'number_approved_withdraw',
        title: 'Number Approved Withdraw',
        className: 'rp-stat-count',
    },
    {
        key: 'total_rejected_withdraw',
        title: 'Total Rejected Withdraw',
        className: 'rp-stat-rejected',
    },
    {
        key: 'number_rejected_withdraw',
        title: 'Number Rejected Withdraw',
        className: 'rp-stat-count',
    },
]

/** Plain number, no separators; rounds away float noise from sums. */
const plain = (n?: number | null) =>
    String(Math.round(Number(n ?? 0) * 100) / 100)

const SiteStatsView = () => {
    const [stats, setStats] = useState<SiteStatRow[]>([])
    const [loading, setLoading] = useState<boolean>(true)
    // Default to the last 7 days, today included
    const [startDate, setStartDate] = useState<string>(
        dayjs().subtract(7, 'day').format('YYYY-MM-DD'),
    )
    const [endDate, setEndDate] = useState<string>(dayjs().format('YYYY-MM-DD'))

    const fetchStats = async () => {
        if (startDate && endDate && startDate > endDate) {
            toast.push(
                <Notification title="Invalid date range" type="warning">
                    Start date must be on or before the end date.
                </Notification>,
            )
            return
        }
        setLoading(true)
        try {
            const data = await apiGetSiteStats({
                start_date: startDate || undefined,
                end_date: endDate || undefined,
            })
            setStats(data)
        } catch (err) {
            console.error('Failed to load stats', err)
            toast.push(
                <Notification title="Error" type="danger">
                    Failed to fetch user stats.
                </Notification>,
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchStats()
    }, [])

    const columns: RpColumn<SiteStatRow>[] = [
        { key: 'no', title: 'No', render: (_r, i) => i + 1 },
        {
            key: 'master_id',
            title: 'ID',
            render: (r) => r.master_id,
            sortValue: (r) => r.master_id,
        },
        {
            key: 'username',
            title: 'Username',
            render: (r) => r.username,
            sortValue: (r) => r.username,
        },
        ...NUM_COLUMNS.map<RpColumn<SiteStatRow>>((c) => ({
            key: c.key,
            title: c.title,
            className: c.className,
            render: (r) => plain(r[c.key]),
            sortValue: (r) => Number(r[c.key] ?? 0),
        })),
    ]

    const footerRow = (
        <tr>
            <td colSpan={3}>Total :</td>
            {NUM_COLUMNS.map((c) => (
                <td key={c.key} className={c.className}>
                    {plain(
                        stats.reduce(
                            (acc, r) => acc + Number(r[c.key] ?? 0),
                            0,
                        ),
                    )}
                </td>
            ))}
        </tr>
    )

    return (
        <RpPage title="Stats" crumbs={[{ label: 'Stats' }]}>
            <RpFilterCard onSubmit={fetchStats}>
                <RpField group label="Start date" col="md-3">
                    <input
                        type="date"
                        className="rp-input"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                    />
                </RpField>
                <RpField group label="End date" col="md-3">
                    <input
                        type="date"
                        className="rp-input"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                    />
                </RpField>
                <RpFilterButton>Search</RpFilterButton>
            </RpFilterCard>

            <RpTable<SiteStatRow>
                columns={columns}
                rows={stats}
                loading={loading}
                rowKey={(r) => r.id}
                footerRow={footerRow}
            />
        </RpPage>
    )
}

export default SiteStatsView
