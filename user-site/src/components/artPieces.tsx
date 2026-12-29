// The pieces our drawn pictures are put together from: the home page's fixed
// tiles (TileArt) and the lobby's games (GameArt).

export type Suit = 's' | 'h' | 'd' | 'c'
const SUITS: Record<Suit, string> = { s: '♠\uFE0E', h: '♥\uFE0E', d: '♦\uFE0E', c: '♣\uFE0E' }
export const GOLD = '#ffcf4a'

export function Card({ x, y, r = 0, k = 1, rank, suit }: { x: number; y: number; r?: number; k?: number; rank?: string; suit?: Suit }) {
    const colour = suit === 'h' || suit === 'd' ? '#d3122a' : '#15171c'
    return (
        <g transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`} fontFamily="Arial, Helvetica, sans-serif" fontWeight="700">
            <rect x="-22" y="-31" width="46" height="64" rx="6" fill="#000" opacity="0.350" />
            <rect x="-23" y="-32" width="46" height="64" rx="6" fill={suit ? '#fffdf6' : '#8f1420'} stroke="#e0bf66" />
            {suit ? (
                <>
                    <text x="-18" y="-13" fontSize="18" fill={colour} textLength={rank === '10' ? 16 : undefined} lengthAdjust="spacingAndGlyphs">{rank}</text>
                    <text x="1" y="21" fontSize="38" fill={colour} textAnchor="middle">{SUITS[suit]}</text>
                </>
            ) : (
                <>
                    <rect x="-18" y="-27" width="36" height="54" rx="3" fill="none" stroke={GOLD} strokeWidth="1.500" />
                    <path d="M0-19L13 0 0 19-13 0zM0-9L6 0 0 9-6 0z" fill="none" stroke={GOLD} strokeWidth="1.500" />
                </>
            )}
        </g>
    )
}

export function Chip({ x, y, colour, r = 14 }: { x: number; y: number; colour: string; r?: number }) {
    return (
        <g transform={`translate(${x} ${y})`}>
            <circle cy="2" r={r} fill="#000" opacity="0.400" />
            <circle r={r} fill={colour} />
            <circle r={r - 2} fill="none" stroke="#fff" strokeWidth="4" strokeDasharray={`${r * 0.44} ${r * 0.6}`} />
            <circle r={r - 5} fill={colour} stroke="#fff" />
        </g>
    )
}

export const Star = ({ x, y, k = 1, fill = '#fff3b8' }: { x: number; y: number; k?: number; fill?: string }) => (
    <path transform={`translate(${x} ${y}) scale(${k})`} d="M0-9C1-2 2-1 9 0 2 1 1 2 0 9-1 2-2 1-9 0-2-1-1-2 0-9z" fill={fill} />
)


export interface At {
    x: number
    y: number
    k?: number
    r?: number
}
export const at = ({ x, y, k = 1, r = 0 }: At) => `translate(${x} ${y}) rotate(${r}) scale(${k})`

export const Coin = (p: At) => (
    <g transform={at(p)}>
        <circle r="17" fill="#b36a05" />
        <circle r="15" cy="-1" fill="#ffc62b" />
        <circle r="11" cy="-1" fill="none" stroke="#e08a0a" strokeWidth="2" />
        <path d="M0-9l2.500 5.500 6 .6-4.500 4L5.300 7 0 4-5.300 7-4 1.100-8.500-2.900l6-.6z" fill="#fff0a8" />
    </g>
)

const PIPS: Record<number, [number, number][]> = {
    1: [[0, 0]],
    2: [[-0.5, -0.5], [0.5, 0.5]],
    3: [[-0.55, -0.55], [0, 0], [0.55, 0.55]],
    4: [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]],
    5: [[-0.55, -0.55], [0.55, -0.55], [0, 0], [-0.55, 0.55], [0.55, 0.55]],
    6: [[-0.5, -0.6], [-0.5, 0], [-0.5, 0.6], [0.5, -0.6], [0.5, 0], [0.5, 0.6]],
}
// A die seen from a corner
export const Die = ({ top = 5, left = 3, right = 6, ...p }: At & { top?: number; left?: number; right?: number }) => {
    const face = (n: number) => PIPS[n].map(([x, y]) => <circle key={`${x}${y}`} cx={x * 10} cy={y * 10} r="2.300" fill="#5b2c00" />)
    return (
        <g transform={at(p)}>
            <g transform="matrix(.87 .5 -.87 .5 0 -10)"><rect x="-10" y="-10" width="20" height="20" rx="2" fill="#ffe287" />{face(top)}</g>
            <g transform="matrix(.87 .5 0 1 -8.700 5)"><rect x="-10" y="-10" width="20" height="20" rx="2" fill="#eda81f" />{face(left)}</g>
            <g transform="matrix(.87 -.5 0 1 8.700 5)"><rect x="-10" y="-10" width="20" height="20" rx="2" fill="#c97c0c" />{face(right)}</g>
        </g>
    )
}

export const Ball = ({ n, colour, ...p }: At & { n: string; colour: string }) => (
    <g transform={at(p)}>
        <circle r="24" fill={colour} />
        <circle r="24" fill="url(#art-ball)" />
        <circle cx="1" cy="1" r="12" fill="#fff" />
        <text className="art-text" y="7" fontSize="16" fill="#16181d" textAnchor="middle">{n}</text>
        <ellipse cx="-9" cy="-14" rx="6" ry="3.500" transform="rotate(-35 -9 -14)" fill="#fff" opacity="0.700" />
    </g>
)

export const Football = (p: At) => (
    <g transform={at(p)}>
        <circle r="20" fill="#f4f4f4" />
        <path d="M0-8l7.600 5.500L4.700 6.500h-9.400L-7.600-2.500zM0-20l6 3-6 5-6-5zM19-6l0 8-6-3 1-7zM-19-6l0 8 6-3-1-7zM11 16l-6 3 0-7 6-3zM-11 16l6 3 0-7-6-3z" fill="#1c1d22" />
        <circle r="20" fill="url(#art-ball)" />
    </g>
)

export const Gem = (p: At) => (
    <g transform={at(p)}>
        <path d="M-14-12h28L24 0 0 26-24 0z" fill="#36c9ee" />
        <path d="M-14-12L-8 0 0-12zM14-12L8 0 0-12z" fill="#c9f6ff" />
        <path d="M-8 0H8L0 26z" fill="#8ce9fb" />
        <path d="M-24 0h16L0 26z" fill="#1fa5d3" /><path d="M24 0H8L0 26z" fill="#1791c4" />
    </g>
)

export const Bomb = (p: At) => (
    <g transform={at(p)}>
        <circle r="10" fill="#22252c" /><circle cx="-3.500" cy="-3.500" r="2.500" fill="#8b93a3" />
        <path d="M6-8l5-6" stroke="#d9a441" strokeWidth="2.500" /><Star x={12} y={-15} k={0.8} fill="#ff9d2e" />
    </g>
)

export const Crown = (p: At) => (
    <g transform={at(p)}>
        <path d="M-40 26l-6-52 22 26L0-38l24 38 22-26-6 52z" fill="url(#art-gold)" stroke="#8a4e00" strokeWidth="2" strokeLinejoin="round" />
        <path d="M-40 18h80v12h-80z" fill="#d98a12" />
        {[[-46, -28], [0, -40], [46, -28]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.500" fill="#ffe99a" />)}
        <circle cy="24" r="4" fill="#d4192c" /><circle cx="-24" cy="24" r="3" fill="#36c9ee" /><circle cx="24" cy="24" r="3" fill="#36c9ee" />
    </g>
)

export const Plane = ({ body, wing, ...p }: At & { body: string; wing: string }) => (
    <g transform={at(p)}>
        <path d="M-6 4L22 34h12L18 2zM-2-6l22-22h9L16-4z" fill={wing} />
        <path d="M-58-4c14-9 60-13 104-8 10 1 16 6 16 9s-8 9-20 10c-40 4-86-1-100-11z" fill={body} />
        <path d="M-54-5l-12-22h11l20 20zM-52 1l-13 10h9l18-9z" fill={wing} />
        {[-18, -4, 10, 24].map((x) => <circle key={x} cx={x} cy="-4" r="2.500" fill="#fff" opacity="0.850" />)}
        <path d="M46-10c7 1 12 3 14 6l-14 1z" fill="#dff4ff" />
    </g>
)

export const Prop = (p: At) => (
    <g transform={at(p)}>
        <path d="M-60 6l52-13 34-3 6 10-6 10-34 4z" fill="#e9b52b" />
        <path d="M-30-8L10-46h14L8-8zM-22 9l22 34h15L10 9z" fill="#1c7a3a" />
        <path d="M-58 4l-8-22h9l14 18z" fill="#1c7a3a" />
        <circle cx="30" r="9" fill="#23262d" /><path d="M31-26c5 8 5 18 0 26-5-8-5-18 0-26zM31 26c5-8 5-18 0-26-5 8-5 18 0 26z" fill="#c9ced6" />
        <path d="M-6-10c4-8 14-8 18 0z" fill="#bfeaff" />
    </g>
)

export const Wheel = (p: At) => (
    <g transform={at(p)}>
        <circle r="40" fill="#5f3410" stroke="#ffcf4a" strokeWidth="3" />
        {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d="M0 0L-6.800-34H6.800z" transform={`rotate(${i * 22.500})`} fill={i === 0 ? '#0a8f3c' : i % 2 ? '#c1121f' : '#16181d'} />
        ))}
        <circle r="19" fill="#8a4a17" stroke="#ffcf4a" strokeWidth="2" /><circle r="6" fill="#ffcf4a" />
    </g>
)

export const Slot = (p: At) => (
    <g transform={at(p)}>
        <rect x="-32" y="-22" width="64" height="44" rx="8" fill="#e9b52b" stroke="#8a4e00" strokeWidth="2" />
        {[-19, 0, 19].map((x) => (
            <g key={x}>
                <rect x={x - 8} y="-14" width="16" height="28" rx="2" fill="#fffdf6" />
                <text className="art-text" x={x} y="8" fontSize="21" fill="#d3122a" textAnchor="middle">7</text>
            </g>
        ))}
        <path d="M34 6V-16" stroke="#8a4e00" strokeWidth="4" /><circle cx="34" cy="-19" r="6" fill="#d3122a" />
    </g>
)

// A cockerel looking right
export const Rooster = ({ body = '#d2601a', ...p }: At & { body?: string }) => (
    <g transform={at(p)}>
        <path d="M-22 6c-20-4-26-26-18-40 2 10 8 14 14 16-2-8 0-16 6-20 0 12 6 20 12 28z" fill="#7a1f10" />
        <path d="M-26 4C-22 26 0 32 16 22 28 14 26-4 22-18l-14-4C4-8-8-4-26 4z" fill={body} />
        <path d="M6-20c0-14 20-16 22-2 1 8-2 14-6 18L6-8z" fill="#f0a030" />
        <path d="M10-30c0-8 5-8 6-3 1-7 7-6 6 1 4-4 8 0 4 6l-8 4z" fill="#d3122a" />
        <path d="M28-24l12 4-11 4z" fill="#ffcf4a" /><path d="M27-15c5 2 5 9 1 11-4-2-4-8-1-11z" fill="#d3122a" />
        <circle cx="21" cy="-23" r="2.200" fill="#16181d" />
        <path d="M-14 6c8 10 22 8 26-2" fill="none" stroke="#7a1f10" strokeWidth="4" />
        <path d="M-2 26v14l-7 4M-2 40l7 4M10 24v16l-7 4M10 40l7 4" fill="none" stroke="#ffcf4a" strokeWidth="3" strokeLinecap="round" />
    </g>
)

export const Eagle = (p: At) => (
    <g transform={at(p)}>
        <path d="M-4 0C-20-36-52-44-84-40c10 6 14 10 16 16l-14 2 12 9-10 4 16 7c14 8 36 12 58 10z" fill="#5a3010" />
        <path d="M4 0c16-36 48-44 80-40-10 6-14 10-16 16l14 2-12 9 10 4-16 7c-14 8-36 12-58 10z" fill="#6d3c14" />
        <path d="M-12 0h24l4 26-8 18H-8l-8-18z" fill="#4a260b" />
        <path d="M-10 6c-4-20 2-30 12-30s14 8 13 16L8 6z" fill="#fffaf0" />
        <path d="M13-18c10 0 13 6 9 13-3-5-7-6-11-5z" fill="#ffb81f" /><circle cx="6" cy="-15" r="2" fill="#16181d" />
        <path d="M-10 42l-6 10M-2 44v10M8 42l6 10" stroke="#ffb81f" strokeWidth="3" strokeLinecap="round" />
    </g>
)

export const Fish = ({ colour, ...p }: At & { colour: string }) => (
    <g transform={at(p)}>
        <path d="M-26 0c10-16 34-16 46 0-12 16-36 16-46 0z" fill={colour} />
        <path d="M-24 0l-16-12 3 12-3 12zM-6-11l10-8 6 10zM-2 11l8 7 4-9z" fill={colour} opacity="0.800" />
        <path d="M8-7c-3 5-3 9 0 14" fill="none" stroke="#fff" strokeWidth="1.500" opacity="0.700" />
        <circle cx="13" cy="-2" r="2" fill="#16181d" /><path d="M-18 2c10 7 22 8 32 2" fill="none" stroke="#fff" strokeWidth="2" opacity="0.350" />
    </g>
)

export const Firework = ({ colour, ...p }: At & { colour: string }) => (
    <g transform={at(p)} stroke={colour} strokeWidth="2" strokeLinecap="round">
        {Array.from({ length: 14 }, (_, i) => <path key={i} d="M0-7V-22M0-27v-1" transform={`rotate(${(i * 360) / 14})`} />)}
        <circle r="3" fill="#fff" stroke="none" />
    </g>
)

export const Bolt = ({ fill = '#fff6b0', ...p }: At & { fill?: string }) => (
    <path transform={at(p)} d="M6-46L-14 4h12l-10 42L16-10H3l12-36z" fill={fill} stroke="#ffb81f" strokeWidth="1.500" strokeLinejoin="round" />
)

export const Heart = (p: At) => (
    <path transform={at(p)} d="M0 20C-34-4-20-26-8-22c5 1 8 6 8 9 0-3 3-8 8-9 12-4 26 18-8 42z" fill="#e01f48" stroke="#ffb3c4" strokeWidth="1.500" />
)

export const Palm = (p: At) => (
    <g transform={at(p)}>
        <path d="M-3 50C-2 24 0 8 6-8l5 2C5 10 4 28 5 50z" fill="#8a5a2a" />
        {[-100, -62, -20, 24, 66, 104].map((r) => <path key={r} d="M0 0c10-14 26-16 38-6C26-6 14-4 0 0z" transform={`translate(8 -8) rotate(${r - 20})`} fill={r % 4 ? '#1f8f45' : '#2bb35a'} />)}
        <circle cx="6" cy="-4" r="3.500" fill="#6a3f16" /><circle cx="12" cy="-3" r="3.500" fill="#7a4a1c" />
    </g>
)

export const Note = (p: At) => (
    <g transform={at(p)}>
        <rect x="-18" y="-9" width="36" height="18" rx="1.500" fill="#bfe0b0" stroke="#2f7a3c" /><circle r="6" fill="#2f7a3c" />
        <text className="art-text" y="4" fontSize="10" fill="#e8f7e0" textAnchor="middle">$</text>
    </g>
)

export const Hand = ({ cards, ...p }: At & { cards: [string, 's' | 'h' | 'd' | 'c'][] }) => (
    <g transform={at(p)}>
        {cards.map(([rank, suit], i) => {
            const turn = (i - (cards.length - 1) / 2) * 15
            return <g key={i} transform={`rotate(${turn} 0 60)`}><Card x={0} y={0} rank={rank} suit={suit} /></g>
        })}
    </g>
)

// Gold block letters, one line per entry
export function Title({ lines, x, y, size, gap = 1.02, anchor = 'start', fill = 'url(#art-gold)', edge = '#3a1c00', r = 0 }: {
    lines: string[]
    x: number
    y: number
    size: number
    gap?: number
    anchor?: 'start' | 'middle' | 'end'
    fill?: string
    edge?: string
    r?: number
}) {
    return (
        <g transform={`translate(${x} ${y}) rotate(${r})`}>
            {lines.map((line, i) => (
                <text key={line} className="art-title" y={i * size * gap} fontSize={size} textAnchor={anchor} fill={fill} stroke={edge} strokeWidth={size / 11}>{line}</text>
            ))}
        </g>
    )
}

// The colours every picture refers to. Once per page, before the tiles.
export function ArtColours() {
    const linear = (id: string, stops: [string, string][]) => (
        <linearGradient id={id} x2="0" y2="1">{stops.map(([offset, colour]) => <stop key={offset} offset={offset} stopColor={colour} />)}</linearGradient>
    )
    const glow = (id: string, colour: string) => (
        <radialGradient id={id}><stop offset="0" stopColor={colour} stopOpacity="0.750" /><stop offset="1" stopColor={colour} stopOpacity="0" /></radialGradient>
    )
    return (
        <svg className="art-colours" width="0" height="0" aria-hidden="true">
            <defs>
                {linear('art-gold', [['0', '#fff3a6'], ['.45', '#ffd34d'], ['.55', '#e89c1c'], ['1', '#ffdf74']])}
                {linear('art-night', [['0', '#1a0a04'], ['.6', '#5e2a08'], ['1', '#1c0a03']])}
                {linear('art-steel', [['0', '#1c2b33'], ['.55', '#14303f'], ['1', '#04090c']])}
                {linear('art-blue', [['0', '#0a0f4a'], ['.55', '#2430b8'], ['1', '#0a0a3a']])}
                {linear('art-violet', [['0', '#1a1060'], ['.5', '#6a2a9e'], ['1', '#1c0d3a']])}
                {linear('art-dusk', [['0', '#3a2a44'], ['.5', '#d98a4a'], ['1', '#5c7a94']])}
                {linear('art-field', [['0', '#141008'], ['.6', '#7a4a14'], ['1', '#2f6a1c']])}
                {linear('art-beach', [['0', '#5a48c8'], ['.6', '#d86aa8'], ['1', '#ffb36b']])}
                {/* GameArt's backgrounds and letters */}
                {linear('neon-violet', [['0', '#12086a'], ['.5', '#6a12c9'], ['1', '#1a0a5e']])}
                {linear('neon-blue', [['0', '#050a4a'], ['.5', '#1b35e6'], ['1', '#0a0a52']])}
                {linear('neon-magenta', [['0', '#2a0a6e'], ['.55', '#c4189b'], ['1', '#2a0650']])}
                {linear('neon-teal', [['0', '#04184a'], ['.55', '#0b86c4'], ['1', '#071052']])}
                {linear('neon-ember', [['0', '#1c0508'], ['.55', '#a32a10'], ['1', '#1c0508']])}
                {linear('neon-green', [['0', '#032a1c'], ['.55', '#0d8a4a'], ['1', '#02140f']])}
                {linear('neon-floor', [['0', 'rgba(5, 2, 30, 0)'], ['1', 'rgba(5, 2, 30, 0.7)']])}
                {linear('ink-gold', [['0', '#fffbd0'], ['.45', '#ffe04a'], ['.55', '#ffb300'], ['1', '#ff8a00']])}
                {linear('ink-ice', [['0', '#ffffff'], ['.5', '#e4f4ff'], ['1', '#7fc4ff']])}
                {linear('ink-lime', [['0', '#fbffb8'], ['.5', '#d6ff3a'], ['1', '#5ad61f']])}
                {linear('ink-rose', [['0', '#ff9ad8'], ['.5', '#ff2f8f'], ['1', '#c4106a']])}
                <linearGradient id="neon-line"><stop offset="0" stopColor="#22d3ff" stopOpacity="0" /><stop offset=".5" stopColor="#5ae4ff" /><stop offset="1" stopColor="#ff5ad0" /></linearGradient>
                {glow('glow-violet', '#ff5af0')}{glow('glow-blue', '#4ac8ff')}{glow('glow-magenta', '#ffb03a')}{glow('glow-teal', '#6affea')}{glow('glow-ember', '#ffc23a')}{glow('glow-green', '#c8ff5a')}
                <radialGradient id="art-ball" cx="0.350" cy="0.300" r="0.750">
                    <stop offset="0" stopColor="#fff" stopOpacity="0.450" /><stop offset=".4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.550" />
                </radialGradient>
                <radialGradient id="art-glow" cx="0.720" cy="0.850" r="0.700">
                    <stop offset="0" stopColor="#e0451a" stopOpacity="0.850" /><stop offset=".5" stopColor="#7a1f06" stopOpacity="0.550" /><stop offset="1" stopColor="#000" stopOpacity="0" />
                </radialGradient>
            </defs>
        </svg>
    )
}
