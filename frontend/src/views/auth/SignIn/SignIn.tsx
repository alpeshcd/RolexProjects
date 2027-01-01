import { useState } from 'react'
import { useAuth } from '@/auth'
import useTimeOutMessage from '@/utils/hooks/useTimeOutMessage'
import { RpWordmark } from '@/components/rolexpanel'
import type { FormEvent } from 'react'

type SignInProps = {
    disableSubmit?: boolean
}

export const SignInBase = ({ disableSubmit }: SignInProps) => {
    const [message, setMessage] = useTimeOutMessage()
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const { signIn } = useAuth()

    const onSubmit = async (e: FormEvent) => {
        e.preventDefault()
        if (disableSubmit || submitting) return
        if (!username.trim() || !password) {
            setMessage('Please enter your username and password')
            return
        }
        setSubmitting(true)
        setMessage('')
        const result = await signIn({
            username: username.trim(),
            userName: username.trim(),
            password,
            rememberMe: true,
        })
        if (result?.status === 'failed') {
            setMessage(result.message)
        }
        setSubmitting(false)
    }

    return (
        <div className="rp-login-page">
            <div className="rp-login-box">
                <div className="rp-login-logo">
                    <RpWordmark />
                </div>
                <div className="rp-login-card">
                    <div className="rp-login-card-body">
                        <p className="rp-login-box-msg">Sign in to start your session</p>
                        {message ? <div className="rp-login-error">{message}</div> : null}
                        <form onSubmit={onSubmit}>
                            <input
                                className="rp-login-input"
                                placeholder="Username"
                                autoComplete="username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                            />
                            <input
                                className="rp-login-input"
                                type="password"
                                placeholder="Password"
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <div className="rp-row">
                                <div className="rp-col-4">
                                    <button
                                        type="submit"
                                        className="rp-btn rp-login-btn rp-btn-block"
                                        disabled={submitting}
                                    >
                                        Sign In
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    )
}

const SignIn = () => {
    return <SignInBase />
}

export default SignIn
