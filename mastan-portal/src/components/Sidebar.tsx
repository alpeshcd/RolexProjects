import { useMemo, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAccount } from '../auth/AuthContext'
import { api } from '../lib/api'
import { competitionPath, sportPath, TREE_SPORTS } from '../lib/sports'
import { usePolling } from '../lib/usePolling'
import { CLIENT_MENU, MARKET_MENU } from '../menus'
import type { ExchangeEvent } from '../types'
import Icon from './icons'

function TreeToggle({ open, label, onClick }: { open: boolean; label: string; onClick: () => void }) {
    return (
        <button type="button" className="tree-toggle" onClick={onClick} aria-expanded={open} aria-label={label}>
            <Icon name={open ? 'minus' : 'plus'} size={14} />
        </button>
    )
}

// Loads a sport's tournaments only while its branch is open
function Tournaments({ sportId, onNavigate }: { sportId: number; onNavigate: () => void }) {
    const { pathname, search } = useLocation()
    const [open, setOpen] = useState<Record<string, boolean>>({})
    const { data, error, loading } = usePolling(() => api.events({ sport_id: sportId }), 30000, sportId)

    const tournaments = useMemo(() => {
        const map = new Map<string, ExchangeEvent[]>()
        for (const e of data ?? []) {
            const list = map.get(e.competition)
            if (list) list.push(e)
            else map.set(e.competition, [e])
        }
        return [...map].sort(([a], [b]) => a.localeCompare(b))
    }, [data])

    return (
        <div className="tree-children">
            {tournaments.map(([name, matches]) => {
                const to = competitionPath(sportId, name)
                return (
                    <div key={name}>
                        <div className="tree-row">
                            <TreeToggle
                                open={!!open[name]}
                                label={`${name} matches`}
                                onClick={() => setOpen((o) => ({ ...o, [name]: !o[name] }))}
                            />
                            <Link to={to} onClick={onNavigate} className={`${pathname}${search}` === to ? 'active' : ''}>
                                {name}
                            </Link>
                        </div>
                        {open[name] && (
                            <div className="tree-matches">
                                {matches.map((m) => (
                                    <Link key={m.event_id} to={`/event/${m.event_id}`} onClick={onNavigate}>
                                        {m.name}
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                )
            })}
            {!tournaments.length && <span>{loading ? 'Loading…' : error ?? 'No matches'}</span>}
        </div>
    )
}

export default function Sidebar({ overlay, onNavigate }: { overlay: boolean; onNavigate: () => void }) {
    const account = useAccount()
    const [sections, setSections] = useState({ market: true, sports: true })
    const [open, setOpen] = useState<Record<number, boolean>>({})
    const links = [...MARKET_MENU, ...CLIENT_MENU].filter((item) => !item.adminOnly || account.role === 'admin')

    const heading = (key: keyof typeof sections, label: string) => (
        <button
            type="button"
            className="sidebar-title"
            onClick={() => setSections((s) => ({ ...s, [key]: !s[key] }))}
            aria-expanded={sections[key]}
        >
            {label} <Icon name="chevron" size={14} />
        </button>
    )

    return (
        <aside className={`sidebar${overlay ? ' overlay' : ''}`} aria-label="Menu">
            {heading('market', 'Market')}
            {sections.market &&
                links.map((item) => (
                    <NavLink key={item.to} to={item.to} className="sidebar-link" onClick={onNavigate}>
                        {item.label}
                    </NavLink>
                ))}
            {heading('sports', 'All Sports')}
            {sections.sports && (
                <div className="tree">
                    {TREE_SPORTS.map((s) => (
                        <div key={s.id}>
                            <div className="tree-row">
                                <TreeToggle
                                    open={!!open[s.id]}
                                    label={`${s.name} tournaments`}
                                    onClick={() => setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))}
                                />
                                <Link to={sportPath(s.id)} onClick={onNavigate}>{s.name}</Link>
                            </div>
                            {open[s.id] && <Tournaments sportId={s.id} onNavigate={onNavigate} />}
                        </div>
                    ))}
                </div>
            )}
        </aside>
    )
}
