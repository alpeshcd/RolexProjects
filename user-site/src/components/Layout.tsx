import { createContext, useCallback, useContext, useEffect, useMemo, useState, type MouseEvent } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { api } from '../lib/api'
import { fmtTime } from '../lib/format'
import { casinoShortcuts, featuredCompetition, LOGIN_FIRST, PREDIX, PREDIX_ID, RACING, SPORTS, SPORTS_BOOK_ID, sportPath, TREE_SPORTS } from '../lib/nav'
import { usePolling } from '../lib/usePolling'
import type { CasinoTable, ExchangeEvent } from '../types'
import AuthModal, { type AuthMode } from './AuthModal'
import Footer from './Footer'
import GameMoney from './GameMoney'
import Header from './Header'
import Icon from './icons'
import MatchTicker from './MatchTicker'
import WhatsAppChat from './WhatsAppChat'

type ToastKind = 'success' | 'error'

interface LayoutApi {
    setTitle: (title: string) => void
    toast: (message: string, kind?: ToastKind) => void
    openAuth: (mode: AuthMode) => void
    // For links to a sport: asks a signed-out visitor to log in where needed
    guardSport: (id: number) => (e: MouseEvent) => void
    // Every listed match: search, the ticker and the sidebar tree read this
    events: ExchangeEvent[]
    // The casino lobby: null until it has loaded
    tables: CasinoTable[] | null
    tablesError: string | null
}

const LayoutContext = createContext<LayoutApi | null>(null)
const EVENTS_REFRESH_MS = 15000
const NO_EVENTS: ExchangeEvent[] = []
const NO_TABLES: CasinoTable[] = []
// A signed-in player's own pages
const ACCOUNT_PAGES = ['/statement', '/bet-history', '/bets', '/button-values', '/change-password']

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

// A name in the tree opens and closes its branch; only matches leave the page
function TreeToggle({ label, open, onClick }: { label: string; open: boolean; onClick: () => void }) {
    return (
        <button type="button" className="tree-toggle" onClick={onClick} aria-expanded={open}>
            <Icon name={open ? 'minus' : 'plus'} size={14} />
            <span>{label}</span>
        </button>
    )
}

function Sidebar({ events, tables, signedIn }: { events: ExchangeEvent[]; tables: CasinoTable[]; signedIn: boolean }) {
    const [others, setOthers] = useState(true)
    const [sports, setSports] = useState(true)
    // Open branches: sport ids, and "sport|tournament" under them
    const [open, setOpen] = useState<Record<string, boolean>>({})
    const toggle = (key: string) => setOpen((o) => ({ ...o, [key]: !o[key] }))
    const shortcuts = useMemo(() => casinoShortcuts(tables), [tables])

    const competitions = useMemo(() => {
        const map = new Map<number, Map<string, ExchangeEvent[]>>()
        for (const e of [...events].sort((a, b) => a.competition.localeCompare(b.competition) || Date.parse(a.open_date) - Date.parse(b.open_date))) {
            const list = map.get(e.sport_id) ?? new Map<string, ExchangeEvent[]>()
            list.set(e.competition, [...(list.get(e.competition) ?? []), e])
            map.set(e.sport_id, list)
        }
        return map
    }, [events])
    // As on mastan99.com only sports with matches are listed
    const listed = events.length ? TREE_SPORTS.filter((s) => competitions.has(s.id)) : TREE_SPORTS

    return (
        <aside className="sidebar d-only" aria-label="Sports directory">
            {signedIn && (
                <>
                    <Link to="/deposit" className="sidebar-bank sidebar-deposit">
                        <Icon name="deposit" size={23} /> Deposit
                    </Link>
                    <Link to="/withdraw" className="sidebar-bank sidebar-withdraw">
                        <Icon name="withdraw" size={23} /> Withdraw
                    </Link>
                </>
            )}
            <button type="button" className="sidebar-title" onClick={() => setOthers((o) => !o)} aria-expanded={others}>
                Others <Icon name="chevron" size={14} />
            </button>
            {others && shortcuts.map((c) => (
                <Link key={c.name} to={c.to} className="sidebar-link">{c.name}</Link>
            ))}
            <button type="button" className="sidebar-title" onClick={() => setSports((o) => !o)} aria-expanded={sports}>
                All Sports <Icon name="chevron" size={14} />
            </button>
            {sports && (
                <div className="tree">
                    {listed.map((s) => (
                        <div key={s.id}>
                            <TreeToggle label={s.name} open={!!open[s.id]} onClick={() => toggle(String(s.id))} />
                            {open[s.id] && (
                                <div className="tree-children">
                                    {[...(competitions.get(s.id) ?? [])].map(([name, matches]) => {
                                        const key = `${s.id}|${name}`
                                        return (
                                            <div key={name}>
                                                <TreeToggle label={name || 'Others'} open={!!open[key]} onClick={() => toggle(key)} />
                                                {open[key] && (
                                                    <div className="tree-matches">
                                                        {matches.map((m) => (
                                                            <Link key={m.event_id} to={`/event/${m.event_id}`}>
                                                                {RACING.includes(s.id) ? `${fmtTime(m.open_date)} ${m.name}` : m.name}
                                                            </Link>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    })}
                                    {!events.length && <span>No matches</span>}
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
    const [tables, setTables] = useState<CasinoTable[] | null>(null)
    const [tablesError, setTablesError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false
        api.casinoTables()
            .then((list) => !cancelled && setTables(list))
            .catch((e) => !cancelled && setTablesError(e instanceof Error ? e.message : 'Could not load the casino tables'))
        return () => {
            cancelled = true
        }
    }, [])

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
    const layoutApi = useMemo(
        () => ({ setTitle, toast, openAuth: setAuthMode, guardSport, events, tables, tablesError }),
        [toast, guardSport, events, tables, tablesError],
    )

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
    // On a phone mastan99.com drops the match strip and the tabs on these pages
    const bare = isEvent || isRules || ACCOUNT_PAGES.includes(pathname)
    const isPredix = pathname === '/casino' && new URLSearchParams(search).get('provider')?.toUpperCase() === PREDIX
    const isCasino = pathname === '/casino' && !isPredix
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
                {!bare && <MatchTicker events={events} className="m-only" />}
                {featured && (
                    <Link to={competitionPath(4, featured.name)} className="red-banner m-only">
                        <span>{featured.label}</span>
                    </Link>
                )}
                {!bare && (
                    <nav className="main-tabs m-only" aria-label="Main">
                        {mainTab('/home', 'INPLAY', isInplay)}
                        {mainTab(sportPath(4), 'SPORTS', pathname.startsWith('/sport/') && !isSportsBook)}
                        {mainTab('/casino', 'CASINO', isCasino)}
                        {mainTab(sportPath(SPORTS_BOOK_ID), 'SPORTS BOOK', isSportsBook, SPORTS_BOOK_ID)}
                        {mainTab(sportPath(PREDIX_ID), 'PREDIX', isPredix, PREDIX_ID)}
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
                                    {/* mastan99.com drops Predix's tag on the sports page */}
                                    {s.highlight && (isInplay || s.id !== PREDIX_ID) && <em>NEW</em>}
                                </Link>
                            )
                        })}
                    </nav>
                )}
                <nav className="top-nav scroll-x d-only" aria-label="Main">
                    <Link to="/home">HOME</Link>
                    {featured && <Link to={competitionPath(4, featured.name)} className="fade">{featured.label}</Link>}
                    {SPORTS.slice(0, 5).map(topLink)}
                    <Link to="/casino">Casino</Link>
                    <Link to={sportPath(SPORTS_BOOK_ID)} onClick={guardSport(SPORTS_BOOK_ID)}>Sports Book</Link>
                    {SPORTS.slice(5).map(topLink)}
                </nav>
            </header>

            <div className="shell">
                <Sidebar events={events} tables={tables ?? NO_TABLES} signedIn={signedIn} />
                <main className="content">
                    <GameMoney toast={toast} />
                    <Outlet />
                </main>
            </div>
            <Footer />
            {/* mastan99.com offers the chat only on the match lists and the casino lobby */}
            {signedIn && (isList || pathname === '/casino') && <WhatsAppChat />}

            <AuthModal mode={modal} onClose={closeAuth} onMode={setAuthMode} />

            <div className="toasts" role="status" aria-live="polite">
                {toasts.map((t) => (
                    <div key={t.id} className={`toast toast-${t.kind}`}>{t.message}</div>
                ))}
            </div>
        </LayoutContext.Provider>
    )
}
