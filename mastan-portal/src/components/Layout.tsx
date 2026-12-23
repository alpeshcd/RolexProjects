import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { api as exchange } from '../lib/api'
import { competitionPath, CRICKET_ID, featuredCompetition, menuSports } from '../lib/sports'
import { usePolling } from '../lib/usePolling'
import Footer from './Footer'
import Header from './Header'
import MatchTicker from './MatchTicker'
import Sidebar from './Sidebar'
import { SportBar, SportTabs } from './SportMenu'

type ToastKind = 'success' | 'error'

interface LayoutApi {
    setTitle: (title: string) => void
    toast: (message: string, kind?: ToastKind) => void
}

const LayoutContext = createContext<LayoutApi | null>(null)

function useLayout(): LayoutApi {
    const ctx = useContext(LayoutContext)
    if (!ctx) throw new Error('Layout hooks must be used inside Layout')
    return ctx
}

export function usePageTitle(title: string) {
    const { setTitle } = useLayout()
    useEffect(() => setTitle(title), [title, setTitle])
}

export function useToast() {
    return useLayout().toast
}

function useMediaQuery(query: string): boolean {
    const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
    useEffect(() => {
        const mq = window.matchMedia(query)
        const onChange = () => setMatches(mq.matches)
        mq.addEventListener('change', onChange)
        return () => mq.removeEventListener('change', onChange)
    }, [query])
    return matches
}

export default function Layout() {
    const { portal } = useAuth()
    const { pathname } = useLocation()
    const desktop = useMediaQuery('(min-width: 900px)')
    const wide = useMediaQuery('(min-width: 1280px)')
    const { data } = usePolling(exchange.sports, 60000)
    const sports = useMemo(() => menuSports(data ?? []), [data])
    const { data: cricket } = usePolling(() => exchange.events({ sport_id: CRICKET_ID }), 60000)
    const featured = useMemo(() => featuredCompetition(cricket ?? []), [cricket])

    // The menu is docked on the market pages, and everywhere on a wide screen;
    // otherwise it is a drawer. The hamburger overrides that until the next page.
    const marketsRoute = pathname === '/home' || pathname.startsWith('/sport/')
    const docked = wide || (desktop && marketsRoute)
    const [sidebarPref, setSidebarPref] = useState<boolean | null>(null)
    useEffect(() => setSidebarPref(null), [pathname])
    const sidebarOpen = sidebarPref ?? docked
    const closeDrawer = () => !docked && setSidebarPref(false)

    // Match lists and the match page carry their own headings
    const ownHeading = marketsRoute || pathname.startsWith('/event/')

    const [title, setTitle] = useState('')
    useEffect(() => {
        document.title = [title, portal?.brand_name].filter(Boolean).join(' | ')
    }, [title, portal?.brand_name])

    const [toasts, setToasts] = useState<{ id: number; message: string; kind: ToastKind }[]>([])
    const toast = useCallback((message: string, kind: ToastKind = 'success') => {
        const id = Date.now() + Math.random()
        setToasts((t) => [...t, { id, message, kind }])
        window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500)
    }, [])

    const api = useMemo(() => ({ setTitle, toast }), [toast])

    return (
        <LayoutContext.Provider value={api}>
            <header className="header">
                <Header onToggleSidebar={() => setSidebarPref(!sidebarOpen)} />
                <SportBar sports={sports} featured={featured} />
                {marketsRoute && <MatchTicker events={cricket ?? []} className="m-only" />}
                {featured && (
                    <Link to={competitionPath(CRICKET_ID, featured)} className="red-banner m-only">
                        <span>{featured}</span>
                    </Link>
                )}
                {!pathname.startsWith('/event/') && <SportTabs sports={sports} icons={marketsRoute} />}
            </header>
            <div className="shell">
                {sidebarOpen && (
                    <>
                        {!docked && <div className="backdrop" onClick={closeDrawer} />}
                        <Sidebar overlay={!docked} onNavigate={closeDrawer} />
                    </>
                )}
                <main className="content">
                    {!ownHeading && (
                        <div className="page-head">
                            <h1>{title}</h1>
                        </div>
                    )}
                    <Outlet />
                </main>
            </div>
            <Footer />
            <div className="toasts" role="status" aria-live="polite">
                {toasts.map((t) => (
                    <div key={t.id} className={`toast toast-${t.kind}`}>
                        {t.message}
                    </div>
                ))}
            </div>
        </LayoutContext.Provider>
    )
}
