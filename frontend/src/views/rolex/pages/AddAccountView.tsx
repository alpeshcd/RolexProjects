import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import {
    apiCreateAccount,
    apiGetAccounts,
    apiUpdateAccount,
    apiUploadQrImage,
} from '@/services/BankAccountsService'
import type { BankAccount } from '@/@types/account'
import { RpFormCard, RpFormField, RpPage } from '@/components/rolexpanel'

const QR_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif'
const QR_MAX_BYTES = 2 * 1024 * 1024

type Option = { label: string; value: string }

const TYPE_OPTIONS: Option[] = [
    { label: 'UPI', value: 'UPI' },
    { label: 'Bank Account', value: 'BANK' },
    { label: 'QR Code', value: 'QR' },
    { label: 'USDT / Crypto', value: 'CRYPTO' },
]

const CATEGORY_OPTIONS: Option[] = [
    { label: 'No Category', value: 'No Category' },
    { label: 'VIP Accounts', value: 'VIP Accounts' },
    { label: 'High Value (50K+)', value: 'High Value' },
    { label: 'Standard Pool', value: 'Standard' },
]

const MAX_DEPOSIT_OPTIONS: Option[] = [
    { label: 'Both', value: 'Both' },
    { label: 'Below 5000', value: 'Below 5000' },
    { label: 'Above 5000', value: 'Above 5000' },
]

const STATUS_OPTIONS: Option[] = [
    { label: 'Active', value: 'Active' },
    { label: 'Inactive', value: 'Inactive' },
]

/** Adds the saved value when it is not one of the usual options (editing older accounts). */
const withCurrent = (options: Option[], current: string) =>
    current && !options.some((o) => o.value === current)
        ? [...options, { label: current, value: current }]
        : options

const Select = ({
    value,
    onChange,
    options,
}: {
    value: string
    onChange: (v: string) => void
    options: Option[]
}) => (
    <select
        className="rp-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
    >
        {options.map((o) => (
            <option key={o.value} value={o.value}>
                {o.label}
            </option>
        ))}
    </select>
)

/** /accounts/create, and /accounts/create?id=<id> to edit an account. */
const AddAccountView = () => {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const editId = Number(searchParams.get('id')) || null

    // Form state
    const [accountType, setAccountType] = useState<string>('UPI')
    const [accountCategory, setAccountCategory] =
        useState<string>('No Category')
    const [isOnlyWithdrawal, setIsOnlyWithdrawal] = useState<string>('No')
    const [bankName, setBankName] = useState<string>('')
    const [name, setName] = useState<string>('')
    const [accountNumber, setAccountNumber] = useState<string>('')
    const [ifscCode, setIfscCode] = useState<string>('')
    const [minAmount, setMinAmount] = useState<string>('')
    const [maxAmount, setMaxAmount] = useState<string>('')
    const [maxDepositAmount, setMaxDepositAmount] = useState<string>('Both')
    const [status, setStatus] = useState<string>('Active')
    const [submitting, setSubmitting] = useState<boolean>(false)
    const [qrFile, setQrFile] = useState<File | null>(null)
    const [editing, setEditing] = useState<BankAccount | null>(null)

    // Edit mode: there is no single-account endpoint, so pick it from the list
    useEffect(() => {
        if (!editId) {
            setEditing(null)
            return
        }
        let cancelled = false
        apiGetAccounts()
            .then((list) => {
                if (cancelled) return
                const acc = list.find((a) => a.id === editId)
                if (!acc) {
                    toast.push(
                        <Notification type="danger" title="Error">
                            Account not found
                        </Notification>,
                    )
                    navigate('/accounts')
                    return
                }
                setEditing(acc)
                setAccountType((acc.type || 'UPI').toUpperCase())
                setAccountCategory(acc.category || 'No Category')
                setIsOnlyWithdrawal(acc.is_only_withdrawal ? 'Yes' : 'No')
                setBankName(acc.bank_name || '')
                setName(acc.name || '')
                setAccountNumber(acc.account_number || '')
                setIfscCode(acc.ifsc_code || '')
                setMinAmount(
                    acc.min_amount != null ? String(acc.min_amount) : '',
                )
                setMaxAmount(
                    acc.max_amount != null ? String(acc.max_amount) : '',
                )
                setMaxDepositAmount(acc.max_deposit || 'Both')
                setStatus(acc.status || 'Active')
            })
            .catch(() => {
                if (cancelled) return
                toast.push(
                    <Notification type="danger" title="Error">
                        Failed to load the account
                    </Notification>,
                )
            })
        return () => {
            cancelled = true
        }
    }, [editId, navigate])

    const handleQrChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) {
            setQrFile(null)
            return
        }
        if (!QR_ACCEPT.split(',').includes(file.type)) {
            e.target.value = ''
            setQrFile(null)
            toast.push(
                <Notification type="warning" title="Unsupported file">
                    Choose a PNG, JPG, WEBP or GIF image.
                </Notification>,
            )
            return
        }
        if (file.size > QR_MAX_BYTES) {
            e.target.value = ''
            setQrFile(null)
            toast.push(
                <Notification type="warning" title="File too large">
                    QR image must be 2 MB or smaller.
                </Notification>,
            )
            return
        }
        setQrFile(file)
    }

    const handleSubmit = async () => {
        if (!name.trim() || !accountNumber.trim()) {
            toast.push(
                <Notification type="warning" title="Required Fields">
                    Name and Account number / UPI ID are required
                </Notification>,
            )
            return
        }

        setSubmitting(true)
        try {
            const qrCodeUrl = qrFile
                ? (await apiUploadQrImage(qrFile)).url
                : undefined
            const onlyWithdrawal = isOnlyWithdrawal === 'Yes'

            if (editing) {
                const prevFor = editing.account_for
                await apiUpdateAccount(editing.id, {
                    name: name.trim(),
                    type: accountType,
                    category: accountCategory,
                    is_only_withdrawal: onlyWithdrawal,
                    account_for: onlyWithdrawal
                        ? 'Withdraw'
                        : prevFor && prevFor !== 'Withdraw'
                          ? prevFor
                          : 'Deposit',
                    bank_name: bankName.trim(),
                    account_number: accountNumber.trim(),
                    ifsc_code: ifscCode.trim(),
                    min_amount: parseFloat(minAmount) || 100,
                    max_amount: parseFloat(maxAmount) || 20000,
                    max_deposit: maxDepositAmount,
                    status,
                    ...(qrCodeUrl ? { qr_code_url: qrCodeUrl } : {}),
                })
                toast.push(
                    <Notification type="success" title="Account Updated">
                        Payment account <strong>{name.toUpperCase()}</strong>{' '}
                        updated successfully!
                    </Notification>,
                )
            } else {
                await apiCreateAccount({
                    user: 'MASTAN99M',
                    name: name.trim(),
                    type: accountType,
                    category: accountCategory,
                    is_only_withdrawal: onlyWithdrawal,
                    account_for: onlyWithdrawal ? 'Withdraw' : 'Deposit',
                    bank_name: bankName.trim() || undefined,
                    account_number: accountNumber.trim(),
                    ifsc_code: ifscCode.trim() || undefined,
                    min_amount: parseFloat(minAmount) || 100,
                    max_amount: parseFloat(maxAmount) || 20000,
                    max_deposit: maxDepositAmount,
                    status: status,
                    qr_code_url: qrCodeUrl,
                })
                toast.push(
                    <Notification
                        type="success"
                        title="Account Gateway Created"
                    >
                        Payment account <strong>{name.toUpperCase()}</strong>{' '}
                        added successfully!
                    </Notification>,
                )
            }

            navigate('/accounts')
        } catch (err) {
            const msg =
                (err as { response?: { data?: { detail?: string } } })?.response
                    ?.data?.detail ||
                (editing
                    ? 'Failed to update payment account'
                    : 'Failed to create payment account')
            toast.push(
                <Notification type="danger" title="Error">
                    {msg}
                </Notification>,
            )
        } finally {
            setSubmitting(false)
        }
    }

    const isEdit = !!editId

    return (
        <RpPage
            title="Account"
            crumbs={[
                { label: 'List', to: '/accounts' },
                { label: isEdit ? 'Edit' : 'Add' },
            ]}
        >
            <RpFormCard
                title={isEdit ? 'Edit' : 'Add'}
                small="Account"
                submitLabel={isEdit ? 'Update' : 'Add'}
                submitting={submitting || (isEdit && !editing)}
                onSubmit={handleSubmit}
                spaced
            >
                <RpFormField label="Account Type">
                    <Select
                        value={accountType}
                        options={withCurrent(TYPE_OPTIONS, accountType)}
                        onChange={setAccountType}
                    />
                </RpFormField>
                <RpFormField label="Account Category">
                    <Select
                        value={accountCategory}
                        options={withCurrent(CATEGORY_OPTIONS, accountCategory)}
                        onChange={setAccountCategory}
                    />
                </RpFormField>
                <RpFormField label="Is only for Withdrawal?">
                    <Select
                        value={isOnlyWithdrawal}
                        options={[
                            { label: 'No', value: 'No' },
                            { label: 'Yes', value: 'Yes' },
                        ]}
                        onChange={setIsOnlyWithdrawal}
                    />
                </RpFormField>
                <RpFormField label="Bank Name">
                    <input
                        className="rp-input"
                        placeholder="Enter Bank name"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                    />
                </RpFormField>
                <RpFormField label="Name">
                    <input
                        className="rp-input"
                        placeholder="Enter name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                </RpFormField>
                <RpFormField label="Account number">
                    <input
                        className="rp-input"
                        placeholder="Enter Account number"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                    />
                </RpFormField>
                <RpFormField label="IFSC Code">
                    <input
                        className="rp-input"
                        placeholder="Enter IFSC Code"
                        value={ifscCode}
                        onChange={(e) => setIfscCode(e.target.value)}
                    />
                </RpFormField>
                <RpFormField label="Minimum amount">
                    <input
                        type="number"
                        className="rp-input"
                        placeholder="Enter Minimum amount"
                        value={minAmount}
                        onChange={(e) => setMinAmount(e.target.value)}
                    />
                </RpFormField>
                <RpFormField label="Maximum amount">
                    <input
                        type="number"
                        className="rp-input"
                        placeholder="Enter Maximum amount"
                        value={maxAmount}
                        onChange={(e) => setMaxAmount(e.target.value)}
                    />
                </RpFormField>
                <RpFormField label="Maximum Deposit amount">
                    <Select
                        value={maxDepositAmount}
                        options={withCurrent(
                            MAX_DEPOSIT_OPTIONS,
                            maxDepositAmount,
                        )}
                        onChange={setMaxDepositAmount}
                    />
                </RpFormField>
                <RpFormField label="QR Code">
                    <input
                        type="file"
                        className="rp-input"
                        accept={QR_ACCEPT}
                        onChange={handleQrChange}
                    />
                </RpFormField>
                <RpFormField label="Status">
                    <Select
                        value={status}
                        options={withCurrent(STATUS_OPTIONS, status)}
                        onChange={setStatus}
                    />
                </RpFormField>
            </RpFormCard>
        </RpPage>
    )
}

export default AddAccountView
