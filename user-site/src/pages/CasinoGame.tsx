import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import Icon from '../components/icons'
import { useLayout, usePageTitle } from '../components/Layout'
import { api, ApiError } from '../lib/api'
import { readFavourites, toggleFavourite } from '../lib/favourites'
import { fmtAmount } from '../lib/format'
import type { CasinoLaunch } from '../types'

// Opens one table: the provider's game in a full-screen frame
export default function CasinoGame() {
    const tableId = useParams().tableId ?? ''
    const { ready, account, refresh } = useAuth()
    const { openAuth } = useLayout()
    const navigate = useNavigate()
    // "default" is the first page of a visit: there is nothing to go back to
    const direct = useLocation().key === 'default'
    const [launch, setLaunch] = useState<CasinoLaunch | null>(null)
    const [error, setError] = useState<{ message: string; login: boolean } | null>(null)
    const [attempt, setAttempt] = useState(0)
    const [starred, setStarred] = useState(() => readFavourites().includes(tableId))
    usePageTitle(launch?.table_name ?? 'Casino')

    // Signing in on this page launches again, now with the player's account
    const accountId = account?.id
    useEffect(() => {
        if (!ready) return
        let cancelled = false
        setLaunch(null)
        setError(null)
        api.casinoLaunch(tableId)
            .then((l) => !cancelled && setLaunch(l))
            .catch((e) => {
                if (cancelled) return
                setError({
                    message: e instanceof Error ? e.message : 'Could not open this table',
                    login: e instanceof ApiError && e.status === 401,
                })
            })
        return () => {
            cancelled = true
        }
    }, [ready, accountId, tableId, attempt])

    // Bets at the table move the balance through the wallet API
    const onLeave = useCallback(() => {
        if (accountId) refresh().catch(() => undefined)
    }, [accountId, refresh])
    useEffect(() => onLeave, [onLeave])

    return (
        <div className="game-screen">
            <div className="game-bar">
                <Link
                    to="/casino"
                    aria-label="Back"
                    onClick={(e) => {
                        if (direct) return
                        e.preventDefault()
                        navigate(-1)
                    }}
                >
                    <Icon name="next" size={18} className="flip" />
                </Link>
                <b>{launch?.table_name ?? 'Casino'}</b>
                {launch && (
                    <button
                        type="button"
                        className="game-star"
                        aria-pressed={starred}
                        aria-label={starred ? 'Remove from my favourites' : 'Add to my favourites'}
                        onClick={() => setStarred(toggleFavourite(tableId).includes(tableId))}
                    >
                        {starred ? '★' : '☆'}
                    </button>
                )}
                {account && <span>Bal: <b>{fmtAmount(account.available)}</b></span>}
            </div>
            {launch ? (
                <iframe src={launch.launch_url} title={launch.table_name} allow="autoplay; fullscreen; encrypted-media" allowFullScreen />
            ) : (
                <div className="game-message">
                    {error ? (
                        <>
                            <h2>{error.login ? 'Login required' : 'Table unavailable'}</h2>
                            <p>{error.message}</p>
                            <button type="button" className="btn btn-primary" onClick={() => (error.login ? openAuth('login') : setAttempt((n) => n + 1))}>
                                {error.login ? 'Login' : 'Try again'}
                            </button>
                        </>
                    ) : (
                        <p>Opening the table…</p>
                    )}
                </div>
            )}
        </div>
    )
}
