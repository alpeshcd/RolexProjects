import type { ReactNode } from 'react'

// Drawn pictures for tables the provider sends none for. Everything sits in
// the middle of a 240×180 box, so a tile of any shape can crop the edges; the
// lower part is left to the title.

type Suit = 's' | 'h' | 'd' | 'c'
const SUITS: Record<Suit, string> = { s: '♠\uFE0E', h: '♥\uFE0E', d: '♦\uFE0E', c: '♣\uFE0E' }
const GOLD = '#ffcf4a'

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

const Badge = ({ x, y, text, fill = '#c1121f' }: { x: number; y: number; text: string; fill?: string }) => (
    <g transform={`translate(${x} ${y}) rotate(-8)`}>
        <rect x={-text.length * 5 - 7} y="-11" width={text.length * 10 + 14} height="22" rx="11" fill={fill} stroke={GOLD} strokeWidth="2" />
        <text y="5" fontSize="14" fontWeight="700" fontFamily="Arial, Helvetica, sans-serif" fill="#fff" textAnchor="middle">{text}</text>
    </g>
)

export const Star = ({ x, y, k = 1, fill = '#fff3b8' }: { x: number; y: number; k?: number; fill?: string }) => (
    <path transform={`translate(${x} ${y}) scale(${k})`} d="M0-9C1-2 2-1 9 0 2 1 1 2 0 9-1 2-2 1-9 0-2-1-1-2 0-9z" fill={fill} />
)

const Arrow = ({ x, y, down = false, fill }: { x: number; y: number; down?: boolean; fill: string }) => (
    <path transform={`translate(${x} ${y}) scale(1 ${down ? -1 : 1})`} d="M0-24L17-3H7v25H-7V-3h-10z" fill={fill} stroke="#fff" strokeWidth="1.500" strokeLinejoin="round" />
)

// Three cards held in a hand
const Fan = ({ cards }: { cards: [string, Suit][] }) => (
    <>
        <Card x={87} y={74} r={-17} k={1.05} rank={cards[0][0]} suit={cards[0][1]} />
        <Card x={153} y={74} r={17} k={1.05} rank={cards[2][0]} suit={cards[2][1]} />
        <Card x={120} y={67} k={1.15} rank={cards[1][0]} suit={cards[1][1]} />
    </>
)

const Dragon = ({ x, y }: { x: number; y: number }) => (
    <g transform={`translate(${x} ${y})`}>
        <path d="M-24-10l-13-7 7 13-12 2 12 7-8 10 14-3zM24-10l13-7-7 13 12 2-12 7 8 10-14-3z" fill="#7d0b17" />
        <path d="M-13-20c-13-8-12-20-3-27-1 10 4 17 10 23zM13-20c13-8 12-20 3-27 1 10-4 17-10 23z" fill={GOLD} />
        <path d="M0-26c21 0 30 15 24 31L15 27c-7 8-23 8-30 0L-24 5C-30-11-21-26 0-26z" fill="#d4192c" />
        <path d="M0-26l6 14-6 12-6-12zM-9 12h18l5 13c-7 7-21 7-28 0z" fill="#f0603a" />
        <path d="M-19-7l13 5-3 7c-6 0-10-5-10-12zM19-7L6-2l3 7c6 0 10-5 10-12z" fill="#ffe25a" />
        <circle cx="-10" cy="0" r="2" /><circle cx="10" cy="0" r="2" /><circle cx="-5" cy="16" r="2" /><circle cx="5" cy="16" r="2" />
        <path d="M-9 25l3 7 3-6zM9 25l-3 7-3-6z" fill="#fff" />
        <path d="M-13 17c-13 1-17 10-14 18M13 17c13 1 17 10 14 18" fill="none" stroke={GOLD} strokeWidth="2.500" strokeLinecap="round" />
    </g>
)

const Tiger = ({ x, y }: { x: number; y: number }) => (
    <g transform={`translate(${x} ${y})`}>
        <circle cx="-21" cy="-21" r="10" fill="#e87a12" /><circle cx="21" cy="-21" r="10" fill="#e87a12" />
        <circle cx="-21" cy="-21" r="5" fill="#ffd9a0" /><circle cx="21" cy="-21" r="5" fill="#ffd9a0" />
        <path d="M0-30c22 0 33 13 33 29 0 20-16 33-33 33S-33 19-33-1c0-16 11-29 33-29z" fill="#f7941d" />
        <path d="M0 6c12 0 19 6 19 13S11 32 0 32-19 26-19 19 -12 6 0 6z" fill="#fff3dc" />
        <path d="M-4-30h8l-2 13h-4zM-15-28l6 1 2 11zM15-28l-6 1-2 11zM-33-3l14 3-13 5zM33-3L19 0l13 5zM-30 12l11 0-8 6zM30 12l-11 0 8 6z" fill="#1b1310" />
        <path d="M-20-8c6-4 12-1 13 4-6 3-11 1-13-4zM20-8c-6-4-12-1-13 4 6 3 11 1 13-4z" fill="#ffe25a" />
        <circle cx="-12" cy="-6" r="2.300" /><circle cx="12" cy="-6" r="2.300" />
        <path d="M-6 9H6L0 16z" fill="#c4405a" />
        <path d="M0 16v5M-9 21c3 4 7 4 9 0 2 4 6 4 9 0" fill="none" stroke="#1b1310" strokeWidth="1.800" strokeLinecap="round" />
    </g>
)

const POCKETS = Array.from({ length: 24 }, (_, i) => {
    const at = (deg: number) => `${(46 * Math.sin((deg * Math.PI) / 180)).toFixed(2)} ${(-46 * Math.cos((deg * Math.PI) / 180)).toFixed(2)}`
    return <path key={i} d={`M0 0L${at(i * 15)}A46 46 0 0 1 ${at(i * 15 + 15)}z`} fill={i === 0 ? '#0a8f3c' : i % 2 ? '#c1121f' : '#16181d'} stroke="#e8c96a" strokeWidth="0.700" />
})
const Wheel = (
    <g transform="translate(120 72)">
        <circle r="54" fill="#6b3a12" stroke={GOLD} strokeWidth="3" />
        {POCKETS}
        <circle r="28" fill="#8a4a17" stroke={GOLD} strokeWidth="2" />
        <path d="M0-24V24M-24 0H24M-17-17L17 17M17-17L-17 17" stroke="#c98a35" strokeWidth="2" />
        <circle r="8" fill={GOLD} /><circle r="3.500" fill="#8a4a17" />
        <circle cx="24" cy="-30" r="4" fill="#fff" />
    </g>
)

const Pot = (
    <>
        {[['3', 80, 42], ['7', 120, 28], ['9', 160, 42]].map(([n, x, y]) => (
            <g key={n} transform={`translate(${x} ${y})`}>
                <circle r="14" fill={GOLD} stroke="#8a4e00" strokeWidth="2" />
                <text y="6" fontSize="18" fontWeight="700" fontFamily="Arial, Helvetica, sans-serif" fill="#7a1010" textAnchor="middle">{n}</text>
            </g>
        ))}
        <g transform="translate(120 82)">
            <path d="M-31-4c-9 26 9 40 31 40S40 22 31-4C27-15 19-16 17-24h-34c-2 8-10 9-14 20z" fill="#b5501c" />
            <path d="M-34 4c20 9 48 9 68 0M-34 16c20 9 48 9 68 0" fill="none" stroke={GOLD} strokeWidth="2" strokeDasharray="5 4" />
            <ellipse cy="-25" rx="21" ry="6" fill="#d9722f" /><ellipse cy="-25" rx="15" ry="3.500" fill="#4d1c07" />
        </g>
    </>
)

const Film = (
    <g transform="translate(120 76)">
        <rect x="-46" y="-14" width="92" height="50" rx="4" fill="#1d1f27" stroke={GOLD} strokeWidth="2" />
        {[-26, -44].map((y) => (
            <g key={y} transform={y === -44 ? 'rotate(-11 -46 -20)' : undefined}>
                <rect x="-46" y={y} width="92" height="13" fill="#fff" />
                <path d={`M-46 ${y + 13}l10-13h14l-10 13zM-18 ${y + 13}l10-13H6l-10 13zM10 ${y + 13}l10-13h14l-10 13z`} fill="#16181d" />
            </g>
        ))}
        <path d="M0-9l6 12 13 2-10 9 3 13-12-6-12 6 3-13-10-9 13-2z" fill={GOLD} />
    </g>
)

const ONE_DAY = <Badge x={172} y={36} text="1 DAY" fill="#0b6e4f" />
const FACES = (
    <>
        <Dragon x={80} y={74} />
        <Tiger x={160} y={74} />
        <text x="120" y="82" fontSize="22" fontWeight="700" fontStyle="italic" fontFamily="Arial, Helvetica, sans-serif" fill="#fff" stroke="#000" strokeWidth="4" paintOrder="stroke" textAnchor="middle">VS</text>
    </>
)

interface Scene {
    // The background's colour
    hue: number
    art: ReactNode
}

// First match on the table's name wins, so the special ones come first
const SCENES: (Scene & { match: RegExp })[] = [
    { match: /muflis/i, hue: 18, art: <><Fan cards={[['2', 'c'], ['3', 'd'], ['5', 's']]} /><Arrow x={186} y={52} down fill="#e0322f" /></> },
    { match: /teen ?patti.*(1|one) ?day/i, hue: 190, art: <><Fan cards={[['K', 's'], ['K', 'h'], ['K', 'c']]} />{ONE_DAY}</> },
    { match: /teen ?patti.*test/i, hue: 12, art: <><Fan cards={[['Q', 'd'], ['Q', 's'], ['Q', 'h']]} /><Badge x={172} y={36} text="TEST" /></> },
    { match: /teen ?patti|\btp\b|3 ?patti/i, hue: 268, art: <><Fan cards={[['A', 's'], ['A', 'h'], ['A', 'c']]} /><Badge x={172} y={36} text="T20" /></> },
    { match: /dragon ?tiger.*(1|one) ?day|(1|one) ?day.*dragon ?tiger/i, hue: 155, art: <>{FACES}{ONE_DAY}</> },
    { match: /dragon|tiger/i, hue: 292, art: FACES },
    {
        match: /amar akbar/i,
        hue: 24,
        art: (
            <>
                <Card x={76} y={72} r={-8} k={1.1} rank="A" suit="h" />
                <Card x={120} y={68} k={1.2} rank="8" suit="s" />
                <Card x={164} y={72} r={8} k={1.1} rank="K" suit="d" />
                <Star x={98} y={28} /><Star x={142} y={28} /><Star x={120} y={18} k={0.8} />
            </>
        ),
    },
    { match: /roulette/i, hue: 212, art: Wheel },
    {
        match: /queen/i,
        hue: 330,
        art: (
            <>
                {(['s', 'h', 'c', 'd'] as const).map((suit, i) => <Card key={suit} x={63 + i * 38} y={[82, 62, 74, 56][i]} k={0.95} rank="Q" suit={suit} />)}
                <path d="M106 26l7 7 7-13 7 13 7-7-3 17h-22z" fill={GOLD} />
            </>
        ),
    },
    {
        match: /war\b/i,
        hue: 232,
        art: (
            <>
                <Card x={82} y={74} r={-12} k={1.2} rank="A" suit="s" />
                <Card x={158} y={74} r={12} k={1.2} rank="K" suit="h" />
                <path d="M127 22L108 72h13l-9 42 27-54h-14l12-38z" fill={GOLD} stroke="#7a3d00" strokeWidth="1.500" strokeLinejoin="round" />
            </>
        ),
    },
    { match: /matka/i, hue: 35, art: Pot },
    {
        match: /\btrio\b/i,
        hue: 312,
        art: (
            <>
                <Fan cards={[['7', 's'], ['7', 'h'], ['7', 'd']]} />
                <Star x={52} y={40} k={1.2} /><Star x={188} y={40} k={1.2} />
            </>
        ),
    },
    { match: /bollywood/i, hue: 145, art: <>{Film}<Star x={56} y={44} /><Star x={186} y={56} k={1.3} /></> },
    {
        match: /andar/i,
        hue: 338,
        art: (
            <>
                <Card x={70} y={78} r={-6} rank="4" suit="c" /><Card x={78} y={74} r={4} rank="9" suit="h" />
                <Card x={162} y={74} r={-4} rank="6" suit="s" /><Card x={170} y={78} r={6} rank="J" suit="d" />
                <Card x={120} y={64} k={1.2} rank="J" suit="h" />
            </>
        ),
    },
    {
        match: /baccarat|punto/i,
        hue: 238,
        art: (
            <>
                <Card x={74} y={70} r={-7} rank="4" suit="h" /><Card x={96} y={70} r={5} rank="5" suit="s" />
                <Card x={146} y={70} r={-5} rank="K" suit="c" /><Card x={168} y={70} r={7} rank="7" suit="d" />
                <Chip x={104} y={106} colour="#1466c4" /><Chip x={136} y={106} colour="#c1121f" /><Chip x={120} y={101} colour="#0a8f3c" />
            </>
        ),
    },
    {
        match: /32 ?card/i,
        hue: 205,
        art: ([['8', 's'], ['9', 'h'], ['10', 'c'], ['J', 'd']] as const).map(([rank, suit], i) => (
            <g key={rank}>
                <Card x={60 + i * 40} y={62} k={0.9} />
                <Card x={64 + i * 40} y={76} k={0.9} rank={rank} suit={suit} />
            </g>
        )),
    },
    {
        match: /lucky ?7|7 ?up|7 ?down/i,
        hue: 186,
        art: (
            <>
                <text x="120" y="112" fontSize="104" fontWeight="700" fontStyle="italic" fontFamily="Georgia, serif" fill="#e0162b" stroke={GOLD} strokeWidth="5" paintOrder="stroke" textAnchor="middle">7</text>
                <Star x={66} y={48} k={1.5} /><Star x={178} y={40} k={1.8} /><Star x={72} y={96} /><Star x={176} y={92} k={1.1} />
            </>
        ),
    },
    {
        match: /black ?jack/i,
        hue: 216,
        art: (
            <>
                <Card x={98} y={70} r={-10} k={1.3} rank="A" suit="s" />
                <Card x={140} y={70} r={10} k={1.3} rank="J" suit="c" />
                <Badge x={182} y={38} text="21" />
                <Chip x={62} y={98} colour="#16181d" r={16} />
            </>
        ),
    },
    {
        match: /poker|hold ?'?em/i,
        hue: 180,
        art: (
            <>
                {(['10', 'J', 'Q', 'K', 'A'] as const).map((rank, i) => (
                    <Card key={rank} x={64 + i * 28} y={[80, 70, 66, 70, 80][i]} r={(i - 2) * 9} rank={rank} suit="h" />
                ))}
                <Chip x={106} y={110} colour="#0a8f3c" /><Chip x={134} y={110} colour="#1466c4" />
            </>
        ),
    },
    {
        match: /hi[- ]?low?\b/i,
        hue: 150,
        art: (
            <>
                <Card x={120} y={68} k={1.3} rank="7" suit="d" />
                <Arrow x={62} y={68} fill="#1fae54" /><Arrow x={178} y={68} down fill="#e0322f" />
            </>
        ),
    },
    {
        match: /sic ?bo|dice|craps/i,
        hue: 8,
        art: [[88, 78, -14], [150, 82, 12], [120, 50, 4]].map(([x, y, r], i) => (
            <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
                <rect x="-21" y="-21" width="42" height="42" rx="8" fill="#fffdf6" stroke="#e0bf66" />
                {[[-10, -10], [10, 10], ...(i ? [[10, -10], [-10, 10]] : []), ...(i === 1 ? [[0, 0]] : [])].map(([dx, dy]) => (
                    <circle key={`${dx}${dy}`} cx={dx} cy={dy} r="4" fill="#c1121f" />
                ))}
            </g>
        )),
    },
]

const PLAIN: ReactNode = (
    <>
        <Card x={98} y={68} r={-12} k={1.2} rank="A" suit="s" />
        <Card x={142} y={68} r={12} k={1.2} rank="K" suit="h" />
        <Chip x={84} y={104} colour="#c1121f" /><Chip x={120} y={108} colour="#0a8f3c" /><Chip x={156} y={104} colour="#1466c4" />
    </>
)

const HUES = [262, 210, 330, 190, 285, 14, 230, 150]
// A steady colour per name
const hueOf = (name: string) => HUES[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % HUES.length]

export default function GameArt({ name, category = '' }: { name: string; category?: string }) {
    const scene =
        SCENES.find((s) => s.match.test(name)) ??
        (category && category !== 'other' ? SCENES.find((s) => s.match.test(category.replace(/_/g, ' '))) : undefined) ??
        { hue: hueOf(name), art: PLAIN }
    return (
        <span className="game-art" style={{ '--hue': scene.hue } as React.CSSProperties}>
            <svg viewBox="0 0 240 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <path d="M120 72L-40-60H30zM120 72L90-80h60zM120 72L210-60h80zM120 72L300 40v70zM120 72L-60 40v70zM120 72L20 240h70zM120 72L150 240h80z" fill="#fff" opacity="0.070" />
                {scene.art}
            </svg>
            <b>{name}</b>
        </span>
    )
}
