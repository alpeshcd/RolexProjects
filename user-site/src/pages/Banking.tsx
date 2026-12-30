import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import Icon from '../components/icons'
import Logo from '../components/Logo'
import { useLayout, usePageTitle } from '../components/Layout'
import { api } from '../lib/api'
import { fmtMoney } from '../lib/format'
import { SUPPORT } from '../lib/support'
import type { DepositAccount, DepositRequest, RequestStatus, WithdrawAccount, WithdrawalRequest } from '../types'

// As on mastan99.com, Deposit and Withdraw open as a page of their own: a bar
// with the way home and the player's name, over the whole screen.
function BankScreen({ children }: { children: ReactNode }) {
    const { portal, account } = useAuth()
    return (
        <div className="bank-screen">
            <div className="bank-head">
                <Link to="/home" className="bank-home" aria-label="Home">
                    <Icon name="home" />
                    <Logo brand={portal?.brand_name} height={30.57} />
                </Link>
                <span className="bank-user">
                    <Icon name="user" />
                    {account?.username}
                </span>
            </div>
            <div className="bank-body">{children}</div>
        </div>
    )
}

const pad = (n: number) => String(n).padStart(2, '0')

// "30-12-2026 09:04:55 PM" in the viewer's time zone; the backend sends UTC
function fmtBankDate(iso: string): string {
    const d = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`)
    if (Number.isNaN(d.getTime())) return '-'
    const h = d.getHours() % 12 || 12
    return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${pad(h)}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${d.getHours() < 12 ? 'AM' : 'PM'}`
}

function StatusBadge({ status }: { status: RequestStatus }) {
    return <span className={`bank-badge bank-${status.toLowerCase()}`}>{status}</span>
}

function Rules({ lines }: { lines: string[] }) {
    return (
        <div className="bank-card bank-rules">
            <div>
                {lines.map((line, i) => (
                    <p key={line}>{`${i + 1}. ${line}`}</p>
                ))}
            </div>
        </div>
    )
}

function NoData({ columns }: { columns: number }) {
    return (
        <tr>
            <td colSpan={columns} className="bank-empty">No data found!</td>
        </tr>
    )
}

const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)

// Whole rupees: "1500", not "1,500.5"
const amountOf = (text: string) => (/^\d{1,9}$/.test(text) ? Number(text) : NaN)

// ---- Deposit --------------------------------------------------------------

const DEPOSIT_RULES = [
    'Pay only into the accounts shown on this page. They change often, so check them before every payment.',
    'Pay exactly the amount you entered, then send the UTR number of the payment in the form below.',
    'A payment to an old or removed account can\'t be added to your balance.',
    'Your balance is added once the payment is confirmed.',
    'Bank transfers (NEFT / IMPS) can take up to 2 hours.',
    'Keep the payment screenshot until your deposit shows as approved in the list on this page.',
]

function CopyButton({ text }: { text: string }) {
    const { toast } = useLayout()
    const copy = () => {
        navigator.clipboard?.writeText(text).then(
            () => toast('Copied'),
            () => toast('Could not copy. Please select it and copy.', 'error'),
        )
    }
    return (
        <button type="button" className="bank-copy" onClick={copy} aria-label={`Copy ${text}`}>
            Copy
        </button>
    )
}

function PayInto({ account }: { account: DepositAccount }) {
    const upi = account.type.toUpperCase() === 'UPI'
    return (
        <div className="bank-pay">
            {account.qr_code_url && <img src={account.qr_code_url} alt={`QR code for ${account.name}`} width={150} height={150} />}
            <dl>
                <dt>Name</dt>
                <dd>{account.name}</dd>
                {account.account_number && (
                    <>
                        <dt>{upi ? 'UPI ID' : 'Account No'}</dt>
                        <dd>
                            {account.account_number}
                            <CopyButton text={account.account_number} />
                        </dd>
                    </>
                )}
                {account.ifsc_code && (
                    <>
                        <dt>IFSC</dt>
                        <dd>
                            {account.ifsc_code}
                            <CopyButton text={account.ifsc_code} />
                        </dd>
                    </>
                )}
                {account.bank_name && (
                    <>
                        <dt>Bank</dt>
                        <dd>{account.bank_name}</dd>
                    </>
                )}
            </dl>
        </div>
    )
}

export function Deposit() {
    usePageTitle('Deposit')
    const { toast } = useLayout()
    const [text, setText] = useState('')
    // The amount the accounts are shown for, once Submit is pressed
    const [amount, setAmount] = useState<number | null>(null)
    const [accounts, setAccounts] = useState<DepositAccount[] | null>(null)
    const [picked, setPicked] = useState<number | null>(null)
    const [utr, setUtr] = useState('')
    const [proof, setProof] = useState<File | null>(null)
    const [busy, setBusy] = useState(false)
    const [history, setHistory] = useState<DepositRequest[] | null>(null)

    const loadHistory = useCallback(() => {
        api.deposits().then(setHistory, () => setHistory([]))
    }, [])
    useEffect(loadHistory, [loadHistory])

    const usable = (accounts ?? []).filter((a) => amount != null && amount >= a.min_amount && (!a.max_amount || amount <= a.max_amount))
    const account = usable.find((a) => a.id === picked) ?? null

    const showAccounts = async (e: FormEvent) => {
        e.preventDefault()
        const value = amountOf(text.trim())
        if (!value) {
            toast('Please enter the amount in whole rupees', 'error')
            return
        }
        setBusy(true)
        try {
            const list = await api.depositAccounts()
            setAccounts(list)
            setAmount(value)
            const fits = list.filter((a) => value >= a.min_amount && (!a.max_amount || value <= a.max_amount))
            setPicked(fits[0]?.id ?? null)
            if (!list.length) toast('No account is taking deposits right now. Please try again later.', 'error')
            else if (!fits.length) {
                const min = Math.min(...list.map((a) => a.min_amount))
                const max = Math.max(...list.map((a) => a.max_amount))
                toast(`Please enter an amount from ₹${fmtMoney(min)} to ₹${fmtMoney(max)}`, 'error')
            }
        } catch (err) {
            toast(message(err, 'Could not load the accounts'), 'error')
        } finally {
            setBusy(false)
        }
    }

    const send = async (e: FormEvent) => {
        e.preventDefault()
        if (!account || amount == null) return
        setBusy(true)
        try {
            const proofUrl = proof ? (await api.uploadDepositProof(proof)).url : undefined
            await api.requestDeposit({ account_id: account.id, amount, utr_number: utr.trim(), proof_image_url: proofUrl })
            toast('Deposit request sent. Your balance goes up once it is approved.')
            setText('')
            setAmount(null)
            setUtr('')
            setProof(null)
            loadHistory()
        } catch (err) {
            toast(message(err, 'Could not send the deposit request'), 'error')
        } finally {
            setBusy(false)
        }
    }

    return (
        <BankScreen>
            <div className="bank-main">
                <div className="bank-card bank-amount">
                    <form onSubmit={showAccounts}>
                        <label htmlFor="deposit-amount">Amount</label>
                        <div className="bank-input-group">
                            <input
                                id="deposit-amount"
                                inputMode="numeric"
                                placeholder="Enter amount"
                                value={text}
                                onChange={(e) => {
                                    setText(e.target.value.replace(/\D/g, ''))
                                    setAmount(null)
                                }}
                                maxLength={9}
                                autoComplete="off"
                            />
                            <button type="submit" disabled={busy}>Submit</button>
                        </div>
                    </form>
                </div>
                {amount != null && usable.length > 0 && (
                    <div className="bank-card bank-accounts">
                        <div className="bank-pick" role="radiogroup" aria-label="Account to pay into">
                            {usable.map((a) => (
                                <button key={a.id} type="button" role="radio" aria-checked={a.id === picked} onClick={() => setPicked(a.id)}>
                                    {a.type}
                                    <small>{a.name}</small>
                                </button>
                            ))}
                        </div>
                        {account && (
                            <>
                                <PayInto account={account} />
                                <form className="bank-utr" onSubmit={send}>
                                    <p>
                                        Pay <b>₹{fmtMoney(amount)}</b> into this account, then send the UTR of the payment.
                                    </p>
                                    <label>
                                        <span>UTR Number</span>
                                        <input
                                            value={utr}
                                            onChange={(e) => setUtr(e.target.value.replace(/[^0-9a-z]/gi, '').toUpperCase())}
                                            placeholder="Enter UTR"
                                            minLength={6}
                                            maxLength={50}
                                            autoComplete="off"
                                            required
                                        />
                                    </label>
                                    <label>
                                        <span>Payment Screenshot (optional)</span>
                                        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => setProof(e.target.files?.[0] ?? null)} />
                                    </label>
                                    <button type="submit" disabled={busy}>Submit</button>
                                </form>
                            </>
                        )}
                    </div>
                )}
                <Rules lines={DEPOSIT_RULES} />
            </div>
            <div className="bank-side">
                <div className="bank-history-box">
                    <table className="bank-table">
                        <thead>
                            <tr>
                                <th>Transaction No</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>Date</th>
                                <th>Reason</th>
                            </tr>
                        </thead>
                        <tbody>
                            {history?.map((d) => (
                                <tr key={d.id}>
                                    <td>{d.utr_number}</td>
                                    <td>{d.amount.toFixed(2)}</td>
                                    <td>
                                        <StatusBadge status={d.status} />
                                    </td>
                                    <td>{fmtBankDate(d.date)}</td>
                                    <td>-</td>
                                </tr>
                            ))}
                            {history?.length === 0 && <NoData columns={5} />}
                        </tbody>
                    </table>
                </div>
            </div>
        </BankScreen>
    )
}

// ---- Withdraw -------------------------------------------------------------

const WITHDRAW_RULES = [
    'Withdrawals are paid from your main balance, to an account you saved here.',
    'Bonus and demo amounts can\'t be withdrawn.',
    'The amount your open bets hold can be withdrawn once those bets are settled and the result is out.',
    'Use a bank account in your own name. An account used by several players may be blocked.',
    'Most withdrawals are paid within 45 minutes. If not, message us on WhatsApp.',
]

const EMPTY_ACCOUNT = { account_name: '', account_no: '', ifsc_code: '', bank_name: '' }

function AddAccount({ onClose, onSaved }: { onClose: () => void; onSaved: (account: WithdrawAccount) => void }) {
    const { toast } = useLayout()
    const [form, setForm] = useState(EMPTY_ACCOUNT)
    const [busy, setBusy] = useState(false)
    const field = (key: keyof typeof EMPTY_ACCOUNT, label: string, extra: Record<string, unknown> = {}) => (
        <label>
            <span>{label}</span>
            <input
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: key === 'ifsc_code' ? e.target.value.toUpperCase() : e.target.value })}
                placeholder={`Enter ${label}`}
                autoComplete="off"
                required
                {...extra}
            />
        </label>
    )

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
    }, [onClose])

    const save = async (e: FormEvent) => {
        e.preventDefault()
        setBusy(true)
        try {
            const account = await api.addWithdrawAccount(form)
            toast('Account saved')
            onSaved(account)
        } catch (err) {
            toast(message(err, 'Could not save the account'), 'error')
        } finally {
            setBusy(false)
        }
    }

    return (
        <div className="bank-modal" role="dialog" aria-modal="true" aria-labelledby="add-account-title" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <form onSubmit={save}>
                <h5 id="add-account-title">
                    Add Account
                    <button type="button" className="bank-modal-x" onClick={onClose} aria-label="Close">×</button>
                </h5>
                <div className="bank-modal-body">
                    {field('account_name', 'Account Holder Name', { maxLength: 150, autoFocus: true })}
                    {field('account_no', 'Account Number', { inputMode: 'numeric', pattern: '\\d{6,30}', title: '6 to 30 digits', maxLength: 30 })}
                    {field('ifsc_code', 'IFSC Code', { pattern: '[A-Za-z]{4}0[A-Za-z0-9]{6}', title: '11 characters, like SBIN0001234', maxLength: 11 })}
                    {field('bank_name', 'Bank Name', { maxLength: 100 })}
                </div>
                <div className="bank-modal-foot">
                    <button type="button" className="bank-modal-close" onClick={onClose}>Close</button>
                    <button type="submit" className="bank-modal-save" disabled={busy}>Save</button>
                </div>
            </form>
        </div>
    )
}

// "XXXXXX1234": enough to tell the accounts apart
const masked = (no: string) => (no.length > 4 ? `${'X'.repeat(Math.min(no.length - 4, 6))}${no.slice(-4)}` : no)

export function Withdraw() {
    usePageTitle('Withdraw')
    const { toast } = useLayout()
    const { refresh } = useAuth()
    const [accounts, setAccounts] = useState<WithdrawAccount[] | null>(null)
    const [picked, setPicked] = useState<number | null>(null)
    const [adding, setAdding] = useState(false)
    const [text, setText] = useState('')
    const [busy, setBusy] = useState(false)
    const [history, setHistory] = useState<WithdrawalRequest[] | null>(null)

    const loadHistory = useCallback(() => {
        api.withdrawals().then(setHistory, () => setHistory([]))
    }, [])
    useEffect(loadHistory, [loadHistory])
    useEffect(() => {
        api.withdrawAccounts().then(
            (list) => {
                setAccounts(list)
                setPicked(list[0]?.id ?? null)
            },
            () => setAccounts([]),
        )
    }, [])

    const remove = async (account: WithdrawAccount) => {
        if (!window.confirm(`Delete the account ${masked(account.account_no)} (${account.bank_name})?`)) return
        try {
            await api.deleteWithdrawAccount(account.id)
            const rest = (accounts ?? []).filter((a) => a.id !== account.id)
            setAccounts(rest)
            if (picked === account.id) setPicked(rest[0]?.id ?? null)
        } catch (err) {
            toast(message(err, 'Could not delete the account'), 'error')
        }
    }

    const send = async (e: FormEvent) => {
        e.preventDefault()
        const amount = amountOf(text.trim())
        if (!amount) {
            toast('Please enter the amount in whole rupees', 'error')
            return
        }
        if (picked == null) {
            toast('Please add an account first', 'error')
            return
        }
        setBusy(true)
        try {
            await api.requestWithdrawal({ account_id: picked, amount })
            toast('Withdraw request sent')
            setText('')
            loadHistory()
            refresh().catch(() => undefined)
        } catch (err) {
            toast(message(err, 'Could not send the withdraw request'), 'error')
        } finally {
            setBusy(false)
        }
    }

    const help = () => {
        if (SUPPORT.whatsapp) window.open(SUPPORT.whatsapp, '_blank', 'noopener')
        else toast('WhatsApp support is not set up yet. Please contact your master.', 'error')
    }

    return (
        <BankScreen>
            <div className="bank-top">
                <button type="button" className="bank-add" onClick={() => setAdding(true)}>Add account</button>
            </div>
            <div className="bank-main">
                {!!accounts?.length && (
                    <div className="bank-card bank-amount">
                        <div className="bank-saved" role="radiogroup" aria-label="Account to withdraw to">
                            {accounts.map((a) => (
                                <div key={a.id} className="bank-saved-row">
                                    <button type="button" role="radio" aria-checked={a.id === picked} onClick={() => setPicked(a.id)}>
                                        <b>{a.account_name}</b>
                                        <small>
                                            {a.bank_name} · {masked(a.account_no)} · {a.ifsc_code}
                                        </small>
                                    </button>
                                    <button type="button" className="bank-delete" onClick={() => remove(a)} aria-label={`Delete account ${masked(a.account_no)}`}>
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>
                        <form onSubmit={send}>
                            <label htmlFor="withdraw-amount">Amount</label>
                            <div className="bank-input-group">
                                <input
                                    id="withdraw-amount"
                                    inputMode="numeric"
                                    placeholder="Enter amount"
                                    value={text}
                                    onChange={(e) => setText(e.target.value.replace(/\D/g, ''))}
                                    maxLength={9}
                                    autoComplete="off"
                                />
                                <button type="submit" disabled={busy}>Submit</button>
                            </div>
                        </form>
                    </div>
                )}
                <Rules lines={WITHDRAW_RULES} />
                <button type="button" className="bank-card bank-help" onClick={help}>
                    <span>
                        <b>For withdrawal or bank account related issues click here</b>
                        <svg viewBox="0 0 32 32" width={15} height={17} aria-hidden="true">
                            <path d="M3 29l1.900-6.900A13.200 13.200 0 1 1 9.300 27.200z" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinejoin="round" />
                            <path d="M11.500 9.500c1-.800 1.700-.300 2.100 1l.500 1.300c.200.700-1.100 1.600-.800 2.100 1 2 2.500 3.300 4.400 4.200.600.200 1.400-1.500 2-1.200l2 1c.800.400.600 1.300 0 2-1.500 1.700-3.800 1.400-6-.100-2.500-1.600-4.400-3.800-5.200-6.100-.600-1.800-.200-3.400 1-4.200z" fill="#fff" />
                        </svg>
                    </span>
                </button>
            </div>
            <div className="bank-side">
                <table className="bank-table">
                    <thead>
                        <tr>
                            <th>Amount</th>
                            <th>Status</th>
                            <th>Account</th>
                            <th>Date</th>
                            <th>Reason</th>
                        </tr>
                    </thead>
                    <tbody>
                        {history?.map((w) => (
                            <tr key={w.id}>
                                <td>{w.amount.toFixed(2)}</td>
                                <td>
                                    <StatusBadge status={w.status} />
                                </td>
                                <td>{w.account_no ? masked(w.account_no) : '-'}</td>
                                <td>{fmtBankDate(w.date)}</td>
                                <td>{w.reason || '-'}</td>
                            </tr>
                        ))}
                        {history?.length === 0 && <NoData columns={4} />}
                    </tbody>
                </table>
            </div>
            {adding && (
                <AddAccount
                    onClose={() => setAdding(false)}
                    onSaved={(account) => {
                        setAccounts((list) => [...(list ?? []), account])
                        setPicked(account.id)
                        setAdding(false)
                    }}
                />
            )}
        </BankScreen>
    )
}
