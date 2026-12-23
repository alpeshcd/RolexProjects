import { useEffect, useState } from 'react'
import { api } from '../lib/api'

export default function Ticker() {
    const [items, setItems] = useState<string[]>([])

    useEffect(() => {
        api.news()
            .then(setItems)
            .catch(() => setItems([]))
    }, [])

    if (!items.length) return null
    const text = items.join('   |   ')
    return (
        <div className="ticker" aria-label="Announcements">
            <div className="ticker-track">
                <span>{text}</span>
                {/* Second copy makes the loop seamless */}
                <span aria-hidden="true">{text}</span>
            </div>
        </div>
    )
}
