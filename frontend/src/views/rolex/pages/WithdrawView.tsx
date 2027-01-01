import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { FaBan, FaCheck, FaTimes } from 'react-icons/fa'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import {
    apiGetWithdrawals,
    apiApproveWithdrawal,
    apiRejectWithdrawal,
    apiCancelWithdrawal,
} from '@/services/WithdrawalsService'
import { apiGetUsers, apiUpdateUserBalance } from '@/services/AuthService'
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
import type { Withdrawal } from '@/@types/withdrawal'
import type { User } from '@/@types/auth'
import type { CSSProperties } from 'react'

/** A withdraw row; a payout proof is shown when the API sends one. */
type WithdrawalRow = Withdrawal & {
    proof_url?: string | null
    proof?: string | null
}

type Screen = 'list' | 'history' | 'manual'

/** A client's withdraw account, taken from the client's earlier withdraw requests. */
type SavedAccount = {
    account_name?: string
    account_no: string
    ifsc_code?: string
    bank_name?: string
}

const screenFor = (pathname: string): Screen => {
    const path = pathname.toLowerCase()
    if (path.includes('/manual')) return 'manual'
    if (path.includes('history')) return 'history'
    return 'list'
}

const REJECT_REASONS = [
    'Account details mismatch / Bank server failure',
    'Incorrect IFSC Code or Branch details',
    'Daily withdrawal volume limit exceeded',
    'Account verification pending',
    'Client requested cancellation',
]

const SECONDARY_BTN: CSSProperties = {
    color: '#fff',
    background: '#6c757d',
    borderColor: '#6c757d',
}
const MODAL_ERROR: CSSProperties = {
    marginTop: 8,
    fontSize: 13,
    color: '#dc3545',
}
const MODAL_LINE: CSSProperties = { margin: '0 0 4px', fontSize: 14 }
const COPYABLE: CSSProperties = { cursor: 'pointer' }

const formatAmount = (value: number) =>
    `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

const apiError = (err: unknown, fallback: string) => {
    const detail = (err as { response?: { data?: { detail?: unknown } } })
        ?.response?.data?.detail
    return typeof detail === 'string' ? detail : fallback
}

const proofOf = (w: WithdrawalRow) => w.proof_url || w.proof || ''

const same = (a?: string | null, b?: string | null) =>
    (a || '').toLowerCase() === (b || '').toLowerCase()

const WithdrawView = () => {
    const location = useLocation()
    const screen = screenFor(location.pathname)

    const query = new URLSearchParams(location.search)
    const queryUsername = query.get('username') || query.get('user') || ''
    const queryClientId = query.get('client_id') || ''

    // Withdrawals
    const [withdrawals, setWithdrawals] = useState<WithdrawalRow[]>([])
    const [loading, setLoading] = useState<boolean>(true)

    // Withdraw list filters
    const [listUser, setListUser] = useState<string>(queryUsername)
    const [listStatus, setListStatus] = useState<string>('Pending')
    const [listType, setListType] = useState<string>('Client')

    // Withdraw history filters
    const [histDomain, setHistDomain] = useState<string>('')
    const [histStatus, setHistStatus] = useState<string>('')
    const [histType, setHistType] = useState<string>('')
    const [histUser, setHistUser] = useState<string>(queryUsername)
    const [histUtr, setHistUtr] = useState<string>('')
    const [startDate, setStartDate] = useState<string>('')
    const [endDate, setEndDate] = useState<string>('')

    // Approve / reject / proof dialogs
    const [approveItem, setApproveItem] = useState<WithdrawalRow | null>(null)
    const [approvalUtr, setApprovalUtr] = useState<string>('')
    const [approveError, setApproveError] = useState<string>('')
    const [isApproving, setIsApproving] = useState<boolean>(false)

    const [rejectItem, setRejectItem] = useState<WithdrawalRow | null>(null)
    const [rejectReason, setRejectReason] = useState<string>(REJECT_REASONS[0])
    const [rejectError, setRejectError] = useState<string>('')
    const [isRejecting, setIsRejecting] = useState<boolean>(false)

    const [proofItem, setProofItem] = useState<WithdrawalRow | null>(null)

    // Manual withdraw form
    const [clients, setClients] = useState<User[]>([])
    const [manualClientId, setManualClientId] = useState<string>('')
    const [manualAccount, setManualAccount] = useState<string>('')
    const [manualUtr, setManualUtr] = useState<string>('')
    const [manualAmount, setManualAmount] = useState<string>('')
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

    const fetchWithdrawals = async () => {
        setLoading(true)
        try {
            const data = await apiGetWithdrawals()
            setWithdrawals(data)
        } catch (err) {
            console.error('Failed to load withdrawals', err)
            toast.push(
                <Notification title="Data Sync Error" type="danger">
                    Failed to sync withdrawals from server.
                </Notification>,
            )
        } finally {
            setLoading(false)
        }
    }

    const fetchClients = async (notify: boolean) => {
        try {
            const users = await apiGetUsers()
            setClients(users)
        } catch (err) {
            console.error('Failed to load clients', err)
            if (notify) {
                toast.push(
                    <Notification title="Data Sync Error" type="danger">
                        Failed to load clients from server.
                    </Notification>,
                )
            }
        }
    }

    useEffect(() => {
        fetchWithdrawals()
    }, [])

    // Links such as /withdrawals/history?username=... prefill the filters
    useEffect(() => {
        if (queryUsername) {
            setListUser(queryUsername)
            setHistUser(queryUsername)
        }
    }, [queryUsername])

    const needClients = screen === 'manual' || Boolean(queryClientId)
    useEffect(() => {
        if (needClients) fetchClients(screen === 'manual')
    }, [needClients, screen])

    // ?client_id= without a username: look the client up
    useEffect(() => {
        if (!queryClientId || queryUsername) return
        const client = clients.find(
            (c) =>
                String(c.client_id ?? '') === queryClientId ||
                String(c.id ?? '') === queryClientId,
        )
        if (client?.username) setHistUser(client.username)
    }, [queryClientId, queryUsername, clients])

    const copy = (text: string | undefined, label: string) => {
        if (!text) return
        navigator.clipboard.writeText(text)
        toast.push(
            <Notification title="Copied" type="success" duration={2000}>
                {label} copied to clipboard
            </Notification>,
        )
    }

    const replaceRow = (updated: Withdrawal) =>
        setWithdrawals((prev) =>
            prev.map((w) => (w.id === updated.id ? { ...w, ...updated } : w)),
        )

    /* ---------- approve / reject / cancel ---------- */

    const openApprove = (item: WithdrawalRow) => {
        setApproveItem(item)
        setApprovalUtr(item.utr_number || '')
        setApproveError('')
    }

    const openReject = (item: WithdrawalRow) => {
        setRejectItem(item)
        setRejectReason(REJECT_REASONS[0])
        setRejectError('')
    }

    const handleApproveConfirm = async () => {
        if (!approveItem || isApproving) return
        if (!approvalUtr.trim()) {
            setApproveError(
                'Please provide the bank transfer UTR number before confirming payout.',
            )
            return
        }
        setIsApproving(true)
        setApproveError('')
        try {
            const updated = await apiApproveWithdrawal(approveItem.id, {
                utr_number: approvalUtr.trim(),
            })
            replaceRow(updated)
            setApproveItem(null)
            setApprovalUtr('')
            toast.push(
                <Notification title="Payout Approved!" type="success">
                    Withdrawal #{updated.withdrawal_id} approved. Client balance
                    and dashboard KPIs updated!
                </Notification>,
            )
        } catch (err) {
            setApproveError(
                apiError(err, 'Could not approve withdrawal payout.'),
            )
        } finally {
            setIsApproving(false)
        }
    }

    const handleRejectConfirm = async () => {
        if (!rejectItem || isRejecting) return
        setIsRejecting(true)
        setRejectError('')
        try {
            const updated = await apiRejectWithdrawal(rejectItem.id, {
                reason: rejectReason,
            })
            replaceRow(updated)
            setRejectItem(null)
            toast.push(
                <Notification title="Withdrawal Rejected" type="warning">
                    Withdrawal #{updated.withdrawal_id} rejected. Client balance
                    is unchanged.
                </Notification>,
            )
        } catch (err) {
            setRejectError(apiError(err, 'Could not reject withdrawal.'))
        } finally {
            setIsRejecting(false)
        }
    }

    const handleCancel = async (item: WithdrawalRow) => {
        try {
            const updated = await apiCancelWithdrawal(item.id)
            replaceRow(updated)
            toast.push(
                <Notification title="Withdrawal Canceled" type="info">
                    Withdrawal #{updated.withdrawal_id} canceled.
                </Notification>,
            )
        } catch (err) {
            toast.push(
                <Notification title="Cancel Failed" type="danger">
                    {apiError(err, 'Could not cancel withdrawal.')}
                </Notification>,
            )
        }
    }

    /* ---------- manual withdraw ---------- */

    const manualClient =
        clients.find((c) => String(c.id) === manualClientId) ?? null

    const savedAccounts = useMemo<SavedAccount[]>(() => {
        if (!manualClient?.username) return []
        const seen = new Set<string>()
        const list: SavedAccount[] = []
        withdrawals.forEach((w) => {
            if (
                !w.account_no ||
                !same(w.username, manualClient.username) ||
                seen.has(w.account_no)
            )
                return
            seen.add(w.account_no)
            list.push({
                account_name: w.account_name,
                account_no: w.account_no,
                ifsc_code: w.ifsc_code,
                bank_name: w.bank_name,
            })
        })
        return list
    }, [withdrawals, manualClient?.username])

    // The client select has no empty option: pick the first client
    useEffect(() => {
        if (
            clients.length &&
            !clients.some((c) => String(c.id) === manualClientId)
        ) {
            setManualClientId(String(clients[0].id))
        }
    }, [clients, manualClientId])

    useEffect(() => {
        if (!savedAccounts.some((a) => a.account_no === manualAccount)) {
            setManualAccount(savedAccounts[0]?.account_no ?? '')
        }
    }, [savedAccounts, manualAccount])

    const handleManualSubmit = async () => {
        if (isSubmitting) return
        if (!manualClient || manualClient.id === undefined) {
            toast.push(
                <Notification title="Required Fields" type="warning">
                    Please select a client.
                </Notification>,
            )
            return
        }
        const value = Number(manualAmount)
        if (!manualAmount.trim() || !Number.isFinite(value) || value < 0.01) {
            toast.push(
                <Notification title="Required Fields" type="warning">
                    Please enter a valid amount.
                </Notification>,
            )
            return
        }
        const account = savedAccounts.find(
            (a) => a.account_no === manualAccount,
        )
        const remark = account
            ? `A/C Name : ${account.account_name || '-'}, A/C No : ${account.account_no}, IFSC Code : ${account.ifsc_code || '-'}`.slice(
                  0,
                  200,
              )
            : undefined

        setIsSubmitting(true)
        try {
            const updated = await apiUpdateUserBalance(manualClient.id, {
                amount: value,
                operation: 'withdraw',
                utr_number: manualUtr.trim() || undefined,
                remark,
            })
            toast.push(
                <Notification type="success" title="Manual Withdrawal Done">
                    {formatAmount(value)} debited from{' '}
                    <strong>{updated.username}</strong>. New balance:{' '}
                    {formatAmount(updated.balance || 0)}
                </Notification>,
            )
            setManualUtr('')
            setManualAmount('')
            fetchWithdrawals()
            fetchClients(false)
        } catch (err) {
            toast.push(
                <Notification title="Request Failed" type="danger">
                    {apiError(err, 'Could not update the client balance.')}
                </Notification>,
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    /* ---------- filtered rows ---------- */

    const listRows = withdrawals.filter((w) => {
        if (listStatus && !same(w.status, listStatus)) return false
        if (listType && !same(w.type, listType)) return false
        if (
            listUser.trim() &&
            !w.username.toLowerCase().includes(listUser.trim().toLowerCase())
        )
            return false
        return true
    })

    const historyRows = withdrawals.filter((w) => {
        if (histDomain) {
            const d = histDomain.toLowerCase()
            if (
                !(w.domain || '').toLowerCase().includes(d) &&
                !(w.site || '').toLowerCase().includes(d)
            )
                return false
        }
        if (histStatus && !same(w.status, histStatus)) return false
        if (histType && !same(w.type, histType)) return false
        if (
            histUser.trim() &&
            !w.username.toLowerCase().includes(histUser.trim().toLowerCase())
        )
            return false
        if (
            histUtr.trim() &&
            !(w.utr_number || '')
                .toLowerCase()
                .includes(histUtr.trim().toLowerCase())
        )
            return false
        if (startDate || endDate) {
            // API dates are ISO strings ("YYYY-MM-DDTHH:mm:ss"); compare the day part, end day inclusive
            const day = (w.date || '').slice(0, 10)
            if (!day) return false
            if (startDate && day < startDate) return false
            if (endDate && day > endDate) return false
        }
        return true
    })

    // Domain options come from the data so they always match stored values
    const domainOptions = Array.from(
        new Set(
            [
                ...withdrawals.map((w) => w.domain),
                ...clients.map((c) => c.domain),
            ].filter((d): d is string => Boolean(d)),
        ),
    ).sort()

    /* ---------- table cells ---------- */

    const accountCell = (w: WithdrawalRow) => (
        <>
            A/C Name : {w.account_name || '-'}
            <br />
            A/C No :{' '}
            <span
                style={w.account_no ? COPYABLE : undefined}
                title={w.account_no ? 'Click to copy' : undefined}
                onClick={() => copy(w.account_no, 'Account No')}
            >
                {w.account_no || '-'}
            </span>
            <br />
            IFSC Code :{' '}
            <span
                style={w.ifsc_code ? COPYABLE : undefined}
                title={w.ifsc_code ? 'Click to copy' : undefined}
                onClick={() => copy(w.ifsc_code, 'IFSC')}
            >
                {w.ifsc_code || '-'}
            </span>
        </>
    )

    const statusCell = (w: WithdrawalRow) => (
        <span
            title={
                w.status === 'Rejected' && w.rejection_reason
                    ? w.rejection_reason
                    : undefined
            }
        >
            <RpStatusBadge status={w.status} />
        </span>
    )

    const decisionButtons = (w: WithdrawalRow) => (
        <>
            <button
                type="button"
                className="rp-btn rp-btn-sm rp-btn-success"
                onClick={() => openApprove(w)}
            >
                <FaCheck /> Approve
            </button>
            <button
                type="button"
                className="rp-btn rp-btn-sm rp-btn-danger"
                onClick={() => openReject(w)}
            >
                <FaTimes /> Reject
            </button>
        </>
    )

    const proofButton = (w: WithdrawalRow) =>
        proofOf(w) ? (
            <RpViewButton onClick={() => setProofItem(w)}>Proof</RpViewButton>
        ) : null

    const col = {
        no: {
            key: 'no',
            title: 'No',
            render: (_w: WithdrawalRow, i: number) => i + 1,
        },
        id: {
            key: 'withdrawal_id',
            title: 'ID',
            sortValue: (w: WithdrawalRow) => w.withdrawal_id,
        },
        site: {
            key: 'site',
            title: 'Site',
            sortValue: (w: WithdrawalRow) => w.site,
        },
        username: {
            key: 'username',
            title: 'Username',
            sortValue: (w: WithdrawalRow) => w.username,
        },
        master: {
            key: 'master',
            title: 'Master',
            sortValue: (w: WithdrawalRow) => w.master,
        },
        account: {
            key: 'account',
            title: 'Account',
            className: 'rp-normal-case',
            render: accountCell,
            sortValue: (w: WithdrawalRow) => w.account_name,
        },
        amount: {
            key: 'amount',
            title: 'Amount',
            render: (w: WithdrawalRow) => String(w.amount ?? 0),
            sortValue: (w: WithdrawalRow) => w.amount,
        },
        type: {
            key: 'type',
            title: 'Type',
            sortValue: (w: WithdrawalRow) => w.type,
        },
        utr: {
            key: 'utr_number',
            title: 'UTR Number',
            className: 'rp-normal-case',
            render: (w: WithdrawalRow) => w.utr_number || '-',
            sortValue: (w: WithdrawalRow) => w.utr_number,
        },
        status: {
            key: 'status',
            title: 'Status',
            render: statusCell,
            sortValue: (w: WithdrawalRow) => w.status,
        },
        date: {
            key: 'date',
            title: 'Date',
            render: (w: WithdrawalRow) => fmtDateTime(w.date),
            sortValue: (w: WithdrawalRow) => w.date,
        },
        approvedAt: {
            key: 'approved_at',
            title: 'Approved at',
            render: (w: WithdrawalRow) => fmtDateTime(w.approved_at),
            sortValue: (w: WithdrawalRow) => w.approved_at,
        },
        rejectedAt: {
            key: 'rejected_at',
            title: 'Rejected at',
            render: (w: WithdrawalRow) => fmtDateTime(w.rejected_at),
            sortValue: (w: WithdrawalRow) => w.rejected_at,
        },
        canceledAt: {
            key: 'canceled_at',
            title: 'Canceled at',
            render: (w: WithdrawalRow) => fmtDateTime(w.canceled_at),
            sortValue: (w: WithdrawalRow) => w.canceled_at,
        },
    } satisfies Record<string, RpColumn<WithdrawalRow>>

    const listColumns: RpColumn<WithdrawalRow>[] = [
        col.no,
        col.id,
        col.site,
        col.username,
        col.account,
        col.amount,
        col.type,
        col.status,
        {
            key: 'action',
            title: 'Action',
            sortable: false,
            render: (w) =>
                w.status === 'Pending' ? (
                    <>
                        {decisionButtons(w)}
                        <button
                            type="button"
                            className="rp-btn rp-btn-sm rp-btn-warning"
                            onClick={() => handleCancel(w)}
                        >
                            <FaBan /> Cancel
                        </button>
                    </>
                ) : (
                    proofButton(w)
                ),
        },
        col.date,
        col.approvedAt,
        col.rejectedAt,
        col.canceledAt,
    ]

    const historyColumns: RpColumn<WithdrawalRow>[] = [
        col.no,
        col.id,
        col.site,
        col.username,
        col.master,
        col.account,
        col.amount,
        col.type,
        col.utr,
        col.status,
        {
            key: 'action',
            title: 'Action',
            sortable: false,
            render: (w) => (
                <>
                    {w.status === 'Pending' ? decisionButtons(w) : null}
                    {proofButton(w)}
                </>
            ),
        },
        col.date,
        col.approvedAt,
        col.rejectedAt,
    ]

    const tableLoading = loading && withdrawals.length === 0

    /* ---------- dialogs (shared by the list and the history) ---------- */

    const dialogs = (
        <>
            <RpModal
                open={Boolean(approveItem)}
                title="Approve Withdraw"
                footer={
                    <>
                        <button
                            type="button"
                            className="rp-btn"
                            style={SECONDARY_BTN}
                            onClick={() => setApproveItem(null)}
                        >
                            Close
                        </button>
                        <button
                            type="submit"
                            form="rp-withdraw-approve"
                            className="rp-btn rp-btn-success"
                            disabled={isApproving}
                        >
                            {isApproving ? 'Approving...' : 'Approve'}
                        </button>
                    </>
                }
                onClose={() => setApproveItem(null)}
            >
                {approveItem ? (
                    <form
                        id="rp-withdraw-approve"
                        onSubmit={(e) => {
                            e.preventDefault()
                            handleApproveConfirm()
                        }}
                    >
                        <div className="rp-form-group">
                            <p style={MODAL_LINE}>
                                Username : {approveItem.username}
                            </p>
                            <p style={MODAL_LINE}>
                                Amount : {formatAmount(approveItem.amount || 0)}
                            </p>
                            <p style={MODAL_LINE}>
                                A/C Name : {approveItem.account_name || '-'}
                            </p>
                            <p style={MODAL_LINE}>
                                A/C No : {approveItem.account_no || '-'}
                            </p>
                            <p style={MODAL_LINE}>
                                IFSC Code : {approveItem.ifsc_code || '-'}
                            </p>
                        </div>
                        <label className="rp-label">UTR Number</label>
                        <input
                            autoFocus
                            className="rp-input"
                            placeholder="Enter UTR Number"
                            value={approvalUtr}
                            onChange={(e) => setApprovalUtr(e.target.value)}
                        />
                        {approveError ? (
                            <div style={MODAL_ERROR}>{approveError}</div>
                        ) : null}
                    </form>
                ) : null}
            </RpModal>

            <RpModal
                open={Boolean(rejectItem)}
                title="Reject Withdraw"
                footer={
                    <>
                        <button
                            type="button"
                            className="rp-btn"
                            style={SECONDARY_BTN}
                            onClick={() => setRejectItem(null)}
                        >
                            Close
                        </button>
                        <button
                            type="button"
                            className="rp-btn rp-btn-danger"
                            disabled={isRejecting}
                            onClick={handleRejectConfirm}
                        >
                            {isRejecting ? 'Rejecting...' : 'Reject'}
                        </button>
                    </>
                }
                onClose={() => setRejectItem(null)}
            >
                {rejectItem ? (
                    <>
                        <div className="rp-form-group">
                            <p style={MODAL_LINE}>
                                Username : {rejectItem.username}
                            </p>
                            <p style={MODAL_LINE}>
                                Amount : {formatAmount(rejectItem.amount || 0)}
                            </p>
                        </div>
                        <label className="rp-label">Reason</label>
                        <select
                            className="rp-input"
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                        >
                            {REJECT_REASONS.map((r) => (
                                <option key={r} value={r}>
                                    {r}
                                </option>
                            ))}
                        </select>
                        {rejectError ? (
                            <div style={MODAL_ERROR}>{rejectError}</div>
                        ) : null}
                    </>
                ) : null}
            </RpModal>

            <RpModal
                open={Boolean(proofItem)}
                title="Proof"
                width={600}
                onClose={() => setProofItem(null)}
            >
                {proofItem ? (
                    <a
                        href={proofOf(proofItem)}
                        target="_blank"
                        rel="noreferrer"
                    >
                        <img
                            src={proofOf(proofItem)}
                            alt="Proof"
                            style={{ display: 'block', maxWidth: '100%' }}
                        />
                    </a>
                ) : null}
            </RpModal>
        </>
    )

    /* ---------- screens ---------- */

    if (screen === 'manual') {
        return (
            <RpPage
                title="Manual withdraw"
                crumbs={[
                    { label: 'List', to: '/withdrawals' },
                    { label: 'Manual withdraw' },
                ]}
            >
                <RpFormCard
                    title="Manual"
                    small="withdraw"
                    submitLabel="Add"
                    submitting={isSubmitting}
                    onSubmit={handleManualSubmit}
                    raw
                >
                    <RpFormGroup>
                        <div className="rp-row">
                            <RpFormField label="Client">
                                <select
                                    className="rp-input rp-select2"
                                    value={manualClientId}
                                    onChange={(e) =>
                                        setManualClientId(e.target.value)
                                    }
                                >
                                    {clients.map((c) => (
                                        <option
                                            key={String(c.id)}
                                            value={String(c.id)}
                                        >
                                            {`${c.username} (${c.domain || c.site || '-'})`}
                                        </option>
                                    ))}
                                </select>
                            </RpFormField>
                            <RpFormField label="Account">
                                <select
                                    className="rp-input"
                                    value={manualAccount}
                                    onChange={(e) =>
                                        setManualAccount(e.target.value)
                                    }
                                >
                                    {savedAccounts.map((a) => (
                                        <option
                                            key={a.account_no}
                                            value={a.account_no}
                                        >
                                            {`${a.account_name || '-'} (${a.account_no})`}
                                        </option>
                                    ))}
                                </select>
                            </RpFormField>
                        </div>
                    </RpFormGroup>
                    <RpFormGroup>
                        <div className="rp-row">
                            <RpFormField label="UTR Number">
                                <input
                                    className="rp-input"
                                    placeholder="Enter UTR Number"
                                    maxLength={50}
                                    value={manualUtr}
                                    onChange={(e) =>
                                        setManualUtr(e.target.value)
                                    }
                                />
                            </RpFormField>
                            <RpFormField label="Amount">
                                <input
                                    className="rp-input"
                                    type="number"
                                    min={0}
                                    step="any"
                                    placeholder="Enter Amount"
                                    value={manualAmount}
                                    onChange={(e) =>
                                        setManualAmount(e.target.value)
                                    }
                                />
                            </RpFormField>
                        </div>
                    </RpFormGroup>
                </RpFormCard>
            </RpPage>
        )
    }

    if (screen === 'history') {
        return (
            <RpPage
                title="Withdraw History"
                crumbs={[{ label: 'Withdraw History' }]}
            >
                <RpFilterCard compact onSubmit={fetchWithdrawals}>
                    <RpField label="Domain" col="md-3">
                        <select
                            className="rp-input"
                            value={histDomain}
                            onChange={(e) => setHistDomain(e.target.value)}
                        >
                            <option value="">Select domain</option>
                            {domainOptions.map((d) => (
                                <option key={d} value={d}>
                                    {d}
                                </option>
                            ))}
                        </select>
                    </RpField>
                    <RpField label="Status">
                        <select
                            className="rp-input"
                            value={histStatus}
                            onChange={(e) => setHistStatus(e.target.value)}
                        >
                            <option value="">Select status</option>
                            <option value="Pending">Pending</option>
                            <option value="Approved">Approved</option>
                            <option value="Rejected">Rejected</option>
                        </select>
                    </RpField>
                    <RpField label="Type">
                        <select
                            className="rp-input"
                            value={histType}
                            onChange={(e) => setHistType(e.target.value)}
                        >
                            <option value="">Select type</option>
                            <option value="Client">Client</option>
                            <option value="Manual">Manual</option>
                            <option value="Cash settlement">
                                Cash settlement
                            </option>
                        </select>
                    </RpField>
                    <RpField label="Username">
                        <input
                            className="rp-input"
                            value={histUser}
                            onChange={(e) => setHistUser(e.target.value)}
                        />
                    </RpField>
                    <RpField label="UTR Number">
                        <input
                            className="rp-input"
                            value={histUtr}
                            onChange={(e) => setHistUtr(e.target.value)}
                        />
                    </RpField>
                    <RpField group label="Start date">
                        <input
                            type="date"
                            className="rp-input"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </RpField>
                    <RpField group label="End date">
                        <input
                            type="date"
                            className="rp-input"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </RpField>
                    <RpFilterButton disabled={loading}>Search</RpFilterButton>
                </RpFilterCard>
                <RpTable
                    footerBar
                    columns={historyColumns}
                    rows={historyRows}
                    loading={tableLoading}
                    rowKey={(w) => w.id}
                    pageSize={50}
                />
                {dialogs}
            </RpPage>
        )
    }

    return (
        <RpPage title="Withdraw" crumbs={[{ label: 'List' }]}>
            <RpFilterCard onSubmit={fetchWithdrawals}>
                <RpField label="Username">
                    <input
                        className="rp-input"
                        value={listUser}
                        onChange={(e) => setListUser(e.target.value)}
                    />
                </RpField>
                <RpField label="Status">
                    <select
                        className="rp-input"
                        value={listStatus}
                        onChange={(e) => setListStatus(e.target.value)}
                    >
                        <option value="">Select status</option>
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                    </select>
                </RpField>
                <RpField label="Type">
                    <select
                        className="rp-input"
                        value={listType}
                        onChange={(e) => setListType(e.target.value)}
                    >
                        <option value="Client">Client</option>
                        <option value="Manual">Manual</option>
                        <option value="Cash adjustment">Cash adjustment</option>
                    </select>
                </RpField>
                <RpFilterButton disabled={loading}>Refresh</RpFilterButton>
            </RpFilterCard>
            <RpTable
                columns={listColumns}
                rows={listRows}
                loading={tableLoading}
                rowKey={(w) => w.id}
            />
            {dialogs}
        </RpPage>
    )
}

export default WithdrawView
