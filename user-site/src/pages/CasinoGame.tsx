import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import Icon from '../components/icons'
import { useLayout, usePageTitle } from '../components/Layout'
import { api, ApiError } from '../lib/api'
import { lastGameClosed, leaveGame, onGameExit } from '../lib/casinoSession'
import { readFavourites, toggleFavourite } from '../lib/favourites'
import { fmtAmount } from '../lib/format'
import { rememberPlayed } from '../lib/recents'
import type { CasinoLaunch, CasinoWallet } from '../types'

const QUICK_AMOUNTS = [500, 1000, 5000, 10000]

// Opens one table: the provider's game in a full-screen frame. Where the
// provider plays with an amount taken from the balance, that is asked first.
export default function CasinoGame() {
    const tableId = useParams().tableId ?? ''
    const { ready, account, refresh } = useAuth()
    const { openAuth, tables, toast } = useLayout()
    const navigate = useNavigate()
    // The page the game was opened from. Not the browser's history: pages opened
    // inside the game's frame are in there too, so "back" could stay in the game.
    const from = (useLocation().state as { from?: string } | null)?.from ?? '/casino'
    const [launch, setLaunch] = useState<CasinoLaunch | null>(null)
    // Set while the player has to say how much they take into the game
    const [ask, setAsk] = useState<CasinoWallet | null>(null)
    const [opening, setOpening] = useState(false)
    const [error, setError] = useState<{ message: string; login: boolean } | null>(null)
    const [attempt, setAttempt] = useState(0)
    const [starred, setStarred] = useState(() => readFavourites().includes(tableId))
    const name = launch?.table_name ?? tables?.find((t) => t.id === tableId)?.name ?? 'Casino'
    usePageTitle(name)

    // The session to close when the player leaves this page
    const playing = useRef<string | null>(null)
    const here = useRef(false)

    const leave = useCallback(
        (reference: string) => {
            leaveGame(reference)
                .then((closed) => {
                    if (closed?.amount_out != null) toast(`₹${fmtAmount(closed.amount_out)} is back in your balance`)
                    return refresh()
                })
                .catch(() => undefined)
        },
        [refresh, toast],
    )

    // Opens the game; with an amount that much leaves the balance first
    const open = useCallback(
        async (amount?: number) => {
            const l = await api.casinoLaunch(tableId, amount)
            if (l.reference) {
                playing.current = l.reference
                // The player went away while the game was opening
                if (!here.current) leave(l.reference)
            }
            return l
        },
        [tableId, leave],
    )

    // Signing in on this page launches again, now with the player's account
    const accountId = account?.id
    useEffect(() => {
        if (!ready) return
        let cancelled = false
        here.current = true
        setLaunch(null)
        setAsk(null)
        setError(null)
        const start = async () => {
            await lastGameClosed()
            const wallet = await api.casinoWallet()
            if (cancelled) return
            if (wallet.mode === 'transfer') {
                if (!accountId) throw new ApiError('Please log in to play this game', 401)
                if (!wallet.session) {
                    setAsk(wallet)
                    return
                }
            }
            try {
                const l = await open()
                if (!cancelled) setLaunch(l)
            } catch (e) {
                // The game they were in has ended: its money is back, so ask for a new amount
                const now = wallet.session && (await api.casinoWallet().catch(() => null))
                if (cancelled || !now || now.session) throw e
                if (!(e instanceof ApiError && e.status === 400)) setError({ message: e instanceof Error ? e.message : '', login: false })
                setAsk(now)
                refresh().catch(() => undefined)
            }
        }
        start().catch((e) => {
            if (cancelled) return
            setError({
                message: e instanceof Error ? e.message : 'Could not open this table',
                login: e instanceof ApiError && e.status === 401,
            })
        })
        return () => {
            cancelled = true
        }
    }, [ready, accountId, attempt, open, refresh])

    useEffect(() => {
        if (launch && accountId) rememberPlayed(accountId, launch.table_id)
    }, [launch, accountId])

    // Leaving brings what is left in the game back to the balance
    useEffect(() => {
        here.current = true
        return () => {
            here.current = false
            if (playing.current) leave(playing.current)
            else if (accountId) refresh().catch(() => undefined)
            playing.current = null
        }
    }, [accountId, leave, refresh])

    const goBack = useCallback(() => navigate(from, { replace: true }), [from, navigate])
    useEffect(() => onGameExit(goBack), [goBack])

    const play = async (amount: number) => {
        setOpening(true)
        setError(null)
        try {
            setLaunch(await open(amount))
            setAsk(null)
        } catch (e) {
            setError({ message: e instanceof Error ? e.message : 'Could not open this game', login: e instanceof ApiError && e.status === 401 })
            // The money may be in a session that did open: then don't ask again
            const wallet = await api.casinoWallet().catch(() => null)
            if (wallet?.session) setAsk(null)
        } finally {
            setOpening(false)
            refresh().catch(() => undefined)
        }
    }

    return (
        <div className="game-screen">
            <div className="game-bar">
                <Link
                    to={from}
                    aria-label="Back"
                    onClick={(e) => {
                        e.preventDefault()
                        goBack()
                    }}
                >
                    <Icon name="next" size={18} className="flip" />
                </Link>
                <b>{name}</b>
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
                {launch?.amount != null && <span>Taken in: <b>{fmtAmount(launch.amount)}</b></span>}
                {account && <span>Bal: <b>{fmtAmount(account.available)}</b></span>}
            </div>
            {launch ? (
                <iframe src={launch.launch_url} title={launch.table_name} allow="autoplay; fullscreen; encrypted-media" allowFullScreen />
            ) : (
                <div className="game-message">
                    {ask ? (
                        <AmountForm
                            game={name}
                            available={account?.available ?? 0}
                            min={ask.min_amount}
                            max={ask.max_amount}
                            opening={opening}
                            error={error?.message ?? null}
                            onPlay={play}
                        />
                    ) : error ? (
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

interface AmountFormProps {
    game: string
    available: number
    min: number
    max: number
    opening: boolean
    error: string | null
    onPlay: (amount: number) => void
}

function AmountForm({ game, available, min, max, opening, error, onPlay }: AmountFormProps) {
    const [text, setText] = useState('')
    const amount = Number(text)
    const most = Math.min(max, available)
    let problem: string | null = null
    if (available < min) problem = `You need at least ₹${fmtAmount(min)} in your balance to play.`
    else if (text && !(amount >= min && amount <= most)) problem = `Enter an amount from ₹${fmtAmount(min)} to ₹${fmtAmount(most)}.`

    const submit = (e: FormEvent) => {
        e.preventDefault()
        if (text && !problem && !opening) onPlay(amount)
    }

    return (
        <form className="buy-in" onSubmit={submit}>
            <h2>{game}</h2>
            <p>How much do you want to take into the game? What is left comes back to your balance when you leave.</p>
            <label className="field">
                Amount (Balance: ₹{fmtAmount(available)})
                <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min={min}
                    max={most}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={`₹${fmtAmount(min)} - ₹${fmtAmount(max)}`}
                    autoFocus
                />
            </label>
            <div className="quick-stakes">
                {QUICK_AMOUNTS.map((a) => (
                    <button key={a} type="button" disabled={a < min || a > most} onClick={() => setText(String(a))}>
                        {fmtAmount(a)}
                    </button>
                ))}
            </div>
            {(problem || error) && <p className="buy-in-error" role="alert">{problem ?? error}</p>}
            <button type="submit" className="btn btn-primary" disabled={!text || !!problem || opening}>
                {opening ? 'Opening the game…' : 'Play'}
            </button>
        </form>
    )
}
