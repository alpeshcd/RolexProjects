import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAccount, useAuth } from '../auth/AuthContext'
import { api } from '../lib/api'
import { fmtAmount, fmtEventDate } from '../lib/format'
import { sportIcon } from '../lib/sports'
import { ACCOUNT_MENU, CLIENT_MENU, CREATE_ITEMS, MARKET_MENU, type MenuItem } from '../menus'
import type { ExchangeEvent } from '../types'
import Icon from './icons'
import Logo from './Logo'
import Ticker from './Ticker'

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
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') closeRef.current()
        }
        document.addEventListener('mousedown', onDown)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('mousedown', onDown)
            document.removeEventListener('keydown', onKey)
        }
    }, [open])
    return ref
}

function Dropdown({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
    const [open, setOpen] = useState(false)
    const ref = useDismiss(open, () => setOpen(false))

    return (
        <div className={`dd ${className}`} ref={ref}>
            <button type="button" className="dd-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
                <span>{label}</span>
                <Icon name="chevron" size={11} />
            </button>
            {open && (
                <div className="dd-menu" onClick={() => setOpen(false)}>
                    {children}
                </div>
            )}
        </div>
    )
}

function MenuLink({ item }: { item: MenuItem }) {
    return (
        <Link to={item.to} className="dd-item">
            {item.letter && <span className="dd-letter">{item.letter}</span>}
            {item.label}
        </Link>
    )
}

function Search() {
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')
    // The full match list can be long, so it loads only once search is opened
    const [events, setEvents] = useState<ExchangeEvent[] | null>(null)
    const [failed, setFailed] = useState(false)
    const close = () => {
        setOpen(false)
        setQuery('')
    }
    const ref = useDismiss(open, close)

    useEffect(() => {
        if (!open) return
        setFailed(false)
        api.events({})
            .then(setEvents)
            .catch(() => setFailed(true))
    }, [open])

    const text = query.trim().toLowerCase()
    const results = useMemo(
        () =>
            text
                ? (events ?? []).filter((e) => `${e.name} ${e.competition}`.toLowerCase().includes(text)).slice(0, 12)
                : [],
        [events, text],
    )

    return (
        <div className={`top-search ${open ? 'open' : ''}`} ref={ref}>
            {open && (
                <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="All Events"
                    aria-label="Search matches"
                    autoFocus
                />
            )}
            <button
                type="button"
                className="top-search-btn"
                onClick={() => (open ? close() : setOpen(true))}
                aria-label={open ? 'Close search' : 'Search matches'}
            >
                <Icon name="zoom" size={26} className="d-only" />
                <Icon name="search" size={15} className="m-only" />
            </button>
            {open && text && (
                <div className="search-results">
                    {results.map((e) => (
                        <Link key={e.event_id} to={`/event/${e.event_id}`} onClick={close}>
                            <Icon name={sportIcon(e.sport_id, e.sport_name)} size={14} />
                            <span>
                                <b>{e.name}</b>
                                <small>{fmtEventDate(e.open_date)}</small>
                            </span>
                        </Link>
                    ))}
                    {!results.length && (
                        <p>{failed ? 'Could not load matches' : events ? 'No match found' : 'Loading matches…'}</p>
                    )}
                </div>
            )}
        </div>
    )
}

export default function Header({ onToggleSidebar }: { onToggleSidebar: () => void }) {
    const { portal, logout } = useAuth()
    const account = useAccount()
    const allowed = (item: { adminOnly?: boolean }) => !item.adminOnly || account.role === 'admin'

    return (
        <div className="topbar">
            <button type="button" className="hamburger" onClick={onToggleSidebar} aria-label="Toggle menu">
                <Icon name="menu" size={26} />
            </button>
            <Link to="/home" className="topbar-home m-only" aria-label="Home">
                <Icon name="home" size={26} />
            </Link>
            <Link to="/home" className="brand" aria-label="Home">
                <Logo brand={portal?.brand_name} height={65} />
            </Link>
            <Search />
            <nav className="topnav" aria-label="Main">
                <Dropdown label="Market">
                    {MARKET_MENU.filter(allowed).map((item) => (
                        <MenuLink key={item.to} item={item} />
                    ))}
                </Dropdown>
                <Dropdown label="Client List">
                    {CLIENT_MENU.filter(allowed).map((item) => (
                        <MenuLink key={item.to} item={item} />
                    ))}
                </Dropdown>
                {account.child_roles.length > 0 && (
                    <Dropdown label="Create User">
                        {account.child_roles.map((role) =>
                            role === 'admin' ? null : <MenuLink key={role} item={CREATE_ITEMS[role]} />,
                        )}
                    </Dropdown>
                )}
            </nav>
            <div className="balance-box">
                <span>
                    Bal : <b>{fmtAmount(account.balance)}</b>
                </span>
                <span>
                    Upline : <b>{fmtAmount(account.upline)}</b>
                </span>
            </div>
            <Dropdown label={account.username} className="dd-account">
                {ACCOUNT_MENU.map((item) => (
                    <MenuLink key={item.to} item={item} />
                ))}
                <button type="button" className="dd-item dd-logout" onClick={logout}>
                    LOGOUT
                </button>
            </Dropdown>
            <Ticker />
        </div>
    )
}
