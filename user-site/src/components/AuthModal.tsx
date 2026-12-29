import { useEffect, useId, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { SUPPORT } from '../lib/support'
import { useIsMobile } from '../lib/useIsMobile'
import Icon from './icons'
import Logo from './Logo'
import { WhatsAppMark } from './WhatsAppChat'

export type AuthMode = 'login' | 'signup'

// As long as the closing animations in styles.css take together
const EXIT_MS = 450

interface FormProps {
    onClose: () => void
    onMode: (mode: AuthMode) => void
}

interface Props extends FormProps {
    // null closes the popup
    mode: AuthMode | null
}

function ContactLinks({ onMissing }: { onMissing: () => void }) {
    const telegramBlue = useId()
    const open = (url: string) => () => {
        if (url) window.open(url, '_blank', 'noopener')
        else onMissing()
    }
    return (
        <>
            <div className="auth-social">
                <svg className="auth-hand" viewBox="-1 0 42 25" width="20" height="12" fill="none" stroke="#5a83a6" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                    <path d="M-1 7C5 6.500 9 3 14 2c4-.700 7 .300 9 3l14 .800c3.500.300 3.500 5 0 5.200H27c2.500.700 2.300 4-.500 4.200 2.300.700 1.800 3.900-.800 4 1.600 1 .600 3.800-2 3.800H15c-5 0-8-2.500-16-2.500z" fill="#fde9d4" />
                    <path d="M23 5c-2.500 1.300-5 3.500-9.500 4M27 11h-7M26.500 15.200H21M25.700 19.200H21" strokeLinecap="round" />
                </svg>
                <button type="button" onClick={open(SUPPORT.instagram)}>
                    <svg viewBox="0 0 32 32" width="25" height="25" aria-hidden="true">
                        <circle cx="16" cy="16" r="16" fill="#c13584" />
                        <rect x="8" y="8" width="16" height="16" rx="5" fill="none" stroke="#fff" strokeWidth="2.200" />
                        <circle cx="16" cy="16" r="4" fill="none" stroke="#fff" strokeWidth="2.200" />
                        <circle cx="21" cy="11.200" r="1.300" fill="#fff" />
                    </svg>
                    INSTAGRAM
                </button>
                <button type="button" onClick={open(SUPPORT.telegram)}>
                    <svg viewBox="0 0 32 32" width="26.300" height="26.300" aria-hidden="true">
                        <linearGradient id={telegramBlue} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0" stopColor="#37bbfe" />
                            <stop offset="1" stopColor="#007dbb" />
                        </linearGradient>
                        <circle cx="16" cy="16" r="16" fill={`url(#${telegramBlue})`} />
                        <path d="M7.200 15.700l16.300-6.300c.800-.300 1.500.200 1.200 1.300l-2.800 13c-.200.900-.800 1.200-1.500.700l-4.300-3.200-2.100 2c-.300.300-.500.400-.900.400l.300-4.300 7.900-7.100c.300-.300 0-.500-.500-.200l-9.800 6.100-4-1.300c-.900-.300-.900-.800.200-1.100z" fill="#fff" />
                    </svg>
                    TELEGRAM
                </button>
            </div>
            <button type="button" className="auth-whatsapp" onClick={open(SUPPORT.whatsapp)}>
                <WhatsAppMark size={30} />
                Contact On Whatsapp
                <Icon name="angle" size={16} />
            </button>
        </>
    )
}

// There is no self-registration in the backend (no SMS sender, and every player
// belongs to a master), so the form hands the request to the support desk. The
// password stays in the browser: it must never go into a WhatsApp message.
function Signup({ onLogin }: { onLogin: () => void }) {
    const { portal } = useAuth()
    const [username, setUsername] = useState('')
    const [mobile, setMobile] = useState('')
    const [password, setPassword] = useState('')
    const [referral, setReferral] = useState('')
    const [note, setNote] = useState<string | null>(null)

    const submit = (e: FormEvent) => {
        e.preventDefault()
        if (!SUPPORT.whatsapp) {
            setNote('Online signup is not open yet, so no code was sent. Please ask your master for an ID.')
            return
        }
        const text = [
            `New ID request for ${portal?.brand_name ?? 'the site'}`,
            `Username: ${username}`,
            `Mobile: +91 ${mobile}`,
            referral && `Referral code: ${referral}`,
        ]
        window.open(`${SUPPORT.whatsapp}?text=${encodeURIComponent(text.filter(Boolean).join('\n'))}`, '_blank', 'noopener')
        setNote('Online signup is not open yet, so no code was sent. Send the WhatsApp message and our team will open your ID and give you a password.')
    }

    return (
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
                    +91 <i />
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
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password 6 To 20 Alphanumeric"
                aria-label="Password"
                pattern="(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9]{6,20}"
                title="6 to 20 characters, with both letters and numbers"
                autoComplete="new-password"
                required
            />
            <p className="signup-note">(Must be contained alphanumeric and more than 6 letters)</p>
            <input
                value={referral}
                onChange={(e) => setReferral(e.target.value)}
                placeholder="Referral Code (Optional)"
                aria-label="Referral code"
                autoComplete="off"
            />
            <p className="signup-hint">By continuing you will receive a one-time verification code to your phone number by SMS.</p>
            {note && <p className="auth-note" role="status">{note}</p>}
            <button type="submit" className="signup-btn">GET OTP</button>
            <p className="signup-login">
                Already have account? <button type="button" onClick={onLogin}>Log In</button>
            </p>
        </form>
    )
}

function Login({ onClose }: { onClose: () => void }) {
    const { portal, portalError, login, loginDemo } = useAuth()
    const mobile = useIsMobile()
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [note, setNote] = useState<string | null>(null)
    const [busy, setBusy] = useState<'login' | 'demo' | null>(null)

    const signIn = async (kind: 'login' | 'demo', run: () => Promise<void>) => {
        setBusy(kind)
        setError(null)
        try {
            await run()
            onClose()
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Login failed')
        } finally {
            setBusy(null)
        }
    }
    const submit = (e: FormEvent) => {
        e.preventDefault()
        signIn('login', () => login(username.trim(), password))
    }

    return (
        <>
            <Logo brand={portal?.brand_name} height={65} />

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
                        <button type="submit" className="auth-btn" disabled={!!busy}>
                            {busy === 'login' ? 'Signing in…' : 'Login'} <Icon name="login" size={16} />
                        </button>
                        <button type="button" className="auth-btn" disabled={!!busy} onClick={() => signIn('demo', loginDemo)}>
                            {busy === 'demo' ? 'Signing in…' : 'Login with Demo ID'} <Icon name="login" size={16} />
                        </button>
                        <p className="auth-terms">
                            Only for players aged 18 and over. By logging in you accept this site's <Link to="/rules" onClick={onClose}>Rules</Link>.
                        </p>
                    </form>

                {note && <p className="auth-note" role="status">{note}</p>}
                <hr className="auth-divider" />
                <ContactLinks onMissing={() => setNote('This contact is not set up yet. Please ask your master.')} />
            </div>
        </>
    )
}

function Popup({ mode, closing, onClose, onMode }: FormProps & { mode: AuthMode; closing: boolean }) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
    }, [onClose])

    const state = closing ? 'closing' : ''
    return (
        <>
            <div className={`auth-backdrop ${state}`} />
            <div className={`auth-overlay ${state}`} role="dialog" aria-modal="true" aria-label={mode === 'signup' ? 'Signup' : 'Login'}>
                <button type="button" className="auth-close" onClick={onClose} aria-label="Close">
                    ×
                </button>
                {mode === 'signup' ? <Signup onLogin={() => onMode('login')} /> : <Login onClose={onClose} />}
            </div>
        </>
    )
}

// The page behind dims first, then the popup drops in. When closed, it stays on
// screen until it has faded out.
export default function AuthModal({ mode, onClose, onMode }: Props) {
    const [last, setLast] = useState(mode)
    useEffect(() => {
        if (mode) {
            setLast(mode)
            return
        }
        const timer = window.setTimeout(() => setLast(null), EXIT_MS)
        return () => window.clearTimeout(timer)
    }, [mode])

    const shown = mode ?? last
    return shown && <Popup mode={shown} closing={!mode} onClose={onClose} onMode={onMode} />
}
