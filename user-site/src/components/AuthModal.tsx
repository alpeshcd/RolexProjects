import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { SUPPORT } from '../lib/support'
import { useIsMobile } from '../lib/useIsMobile'
import Icon from './icons'
import Logo from './Logo'

export type AuthMode = 'login' | 'signup'

interface Props {
    mode: AuthMode
    onClose: () => void
    onMode: (mode: AuthMode) => void
    onDemo: () => void
}

function ContactLinks({ onMissing }: { onMissing: () => void }) {
    const open = (url: string) => () => {
        if (url) window.open(url, '_blank', 'noopener')
        else onMissing()
    }
    return (
        <>
            <div className="auth-social">
                <button type="button" onClick={open(SUPPORT.instagram)}>
                    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
                        <circle cx="16" cy="16" r="16" fill="#c9327d" />
                        <rect x="8" y="8" width="16" height="16" rx="5" fill="none" stroke="#fff" strokeWidth="2.200" />
                        <circle cx="16" cy="16" r="4" fill="none" stroke="#fff" strokeWidth="2.200" />
                        <circle cx="21" cy="11.200" r="1.300" fill="#fff" />
                    </svg>
                    INSTAGRAM
                </button>
                <button type="button" onClick={open(SUPPORT.telegram)}>
                    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
                        <circle cx="16" cy="16" r="16" fill="#2aa1da" />
                        <path d="M6.500 15.800L24.500 9l-3 15.200-5.300-4-2.700 2.600.300-4.200 7.200-6.600-9 5.600z" fill="#fff" />
                    </svg>
                    TELEGRAM
                </button>
            </div>
            <button type="button" className="auth-whatsapp" onClick={open(SUPPORT.whatsapp)}>
                <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
                    <path d="M3 29l2-7A13 13 0 1 1 10 27z" fill="#39c655" stroke="#fff" strokeWidth="2" />
                    <path d="M11.500 9.500c1-.800 1.700-.300 2.100 1l.500 1.300c.200.700-1.100 1.600-.800 2.100 1 2 2.500 3.300 4.400 4.200.600.200 1.400-1.500 2-1.200l2 1c.800.400.600 1.300 0 2-1.500 1.700-3.800 1.400-6-.100-2.500-1.600-4.400-3.800-5.200-6.100-.600-1.800-.200-3.400 1-4.200z" fill="#fff" />
                </svg>
                Contact On Whatsapp
                <Icon name="next" size={16} />
            </button>
        </>
    )
}

// There is no self-registration in the backend (no SMS sender, and every player
// belongs to a master), so the form hands the request to the support desk.
function Signup({ onClose, onLogin }: { onClose: () => void; onLogin: () => void }) {
    const { portal } = useAuth()
    const [username, setUsername] = useState('')
    const [mobile, setMobile] = useState('')
    const [referral, setReferral] = useState('')
    const [note, setNote] = useState<string | null>(null)

    const submit = (e: FormEvent) => {
        e.preventDefault()
        if (!SUPPORT.whatsapp) {
            setNote('Online signup is not open yet. Please ask your master for an ID.')
            return
        }
        const text = [
            `New ID request for ${portal?.brand_name ?? 'the site'}`,
            `Username: ${username}`,
            `Mobile: +91 ${mobile}`,
            referral && `Referral code: ${referral}`,
        ]
        window.open(`${SUPPORT.whatsapp}?text=${encodeURIComponent(text.filter(Boolean).join('\n'))}`, '_blank', 'noopener')
    }

    return (
        <div className="auth-overlay" role="dialog" aria-modal="true" aria-label="Signup">
            <button type="button" className="auth-close" onClick={onClose} aria-label="Close">
                <Icon name="close" size={15} />
            </button>
            <form className="signup-card" onSubmit={submit}>
                <Logo brand={portal?.brand_name} height={27} />
                <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Username 4 To 15 Alphanumeric"
                    aria-label="Username"
                    pattern="[A-Za-z0-9]{4,15}"
                    title="4 to 15 letters or numbers"
                    autoComplete="off"
                    autoFocus
                    required
                />
                <label className="signup-mobile">
                    <span>
                        <svg viewBox="0 0 21 15" width="20" height="14" aria-hidden="true">
                            <path d="M0 0h21v5H0z" fill="#ff9933" />
                            <path d="M0 5h21v5H0z" fill="#fff" />
                            <path d="M0 10h21v5H0z" fill="#138808" />
                            <circle cx="10.500" cy="7.500" r="1.800" fill="none" stroke="#000080" strokeWidth="0.600" />
                        </svg>
                        +91
                    </span>
                    <input
                        type="tel"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                        placeholder="Mobile No"
                        aria-label="Mobile number"
                        pattern="[6-9][0-9]{9}"
                        title="10 digit mobile number"
                        maxLength={10}
                        autoComplete="tel-national"
                        required
                    />
                </label>
                <input
                    value={referral}
                    onChange={(e) => setReferral(e.target.value)}
                    placeholder="Referral Code (Optional)"
                    aria-label="Referral code"
                    autoComplete="off"
                />
                <p className="signup-hint">New IDs are opened by our team. Your request goes to us on WhatsApp.</p>
                {note && <p className="auth-note" role="status">{note}</p>}
                <button type="submit" className="signup-btn">GET ID</button>
                <p className="signup-login">
                    Already have account? <button type="button" onClick={onLogin}>Log In</button>
                </p>
            </form>
        </div>
    )
}

export default function AuthModal({ mode, onClose, onMode, onDemo }: Props) {
    const { portal, portalError, login } = useAuth()
    const mobile = useIsMobile()
    const navigate = useNavigate()
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [note, setNote] = useState<string | null>(null)
    const [busy, setBusy] = useState(false)

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
    }, [onClose])

    const submit = async (e: FormEvent) => {
        e.preventDefault()
        setBusy(true)
        setError(null)
        try {
            await login(username.trim(), password)
            onClose()
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Login failed')
        } finally {
            setBusy(false)
        }
    }

    const demo = () => {
        onDemo()
        onClose()
        navigate('/home')
    }

    if (mode === 'signup') return <Signup onClose={onClose} onLogin={() => onMode('login')} />

    return (
        <div className="auth-overlay" role="dialog" aria-modal="true" aria-label="Login">
            <button type="button" className="auth-close" onClick={onClose} aria-label="Close">
                <Icon name="close" size={15} />
            </button>
            <Logo brand={portal?.brand_name} height={56} />

            <div className="auth-card">
                    <form onSubmit={submit}>
                        <h1 className="auth-title">LOGIN <Icon name="point" size={24} /></h1>
                        <label className="auth-field">
                            <input
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder={mobile ? 'Username / Mobile Number' : 'User Name / Mobile Number'}
                                aria-label="Username"
                                autoComplete="username"
                                autoFocus
                                required
                            />
                            <Icon name="user" size={16} />
                        </label>
                        <label className="auth-field">
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Password"
                                aria-label="Password"
                                autoComplete="current-password"
                                required
                            />
                            <Icon name="key" size={16} />
                        </label>
                        <button type="button" className="auth-forgot" onClick={() => setNote('Please ask your master to reset your password.')}>
                            Forgot Password
                        </button>
                        {(error || portalError) && <p className="form-error" role="alert">{error || portalError}</p>}
                        <button type="submit" className="auth-btn" disabled={busy}>
                            {busy ? 'Signing in…' : 'Login'} <Icon name="login" size={17} />
                        </button>
                        <button type="button" className="auth-btn" onClick={demo}>
                            Login with Demo ID <Icon name="login" size={17} />
                        </button>
                    </form>

                {note && <p className="auth-note" role="status">{note}</p>}
                <hr className="auth-divider" />
                <ContactLinks onMissing={() => setNote('This contact is not set up yet. Please ask your master.')} />
            </div>
        </div>
    )
}
