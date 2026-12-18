import { createContext, useCallback, useContext, useEffect, useMemo, useState, type MouseEvent } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { api } from '../lib/api'
import { CASINO_SHORTCUTS, LOGIN_FIRST, PREDIX_ID, SPORTS, SPORTS_BOOK_ID, sportPath, TREE_SPORTS } from '../lib/nav'
import { usePolling } from '../lib/usePolling'
import type { ExchangeEvent } from '../types'
import AuthModal, { type AuthMode } from './AuthModal'
import Footer from './Footer'
import Header from './Header'
import Icon from './icons'
import MatchTicker from './MatchTicker'

type ToastKind = 'success' | 'error'

interface LayoutApi {
    setTitle: (title: string) => void
    toast: (message: string, kind?: ToastKind) => void
    openAuth: (mode: AuthMode) => void
    // For links to a sport: asks a signed-out visitor to log in where needed
    guardSport: (id: number) => (e: MouseEvent) => void
    // Every listed match: search, the ticker and the sidebar tree read this
    events: ExchangeEvent[]
}

const LayoutContext = createContext<LayoutApi | null>(null)
const EVENTS_REFRESH_MS = 15000
const NO_EVENTS: ExchangeEvent[] = []

export function useLayout(): LayoutApi {
    const ctx = useContext(LayoutContext)
    if (!ctx) throw new Error('Layout hooks must be used inside Layout')
    return ctx
}

export function usePageTitle(title: string) {
    const { setTitle } = useLayout()
    useEffect(() => setTitle(title), [title, setTitle])
}

const competitionPath = (sportId: number, name: string) => `${sportPath(sportId)}?competition=${encodeURIComponent(name)}`

// The cricket tournament with the most matches listed gets the red banner
function featuredCompetition(events: ExchangeEvent[]): string | null {
    const counts = new Map<string, number>()
    for (const e of events) {
        if (e.sport_id !== 4 || e.competition === 'Others' || e.competition.includes('SRL')) continue
        counts.set(e.competition, (counts.get(e.competition) ?? 0) + 1)
    }
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null
}

function Sidebar({ events }: { events: ExchangeEvent[] }) {
    const { pathname, search } = useLocation()
    const [others, setOthers] = useState(true)
    const [sports, setSports] = useState(true)
    // Open branches: sport ids, and "sport|tournament" under them
    const [open, setOpen] = useState<Record<string, boolean>>({})

    const competitions = useMemo(() => {
        const map = new Map<number, Map<string, ExchangeEvent[]>>()
        for (const e of [...events].sort((a, b) => a.competition.localeCompare(b.competition))) {
            const list = map.get(e.sport_id) ?? new Map<string, ExchangeEvent[]>()
            list.set(e.competition, [...(list.get(e.competition) ?? []), e])
            map.set(e.sport_id, list)
        }
        return map
    }, [events])

    const toggle = (key: string, label: string) => (
        <button
            type="button"
            className="tree-toggle"
            onClick={() => setOpen((o) => ({ ...o, [key]: !o[key] }))}
            aria-expanded={!!open[key]}
            aria-label={label}
        >
            {open[key] ? '−' : '+'}
        </button>
    )

    return (
        <aside className="sidebar d-only" aria-label="Sports directory">
            <button type="button" className="sidebar-title" onClick={() => setOthers((o) => !o)} aria-expanded={others}>
                Others <Icon name="chevron" size={14} />
            </button>
            {others && CASINO_SHORTCUTS.map((c) => (
                <Link key={c.name} to={`/casino?${c.query}`} className="sidebar-link">{c.name}</Link>
            ))}
            <button type="button" className="sidebar-title" onClick={() => setSports((o) => !o)} aria-expanded={sports}>
                All Sports <Icon name="chevron" size={14} />
            </button>
            {sports && (
                <div className="tree">
                    {TREE_SPORTS.map((s) => (
                        <div key={s.id}>
                            <div className="tree-row">
                                {toggle(String(s.id), `${s.name} tournaments`)}
                                <Link to={sportPath(s.id)}>{s.name}</Link>
                            </div>
                            {open[s.id] && (
                                <div className="tree-children">
                                    {[...(competitions.get(s.id) ?? [])].map(([name, matches]) => (
                                        <div key={name}>
                                            <div className="tree-row">
                                                {toggle(`${s.id}|${name}`, `${name} matches`)}
                                                <Link
                                                    to={competitionPath(s.id, name)}
                                                    className={`${pathname}${search}` === competitionPath(s.id, name) ? 'active' : ''}
                                                >
                                                    {name}
                                                </Link>
                                            </div>
                                            {open[`${s.id}|${name}`] && (
                                                <div className="tree-matches">
                                                    {matches.map((m) => <Link key={m.event_id} to={`/event/${m.event_id}`}>{m.name}</Link>)}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                    {!competitions.get(s.id) && <span>No matches</span>}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </aside>
    )
}

export default function Layout() {
    const { portal, account } = useAuth()
    const { pathname, search } = useLocation()
    const navigate = useNavigate()
    const [title, setTitle] = useState('')
    const [authMode, setAuthMode] = useState<AuthMode | null>(null)
    const [toasts, setToasts] = useState<{ id: number; message: string; kind: ToastKind }[]>([])
    const { data } = usePolling(() => api.events({}), EVENTS_REFRESH_MS)
    const events = data ?? NO_EVENTS

    useEffect(() => {
        document.title = [title, portal?.brand_name].filter(Boolean).join(' | ')
    }, [title, portal?.brand_name])

    useEffect(() => {
        window.scrollTo(0, 0)
    }, [pathname])

    const toast = useCallback((message: string, kind: ToastKind = 'success') => {
        const id = Date.now() + Math.random()
        setToasts((t) => [...t, { id, message, kind }])
        window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000)
    }, [])

    const signedIn = !!account
    const guardSport = useCallback(
        (id: number) => (e: MouseEvent) => {
            if (signedIn || !LOGIN_FIRST.includes(id)) return
            e.preventDefault()
            setAuthMode('login')
        },
        [signedIn],
    )
    const layoutApi = useMemo(() => ({ setTitle, toast, openAuth: setAuthMode, guardSport, events }), [toast, guardSport, events])

    // /login is the home page with the login popup open, as on mastan99.com
    const loginRoute = pathname === '/login'
    const modal = authMode ?? (loginRoute ? 'login' : null)
    const closeAuth = useCallback(() => {
        setAuthMode(null)
        if (loginRoute) navigate('/home', { replace: true })
    }, [loginRoute, navigate])

    const featured = useMemo(() => featuredCompetition(events), [events])
    const isEvent = pathname.startsWith('/event/')
    const isRules = pathname === '/rules'
    const isCasino = pathname === '/casino'
    const isInplay = pathname === '/home' || loginRoute
    const isList = isInplay || pathname.startsWith('/sport/')
    const isSportsBook = pathname === sportPath(SPORTS_BOOK_ID)
    // On a phone the in-play page shows one sport at a time, cricket first
    const inplaySport = Number(new URLSearchParams(search).get('sport')) || 4

    const mainTab = (to: string, label: string, active: boolean, id = 0) => (
        <Link to={to} onClick={guardSport(id)} className={`${active ? 'active' : ''} ${id === PREDIX_ID ? 'blink' : ''}`}>
            <span>{label}</span>
        </Link>
    )
    const topLink = (s: (typeof SPORTS)[number]) => (
        <Link key={s.id} to={sportPath(s.id)} onClick={guardSport(s.id)} className={s.highlight ? 'blink' : undefined}>{s.name}</Link>
    )

    return (
        <LayoutContext.Provider value={layoutApi}>
            <header className="header">
                <Header />
                {!isEvent && !isRules && <MatchTicker events={events} className="m-only" />}
                {featured && (
                    <Link to={competitionPath(4, featured)} className="red-banner m-only">
                        <span>{featured}</span>
                    </Link>
                )}
                {!isEvent && !isRules && (
                    <nav className="main-tabs m-only" aria-label="Main">
                        {mainTab('/home', 'INPLAY', isInplay)}
                        {mainTab(sportPath(4), 'SPORTS', pathname.startsWith('/sport/') && !isSportsBook)}
                        {mainTab('/casino', 'CASINO', isCasino)}
                        {mainTab(sportPath(SPORTS_BOOK_ID), 'SPORTS BOOK', isSportsBook, SPORTS_BOOK_ID)}
                        {mainTab(sportPath(PREDIX_ID), 'PREDIX', false, PREDIX_ID)}
                        {mainTab('/others', 'OTHERS', pathname === '/others')}
                    </nav>
                )}
                {isList && (
                    <nav className="sport-tabs m-only" aria-label="Sports">
                        {SPORTS.map((s) => {
                            const ownPage = s.id === PREDIX_ID || LOGIN_FIRST.includes(s.id)
                            const to = isInplay && !ownPage ? `/home?sport=${s.id}` : sportPath(s.id)
                            const active = isInplay ? inplaySport === s.id : pathname === sportPath(s.id)
                            return (
                                <Link
                                    key={s.id}
                                    to={to}
                                    onClick={guardSport(s.id)}
                                    className={`${active ? 'active' : ''} ${s.highlight ? 'blink' : ''}`}
                                >
                                    <Icon name={s.icon} size={20} />
                                    <span>{s.name}</span>
                                    {s.highlight && <em>NEW</em>}
                                </Link>
                            )
                        })}
                    </nav>
                )}
                <nav className="top-nav d-only" aria-label="Main">
                    <Link to="/home">HOME</Link>
                    {featured && <Link to={competitionPath(4, featured)} className="fade">{featured}</Link>}
                    {SPORTS.slice(0, 5).map(topLink)}
                    <Link to="/casino">Casino</Link>
                    <Link to={sportPath(SPORTS_BOOK_ID)} onClick={guardSport(SPORTS_BOOK_ID)}>Sports Book</Link>
                    {SPORTS.slice(5).map(topLink)}
                </nav>
            </header>

            <div className="shell">
                <Sidebar events={events} />
                <main className="content">
                    <Outlet />
                </main>
            </div>
            <Footer />

            {modal && (
                <AuthModal
                    mode={modal}
                    onClose={closeAuth}
                    onMode={setAuthMode}
                    onDemo={() => toast('Demo mode: browse odds and demo casino tables. Login to place bets.')}
                />
            )}

            <div className="toasts" role="status" aria-live="polite">
                {toasts.map((t) => (
                    <div key={t.id} className={`toast toast-${t.kind}`}>{t.message}</div>
                ))}
            </div>
        </LayoutContext.Provider>
    )
}
