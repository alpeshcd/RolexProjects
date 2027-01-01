import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth'
import { RpWordmark } from '@/components/rolexpanel'
import type { FormEvent } from 'react'

/** Second sign-in step: the 6-digit code from the Authenticator app. */
const Verify2FA = () => {
    const { verify2FA } = useAuth()

    const [otpCode, setOtpCode] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const targetUser =
        (typeof window !== 'undefined' && localStorage.getItem('temp_2fa_user')) || ''

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()

        const cleanCode = otpCode.trim()
        if (!cleanCode) {
            setError('Please enter the 6-digit OTP code from your Authenticator app.')
            return
        }

        setLoading(true)
        setError(null)

        try {
            const res = await verify2FA(cleanCode)
            if (res.status === 'failed') {
                setError(res.message || 'Invalid OTP code')
            }
        } catch (err: unknown) {
            setError(
                (err as Error)?.message ||
                    'Invalid OTP code. Please enter the current code from your Authenticator app.',
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="rp-login-page">
            <div className="rp-login-box">
                <div className="rp-login-logo">
                    <RpWordmark />
                </div>
                <div className="rp-login-card">
                    <div className="rp-login-card-body">
                        <p className="rp-login-box-msg">
                            Enter the code from your Authenticator app
                            {targetUser ? ` for ${targetUser}` : ''}
                        </p>
                        {error ? <div className="rp-login-error">{error}</div> : null}
                        <form onSubmit={handleSubmit}>
                            <input
                                className="rp-login-input"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={6}
                                autoFocus
                                placeholder="OTP"
                                value={otpCode}
                                onChange={(e) => {
                                    const val = e.target.value.replace(/\D/g, '')
                                    setOtpCode(val)
                                    if (val.length === 6) setError(null)
                                }}
                            />
                            <div className="rp-row" style={{ alignItems: 'center' }}>
                                <div className="rp-col-4">
                                    <button type="submit" className="rp-btn rp-login-btn rp-btn-block" disabled={loading}>
                                        Verify
                                    </button>
                                </div>
                                <div className="rp-col-8" style={{ textAlign: 'right' }}>
                                    <Link to="/sign-in" style={{ color: '#007bff' }}>
                                        Back to sign in
                                    </Link>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Verify2FA
