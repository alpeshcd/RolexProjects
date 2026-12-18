import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CASINO_CATEGORIES, GameTile } from '../components/CasinoTiles'
import Icon from '../components/icons'
import { usePageTitle } from '../components/Layout'
import { api } from '../lib/api'
import type { CasinoTable } from '../types'

export default function Casino() {
    usePageTitle('Casino')
    const [params, setParams] = useSearchParams()
    const [tables, setTables] = useState<CasinoTable[] | null>(null)
    const [error, setError] = useState<string | null>(null)

    const provider = params.get('provider') ?? 'ALL'
    const category = params.get('category') ?? 'all'
    const query = params.get('q') ?? ''

    useEffect(() => {
        let cancelled = false
        api.casinoTables()
            .then((list) => !cancelled && setTables(list))
            .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Could not load the casino tables'))
        return () => {
            cancelled = true
        }
    }, [])

    const set = (key: string, value: string, empty: string) => {
        const next = new URLSearchParams(params)
        if (value === empty) next.delete(key)
        else next.set(key, value)
        setParams(next, { replace: true })
    }

    const providers = useMemo(() => [...new Set((tables ?? []).map((t) => t.provider))], [tables])
    const shown = (tables ?? []).filter(
        (t) =>
            (provider === 'ALL' || t.provider === provider) &&
            (category === 'all' || t.category === category) &&
            t.name.toLowerCase().includes(query.trim().toLowerCase()),
    )

    return (
        <div className="casino">
            <div className="casino-bar">
                <b><Icon name="chip" size={18} /> CASINO</b>
                <label>
                    <input
                        value={query}
                        onChange={(e) => set('q', e.target.value, '')}
                        placeholder="Search Game..."
                        aria-label="Search game"
                    />
                    <span><Icon name="search" size={14} /></span>
                </label>
            </div>
            <div className="casino-providers" role="group" aria-label="Providers">
                {['ALL', ...providers].map((p) => (
                    <button key={p} type="button" className={provider === p ? 'active' : ''} aria-pressed={provider === p} onClick={() => set('provider', p, 'ALL')}>
                        {p}
                    </button>
                ))}
            </div>
            <div className="casino-categories" role="group" aria-label="Game types">
                {CASINO_CATEGORIES.map((c) => (
                    <button key={c.id} type="button" className={category === c.id ? 'active' : ''} aria-pressed={category === c.id} onClick={() => set('category', c.id, 'all')}>
                        <Icon name={c.icon} size={24} />
                        {c.label}
                    </button>
                ))}
            </div>
            <div className="game-grid">{shown.map((t) => <GameTile key={t.id} table={t} />)}</div>
            {!shown.length && (
                <p className="empty">{error ?? (tables ? 'No games found. Try another provider or game type.' : 'Loading games…')}</p>
            )}
        </div>
    )
}
