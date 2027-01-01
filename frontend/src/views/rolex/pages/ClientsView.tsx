import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import { apiGetUsers } from '@/services/AuthService'
import { apiGetPortals } from '@/services/GlobalSearchService'
import ManualTransactionModal from '../components/ManualTransactionModal'
import {
    RpPage,
    RpFilterCard,
    RpField,
    RpFilterButton,
    RpTable,
    fmtDateTime,
} from '@/components/rolexpanel'
import type { RpColumn } from '@/components/rolexpanel'
import type { User } from '@/@types/auth'
import type { DomainPortal } from '@/@types/globalSearch'

const capitalise = (s?: string | null) =>
    s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '-'

/** "MASTAN99M(MASTAN99)" -> "Mastan99m" */
const portalUser = (p: DomainPortal) =>
    capitalise((p.domain_title || p.domain_key || '').split('(')[0].trim())

/** Keep only the last 5 digits: "*****43210" */
const maskMobile = (mobile?: string | null) => {
    const m = (mobile || '').trim()
    if (!m || m === '-') return '-'
    return m.length > 5 ? `*****${m.slice(-5)}` : m
}

const clientId = (c: User) => c.client_id ?? c.id

/** Text box that becomes a date picker while focused or filled. */
const DateTextInput = ({
    value,
    onChange,
}: {
    value: string
    onChange: (v: string) => void
}) => {
    const [focused, setFocused] = useState(false)
    return (
        <input
            className="rp-input"
            type={focused || value ? 'date' : 'text'}
            value={value}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => onChange(e.target.value)}
        />
    )
}

const ClientsView = () => {
    const navigate = useNavigate()

    // Data state
    const [clients, setClients] = useState<User[]>([])
    const [portals, setPortals] = useState<DomainPortal[]>([])
    const [loading, setLoading] = useState<boolean>(true)

    // Filter bar state
    const [selectedDomain, setSelectedDomain] = useState<string>('')
    const [usernameFilter, setUsernameFilter] = useState<string>('')
    const [startDate, setStartDate] = useState<string>('')
    const [endDate, setEndDate] = useState<string>('')
    const [selectedSource, setSelectedSource] = useState<string>('')
    const [depositCountFilter, setDepositCountFilter] = useState<string>('')

    // Manual deposit / withdraw modal
    const [actionModalType, setActionModalType] = useState<
        'deposit' | 'withdraw' | null
    >(null)
    const [activeClient, setActiveClient] = useState<User | null>(null)

    // Load clients with current filter values
    const fetchClients = async (overrideParams?: Record<string, unknown>) => {
        setLoading(true)
        try {
            const params: Record<string, unknown> = overrideParams || {
                domain: selectedDomain || undefined,
                username: usernameFilter.trim() || undefined,
                source: selectedSource || undefined,
                deposit_count: depositCountFilter
                    ? parseInt(depositCountFilter, 10)
                    : undefined,
                start_date: startDate || undefined,
                end_date: endDate || undefined,
            }
            const data = await apiGetUsers(params)
            setClients(data)
        } catch {
            toast.push(
                <Notification type="danger" title="Error">
                    Failed to fetch dynamic clients list
                </Notification>,
            )
        } finally {
            setLoading(false)
        }
    }

    // Load portals for the domain dropdown, then the clients
    useEffect(() => {
        const loadInitialData = async () => {
            try {
                const portalData = await apiGetPortals()
                setPortals(portalData)
            } catch {
                // Ignore
            }
            fetchClients()
        }
        loadInitialData()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const handleReset = () => {
        setSelectedDomain('')
        setUsernameFilter('')
        setStartDate('')
        setEndDate('')
        setSelectedSource('')
        setDepositCountFilter('')
        fetchClients({})
    }

    const openManual = (type: 'deposit' | 'withdraw', client: User) => {
        setActiveClient(client)
        setActionModalType(type)
    }

    const historyQuery = (c: User) =>
        `client_id=${encodeURIComponent(String(clientId(c) ?? ''))}&username=${encodeURIComponent(c.username || '')}`

    const columns: RpColumn<User>[] = [
        { key: 'no', title: 'No', render: (_c, i) => i + 1 },
        {
            key: 'id',
            title: 'ID',
            render: (c) => clientId(c) ?? '-',
            sortValue: (c) => Number(clientId(c)) || 0,
        },
        {
            key: 'username',
            title: 'Username',
            render: (c) => c.username || '-',
            sortValue: (c) => c.username,
        },
        {
            key: 'master',
            title: 'Master',
            render: (c) => c.master || '-',
            sortValue: (c) => c.master,
        },
        {
            key: 'mobile',
            title: 'Mobile',
            render: (c) => maskMobile(c.mobile),
            sortValue: (c) => c.mobile,
        },
        {
            key: 'site',
            title: 'Site',
            render: (c) => capitalise(c.site),
            sortValue: (c) => c.site,
        },
        {
            key: 'deposit_count',
            title: 'Deposit count',
            render: (c) => c.deposit_count ?? 0,
            sortValue: (c) => c.deposit_count ?? 0,
        },
        {
            key: 'source',
            title: 'Source',
            render: (c) => c.source || '-',
            sortValue: (c) => c.source,
        },
        {
            key: 'status',
            title: 'Status',
            render: (c) =>
                c.is_active !== false ? (
                    <button
                        type="button"
                        className="rp-btn rp-btn-sm rp-btn-success"
                    >
                        Active
                    </button>
                ) : (
                    <button
                        type="button"
                        className="rp-btn rp-btn-sm rp-btn-danger"
                    >
                        Inactive
                    </button>
                ),
            sortValue: (c) => (c.is_active !== false ? 1 : 0),
        },
        {
            key: 'created',
            title: 'Created On',
            render: (c) =>
                c.created_at ? fmtDateTime(c.created_at) : c.created_on || '-',
            sortValue: (c) => c.created_at || '',
        },
        {
            key: 'action',
            title: 'Action',
            render: (c) => (
                <>
                    <button
                        type="button"
                        className="rp-btn rp-btn-pill rp-btn-statement"
                        onClick={() =>
                            navigate(
                                `/statement?user=${encodeURIComponent(c.username || '')}`,
                            )
                        }
                    >
                        A/C Statement
                    </button>{' '}
                    <button
                        type="button"
                        className="rp-btn rp-btn-sm rp-btn-success"
                        onClick={() =>
                            navigate(`/deposits/history?${historyQuery(c)}`)
                        }
                    >
                        Deposit history
                    </button>{' '}
                    <button
                        type="button"
                        className="rp-btn rp-btn-sm rp-btn-warning"
                        onClick={() =>
                            navigate(`/withdrawals/history?${historyQuery(c)}`)
                        }
                    >
                        Withdraw history
                    </button>{' '}
                    <button
                        type="button"
                        className="rp-btn rp-btn-sm rp-btn-info"
                        onClick={() => openManual('deposit', c)}
                    >
                        Manual deposit
                    </button>{' '}
                    <button
                        type="button"
                        className="rp-btn rp-btn-sm rp-btn-danger"
                        onClick={() => openManual('withdraw', c)}
                    >
                        Manual withdraw
                    </button>
                </>
            ),
        },
    ]

    return (
        <RpPage title="Clients" crumbs={[{ label: 'Clients' }]}>
            <RpFilterCard onSubmit={() => fetchClients()}>
                <RpField label="Domain" col="md-2">
                    <select
                        className="rp-input rp-select2"
                        value={selectedDomain}
                        onChange={(e) => setSelectedDomain(e.target.value)}
                    >
                        <option value="">Select domain</option>
                        {portals.map((p) => (
                            <option key={p.id} value={p.domain_url}>
                                {`${portalUser(p)}(${p.domain_url})`}
                            </option>
                        ))}
                    </select>
                </RpField>
                <RpField label="Username" col="md-3">
                    <input
                        className="rp-input"
                        type="text"
                        value={usernameFilter}
                        onChange={(e) => setUsernameFilter(e.target.value)}
                    />
                </RpField>
                <RpField group label="Start date" col="md-3">
                    <DateTextInput value={startDate} onChange={setStartDate} />
                </RpField>
                <RpField group label="End date" col="md-3">
                    <DateTextInput value={endDate} onChange={setEndDate} />
                </RpField>
                <RpField label="Source" col="md-2">
                    <select
                        className="rp-input"
                        value={selectedSource}
                        onChange={(e) => setSelectedSource(e.target.value)}
                    >
                        <option value="">Select source</option>
                        <option value="Signup">Signup</option>
                        <option value="Branch">Branch</option>
                        <option value="Manual">Manual</option>
                        <option value="Wallet">Wallet</option>
                    </select>
                </RpField>
                <RpField label="Deposit Count" col="md-2">
                    <input
                        className="rp-input"
                        type="number"
                        min={0}
                        value={depositCountFilter}
                        onChange={(e) => setDepositCountFilter(e.target.value)}
                    />
                </RpField>
                <RpFilterButton col="md-2" disabled={loading}>
                    Search
                </RpFilterButton>
                <RpFilterButton
                    link
                    col="md-2"
                    type="button"
                    onClick={handleReset}
                >
                    Reset
                </RpFilterButton>
            </RpFilterCard>

            <RpTable
                footerBar
                columns={columns}
                rows={clients}
                loading={loading}
                pageSize={50}
                rowKey={(c, i) => String(c.id ?? i)}
            />

            <ManualTransactionModal
                open={actionModalType !== null}
                type={actionModalType === 'withdraw' ? 'withdraw' : 'deposit'}
                client={activeClient}
                onClose={() => setActionModalType(null)}
                onSuccess={() => fetchClients()}
            />
        </RpPage>
    )
}

export default ClientsView
