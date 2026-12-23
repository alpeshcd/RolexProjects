import { useId, type SVGProps } from 'react'

// Drawn wordmark in the style of the Mastan99 logo: gold 3D letters on a navy
// plate with a gold pinline, a blade on the first letter and taller digits.
// Set VITE_LOGO_URL to show the client's own artwork instead.
const LOGO_URL = import.meta.env.VITE_LOGO_URL || ''

const HEIGHT = 84
const LEFT = 22
const LETTER = { size: 45, y: 49, advance: 29.2, skew: 0 }
const DIGIT = { size: 59, y: 55, advance: 37, skew: 7 }
const SPACE = 9
// Letters with a straight left leg to grow the blade from
const BLADE = /^[BDEFHIKLMNPR]/

interface Part {
    text: string
    x: number
    width: number
    style: typeof LETTER
}

function layout(brand: string): { parts: Part[]; width: number } {
    const parts: Part[] = []
    let x = LEFT
    for (const text of brand.match(/\d+|\s+|[^\d\s]+/g) ?? []) {
        if (/\s/.test(text)) {
            x += SPACE
            continue
        }
        const style = /\d/.test(text) ? DIGIT : LETTER
        const width = text.length * style.advance
        parts.push({ text, x, width, style })
        x += width
    }
    return { parts, width: x + 10 }
}

export default function Logo({ brand, height = 65 }: { brand?: string; height?: number }) {
    const gold = useId()
    const name = (brand?.trim() || 'MASTAN99').toUpperCase()

    if (LOGO_URL) return <img className="brand-logo" src={LOGO_URL} alt={name} style={{ height }} />

    const { parts, width } = layout(name)
    // The whole word once; the logo is this shape stacked in different colours
    const word = (props: SVGProps<SVGGElement>) => (
        <g {...props}>
            {BLADE.test(name) && <path d={`M${LEFT + 3} 17.500L${LEFT - 4} 61L${LEFT + 11} 52V17.500Z`} />}
            {parts.map(({ text, x, width: w, style }) => (
                <text
                    key={x}
                    // The slant shifts the baseline left, so start that much further right
                    x={x + style.y * Math.tan((style.skew * Math.PI) / 180)}
                    y={style.y}
                    fontSize={style.size}
                    textLength={w}
                    lengthAdjust="spacingAndGlyphs"
                    transform={style.skew ? `skewX(${-style.skew})` : undefined}
                >
                    {text}
                </text>
            ))}
        </g>
    )
    const plate = (color: string, strokeWidth: number, transform?: string) =>
        word({ fill: color, stroke: color, strokeWidth, transform })

    return (
        <svg className="brand-logo" viewBox={`0 0 ${width} ${HEIGHT}`} height={height} role="img" aria-label={name}>
            <defs>
                <linearGradient id={gold} gradientUnits="userSpaceOnUse" x1="0" y1="13" x2="0" y2="58">
                    <stop offset="0" stopColor="#ffee4a" />
                    <stop offset="0.300" stopColor="#ffd21f" />
                    <stop offset="0.440" stopColor="#ffe873" />
                    <stop offset="0.580" stopColor="#f9b01a" />
                    <stop offset="0.800" stopColor="#f7a614" />
                    <stop offset="1" stopColor="#ffd93d" />
                </linearGradient>
            </defs>
            <g className="brand-logo-text" strokeLinejoin="miter" strokeMiterlimit={3}>
                {plate('#0d1d33', 16, 'translate(-1 5)')}
                {plate('#173757', 14, 'translate(-0.500 4)')}
                {plate('#0d1d33', 16)}
                {plate('#1b4468', 14.500)}
                {plate('#f2dc62', 11.500)}
                {plate('#1b3f63', 9.500)}
                {/* Covers bits of pinline left in the narrow gaps inside the word */}
                {parts.map(({ x, width: w, style }) => (
                    <rect key={x} x={x + 8} y={style.y - style.size / 2} width={w - 14} height={style.size / 2 - 6} fill="#1b3f63" />
                ))}
                {plate('#5e3203', 1.500, 'translate(-1.200 2.400)')}
                {plate('#a5630d', 1.200, 'translate(-0.600 1.200)')}
                {plate('#fff3a6', 0.900)}
                {word({ fill: `url(#${gold})` })}
            </g>
            <path
                d="M0-7Q.500-.500 7 0Q.500 .500 0 7Q-.500 .500-7 0Q-.500-.500 0-7Z"
                transform={`translate(${width - 17} 15) rotate(20) scale(.7)`}
                fill="#fff"
            />
        </svg>
    )
}
