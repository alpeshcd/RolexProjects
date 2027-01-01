import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import {
    apiGetDeposits,
    apiApproveDeposit,
    apiRejectDeposit,
    apiGetUTRs,
    apiCreateUTR,
    apiRemoveUTR,
} from '@/services/DepositsService'
import {
    apiGetActiveAccounts,
    apiGetAccounts,
} from '@/services/BankAccountsService'
import {
    RpPage,
    RpFilterCard,
    RpField,
    RpFilterButton,
    RpFormCard,
    RpFormField,
    RpFormGroup,
    RpTable,
    RpStatusBadge,
    RpViewButton,
    RpModal,
    fmtDateTime,
} from '@/components/rolexpanel'
import type { RpColumn } from '@/components/rolexpanel'
import type { ReactNode } from 'react'
import type { Deposit, UTREntry } from '@/@types/deposit'
import type { BankAccount } from '@/@types/account'

/* ---------- routing ---------- */

type Screen = 'list' | 'history' | 'utr-entry' | 'utr-pending' | 'utr-removed'

const UTR_PENDING_PATH = '/deposits/utr-entry/list'

const screenFor = (pathname: string): Screen => {
    const path = pathname.toLowerCase().replace(/\/+$/, '')
    // Most specific first: the UTR lists live under /deposits/utr-entry/...
    if (path.includes('removed')) return 'utr-removed'
    if (path.includes('history')) return 'history'
    if (path.endsWith('/utr-entry/list') || path.includes('utr-pending'))
        return 'utr-pending'
    if (path.includes('utr-entry')) return 'utr-entry'
    return 'list'
}

/* ---------- helpers ---------- */

const notify = (
    type: 'success' | 'warning' | 'danger',
    title: string,
    body: ReactNode,
) =>
    toast.push(
        <Notification type={type} title={title}>
            {body}
        </Notification>,
    )

const errorDetail = (err: unknown, fallback: string) => {
    const detail = (err as { response?: { data?: { detail?: unknown } } })
        ?.response?.data?.detail
    return typeof detail === 'string' && detail ? detail : fallback
}

const dash = (v?: string | number | null) =>
    v === undefined || v === null || v === '' ? '-' : String(v)

const when = (iso?: string, fallback?: string) =>
    iso ? fmtDateTime(iso) : fallback || '-'

const depositAmount = (n?: number | null) =>
    n === undefined || n === null ? '-' : String(n)

const utrAmount = (n?: number | null) =>
    n === undefined || n === null ? '-' : Number(n).toFixed(2)

/** The account name sent with a UTR entry (same format as before). */
const accountValue = (a: BankAccount) => `${a.name} : ${a.account_number}`

const isPending = (status?: string) =>
    (status || '').toLowerCase() === 'pending'

/** Row numbers that stay with their row when a column is sorted (DataTables style). */
const useRowNo = <T,>(rows: T[]) => {
    const order = useMemo(() => new Map(rows.map((r, i) => [r, i + 1])), [rows])
    return (row: T) => order.get(row) ?? 0
}

/** Deposit rows; only the latest request may update them. */
const useDepositRows = () => {
    const [rows, setRows] = useState<Deposit[]>([])
    const [loading, setLoading] = useState(true)
    const requestId = useRef(0)

    useEffect(
        () => () => {
            requestId.current++
        },
        [],
    )

    const fetchRows = useCallback(async (params: Record<string, unknown>) => {
        const id = ++requestId.current
        setLoading(true)
        try {
            const data = await apiGetDeposits(params)
            if (id === requestId.current) setRows(data)
        } catch {
            if (id === requestId.current)
                notify('danger', 'Error', 'Failed to fetch deposits')
        } finally {
            if (id === requestId.current) setLoading(false)
        }
    }, [])

    return { rows, setRows, loading, fetchRows }
}

/** UTR entries with one status; only the latest request may update them. */
const useUtrRows = (status: 'PENDING' | 'REMOVED') => {
    const [rows, setRows] = useState<UTREntry[]>([])
    const [loading, setLoading] = useState(true)
    const requestId = useRef(0)

    useEffect(
        () => () => {
            requestId.current++
        },
        [],
    )

    const fetchRows = useCallback(
        async (search?: string) => {
            const id = ++requestId.current
            setRows([])
            setLoading(true)
            try {
                const data = await apiGetUTRs({
                    status,
                    utr_number: search || undefined,
                })
                if (id === requestId.current) setRows(data)
            } catch {
                if (id === requestId.current)
                    notify('danger', 'Error', 'Failed to load UTR list')
            } finally {
                if (id === requestId.current) setLoading(false)
            }
        },
        [status],
    )

    return { rows, setRows, loading, fetchRows }
}

/* ---------- proof dialog ---------- */

const ProofModal = ({
    deposit,
    onClose,
}: {
    deposit: Deposit | null
    onClose: () => void
}) => (
    <RpModal
        open={!!deposit}
        title="Deposit Payment Proof"
        width={480}
        footer={
            <button
                type="button"
                className="rp-btn rp-btn-primary"
                onClick={onClose}
            >
                Close
            </button>
        }
        onClose={onClose}
    >
        {deposit ? (
            <div style={{ textAlign: 'center' }}>
                {deposit.proof_image_url ? (
                    <a
                        href={deposit.proof_image_url}
                        target="_blank"
                        rel="noreferrer"
                    >
                        <img
                            src={deposit.proof_image_url}
                            alt="Payment proof"
                            style={{
                                display: 'block',
                                maxWidth: '100%',
                                maxHeight: '65vh',
                                margin: '0 auto',
                            }}
                        />
                    </a>
                ) : null}
                <div style={{ marginTop: 10, fontSize: 14, color: '#212529' }}>
                    #{deposit.deposit_id} · {deposit.username} · ₹
                    {Number(deposit.amount).toLocaleString('en-IN')} · UTR{' '}
                    {deposit.utr_number || '-'}
                </div>
            </div>
        ) : null}
    </RpModal>
)

/* ---------- Deposit list ---------- */

const DepositListScreen = ({
    accounts,
    filterAccounts,
}: {
    accounts: BankAccount[]
    filterAccounts: BankAccount[]
}) => {
    const location = useLocation()
    const query = new URLSearchParams(location.search)
    const queryUser = query.get('user') || query.get('username') || ''

    // quick UTR entry (first card)
    const [quickUtr, setQuickUtr] = useState('')
    const [quickAccount, setQuickAccount] = useState('')
    const [quickAmount, setQuickAmount] = useState('')
    const [submittingQuick, setSubmittingQuick] = useState(false)

    // filters (second card)
    const [utrFilter, setUtrFilter] = useState('')
    const [userFilter, setUserFilter] = useState(queryUser)
    const [accountFilter, setAccountFilter] = useState('')
    const [statusFilter, setStatusFilter] = useState('Pending')
    const [typeFilter, setTypeFilter] = useState('Client')

    const { rows, setRows, loading, fetchRows } = useDepositRows()
    const [busyId, setBusyId] = useState<number | null>(null)
    const [proof, setProof] = useState<Deposit | null>(null)
    // the status the rows on screen were loaded with
    const loadedStatus = useRef('Pending')
    const rowNo = useRowNo(rows)

    const load = () => {
        loadedStatus.current = statusFilter
        fetchRows({
            status: statusFilter !== 'All' ? statusFilter : undefined,
            username: userFilter.trim() || undefined,
            utr_number: utrFilter.trim() || undefined,
            type: typeFilter !== 'All' ? typeFilter : undefined,
            account_id: accountFilter ? Number(accountFilter) : undefined,
        })
    }

    useEffect(() => {
        load()
    }, [])

    const submitQuick = async () => {
        if (!quickUtr.trim() || !quickAmount.trim()) {
            notify(
                'warning',
                'Required Fields',
                'UTR Number and Amount are required.',
            )
            return
        }
        if (!quickAccount && accounts.length > 0) {
            notify('warning', 'Required Fields', 'Please select an account.')
            return
        }
        setSubmittingQuick(true)
        try {
            await apiCreateUTR({
                utr_number: quickUtr.trim(),
                account_name: quickAccount || 'Default Gateway',
                amount: parseFloat(quickAmount) || 0,
            })
            notify(
                'success',
                'UTR Verified & Logged',
                <>
                    UTR <strong>{quickUtr.trim()}</strong> for ₹{quickAmount}{' '}
                    recorded successfully!
                </>,
            )
            setQuickUtr('')
            setQuickAmount('')
            load()
        } catch (err) {
            notify(
                'danger',
                'Submission Failed',
                errorDetail(err, 'Failed to submit UTR'),
            )
        } finally {
            setSubmittingQuick(false)
        }
    }

    // After approve/reject a row leaves a Pending-only list; otherwise it is updated in place
    const applyResult = (dep: Deposit, updated: Deposit) =>
        setRows((prev) =>
            loadedStatus.current === 'Pending'
                ? prev.filter((d) => d.id !== dep.id)
                : prev.map((d) => (d.id === dep.id ? updated : d)),
        )

    const approve = async (dep: Deposit) => {
        setBusyId(dep.id)
        try {
            const updated = await apiApproveDeposit(dep.id)
            applyResult(dep, updated)
            notify(
                'success',
                'Deposit Approved',
                <>
                    ₹{dep.amount.toLocaleString()} credited to{' '}
                    <strong>{dep.username}</strong>!
                </>,
            )
        } catch {
            notify('danger', 'Approval Failed', 'Could not approve deposit.')
        } finally {
            setBusyId(null)
        }
    }

    const reject = async (dep: Deposit) => {
        setBusyId(dep.id)
        try {
            const updated = await apiRejectDeposit(dep.id)
            applyResult(dep, updated)
            notify(
                'warning',
                'Deposit Rejected',
                `Deposit #${dep.deposit_id} of ₹${dep.amount.toLocaleString()} marked Rejected.`,
            )
        } catch {
            notify('danger', 'Rejection Failed', 'Could not reject deposit.')
        } finally {
            setBusyId(null)
        }
    }

    const columns: RpColumn<Deposit>[] = [
        {
            key: 'no',
            title: 'No',
            render: (r) => rowNo(r),
            sortValue: (r) => rowNo(r),
        },
        {
            key: 'id',
            title: 'ID',
            render: (r) => dash(r.deposit_id),
            sortValue: (r) => r.deposit_id,
        },
        {
            key: 'site',
            title: 'Site',
            render: (r) => dash(r.site),
            sortValue: (r) => r.site,
        },
        {
            key: 'username',
            title: 'Username',
            render: (r) => dash(r.username),
            sortValue: (r) => r.username,
        },
        {
            key: 'account',
            title: 'Account',
            className: 'rp-normal-case',
            render: (r) => dash(r.account_name),
            sortValue: (r) => r.account_name,
        },
        {
            key: 'amount',
            title: 'Amount',
            render: (r) => depositAmount(r.amount),
            sortValue: (r) => r.amount,
        },
        {
            key: 'utr',
            title: 'UTR Number',
            className: 'rp-normal-case',
            render: (r) => dash(r.utr_number),
            sortValue: (r) => r.utr_number,
        },
        {
            key: 'type',
            title: 'Type',
            render: (r) => dash(r.type),
            sortValue: (r) => r.type,
        },
        {
            key: 'status',
            title: 'Status',
            render: (r) => <RpStatusBadge status={r.status} />,
            sortValue: (r) => r.status,
        },
        {
            key: 'action',
            title: 'Action',
            render: (r) => (
                <>
                    {isPending(r.status) ? (
                        <>
                            <button
                                type="button"
                                className="rp-btn rp-btn-sm rp-btn-success"
                                disabled={busyId === r.id}
                                onClick={() => approve(r)}
                            >
                                Approve
                            </button>
                            <button
                                type="button"
                                className="rp-btn rp-btn-sm rp-btn-danger"
                                disabled={busyId === r.id}
                                onClick={() => reject(r)}
                            >
                                Reject
                            </button>
                        </>
                    ) : null}
                    {r.proof_image_url ? (
                        <RpViewButton onClick={() => setProof(r)}>
                            Proof
                        </RpViewButton>
                    ) : null}
                </>
            ),
        },
        {
            key: 'date',
            title: 'Date',
            render: (r) => when(r.date, r.date_str),
            sortValue: (r) => r.date,
        },
        {
            key: 'approved',
            title: 'Approved at',
            render: (r) => when(r.approved_at, r.approved_at_str),
            sortValue: (r) => r.approved_at,
        },
        {
            key: 'rejected',
            title: 'Rejected at',
            render: (r) => when(r.rejected_at, r.rejected_at_str),
            sortValue: (r) => r.rejected_at,
        },
    ]

    return (
        <RpPage title="Deposit" crumbs={[{ label: 'List' }]}>
            <RpFilterCard bare onSubmit={submitQuick}>
                <RpField label="UTR Number" col="md-3">
                    <input
                        className="rp-input"
                        type="text"
                        value={quickUtr}
                        onChange={(e) => setQuickUtr(e.target.value)}
                    />
                </RpField>
                <RpField label="Account" col="md-3">
                    <select
                        className="rp-input"
                        value={quickAccount}
                        onChange={(e) => setQuickAccount(e.target.value)}
                    >
                        <option value="">Select account</option>
                        {accounts.map((a) => (
                            <option key={a.id} value={accountValue(a)}>
                                {`${a.name} : ${a.account_number}()`}
                            </option>
                        ))}
                    </select>
                </RpField>
                <RpField label="Amount" col="md-3">
                    <input
                        className="rp-input"
                        type="number"
                        value={quickAmount}
                        onChange={(e) => setQuickAmount(e.target.value)}
                    />
                </RpField>
                <RpFilterButton disabled={submittingQuick}>
                    Submit
                </RpFilterButton>
            </RpFilterCard>

            <RpFilterCard bare onSubmit={load}>
                <RpField label="UTR Number" col="md-3">
                    <input
                        className="rp-input"
                        type="text"
                        value={utrFilter}
                        onChange={(e) => setUtrFilter(e.target.value)}
                    />
                </RpField>
                <RpField label="Username" col="md-2">
                    <input
                        className="rp-input"
                        type="text"
                        value={userFilter}
                        onChange={(e) => setUserFilter(e.target.value)}
                    />
                </RpField>
                <RpField label="Account" col="md-3">
                    <select
                        className="rp-input rp-select2"
                        value={accountFilter}
                        onChange={(e) => setAccountFilter(e.target.value)}
                    >
                        <option value="">Select account</option>
                        {filterAccounts.map((a) => (
                            <option key={a.id} value={String(a.id)}>
                                {`${a.name} : ${a.account_number}()`}
                            </option>
                        ))}
                    </select>
                </RpField>
                <RpField label="Status" col="md-2">
                    <select
                        className="rp-input"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="All">All</option>
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                        <option value="Processing">Processing</option>
                    </select>
                </RpField>
                <RpField label="Type" col="md-2">
                    <select
                        className="rp-input"
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                    >
                        <option value="Client">Client</option>
                        <option value="Manual">Manual</option>
                        <option value="Cash adjustment">Cash adjustment</option>
                        <option value="UTR Pending">UTR Pending</option>
                    </select>
                </RpField>
                <RpFilterButton>Refresh</RpFilterButton>
            </RpFilterCard>

            <RpTable
                columns={columns}
                rows={rows}
                loading={loading}
                rowKey={(r) => r.id}
            />

            <ProofModal deposit={proof} onClose={() => setProof(null)} />
        </RpPage>
    )
}

/* ---------- Deposit history ---------- */

const DOMAINS = [
    'mastan99.com',
    'mastan365.com',
    'mastanreddy.com',
    'mastan247.com',
]

const DepositHistoryScreen = () => {
    const location = useLocation()
    const query = new URLSearchParams(location.search)

    const [domain, setDomain] = useState('')
    const [status, setStatus] = useState('')
    const [type, setType] = useState('')
    const [username, setUsername] = useState(
        query.get('username') || query.get('user') || '',
    )
    const [utr, setUtr] = useState('')
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    // Links from other pages may narrow the history to one client / account (no visible field for these)
    const [accountId] = useState(() => {
        const n = Number(query.get('account_id'))
        return query.get('account_id') && Number.isFinite(n) ? n : undefined
    })
    const [clientId] = useState(() => query.get('client_id') || undefined)

    const { rows, loading, fetchRows } = useDepositRows()
    const [proof, setProof] = useState<Deposit | null>(null)
    const rowNo = useRowNo(rows)

    const load = () =>
        fetchRows({
            status: status || undefined,
            domain: domain || undefined,
            type: type || undefined,
            username: username.trim() || undefined,
            utr_number: utr.trim() || undefined,
            start_date: startDate || undefined,
            end_date: endDate || undefined,
            account_id: accountId,
            client_id: clientId,
        })

    useEffect(() => {
        load()
    }, [])

    const columns: RpColumn<Deposit>[] = [
        {
            key: 'no',
            title: 'No',
            render: (r) => rowNo(r),
            sortValue: (r) => rowNo(r),
        },
        {
            key: 'id',
            title: 'ID',
            render: (r) => dash(r.deposit_id),
            sortValue: (r) => r.deposit_id,
        },
        {
            key: 'site',
            title: 'Site',
            render: (r) => dash(r.site),
            sortValue: (r) => r.site,
        },
        {
            key: 'username',
            title: 'Username',
            render: (r) => dash(r.username),
            sortValue: (r) => r.username,
        },
        {
            key: 'master',
            title: 'Master',
            render: (r) => dash(r.master),
            sortValue: (r) => r.master,
        },
        {
            key: 'added_by',
            title: 'Added by',
            render: (r) => dash(r.added_by),
            sortValue: (r) => r.added_by,
        },
        {
            key: 'amount',
            title: 'Amount',
            render: (r) => depositAmount(r.amount),
            sortValue: (r) => r.amount,
        },
        {
            key: 'type',
            title: 'Type',
            render: (r) => dash(r.type),
            sortValue: (r) => r.type,
        },
        {
            key: 'utr',
            title: 'UTR Number',
            className: 'rp-normal-case',
            render: (r) => dash(r.utr_number),
            sortValue: (r) => r.utr_number,
        },
        {
            key: 'status',
            title: 'Status',
            render: (r) => <RpStatusBadge status={r.status} />,
            sortValue: (r) => r.status,
        },
        {
            key: 'action',
            title: 'Action',
            render: (r) =>
                r.proof_image_url ? (
                    <RpViewButton onClick={() => setProof(r)}>
                        Proof
                    </RpViewButton>
                ) : null,
        },
        {
            key: 'date',
            title: 'Date',
            render: (r) => when(r.date, r.date_str),
            sortValue: (r) => r.date,
        },
        {
            key: 'approved',
            title: 'Approved at',
            render: (r) => when(r.approved_at, r.approved_at_str),
            sortValue: (r) => r.approved_at,
        },
        {
            key: 'rejected',
            title: 'Rejected at',
            render: (r) => when(r.rejected_at, r.rejected_at_str),
            sortValue: (r) => r.rejected_at,
        },
    ]

    return (
        <RpPage title="Deposit History" crumbs={[{ label: 'Deposit History' }]}>
            <RpFilterCard compact onSubmit={load}>
                <RpField label="Domain" col="md-3">
                    <select
                        className="rp-input"
                        value={domain}
                        onChange={(e) => setDomain(e.target.value)}
                    >
                        <option value="">Select domain</option>
                        {DOMAINS.map((d) => (
                            <option key={d} value={d}>
                                {d}
                            </option>
                        ))}
                    </select>
                </RpField>
                <RpField label="Status" col="md-2">
                    <select
                        className="rp-input"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                    >
                        <option value="">Select status</option>
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                        <option value="Processing">Processing</option>
                    </select>
                </RpField>
                <RpField label="Type" col="md-2">
                    <select
                        className="rp-input"
                        value={type}
                        onChange={(e) => setType(e.target.value)}
                    >
                        <option value="">Select type</option>
                        <option value="Client">Client</option>
                        <option value="Manual">Manual</option>
                        <option value="UTR Entry">UTR Entry</option>
                    </select>
                </RpField>
                <RpField label="Username" col="md-2">
                    <input
                        className="rp-input"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    />
                </RpField>
                <RpField label="UTR Number" col="md-2">
                    <input
                        className="rp-input"
                        type="text"
                        value={utr}
                        onChange={(e) => setUtr(e.target.value)}
                    />
                </RpField>
                <RpField group label="Start date" col="md-2">
                    <input
                        className="rp-input"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                    />
                </RpField>
                <RpField group label="End date" col="md-2">
                    <input
                        className="rp-input"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                    />
                </RpField>
                <RpFilterButton>Search</RpFilterButton>
            </RpFilterCard>

            <RpTable
                footerBar
                columns={columns}
                rows={rows}
                loading={loading}
                rowKey={(r) => r.id}
                pageSize={50}
            />

            <ProofModal deposit={proof} onClose={() => setProof(null)} />
        </RpPage>
    )
}

/* ---------- UTR entry ---------- */

const UtrEntryScreen = ({ accounts }: { accounts: BankAccount[] }) => {
    const navigate = useNavigate()
    const [utr, setUtr] = useState('')
    const [account, setAccount] = useState('')
    const [amount, setAmount] = useState('')
    const [submitting, setSubmitting] = useState(false)

    // The reference has no empty option: the first account is selected
    useEffect(() => {
        if (!account && accounts.length > 0)
            setAccount(accountValue(accounts[0]))
    }, [accounts, account])

    const submit = async () => {
        if (!utr.trim() || !amount.trim()) {
            notify(
                'warning',
                'Required Fields',
                'UTR Number and Amount are required',
            )
            return
        }
        setSubmitting(true)
        try {
            await apiCreateUTR({
                utr_number: utr.trim(),
                account_name: account || 'Standard Bank Gateway',
                amount: parseFloat(amount) || 0,
            })
            notify(
                'success',
                'UTR Logged',
                `UTR Entry #${utr.trim()} added to pending queue!`,
            )
            setUtr('')
            setAmount('')
            navigate(UTR_PENDING_PATH)
        } catch (err) {
            notify('danger', 'Error', errorDetail(err, 'Failed to add UTR'))
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <RpPage
            title="UTR Entry"
            crumbs={[
                { label: 'List', to: '/deposits' },
                { label: 'UTR Entry' },
            ]}
        >
            <RpFormCard
                title="UTR"
                small="entry"
                submitting={submitting}
                onSubmit={submit}
                raw
            >
                <RpFormGroup>
                    <div className="rp-row">
                        <RpFormField label="UTR Number">
                            <input
                                className="rp-input"
                                type="text"
                                placeholder="Enter UTR Number"
                                value={utr}
                                onChange={(e) => setUtr(e.target.value)}
                            />
                        </RpFormField>
                    </div>
                    <div className="rp-row">
                        <RpFormField label="Account">
                            <select
                                className="rp-input rp-select2"
                                value={account}
                                onChange={(e) => setAccount(e.target.value)}
                            >
                                {accounts.map((a) => (
                                    <option key={a.id} value={accountValue(a)}>
                                        {`${a.name} : ${a.account_number} ()`}
                                    </option>
                                ))}
                            </select>
                        </RpFormField>
                        <RpFormField label="Amount">
                            <input
                                className="rp-input"
                                type="number"
                                placeholder="Enter Amount"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                            />
                        </RpFormField>
                    </div>
                </RpFormGroup>
            </RpFormCard>
        </RpPage>
    )
}

/* ---------- UTR pending list ---------- */

const UtrPendingScreen = () => {
    const { rows, setRows, loading, fetchRows } = useUtrRows('PENDING')
    const [busyId, setBusyId] = useState<number | null>(null)
    const rowNo = useRowNo(rows)

    useEffect(() => {
        fetchRows()
    }, [fetchRows])

    const remove = async (u: UTREntry) => {
        setBusyId(u.id)
        try {
            await apiRemoveUTR(u.id)
            setRows((prev) => prev.filter((x) => x.id !== u.id))
            notify('success', 'UTR Removed', 'Entry moved to Removed UTR list.')
        } catch {
            notify('danger', 'Error', 'Failed to remove UTR')
        } finally {
            setBusyId(null)
        }
    }

    const columns: RpColumn<UTREntry>[] = [
        { key: 'no', title: 'No', render: (r) => rowNo(r) },
        { key: 'id', title: 'ID', render: (r) => dash(r.utr_id) },
        { key: 'master', title: 'Master', render: (r) => dash(r.master) },
        { key: 'added_by', title: 'Added by', render: (r) => dash(r.added_by) },
        {
            key: 'account',
            title: 'Account',
            className: 'rp-normal-case',
            render: (r) => dash(r.account_name),
        },
        {
            key: 'utr',
            title: 'UTR Number',
            className: 'rp-normal-case',
            render: (r) => dash(r.utr_number),
        },
        { key: 'amount', title: 'Amount', render: (r) => utrAmount(r.amount) },
        {
            key: 'status',
            title: 'Status',
            render: (r) => <RpStatusBadge status={r.status} />,
        },
        { key: 'date', title: 'Date', render: (r) => when(r.date, r.date_str) },
        {
            key: 'action',
            title: 'Action',
            render: (r) => (
                <button
                    type="button"
                    className="rp-btn rp-btn-sm rp-btn-danger"
                    disabled={busyId === r.id}
                    onClick={() => remove(r)}
                >
                    Remove
                </button>
            ),
        },
    ]

    return (
        <RpPage title="UTR Pending list" crumbs={[{ label: 'UTR Entries' }]}>
            <RpTable
                columns={columns}
                rows={rows}
                loading={loading}
                dt={false}
                rowKey={(r) => r.id}
            />
        </RpPage>
    )
}

/* ---------- Removed UTR list ---------- */

const UtrRemovedScreen = () => {
    const { rows, loading, fetchRows } = useUtrRows('REMOVED')
    const [search, setSearch] = useState('')
    const rowNo = useRowNo(rows)

    useEffect(() => {
        fetchRows()
    }, [fetchRows])

    const columns: RpColumn<UTREntry>[] = [
        {
            key: 'no',
            title: 'No',
            render: (r) => rowNo(r),
            sortValue: (r) => rowNo(r),
        },
        {
            key: 'id',
            title: 'ID',
            render: (r) => dash(r.utr_id),
            sortValue: (r) => r.utr_id,
        },
        {
            key: 'removed_by',
            title: 'Removed by',
            render: (r) => dash(r.removed_by),
            sortValue: (r) => r.removed_by,
        },
        {
            key: 'master',
            title: 'Master',
            render: (r) => dash(r.master),
            sortValue: (r) => r.master,
        },
        {
            key: 'utr',
            title: 'UTR Number',
            className: 'rp-normal-case',
            render: (r) => dash(r.utr_number),
            sortValue: (r) => r.utr_number,
        },
        {
            key: 'amount',
            title: 'Amount',
            render: (r) => utrAmount(r.amount),
            sortValue: (r) => r.amount,
        },
        {
            key: 'date',
            title: 'Date',
            render: (r) => when(r.date, r.date_str),
            sortValue: (r) => r.date,
        },
    ]

    return (
        <RpPage
            title="Removed UTR list"
            crumbs={[{ label: 'Removed UTR Entries' }]}
        >
            <div className="rp-row">
                <div className="rp-col-12">
                    <div className="rp-card">
                        <div className="rp-card-body">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault()
                                    fetchRows(search.trim())
                                }}
                            >
                                <div className="rp-row rp-filter">
                                    <RpField label="UTR Number" col="md-2">
                                        <input
                                            className="rp-input"
                                            type="text"
                                            placeholder="UTR Number"
                                            value={search}
                                            onChange={(e) =>
                                                setSearch(e.target.value)
                                            }
                                        />
                                    </RpField>
                                    <RpFilterButton>Search</RpFilterButton>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>

            <RpTable
                footerBar
                columns={columns}
                rows={rows}
                loading={loading}
                rowKey={(r) => r.id}
            />
        </RpPage>
    )
}

/* ---------- page ---------- */

const DepositView = () => {
    const location = useLocation()
    const screen = screenFor(location.pathname)

    // Active accounts for the UTR forms; every account (incl. inactive) for the list filter
    const [accounts, setAccounts] = useState<BankAccount[]>([])
    const [allAccounts, setAllAccounts] = useState<BankAccount[]>([])

    useEffect(() => {
        apiGetActiveAccounts()
            .then(setAccounts)
            .catch(() => {
                // the account selects stay empty
            })
        apiGetAccounts()
            .then(setAllAccounts)
            .catch(() => {
                // the filter keeps only "Select account"
            })
    }, [])

    // A new location (incl. a sidebar click on the current route) remounts the screen and reloads it
    const key = `${screen}:${location.key}`

    switch (screen) {
        case 'history':
            return <DepositHistoryScreen key={key} />
        case 'utr-entry':
            return <UtrEntryScreen key={key} accounts={accounts} />
        case 'utr-pending':
            return <UtrPendingScreen key={key} />
        case 'utr-removed':
            return <UtrRemovedScreen key={key} />
        default:
            return (
                <DepositListScreen
                    key={key}
                    accounts={accounts}
                    filterAccounts={allAccounts}
                />
            )
    }
}

export default DepositView
