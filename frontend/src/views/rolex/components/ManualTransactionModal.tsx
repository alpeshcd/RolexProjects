import { useEffect, useRef, useState } from 'react'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import { apiGetUsers, apiUpdateUserBalance } from '@/services/AuthService'
import { RpModal, RpFormField } from '@/components/rolexpanel'
import type { User } from '@/@types/auth'

/** The API's error text, if it sent one */
const errorDetail = (err: unknown) =>
    (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail

export type ManualTransactionType = 'deposit' | 'withdraw'

type ManualTransactionModalProps = {
    open: boolean
    type: ManualTransactionType
    /** Fixed client (Clients page). Without it the modal shows a client search. */
    client?: User | null
    onClose: () => void
    onSuccess: () => void
}

/** Bootstrap btn-secondary look for the "Close" button */
const SECONDARY_BTN = { background: '#6c757d', borderColor: '#6c757d', color: '#fff' }

const formatAmount = (value: number) =>
    `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

const ManualTransactionModal = ({
    open,
    type,
    client,
    onClose,
    onSuccess,
}: ManualTransactionModalProps) => {
    const [selected, setSelected] = useState<User | null>(null)
    const [options, setOptions] = useState<User[]>([])
    const [query, setQuery] = useState<string>('')
    const [searching, setSearching] = useState<boolean>(false)
    const [amount, setAmount] = useState<string>('')
    const [utr, setUtr] = useState<string>('')
    const [remark, setRemark] = useState<string>('')
    const [submitting, setSubmitting] = useState<boolean>(false)
    // Shown inside the modal: toasts render behind its backdrop
    const [error, setError] = useState<string>('')
    const searchTimer = useRef<ReturnType<typeof setTimeout>>()
    const searchId = useRef(0)

    const isDeposit = type === 'deposit'
    const title = isDeposit ? 'Manual Deposit' : 'Manual Withdrawal'

    const searchClients = async (text: string) => {
        const id = ++searchId.current
        setSearching(true)
        try {
            const users = await apiGetUsers({ username: text.trim() || undefined })
            if (id === searchId.current) setOptions(users)
        } catch {
            if (id === searchId.current) setOptions([])
        } finally {
            if (id === searchId.current) setSearching(false)
        }
    }

    // Start from a clean form every time the modal opens
    useEffect(() => {
        if (!open) return
        setSelected(client ?? null)
        setQuery('')
        setAmount('')
        setUtr('')
        setRemark('')
        setError('')
        if (!client) searchClients('')
        return () => clearTimeout(searchTimer.current)
    }, [open, client])

    const handleSearch = (text: string) => {
        setQuery(text)
        clearTimeout(searchTimer.current)
        searchTimer.current = setTimeout(() => searchClients(text), 300)
    }

    const value = Number(amount)
    const validAmount = Number.isFinite(value) && value >= 0.01
    const balance = selected?.balance || 0
    const balanceAfter = isDeposit ? balance + value : balance - value

    const handleSubmit = async () => {
        if (!selected || !validAmount || submitting) return
        setSubmitting(true)
        setError('')
        try {
            const updated = await apiUpdateUserBalance(selected.id as number, {
                amount: value,
                operation: type,
                utr_number: utr.trim() || undefined,
                remark: remark.trim() || undefined,
            })
            toast.push(
                <Notification type="success" title={`${title} Done`}>
                    {formatAmount(value)} {isDeposit ? 'credited to' : 'debited from'}{' '}
                    <strong>{updated.username}</strong>. New balance:{' '}
                    {formatAmount(updated.balance || 0)}
                </Notification>,
            )
            onClose()
            onSuccess()
        } catch (err) {
            const detail = errorDetail(err)
            setError(typeof detail === 'string' ? detail : 'Could not update the client balance.')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <RpModal
            open={open}
            title={title}
            footer={
                <>
                    <button type="button" className="rp-btn" style={SECONDARY_BTN} onClick={onClose}>
                        Close
                    </button>
                    <button
                        type="button"
                        className={`rp-btn ${isDeposit ? 'rp-btn-success' : 'rp-btn-danger'}`}
                        disabled={!selected || !validAmount || submitting}
                        onClick={handleSubmit}
                    >
                        {submitting ? 'Please wait...' : isDeposit ? 'Deposit' : 'Withdraw'}
                    </button>
                </>
            }
            onClose={onClose}
        >
            <div className="rp-row">
                {!client && (
                    <RpFormField label="Client" col="12">
                        <input
                            className="rp-input"
                            type="text"
                            placeholder="Search username"
                            value={query}
                            onChange={(e) => handleSearch(e.target.value)}
                        />
                        <select
                            className="rp-input"
                            style={{ marginTop: 5 }}
                            value={selected ? String(selected.id) : ''}
                            onChange={(e) =>
                                setSelected(options.find((u) => String(u.id) === e.target.value) ?? null)
                            }
                        >
                            <option value="">
                                {searching ? 'Searching...' : options.length ? 'Select client' : 'No client found'}
                            </option>
                            {options.map((u) => (
                                <option key={String(u.id)} value={String(u.id)}>
                                    {u.username} ({u.site || u.domain || '-'})
                                </option>
                            ))}
                        </select>
                    </RpFormField>
                )}

                {selected && (
                    <div className="rp-col-12 rp-mb-3">
                        <table className="rp-table">
                            <tbody>
                                <tr>
                                    <td>Client</td>
                                    <td>
                                        {selected.username} ({selected.site || selected.domain || '-'})
                                    </td>
                                </tr>
                                <tr>
                                    <td>Current Balance</td>
                                    <td>{formatAmount(balance)}</td>
                                </tr>
                                {validAmount && (
                                    <tr>
                                        <td>Balance After</td>
                                        <td style={{ color: balanceAfter < 0 ? '#dc3545' : '#28a745' }}>
                                            {formatAmount(balanceAfter)}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                <RpFormField label="Amount (₹)" col="12">
                    <input
                        className="rp-input"
                        type="number"
                        min={0}
                        placeholder="Enter amount"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                    />
                </RpFormField>

                <RpFormField label="UTR / Reference No. (optional)" col="12">
                    <input
                        className="rp-input"
                        type="text"
                        maxLength={50}
                        placeholder="Leave empty for cash"
                        value={utr}
                        onChange={(e) => setUtr(e.target.value)}
                    />
                </RpFormField>

                <RpFormField label="Remark (optional)" col="12">
                    <input
                        className="rp-input"
                        type="text"
                        maxLength={200}
                        placeholder="Shown in the A/C statement"
                        value={remark}
                        onChange={(e) => setRemark(e.target.value)}
                    />
                </RpFormField>

                {error && (
                    <div className="rp-col-12" style={{ color: '#dc3545', fontSize: 14 }}>
                        {error}
                    </div>
                )}
            </div>
        </RpModal>
    )
}

export default ManualTransactionModal
