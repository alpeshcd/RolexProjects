import { useEffect, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import ContactLinks from '../components/ContactLinks'
import Icon from '../components/icons'
import Logo from '../components/Logo'
import { useIsMobile } from '../lib/useIsMobile'

export default function Login() {
    const { portal, portalError, account, login } = useAuth()
    const mobile = useIsMobile()
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [note, setNote] = useState<string | null>(null)
    const [busy, setBusy] = useState(false)

    useEffect(() => {
        document.title = ['Sign in', portal?.brand_name].filter(Boolean).join(' | ')
    }, [portal?.brand_name])

    if (account) return <Navigate to="/home" replace />

    const submit = async (e: FormEvent) => {
        e.preventDefault()
        setBusy(true)
        setError(null)
        setNote(null)
        try {
            await login(username.trim(), password)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Login failed')
        } finally {
            setBusy(false)
        }
    }

    // There is no page behind the panel's login to close to, so × empties the form
    const clear = () => {
        setUsername('')
        setPassword('')
        setError(null)
        setNote(null)
    }

    return (
        <div className="login-page">
            <button type="button" className="login-close" onClick={clear} aria-label="Clear the form">
                ×
            </button>
            <Logo brand={portal?.brand_name} height={65} />
            <form className="login-card" onSubmit={submit}>
                <h1>
                    LOGIN <Icon name="point" size={24} />
                </h1>
                {portalError ? (
                    <p className="form-error">
                        {portalError}. Add this domain under Global Search → Portals in Rolex Admin, or open the panel
                        as <b>{'<portal>'}.localhost</b>.
                    </p>
                ) : (
                    <>
                        <label className="login-field">
                            <input
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder={mobile ? 'Username / Mobile Number' : 'User Name / Mobile Number'}
                                aria-label="User Name"
                                autoComplete="username"
                                autoFocus
                                required
                            />
                            <Icon name="user" size={16} />
                        </label>
                        <label className="login-field">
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
                        <button
                            type="button"
                            className="login-forgot"
                            onClick={() => setNote('Please ask your upline to reset your password.')}
                        >
                            Forgot Password
                        </button>
                        {error && <p className="form-error" role="alert">{error}</p>}
                        <button type="submit" className="login-btn" disabled={busy || !portal}>
                            {busy ? 'Signing in…' : 'Login'} <Icon name="login" size={16} />
                        </button>
                        <button
                            type="button"
                            className="login-btn"
                            onClick={() => setNote('Demo ID is not available on the master panel.')}
                        >
                            Login with Demo ID <Icon name="login" size={16} />
                        </button>
                        {note && <p className="login-note" role="status">{note}</p>}
                    </>
                )}
                <hr className="login-divider" />
                <ContactLinks onMissing={() => setNote('This contact is not set up yet. Please ask your upline.')} />
            </form>
        </div>
    )
}
