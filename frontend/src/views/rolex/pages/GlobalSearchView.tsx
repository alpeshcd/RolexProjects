import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaSearch, FaSyncAlt, FaUserPlus } from 'react-icons/fa'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import {
    apiGetPortals,
    apiRefreshPortal,
    apiSearchClients,
} from '@/services/GlobalSearchService'
import { apiUpdateUserBalance } from '@/services/AuthService'
import {
    RpPage,
    RpFilterCard,
    RpField,
    RpFilterButton,
    RpTable,
    RpModal,
    RpFormField,
    fmtDateTime,
} from '@/components/rolexpanel'
import type { RpColumn } from '@/components/rolexpanel'
import type { DomainPortal, GlobalSearchClient } from '@/@types/globalSearch'

/** The API's error text, if it sent one */
const errorDetail = (err: unknown) =>
    (err as { response?: { data?: { detail?: unknown } } })?.response?.data
        ?.detail

/** Search rows; the API does not send P/L or exposure yet, so those show 0. */
type SearchRow = GlobalSearchClient & {
    pl?: number | null
    exposure?: number | null
}

/** Bootstrap btn-secondary look for the modal "Close" button */
const SECONDARY_BTN = {
    background: '#6c757d',
    borderColor: '#6c757d',
    color: '#fff',
}

/** Plain number, at most 2 decimals, no thousands separators: 3175163.82 */
const plain = (n?: number | null) => {
    const v = Number(n ?? 0)
    return Number.isFinite(v) ? String(Math.round(v * 100) / 100) : '0'
}

/** "MASTAN99M(MASTAN99)" -> "Mastan99m" */
const portalUser = (p: DomainPortal) => {
    const u = (p.domain_title || p.domain_key || '').split('(')[0].trim()
    return u.charAt(0).toUpperCase() + u.slice(1).toLowerCase()
}

/** Card heading "MASTAN99M(MASTAN99)" */
const portalHeading = (p: DomainPortal) =>
    p.domain_title?.includes('(')
        ? p.domain_title
        : `${p.domain_title || p.domain_key}(${p.brand_name})`

/** Site name shown when a site has no logo file */
const siteName = (p: DomainPortal) => p.brand_name || p.domain_key

/**
 * Card logos: src/assets/sites/<domain_url>.png, e.g. mastan99.com.png.
 * A site without a file shows its name as text instead.
 */
const SITE_LOGOS = Object.fromEntries(
    Object.entries(
        import.meta.glob<string>('../../../assets/sites/*.{png,webp,svg}', {
            eager: true,
            import: 'default',
        }),
    ).map(([path, url]) => [
        path
            .split('/')
            .pop()!
            .replace(/\.(png|webp|svg)$/, '')
            .toLowerCase(),
        url,
    ]),
)
const siteLogo = (p: DomainPortal): string | undefined =>
    SITE_LOGOS[(p.domain_url || '').toLowerCase()]

const GlobalSearchView = () => {
    const navigate = useNavigate()
    // Portals state
    const [portals, setPortals] = useState<DomainPortal[]>([])
    const [refreshingId, setRefreshingId] = useState<number | null>(null)

    // Search filter state
    const [selectedDomain, setSelectedDomain] = useState<string>('')
    const [usernameInput, setUsernameInput] = useState<string>('')
    const [isSearching, setIsSearching] = useState<boolean>(false)
    const [searchResults, setSearchResults] = useState<SearchRow[]>([])

    // Quick balance update modal state
    const [isBalModalOpen, setIsBalModalOpen] = useState<boolean>(false)
    const [selectedClient, setSelectedClient] = useState<SearchRow | null>(null)
    const [balAmount, setBalAmount] = useState<string>('1000')
    const [balOperation, setBalOperation] = useState<'deposit' | 'withdraw'>(
        'deposit',
    )
    const [isSubmittingBal, setIsSubmittingBal] = useState<boolean>(false)
    // Shown inside the modal: toasts render behind its backdrop
    const [balError, setBalError] = useState<string>('')

    const fetchPortals = async () => {
        try {
            const data = await apiGetPortals()
            setPortals(data)
        } catch (err) {
            console.error('Error fetching portals:', err)
        }
    }

    useEffect(() => {
        fetchPortals()
    }, [])

    // Refresh a single portal card
    const handleRefreshPortal = async (portalId: number) => {
        setRefreshingId(portalId)
        try {
            const updated = await apiRefreshPortal(portalId)
            setPortals((prev) =>
                prev.map((p) => (p.id === portalId ? updated : p)),
            )
            toast.push(
                <Notification type="success" title="Portal Refreshed">
                    Live balance and wallet stats reloaded.
                </Notification>,
            )
        } catch {
            toast.push(
                <Notification type="danger" title="Refresh Failed">
                    Could not refresh portal data.
                </Notification>,
            )
        } finally {
            setRefreshingId(null)
        }
    }

    // Run the global search
    const handleSearch = async (customDomain?: string) => {
        const domainToUse =
            customDomain !== undefined ? customDomain : selectedDomain
        setIsSearching(true)
        try {
            const results = await apiSearchClients({
                // 'all' tells the backend this is a real search across every domain
                domain: domainToUse || 'all',
                username: usernameInput.trim() || undefined,
            })
            setSearchResults(results)
        } catch {
            toast.push(
                <Notification type="danger" title="Search Error">
                    Failed to query client database.
                </Notification>,
            )
        } finally {
            setIsSearching(false)
        }
    }

    // Search icon on a domain card: filter by that domain
    const handleCardSearchClick = (portal: DomainPortal) => {
        setSelectedDomain(portal.domain_url)
        handleSearch(portal.domain_url)
    }

    const handleOpenBalModal = (client: SearchRow) => {
        setSelectedClient(client)
        setBalAmount('1000')
        setBalOperation('deposit')
        setBalError('')
        setIsBalModalOpen(true)
    }

    const handleSubmitBalanceUpdate = async () => {
        if (!selectedClient || isSubmittingBal) return
        const amt = parseFloat(balAmount)
        if (isNaN(amt) || amt <= 0) {
            setBalError('Please enter a valid positive amount.')
            return
        }

        setIsSubmittingBal(true)
        setBalError('')
        try {
            await apiUpdateUserBalance(selectedClient.id, {
                amount: amt,
                operation: balOperation,
            })

            toast.push(
                <Notification type="success" title="Balance Updated">
                    Successfully{' '}
                    {balOperation === 'deposit' ? 'credited' : 'debited'} ₹
                    {amt.toLocaleString()} to {selectedClient.username}
                </Notification>,
            )

            setIsBalModalOpen(false)
            fetchPortals()
            handleSearch()
        } catch (err) {
            const msg = errorDetail(err)
            setBalError(
                typeof msg === 'string' ? msg : 'Failed to update balance',
            )
        } finally {
            setIsSubmittingBal(false)
        }
    }

    const columns: RpColumn<SearchRow>[] = [
        { key: 'id', title: 'ID', render: (c) => c.id, sortValue: (c) => c.id },
        {
            key: 'name',
            title: 'Name',
            render: (c) => c.username,
            sortValue: (c) => c.username,
        },
        {
            key: 'pl',
            title: 'PL',
            render: (c) => plain(c.pl),
            sortValue: (c) => c.pl ?? 0,
        },
        {
            key: 'expose',
            title: 'Expose',
            render: (c) => plain(c.exposure),
            sortValue: (c) => c.exposure ?? 0,
        },
        {
            key: 'balance',
            title: 'Balance',
            render: (c) => plain(c.balance),
            sortValue: (c) => c.balance,
        },
        {
            key: 'updated',
            title: 'Last Updated',
            render: (c) => fmtDateTime(c.last_updated),
            sortValue: (c) => c.last_updated || '',
        },
        {
            key: 'action',
            title: 'Action',
            render: (c) => (
                <>
                    <button
                        type="button"
                        className="rp-btn rp-btn-sm rp-btn-info"
                        onClick={() => handleOpenBalModal(c)}
                    >
                        Balance
                    </button>{' '}
                    <button
                        type="button"
                        className="rp-btn rp-btn-sm rp-btn-danger"
                        onClick={() =>
                            navigate(
                                `/statement?user=${encodeURIComponent(c.username)}`,
                            )
                        }
                    >
                        Statement
                    </button>{' '}
                    <button
                        type="button"
                        className="rp-btn rp-btn-sm rp-btn-success"
                        onClick={() =>
                            navigate(
                                `/deposits/history?user=${encodeURIComponent(c.username)}`,
                            )
                        }
                    >
                        Deposit history
                    </button>{' '}
                    <button
                        type="button"
                        className="rp-btn rp-btn-sm rp-btn-warning"
                        onClick={() =>
                            navigate(
                                `/withdrawals/history?user=${encodeURIComponent(c.username)}`,
                            )
                        }
                    >
                        Withdraw history
                    </button>
                </>
            ),
        },
    ]

    const balance = selectedClient?.balance || 0

    return (
        <RpPage title="Global search" crumbs={[{ label: 'Global search' }]}>
            <div className="rp-row">
                {portals.map((portal) => {
                    const name = siteName(portal)
                    const logo = siteLogo(portal)
                    return (
                        <div key={portal.id} className="rp-col-md-3 rp-col-6">
                            <div className="rp-domain-card">
                                <button
                                    type="button"
                                    className="rp-domain-refresh"
                                    aria-label="Refresh"
                                    disabled={refreshingId === portal.id}
                                    onClick={() =>
                                        handleRefreshPortal(portal.id)
                                    }
                                >
                                    <FaSyncAlt />
                                </button>
                                {logo ? (
                                    <img
                                        className="rp-domain-logo-img"
                                        src={logo}
                                        alt={name}
                                    />
                                ) : (
                                    <div
                                        className="rp-domain-logo"
                                        style={
                                            name.length > 12
                                                ? { fontSize: 20 }
                                                : undefined
                                        }
                                    >
                                        {name}
                                    </div>
                                )}
                                <h2>{portalHeading(portal)}</h2>
                                <div className="rp-domain-stats">
                                    <div className="rp-domain-stat">
                                        <h3>Balance</h3>
                                        <h4>{plain(portal.balance)}</h4>
                                    </div>
                                    <div className="rp-domain-stat">
                                        <h3>PL</h3>
                                        <h4>{plain(portal.pl)}</h4>
                                    </div>
                                    <div className="rp-domain-stat">
                                        <h3>Client wallet</h3>
                                        <h4>{plain(portal.client_wallet)}</h4>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="rp-domain-action rp-add"
                                    onClick={() =>
                                        navigate(
                                            `/clients/create?master=${encodeURIComponent(portal.id)}`,
                                        )
                                    }
                                >
                                    <FaUserPlus /> &nbsp;Add client
                                </button>
                                <button
                                    type="button"
                                    className="rp-domain-action rp-domain-search"
                                    onClick={() =>
                                        handleCardSearchClick(portal)
                                    }
                                >
                                    <FaSearch className="rp-search-icon" />{' '}
                                    &nbsp;Search
                                </button>
                            </div>
                        </div>
                    )
                })}
            </div>

            <RpFilterCard onSubmit={() => handleSearch()}>
                <RpField label="Domain" col="md-3">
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
                        placeholder="Enter username"
                        value={usernameInput}
                        onChange={(e) => setUsernameInput(e.target.value)}
                    />
                </RpField>
                <RpFilterButton col="md-3" disabled={isSearching}>
                    Search
                </RpFilterButton>
            </RpFilterCard>

            <RpTable
                info
                columns={columns}
                rows={searchResults}
                loading={isSearching}
                rowKey={(c) => c.id}
            />

            <RpModal
                open={isBalModalOpen}
                title="Client Balance Transfer"
                footer={
                    <>
                        <button
                            type="button"
                            className="rp-btn"
                            style={SECONDARY_BTN}
                            onClick={() => setIsBalModalOpen(false)}
                        >
                            Close
                        </button>
                        <button
                            type="button"
                            className="rp-btn rp-btn-success"
                            disabled={isSubmittingBal}
                            onClick={handleSubmitBalanceUpdate}
                        >
                            {isSubmittingBal
                                ? 'Please wait...'
                                : 'Confirm Transfer'}
                        </button>
                    </>
                }
                onClose={() => setIsBalModalOpen(false)}
            >
                {selectedClient && (
                    <div className="rp-row">
                        <div className="rp-col-12 rp-mb-3">
                            <table className="rp-table">
                                <tbody>
                                    <tr>
                                        <td>Client</td>
                                        <td>{selectedClient.username}</td>
                                    </tr>
                                    <tr>
                                        <td>Domain</td>
                                        <td>
                                            {selectedClient.domain_title ||
                                                selectedClient.domain}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td>Current Balance</td>
                                        <td>₹{balance.toLocaleString()}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <RpFormField label="Operation Type" col="12">
                            <select
                                className="rp-input"
                                value={balOperation}
                                onChange={(e) =>
                                    setBalOperation(
                                        e.target.value as
                                            | 'deposit'
                                            | 'withdraw',
                                    )
                                }
                            >
                                <option value="deposit">
                                    Deposit / Credit
                                </option>
                                <option value="withdraw">
                                    Withdraw / Debit
                                </option>
                            </select>
                        </RpFormField>
                        <RpFormField label="Amount (₹)" col="12">
                            <input
                                className="rp-input"
                                type="number"
                                min={0}
                                value={balAmount}
                                onChange={(e) => setBalAmount(e.target.value)}
                                onKeyDown={(e) =>
                                    e.key === 'Enter' &&
                                    handleSubmitBalanceUpdate()
                                }
                            />
                        </RpFormField>
                        {balError && (
                            <div
                                className="rp-col-12"
                                style={{ color: '#dc3545', fontSize: 14 }}
                            >
                                {balError}
                            </div>
                        )}
                    </div>
                )}
            </RpModal>
        </RpPage>
    )
}

export default GlobalSearchView
