import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FaEdit } from 'react-icons/fa'
import { FaCopy } from 'react-icons/fa6'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import {
    apiGetAccounts,
    apiGetAccountUsers,
    apiUpdateAccount,
} from '@/services/BankAccountsService'
import { apiGetDeposits } from '@/services/DepositsService'
import type { BankAccount } from '@/@types/account'
import {
    RpBadge,
    RpField,
    RpFilterButton,
    RpFilterCard,
    RpModal,
    RpPage,
    RpStatusBadge,
    RpTable,
    RpViewButton,
    fmtDateTime,
    fmtIndian,
    type RpColumn,
} from '@/components/rolexpanel'

type Filters = {
    user: string
    name: string
    number: string
    /** Max Amount Range (list page only): Both / Below 5000 / Above 5000 */
    range: string
    status: string
}

type NextStatus = 'Active' | 'Inactive' | 'Disabled'

const statusOf = (a: BankAccount) => (a.status || '').toLowerCase()

const amount4 = (v?: number | null) => {
    const n = Number(v)
    return v === undefined || v === null || Number.isNaN(n) ? '-' : n.toFixed(4)
}

/** Uploaded QR image, or one generated from the UPI ID (as before). */
const qrSrc = (a: BankAccount) =>
    a.qr_code_url ||
    `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=upi://pay?pa=${encodeURIComponent(
        a.account_number,
    )}&pn=${encodeURIComponent(a.name)}&cu=INR`

const hasQr = (a: BankAccount) =>
    !!a.qr_code_url || (a.type || '').toUpperCase() === 'UPI'

/** Text followed by the small teal copy pill. */
const CopyText = ({
    value,
    onCopy,
}: {
    value?: string | null
    onCopy: (v: string) => void
}) =>
    value ? (
        <>
            {value}{' '}
            <button
                type="button"
                className="rp-btn rp-btn-pill rp-btn-success"
                title="Copy"
                onClick={() => onCopy(value)}
            >
                <FaCopy />
            </button>
        </>
    ) : (
        <>-</>
    )

const AccountsList = ({ disabledView }: { disabledView: boolean }) => {
    const navigate = useNavigate()

    const initial: Filters = {
        user: '',
        name: '',
        number: '',
        range: 'Both',
        status: disabledView ? 'Active' : 'All',
    }

    const [rows, setRows] = useState<BankAccount[]>([])
    const [loading, setLoading] = useState(true)
    const [form, setForm] = useState<Filters>(initial)
    const [applied, setApplied] = useState<Filters>(initial)
    const [users, setUsers] = useState<string[]>([])
    const [busyId, setBusyId] = useState<number | null>(null)
    const [qrAccount, setQrAccount] = useState<BankAccount | null>(null)
    const [depositTotals, setDepositTotals] = useState<Record<
        number,
        number
    > | null>(null)

    const set = (key: keyof Filters) => (e: { target: { value: string } }) =>
        setForm((f) => ({ ...f, [key]: e.target.value }))

    const load = async (f: Filters) => {
        setLoading(true)
        try {
            const data = await apiGetAccounts({
                user: f.user || undefined,
                name: f.name.trim() || undefined,
                account_number: f.number.trim() || undefined,
                status: disabledView
                    ? 'Disabled'
                    : f.status !== 'All'
                      ? f.status
                      : undefined,
            })
            setRows(data)
            setApplied(f)
        } catch {
            toast.push(
                <Notification type="danger" title="Error">
                    Failed to fetch accounts list
                </Notification>,
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        load(initial)
        apiGetAccountUsers()
            .then(setUsers)
            .catch(() => setUsers([]))
        if (disabledView) {
            // Total deposit per account = sum of its approved deposits
            apiGetDeposits({ status: 'Approved' })
                .then((list) => {
                    const totals: Record<number, number> = {}
                    list.forEach((d) => {
                        if (d.account_id != null)
                            totals[d.account_id] =
                                (totals[d.account_id] || 0) +
                                Number(d.amount || 0)
                    })
                    setDepositTotals(totals)
                })
                .catch(() => setDepositTotals(null))
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const userOptions = useMemo(
        () =>
            Array.from(
                new Set([
                    ...users,
                    ...rows.map((r) => r.user || '').filter(Boolean),
                ]),
            ),
        [users, rows],
    )

    const visible = useMemo(
        () =>
            rows.filter((a) => {
                const s = statusOf(a)
                if (disabledView) return s === 'disabled'
                if (applied.status === 'All') {
                    if (s === 'disabled') return false
                } else if (s !== applied.status.toLowerCase()) {
                    return false
                }
                if (
                    applied.range !== 'Both' &&
                    (a.max_deposit || 'Both').toLowerCase() !==
                        applied.range.toLowerCase()
                ) {
                    return false
                }
                return true
            }),
        [rows, applied, disabledView],
    )

    const copy = (text: string) => {
        const done = () =>
            toast.push(
                <Notification type="success" title="Copied" duration={2000}>
                    Copied to clipboard: {text}
                </Notification>,
            )
        const fail = () =>
            toast.push(
                <Notification type="danger" title="Copy failed">
                    Could not copy to clipboard.
                </Notification>,
            )
        if (!navigator.clipboard) return fail()
        navigator.clipboard.writeText(text).then(done, fail)
    }

    const updateStatus = async (account: BankAccount, next: NextStatus) => {
        setBusyId(account.id)
        try {
            // "Disabled" is sent on its own: the backend turns is_active into Active/Inactive
            const payload: Partial<BankAccount> =
                next === 'Disabled'
                    ? { status: 'Disabled' }
                    : { status: next, is_active: next === 'Active' }
            const updated = await apiUpdateAccount(account.id, payload)
            setRows((prev) =>
                prev.map((a) => (a.id === account.id ? updated : a)),
            )
            toast.push(
                <Notification type="success" title="Status Updated">
                    Account <strong>{account.name}</strong> is now{' '}
                    <strong>{next.toUpperCase()}</strong>!
                </Notification>,
            )
        } catch {
            toast.push(
                <Notification type="danger" title="Update Failed">
                    Could not update account status.
                </Notification>,
            )
        } finally {
            setBusyId(null)
        }
    }

    const closeQr = useCallback(() => setQrAccount(null), [])

    const historyLinks = (a: BankAccount) => (
        <>
            <Link
                to={`/deposits/history?account_id=${a.id}`}
                className="rp-btn rp-btn-sm rp-btn-primary"
            >
                Deposit history
            </Link>
            <Link
                to={`/withdrawals/history?account_id=${a.id}`}
                className="rp-btn rp-btn-sm rp-btn-primary"
            >
                Withdraw history
            </Link>
        </>
    )

    const listColumns: RpColumn<BankAccount>[] = [
        { key: 'no', title: 'No', render: (_a, i) => i + 1 },
        { key: 'user', title: 'User', render: (a) => a.user || '-' },
        {
            key: 'name',
            title: 'Name',
            render: (a) => <CopyText value={a.name} onCopy={copy} />,
        },
        { key: 'type', title: 'Type', render: (a) => a.type || '-' },
        {
            key: 'category',
            title: 'Category',
            render: (a) => a.category || 'No Category',
        },
        {
            key: 'account_number',
            title: 'A/C No',
            render: (a) => <CopyText value={a.account_number} onCopy={copy} />,
        },
        {
            key: 'ifsc_code',
            title: 'IFSC Code',
            render: (a) => a.ifsc_code || '-',
        },
        {
            key: 'bank_name',
            title: 'Bank Name',
            render: (a) => a.bank_name || '-',
        },
        {
            key: 'min_amount',
            title: 'Min amount',
            render: (a) => amount4(a.min_amount),
        },
        {
            key: 'max_amount',
            title: 'Max amount',
            render: (a) => amount4(a.max_amount),
        },
        {
            key: 'max_deposit',
            title: 'Max Deposit',
            render: (a) => a.max_deposit || 'Both',
        },
        {
            key: 'for',
            title: 'For',
            render: (a) =>
                a.is_only_withdrawal ? 'Withdraw' : a.account_for || 'Deposit',
        },
        {
            key: 'status',
            title: 'Status',
            render: (a) => <RpStatusBadge status={a.status} />,
        },
        {
            key: 'last_update',
            title: 'Last Update',
            render: (a) => a.last_update_str || fmtDateTime(a.last_update),
        },
        {
            key: 'qr',
            title: 'QR',
            render: (a) =>
                hasQr(a) ? (
                    <RpViewButton onClick={() => setQrAccount(a)}>
                        QR
                    </RpViewButton>
                ) : (
                    '-'
                ),
        },
        {
            key: 'action',
            title: 'Action',
            render: (a) => {
                const active = statusOf(a) === 'active'
                const busy = busyId === a.id
                return (
                    <>
                        <button
                            type="button"
                            className="rp-btn rp-btn-sm rp-btn-primary"
                            title="Edit"
                            onClick={() =>
                                navigate(`/accounts/create?id=${a.id}`)
                            }
                        >
                            <FaEdit />
                        </button>
                        {active ? (
                            <button
                                type="button"
                                className="rp-btn rp-btn-sm rp-btn-danger"
                                disabled={busy}
                                onClick={() => updateStatus(a, 'Inactive')}
                            >
                                Inactive
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="rp-btn rp-btn-sm rp-btn-success"
                                disabled={busy}
                                onClick={() => updateStatus(a, 'Active')}
                            >
                                Active
                            </button>
                        )}
                        <button
                            type="button"
                            className="rp-btn rp-btn-sm rp-btn-warning"
                            disabled={busy || statusOf(a) === 'disabled'}
                            onClick={() => updateStatus(a, 'Disabled')}
                        >
                            Disable
                        </button>
                        {historyLinks(a)}
                    </>
                )
            },
        },
    ]

    const disabledColumns: RpColumn<BankAccount>[] = [
        { key: 'id', title: 'ID', render: (a) => a.id },
        { key: 'domain', title: 'Domain', render: () => '-' },
        { key: 'user', title: 'User', render: (a) => a.user || '-' },
        {
            key: 'name',
            title: 'Name',
            render: (a) => <CopyText value={a.name} onCopy={copy} />,
        },
        { key: 'type', title: 'A/C Type', render: (a) => a.type || '-' },
        {
            key: 'account_number',
            title: 'A/C no',
            render: (a) => <CopyText value={a.account_number} onCopy={copy} />,
        },
        {
            key: 'ifsc_code',
            title: 'IFSC Code',
            render: (a) => a.ifsc_code || '-',
        },
        {
            key: 'bank_name',
            title: 'Bank Name',
            render: (a) => a.bank_name || '-',
        },
        {
            key: 'min_amount',
            title: 'Min amount',
            render: (a) => amount4(a.min_amount),
        },
        {
            key: 'max_amount',
            title: 'Max amount',
            render: (a) => amount4(a.max_amount),
        },
        {
            key: 'total_deposit',
            title: 'Total deposit',
            render: (a) =>
                depositTotals ? fmtIndian(depositTotals[a.id] || 0) : '-',
        },
        {
            key: 'total_withdrawals',
            title: 'Total withdrawals',
            render: () => '-',
        },
        {
            key: 'status',
            title: 'Status',
            render: () => <RpBadge tone="warning">Disabled</RpBadge>,
        },
        {
            key: 'last_update',
            title: 'Last update',
            render: (a) => a.last_update_str || fmtDateTime(a.last_update),
        },
        {
            key: 'action',
            title: 'Action',
            render: (a) => (
                <>
                    <button
                        type="button"
                        className="rp-btn rp-btn-sm rp-btn-success"
                        disabled={busyId === a.id}
                        onClick={() => updateStatus(a, 'Active')}
                    >
                        Active
                    </button>
                    {historyLinks(a)}
                </>
            ),
        },
    ]

    return (
        <RpPage
            title={disabledView ? 'Disabled Accounts' : 'Accounts'}
            crumbs={[{ label: 'List' }]}
        >
            <RpFilterCard onSubmit={() => load(form)}>
                <RpField label="User">
                    <select
                        className="rp-input rp-select2"
                        value={form.user}
                        onChange={set('user')}
                    >
                        <option value="">Select User</option>
                        {userOptions.map((u) => (
                            <option key={u} value={u}>
                                {u}
                            </option>
                        ))}
                    </select>
                </RpField>
                <RpField label="A/C name">
                    <input
                        className="rp-input"
                        placeholder="Enter name"
                        value={form.name}
                        onChange={set('name')}
                    />
                </RpField>
                <RpField label="A/C Number">
                    <input
                        className="rp-input"
                        placeholder="Enter number"
                        value={form.number}
                        onChange={set('number')}
                    />
                </RpField>
                {disabledView ? null : (
                    <RpField label="Max Amount Range">
                        <select
                            className="rp-input"
                            value={form.range}
                            onChange={set('range')}
                        >
                            <option value="Both">Both</option>
                            <option value="Below 5000">Below 5000</option>
                            <option value="Above 5000">Above 5000</option>
                        </select>
                    </RpField>
                )}
                <RpField label="Status">
                    <select
                        className="rp-input"
                        value={form.status}
                        onChange={set('status')}
                    >
                        {disabledView ? null : <option value="All">All</option>}
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                        {disabledView ? null : (
                            <option value="Disabled">Disabled</option>
                        )}
                    </select>
                </RpField>
                <RpFilterButton disabled={loading}>Search</RpFilterButton>
            </RpFilterCard>

            <RpTable<BankAccount>
                dt={false}
                footerBar={!disabledView}
                columns={disabledView ? disabledColumns : listColumns}
                rows={visible}
                loading={loading}
                rowKey={(a) => a.id}
            />

            <RpModal
                open={!!qrAccount}
                title="QR Code"
                width={400}
                onClose={closeQr}
            >
                {qrAccount ? (
                    <div style={{ textAlign: 'center' }}>
                        <img
                            src={qrSrc(qrAccount)}
                            alt="QR code"
                            style={{
                                width: 200,
                                height: 200,
                                objectFit: 'contain',
                                display: 'inline-block',
                            }}
                        />
                    </div>
                ) : null}
            </RpModal>
        </RpPage>
    )
}

/** Serves /accounts (active + inactive) and /accounts/disabled. */
const AccountsView = () => {
    const { pathname } = useLocation()
    const disabledView = pathname
        .replace(/\/+$/, '')
        .endsWith('/accounts/disabled')
    return (
        <AccountsList
            key={disabledView ? 'disabled' : 'list'}
            disabledView={disabledView}
        />
    )
}

export default AccountsView
