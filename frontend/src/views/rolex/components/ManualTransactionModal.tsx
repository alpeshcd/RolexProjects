import { useEffect, useRef, useState } from 'react'
import { Alert, Input, Modal, Select } from 'antd'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import { apiGetUsers, apiUpdateUserBalance } from '@/services/AuthService'
import type { User } from '@/@types/auth'

export type ManualTransactionType = 'deposit' | 'withdraw'

type ManualTransactionModalProps = {
    open: boolean
    type: ManualTransactionType
    /** Fixed client (Clients page). Without it the modal shows a client search. */
    client?: User | null
    onClose: () => void
    onSuccess: () => void
}

const LABEL_CLASS = 'block text-xs font-semibold text-ink-2 uppercase tracking-wider mb-1'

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
    const [searching, setSearching] = useState<boolean>(false)
    const [amount, setAmount] = useState<string>('')
    const [utr, setUtr] = useState<string>('')
    const [remark, setRemark] = useState<string>('')
    const [submitting, setSubmitting] = useState<boolean>(false)
    // Shown inside the modal: toasts render behind its overlay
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
        setAmount('')
        setUtr('')
        setRemark('')
        setError('')
        if (!client) searchClients('')
        return () => clearTimeout(searchTimer.current)
    }, [open, client])

    const handleSearch = (text: string) => {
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
        } catch (err: any) {
            const detail = err?.response?.data?.detail
            setError(typeof detail === 'string' ? detail : 'Could not update the client balance.')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <Modal
            title={title}
            open={open}
            okText={isDeposit ? 'Deposit' : 'Withdraw'}
            okButtonProps={{ disabled: !selected || !validAmount, danger: !isDeposit }}
            confirmLoading={submitting}
            onCancel={onClose}
            onOk={handleSubmit}
        >
            <div className="space-y-3 pt-2 text-xs">
                {!client && (
                    <div>
                        <label className={LABEL_CLASS}>
                            Client <span className="text-error">*</span>
                        </label>
                        <Select
                            showSearch
                            className="w-full"
                            placeholder="Search username"
                            filterOption={false}
                            loading={searching}
                            notFoundContent={searching ? 'Searching...' : 'No client found'}
                            value={selected ? String(selected.id) : undefined}
                            options={options.map((u) => ({
                                value: String(u.id),
                                label: `${u.username} (${u.site || u.domain || '-'})`,
                            }))}
                            onSearch={handleSearch}
                            onChange={(id) =>
                                setSelected(options.find((u) => String(u.id) === id) ?? null)
                            }
                        />
                    </div>
                )}

                {selected && (
                    <div className="bg-surface-2 p-3 rounded border border-line space-y-1.5">
                        <div className="flex justify-between">
                            <span className="text-ink-3">Client:</span>
                            <span className="font-bold text-ink">
                                {selected.username} ({selected.site || selected.domain || '-'})
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink-3">Current Balance:</span>
                            <span className="font-bold text-ink">{formatAmount(balance)}</span>
                        </div>
                        {validAmount && (
                            <div className="flex justify-between">
                                <span className="text-ink-3">Balance After:</span>
                                <span
                                    className={`font-bold ${balanceAfter < 0 ? 'text-error' : 'text-success'}`}
                                >
                                    {formatAmount(balanceAfter)}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                <div>
                    <label className={LABEL_CLASS}>
                        Amount (₹) <span className="text-error">*</span>
                    </label>
                    <Input
                        type="number"
                        min={0}
                        placeholder="e.g. 5000"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        onPressEnter={handleSubmit}
                    />
                </div>

                <div>
                    <label className={LABEL_CLASS}>UTR / Reference No. (optional)</label>
                    <Input
                        maxLength={50}
                        placeholder="Leave empty for cash"
                        value={utr}
                        onChange={(e) => setUtr(e.target.value)}
                    />
                </div>

                <div>
                    <label className={LABEL_CLASS}>Remark (optional)</label>
                    <Input
                        maxLength={200}
                        placeholder="Shown in the A/C statement"
                        value={remark}
                        onChange={(e) => setRemark(e.target.value)}
                    />
                </div>

                {error && <Alert showIcon type="error" title={error} />}
            </div>
        </Modal>
    )
}

export default ManualTransactionModal
