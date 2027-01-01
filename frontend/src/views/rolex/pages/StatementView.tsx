import { useState, useEffect, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import { apiGetAccountStatements } from '@/services/StatementsService'
import type { StatementItem } from '@/@types/statement'
import {
    RpPage,
    RpFilterCard,
    RpField,
    RpFilterButton,
    RpTable,
    fmtSlashDateTime,
} from '@/components/rolexpanel'
import type { RpColumn } from '@/components/rolexpanel'
import './StatementView.css'

const PAGE_SIZE = 50

/** Type filter: each option matches one or more statement types. */
const TYPE_FILTERS: { label: string; value: string; types: string[] }[] = [
    { label: 'Settlement', value: 'settlement', types: ['profit & loss'] },
    {
        label: 'Deposit/Withdraw',
        value: 'deposit_withdraw',
        types: ['deposit', 'withdraw'],
    },
]

type SiteUserOption = {
    value: string
    username: string
    label: string
    title: string
}

const money = (n?: number | null) => Number(n ?? 0).toFixed(2)

/** "01/01/2027 16:28:05" (24-hour), as in the reference's Desc header. */
const nowStamp = () => {
    const d = new Date()
    const p = (n: number) => String(n).padStart(2, '0')
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

/** Header text with the reference's small dotted marks under it. */
const headWithMarks = (text: string, marks: string) => (
    <>
        {text}
        <span className="rp-underline-code">{marks}</span>
    </>
)

const StatementView = () => {
    const location = useLocation()
    const params = new URLSearchParams(location.search)
    const queryUser = params.get('user') || params.get('username') || ''

    const [statements, setStatements] = useState<StatementItem[]>([])
    const [loading, setLoading] = useState<boolean>(true)
    const [stamp, setStamp] = useState<string>(nowStamp)
    const [page, setPage] = useState(0)

    // Values in the filter card, and the ones applied by Search
    const [userDraft, setUserDraft] = useState<string>(queryUser)
    const [typeDraft, setTypeDraft] = useState<string>('')
    const [selectedUser, setSelectedUser] = useState<string>(queryUser)
    const [selectedType, setSelectedType] = useState<string>('')

    const fetchStatements = async () => {
        setLoading(true)
        try {
            const data = await apiGetAccountStatements()
            setStatements(data)
        } catch (err) {
            console.error('Failed to load statements', err)
            toast.push(
                <Notification title="Error" type="danger">
                    Failed to fetch statement records.
                </Notification>,
            )
        } finally {
            setStamp(nowStamp())
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchStatements()
    }, [])

    // Follow ?user= when it changes while the page stays mounted (e.g. from Global Search)
    useEffect(() => {
        if (queryUser) {
            setUserDraft(queryUser)
            setSelectedUser(queryUser)
            setPage(0)
        }
    }, [queryUser])

    // Site user options come from the data so every option matches something
    const userOptions = useMemo(() => {
        const opts: SiteUserOption[] = []
        statements.forEach((s) => {
            if (!s.site_user || opts.some((o) => o.value === s.site_user))
                return
            const hasParts = Boolean(s.username && s.domain)
            opts.push({
                value: s.site_user,
                username: s.username || '',
                label: hasParts ? `${s.username} (${s.domain})` : s.site_user,
                title: hasParts ? `${s.username}-${s.domain}` : s.site_user,
            })
        })
        return opts
    }, [statements])

    // Matches a full account label ("Mastan777 (mastan247.club)") or a bare username from ?user=
    const findOption = (sel: string) => {
        const v = sel.trim().toLowerCase()
        if (!v) return undefined
        return (
            userOptions.find((o) => o.value.toLowerCase() === v) ||
            userOptions.find((o) => o.username.toLowerCase() === v)
        )
    }

    // Like the reference (which opens on one site user's statement), pick the first site user by default
    useEffect(() => {
        if (!selectedUser && !queryUser && userOptions.length) {
            setSelectedUser(userOptions[0].value)
            setUserDraft(userOptions[0].value)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userOptions])

    const selectedOption = findOption(selectedUser)
    const typeMatch = TYPE_FILTERS.find((t) => t.value === selectedType)?.types

    const filteredStatements = useMemo(
        () =>
            [...statements]
                .sort(
                    (a, b) =>
                        (b.date ? Date.parse(b.date) : 0) -
                        (a.date ? Date.parse(a.date) : 0),
                )
                .filter((item) => {
                    if (
                        typeMatch &&
                        !typeMatch.includes((item.type || '').toLowerCase())
                    )
                        return false
                    if (selectedUser.trim()) {
                        const sel = selectedUser.trim().toLowerCase()
                        const matchesAccount =
                            (item.site_user || '').toLowerCase() === sel
                        const matchesUsername =
                            (item.username || '').toLowerCase() === sel
                        if (!matchesAccount && !matchesUsername) return false
                    }
                    return true
                }),
        [statements, typeMatch, selectedUser],
    )

    const pages = Math.max(1, Math.ceil(filteredStatements.length / PAGE_SIZE))
    const current = Math.min(page, pages - 1)
    const pageRows = useMemo(
        () =>
            filteredStatements.slice(
                current * PAGE_SIZE,
                current * PAGE_SIZE + PAGE_SIZE,
            ),
        [filteredStatements, current],
    )

    const handleSearch = () => {
        setSelectedUser(userDraft)
        setSelectedType(typeDraft)
        setPage(0)
        fetchStatements()
    }

    const title = selectedUser.trim()
        ? `Account statement (${selectedOption ? selectedOption.title : selectedUser.trim()})`
        : 'Account statement'

    const columns: RpColumn<StatementItem>[] = [
        {
            key: 'no',
            title: 'No',
            render: (_r, i) => current * PAGE_SIZE + i + 1,
        },
        {
            key: 'date',
            title: headWithMarks('Date', '.....'),
            render: (r) =>
                r.date ? fmtSlashDateTime(r.date) : r.date_str || '-',
            sortValue: (r) => (r.date ? new Date(r.date).getTime() : null),
        },
        {
            key: 'event',
            title: headWithMarks('Event type', '.....'),
            render: (r) => r.event_type || '-',
            sortValue: (r) => r.event_type || '-',
        },
        {
            key: 'amount',
            title: headWithMarks('Amount', '----.'),
            render: (r) => money(r.amount),
            sortValue: (r) => r.amount,
        },
        {
            key: 'total',
            title: headWithMarks('Total', '-----'),
            render: (r) => money(r.total),
            sortValue: (r) => r.total,
        },
        {
            key: 'balance',
            title: 'Balance',
            render: (r) => money(r.balance),
            sortValue: (r) => r.balance,
        },
        {
            key: 'type',
            title: 'Type',
            render: (r) => r.type || '-',
            sortValue: (r) => r.type,
        },
        {
            key: 'dc',
            title: 'D/C',
            render: (r) => r.dc || '-',
            sortValue: (r) => r.dc,
        },
        {
            key: 'desc',
            title: `Desc [${stamp}]`,
            render: (r) => r.description || '',
            sortValue: (r) => r.description || '',
            className: 'rp-normal-case',
        },
    ]

    return (
        <RpPage title={title} crumbs={[{ label: 'Account statement' }]}>
            <RpFilterCard
                className="rp-filter-statement"
                onSubmit={handleSearch}
            >
                <RpField label="Site Users" col="md-2">
                    <select
                        className="rp-input"
                        value={findOption(userDraft)?.value ?? ''}
                        onChange={(e) => setUserDraft(e.target.value)}
                    >
                        <option value="">Select Site User</option>
                        {userOptions.map((o) => (
                            <option key={o.value} value={o.value}>
                                {o.label}
                            </option>
                        ))}
                    </select>
                </RpField>
                <RpField label="Type" col="md-2">
                    <select
                        className="rp-input"
                        value={typeDraft}
                        onChange={(e) => setTypeDraft(e.target.value)}
                    >
                        <option value="">Select type</option>
                        {TYPE_FILTERS.map((t) => (
                            <option key={t.value} value={t.value}>
                                {t.label}
                            </option>
                        ))}
                    </select>
                </RpField>
                <RpFilterButton>Search</RpFilterButton>
            </RpFilterCard>

            <RpTable<StatementItem>
                columns={columns}
                rows={pageRows}
                loading={loading}
                dt={false}
                className="rp-statement"
                rowKey={(r) => r.id}
                footer={
                    <>
                        {current > 0 ? (
                            <button
                                type="button"
                                className="rp-btn rp-btn-primary"
                                aria-label="Previous page"
                                onClick={() => setPage(current - 1)}
                            >
                                «
                            </button>
                        ) : null}
                        {current < pages - 1 ? (
                            <button
                                type="button"
                                className="rp-btn rp-btn-primary"
                                aria-label="Next page"
                                onClick={() => setPage(current + 1)}
                            >
                                »
                            </button>
                        ) : null}
                    </>
                }
            />
        </RpPage>
    )
}

export default StatementView
