import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { api } from '../lib/api'
import { lastGameClosed, leaveGame } from '../lib/casinoSession'
import { fmtAmount } from '../lib/format'
import { tablePath } from '../lib/nav'
import type { CasinoWallet } from '../types'

const CHECK_MS = 10000

// Money that has left the balance for a casino game and is not back yet, e.g.
// after the browser was closed in the middle of a game. Nothing otherwise.
export default function GameMoney({ toast }: { toast: (message: string, kind?: 'success' | 'error') => void }) {
    const { account, refresh } = useAuth()
    const { pathname } = useLocation()
    const [wallet, setWallet] = useState<CasinoWallet | null>(null)
    const [busy, setBusy] = useState(false)
    const accountId = account?.id
    const inGame = /^\/casino\/./.test(pathname)

    const check = useCallback(async () => {
        await lastGameClosed()
        return api.casinoWallet()
    }, [])

    const waiting = !!wallet && (!!wallet.session || wallet.in_review.length > 0)
    useEffect(() => {
        if (!accountId || inGame) {
            setWallet(null)
            return
        }
        let cancelled = false
        const run = () => check().then((w) => !cancelled && setWallet(w)).catch(() => undefined)
        run()
        const timer = waiting ? window.setInterval(run, CHECK_MS) : undefined
        return () => {
            cancelled = true
            window.clearInterval(timer)
        }
    }, [accountId, account?.balance, inGame, pathname, waiting, check])

    if (!wallet || !waiting) return null
    const { session, in_review } = wallet

    const takeBack = async () => {
        if (!session) return
        setBusy(true)
        try {
            const closed = await leaveGame(session.reference)
            if (closed?.amount_out != null) toast(`₹${fmtAmount(closed.amount_out)} is back in your balance`)
            else toast('The game is being closed. The money comes back to your balance shortly.')
            setWallet(await check())
            await refresh()
        } catch (e) {
            toast(e instanceof Error ? e.message : 'Could not close the game', 'error')
        } finally {
            setBusy(false)
        }
    }

    return (
        <div className="game-money" role="status">
            {session && (
                <div>
                    <span>
                        <b>₹{fmtAmount(session.amount)}</b> {session.status === 'open' ? 'was taken into' : 'is coming back from'} <b>{session.game_name}</b>
                    </span>
                    {session.status === 'open' && (
                        <>
                            <Link className="btn btn-light" to={tablePath(session.game_id)}>Continue</Link>
                            <button type="button" className="btn btn-primary" disabled={busy} onClick={takeBack}>
                                {busy ? 'Closing…' : 'Close game'}
                            </button>
                        </>
                    )}
                </div>
            )}
            {in_review.map((r) => (
                <div key={r.reference}>
                    <span>
                        <b>{r.game_name}</b>: the game provider is checking your result (₹{fmtAmount(r.amount)} taken in). The money comes back when that is done.
                    </span>
                </div>
            ))}
        </div>
    )
}
