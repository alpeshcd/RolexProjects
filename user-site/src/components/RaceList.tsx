import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { fmtTime } from '../lib/format'
import { usePolling } from '../lib/usePolling'
import type { ExchangeEvent } from '../types'
import Icon from './icons'
import ListLoader from './ListLoader'

const REFRESH_MS = 15000

// Countries as the feed writes them in a meeting's name; British ones have none
const IN_NAME: Record<string, string> = {
    AUS: 'AU', FRA: 'FR', RSA: 'ZA', US: 'US', USA: 'US', NZL: 'NZ', NZ: 'NZ', IRE: 'IE', UAE: 'AE', GER: 'DE', SWE: 'SE', IND: 'IN', JPN: 'JP', SIN: 'SG',
}

function countryOf(e: ExchangeEvent): string {
    const inName = /\(([A-Z]{2,3})\)/.exec(e.name)?.[1]
    return (e.country_code || (inName && IN_NAME[inName]) || 'GB').toUpperCase()
}

// Races by country, then a line per meeting with its race times
export default function RaceList({ sportId }: { sportId: number }) {
    const { data, error, loading } = usePolling(() => api.events({ sport_id: sportId }), REFRESH_MS, sportId)
    const [picked, setPicked] = useState('')

    const countries = useMemo(() => {
        const map = new Map<string, Map<string, ExchangeEvent[]>>()
        for (const e of [...(data ?? [])].sort((a, b) => Date.parse(a.open_date) - Date.parse(b.open_date))) {
            const code = countryOf(e)
            const meetings = map.get(code) ?? new Map<string, ExchangeEvent[]>()
            meetings.set(e.name, [...(meetings.get(e.name) ?? []), e])
            map.set(code, meetings)
        }
        return map
    }, [data])
    // The country with the next race comes first
    const codes = [...countries.keys()]
    const country = codes.includes(picked) ? picked : codes[0]

    if (loading) return <ListLoader label="Loading races" />
    if (!country) return <p className="no-records">{error ?? 'No real-time records found'}</p>
    return (
        <div className="races">
            <div className="race-countries scroll-x" role="group" aria-label="Countries">
                {codes.map((code) => (
                    <button key={code} type="button" className={code === country ? 'active' : ''} aria-pressed={code === country} onClick={() => setPicked(code)}>
                        {code}
                    </button>
                ))}
            </div>
            {[...countries.get(country)!].map(([name, races]) => (
                <div key={name} className="race-row">
                    <span className="race-meeting">
                        <span className="race-tv">{races.some((r) => r.badges.tv) && <Icon name="tv" size={14} />}</span>
                        {name}
                    </span>
                    <span className="race-times">
                        {races.map((r) => (
                            <Link key={r.event_id} to={`/event/${r.event_id}`} aria-label={`${name}, ${fmtTime(r.open_date)}`}>
                                {fmtTime(r.open_date)}
                            </Link>
                        ))}
                    </span>
                </div>
            ))}
        </div>
    )
}
