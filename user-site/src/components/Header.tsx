import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { fmtAmount, fmtMoney, fmtEventDate } from '../lib/format'
import { sportIcon } from '../lib/nav'
import { NEWS, NEWS_PLAIN } from '../lib/news'
import Icon from './icons'
import { useLayout } from './Layout'
import Logo from './Logo'

// Closes a popup on an outside click, Escape, or page change
function useDismiss(open: boolean, close: () => void) {
    const ref = useRef<HTMLDivElement>(null)
    const { pathname } = useLocation()
    const closeRef = useRef(close)
    closeRef.current = close

    useEffect(() => closeRef.current(), [pathname])
    useEffect(() => {
        if (!open) return
        const onDown = (e: MouseEvent) => {
            if (!ref.current?.contains(e.target as Node)) closeRef.current()
        }
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
        document.addEventListener('mousedown', onDown)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('mousedown', onDown)
            document.removeEventListener('keydown', onKey)
        }
    }, [open])
    return ref
}

function UserMenu() {
    const { account, logout } = useAuth()
    const [open, setOpen] = useState(false)
    const ref = useDismiss(open, () => setOpen(false))
    if (!account) return null

    return (
        <div className="dd" ref={ref}>
            <button type="button" className="dd-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
                <span>{account.username}</span>
                <Icon name="chevron" size={15} />
            </button>
            {open && (
                <div className="dd-menu" onClick={() => setOpen(false)}>
                    <Link to="/statement" className="dd-item">Account Statement</Link>
                    <Link to="/bet-history" className="dd-item">Bet History</Link>
                    <Link to="/bets" className="dd-item">Unsettled Bet</Link>
                    <Link to="/button-values" className="dd-item">Set Button Values</Link>
                    <Link to="/change-password" className="dd-item">Change Password</Link>
                    <Link to="/rules" className="dd-item m-only">Rules</Link>
                    <hr />
                    <button type="button" className="dd-item dd-logout" onClick={logout}>Signout</button>
                </div>
            )}
        </div>
    )
}

function Search() {
    const { events } = useLayout()
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')
    const close = () => {
        setOpen(false)
        setQuery('')
    }
    const ref = useDismiss(open, close)

    const text = query.trim().toLowerCase()
    const results = useMemo(
        () => (text ? events.filter((e) => `${e.name} ${e.competition}`.toLowerCase().includes(text)).slice(0, 12) : []),
        [events, text],
    )

    return (
        <div className={`search ${open ? 'open' : ''}`} ref={ref}>
            {open && (
                <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="All Events"
                    aria-label="Search matches"
                    autoFocus
                />
            )}
            <button type="button" className="search-btn" onClick={() => (open ? close() : setOpen(true))} aria-label={open ? 'Close search' : 'Search matches'}>
                <Icon name="zoom" size={24} className="d-only" />
                <Icon name="search" size={16} className="m-only" />
            </button>
            {open && text && (
                <div className="search-results">
                    {results.map((e) => (
                        <Link key={e.event_id} to={`/event/${e.event_id}`} onClick={close}>
                            <Icon name={sportIcon(e.sport_id)} size={14} />
                            <span>
                                <b>{e.name}</b>
                                <small>{fmtEventDate(e.open_date)}</small>
                            </span>
                        </Link>
                    ))}
                    {!results.length && <p>No match found</p>}
                </div>
            )}
        </div>
    )
}

export default function Header() {
    const { portal, account } = useAuth()
    const { openAuth } = useLayout()

    return (
        <div className="topbar">
            <Link to="/home" className="topbar-home m-only" aria-label="Home">
                <Icon name="home" size={23.5} />
            </Link>
            <Link to="/home" className="brand" aria-label="Home">
                <Logo brand={portal?.brand_name} height={60} />
            </Link>
            <Search />
            <Link to="/rules" className="topbar-rules d-only">Rules</Link>
            {account ? (
                <div className="topbar-account">
                    <div className="balance-box">
                        <span>Balance: <b>{fmtMoney(account.available)}</b></span>
                        <Link to="/bets">Exposure: <b>{account.exposure ? fmtAmount(account.exposure) : 0}</b></Link>
                    </div>
                    <UserMenu />
                </div>
            ) : (
                <div className="topbar-auth">
                    <button type="button" className="btn-signup" onClick={() => openAuth('signup')}>Signup</button>
                    <button type="button" className="btn-login" onClick={() => openAuth('login')}>Login</button>
                </div>
            )}
            {account && <div className="news" role="note" aria-label={NEWS_PLAIN}><span aria-hidden="true">{NEWS}</span></div>}
        </div>
    )
}
