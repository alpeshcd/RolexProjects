import { useId } from 'react'
import mastanx from '../assets/logo-mastanx.webp'

// Mastanx has its own artwork. The other brands get a wordmark in the same
// style: slanted gold letters with a dark outline. VITE_LOGO_URL replaces both.
const LOGO_URL = import.meta.env.VITE_LOGO_URL || ''

export default function Logo({ brand, height = 44 }: { brand?: string; height?: number }) {
    const gradient = useId()
    const text = (brand?.trim() || 'MASTAN99').toUpperCase()
    const width = text.length * 29 + 30

    // Until the brand is known, its artwork rather than another name
    const artwork = LOGO_URL || (!brand || text.startsWith('MASTANX') ? mastanx : '')
    if (artwork) return <img className="brand-logo" src={artwork} alt={text} height={height} />

    return (
        <svg className="brand-logo" viewBox={`0 0 ${width} 64`} height={height} role="img" aria-label={text}>
            <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0.150" stopColor="#fff3a0" />
                    <stop offset="0.500" stopColor="#ffc71f" />
                    <stop offset="0.520" stopColor="#f39a08" />
                    <stop offset="0.900" stopColor="#ffd94a" />
                </linearGradient>
            </defs>
            <g transform="skewX(-10) rotate(-2)" className="brand-logo-text">
                <text x="20" y="50" textLength={width - 34} lengthAdjust="spacingAndGlyphs" fill="#0b3440" stroke="#0b3440" strokeWidth="11" strokeLinejoin="round">
                    {text}
                </text>
                <text x="20" y="48" textLength={width - 34} lengthAdjust="spacingAndGlyphs" fill={`url(#${gradient})`} stroke="#7a3d00" strokeWidth="1">
                    {text}
                </text>
            </g>
        </svg>
    )
}
