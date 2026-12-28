import type { ReactNode } from 'react'
import { Card, Chip, Star } from './GameArt'

// Our own drawings for the home page's fixed tiles (see lib/tiles). Every
// picture is stretched to its tile, as the tiles have one shape per screen.

/* ---------------- PIECES ---------------- */
interface At {
    x: number
    y: number
    k?: number
    r?: number
}
const at = ({ x, y, k = 1, r = 0 }: At) => `translate(${x} ${y}) rotate(${r}) scale(${k})`

const Coin = (p: At) => (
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
const Die = ({ top = 5, left = 3, right = 6, ...p }: At & { top?: number; left?: number; right?: number }) => {
    const face = (n: number) => PIPS[n].map(([x, y]) => <circle key={`${x}${y}`} cx={x * 10} cy={y * 10} r="2.300" fill="#5b2c00" />)
    return (
        <g transform={at(p)}>
            <g transform="matrix(.87 .5 -.87 .5 0 -10)"><rect x="-10" y="-10" width="20" height="20" rx="2" fill="#ffe287" />{face(top)}</g>
            <g transform="matrix(.87 .5 0 1 -8.700 5)"><rect x="-10" y="-10" width="20" height="20" rx="2" fill="#eda81f" />{face(left)}</g>
            <g transform="matrix(.87 -.5 0 1 8.700 5)"><rect x="-10" y="-10" width="20" height="20" rx="2" fill="#c97c0c" />{face(right)}</g>
        </g>
    )
}

const Ball = ({ n, colour, ...p }: At & { n: string; colour: string }) => (
    <g transform={at(p)}>
        <circle r="24" fill={colour} />
        <circle r="24" fill="url(#art-ball)" />
        <circle cx="1" cy="1" r="12" fill="#fff" />
        <text className="art-text" y="7" fontSize="16" fill="#16181d" textAnchor="middle">{n}</text>
        <ellipse cx="-9" cy="-14" rx="6" ry="3.500" transform="rotate(-35 -9 -14)" fill="#fff" opacity="0.700" />
    </g>
)

const Football = (p: At) => (
    <g transform={at(p)}>
        <circle r="20" fill="#f4f4f4" />
        <path d="M0-8l7.600 5.500L4.700 6.500h-9.400L-7.600-2.500zM0-20l6 3-6 5-6-5zM19-6l0 8-6-3 1-7zM-19-6l0 8 6-3-1-7zM11 16l-6 3 0-7 6-3zM-11 16l6 3 0-7-6-3z" fill="#1c1d22" />
        <circle r="20" fill="url(#art-ball)" />
    </g>
)

const Gem = (p: At) => (
    <g transform={at(p)}>
        <path d="M-14-12h28L24 0 0 26-24 0z" fill="#36c9ee" />
        <path d="M-14-12L-8 0 0-12zM14-12L8 0 0-12z" fill="#c9f6ff" />
        <path d="M-8 0H8L0 26z" fill="#8ce9fb" />
        <path d="M-24 0h16L0 26z" fill="#1fa5d3" /><path d="M24 0H8L0 26z" fill="#1791c4" />
    </g>
)

const Bomb = (p: At) => (
    <g transform={at(p)}>
        <circle r="10" fill="#22252c" /><circle cx="-3.500" cy="-3.500" r="2.500" fill="#8b93a3" />
        <path d="M6-8l5-6" stroke="#d9a441" strokeWidth="2.500" /><Star x={12} y={-15} k={0.8} fill="#ff9d2e" />
    </g>
)

const Crown = (p: At) => (
    <g transform={at(p)}>
        <path d="M-40 26l-6-52 22 26L0-38l24 38 22-26-6 52z" fill="url(#art-gold)" stroke="#8a4e00" strokeWidth="2" strokeLinejoin="round" />
        <path d="M-40 18h80v12h-80z" fill="#d98a12" />
        {[[-46, -28], [0, -40], [46, -28]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.500" fill="#ffe99a" />)}
        <circle cy="24" r="4" fill="#d4192c" /><circle cx="-24" cy="24" r="3" fill="#36c9ee" /><circle cx="24" cy="24" r="3" fill="#36c9ee" />
    </g>
)

const Plane = ({ body, wing, ...p }: At & { body: string; wing: string }) => (
    <g transform={at(p)}>
        <path d="M-6 4L22 34h12L18 2zM-2-6l22-22h9L16-4z" fill={wing} />
        <path d="M-58-4c14-9 60-13 104-8 10 1 16 6 16 9s-8 9-20 10c-40 4-86-1-100-11z" fill={body} />
        <path d="M-54-5l-12-22h11l20 20zM-52 1l-13 10h9l18-9z" fill={wing} />
        {[-18, -4, 10, 24].map((x) => <circle key={x} cx={x} cy="-4" r="2.500" fill="#fff" opacity="0.850" />)}
        <path d="M46-10c7 1 12 3 14 6l-14 1z" fill="#dff4ff" />
    </g>
)

const Prop = (p: At) => (
    <g transform={at(p)}>
        <path d="M-60 6l52-13 34-3 6 10-6 10-34 4z" fill="#e9b52b" />
        <path d="M-30-8L10-46h14L8-8zM-22 9l22 34h15L10 9z" fill="#1c7a3a" />
        <path d="M-58 4l-8-22h9l14 18z" fill="#1c7a3a" />
        <circle cx="30" r="9" fill="#23262d" /><path d="M31-26c5 8 5 18 0 26-5-8-5-18 0-26zM31 26c5-8 5-18 0-26-5 8-5 18 0 26z" fill="#c9ced6" />
        <path d="M-6-10c4-8 14-8 18 0z" fill="#bfeaff" />
    </g>
)

const Wheel = (p: At) => (
    <g transform={at(p)}>
        <circle r="40" fill="#5f3410" stroke="#ffcf4a" strokeWidth="3" />
        {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d="M0 0L-6.800-34H6.800z" transform={`rotate(${i * 22.500})`} fill={i === 0 ? '#0a8f3c' : i % 2 ? '#c1121f' : '#16181d'} />
        ))}
        <circle r="19" fill="#8a4a17" stroke="#ffcf4a" strokeWidth="2" /><circle r="6" fill="#ffcf4a" />
    </g>
)

const Slot = (p: At) => (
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
const Rooster = ({ body = '#d2601a', ...p }: At & { body?: string }) => (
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

const Eagle = (p: At) => (
    <g transform={at(p)}>
        <path d="M-4 0C-20-36-52-44-84-40c10 6 14 10 16 16l-14 2 12 9-10 4 16 7c14 8 36 12 58 10z" fill="#5a3010" />
        <path d="M4 0c16-36 48-44 80-40-10 6-14 10-16 16l14 2-12 9 10 4-16 7c-14 8-36 12-58 10z" fill="#6d3c14" />
        <path d="M-12 0h24l4 26-8 18H-8l-8-18z" fill="#4a260b" />
        <path d="M-10 6c-4-20 2-30 12-30s14 8 13 16L8 6z" fill="#fffaf0" />
        <path d="M13-18c10 0 13 6 9 13-3-5-7-6-11-5z" fill="#ffb81f" /><circle cx="6" cy="-15" r="2" fill="#16181d" />
        <path d="M-10 42l-6 10M-2 44v10M8 42l6 10" stroke="#ffb81f" strokeWidth="3" strokeLinecap="round" />
    </g>
)

const Fish = ({ colour, ...p }: At & { colour: string }) => (
    <g transform={at(p)}>
        <path d="M-26 0c10-16 34-16 46 0-12 16-36 16-46 0z" fill={colour} />
        <path d="M-24 0l-16-12 3 12-3 12zM-6-11l10-8 6 10zM-2 11l8 7 4-9z" fill={colour} opacity="0.800" />
        <path d="M8-7c-3 5-3 9 0 14" fill="none" stroke="#fff" strokeWidth="1.500" opacity="0.700" />
        <circle cx="13" cy="-2" r="2" fill="#16181d" /><path d="M-18 2c10 7 22 8 32 2" fill="none" stroke="#fff" strokeWidth="2" opacity="0.350" />
    </g>
)

const Firework = ({ colour, ...p }: At & { colour: string }) => (
    <g transform={at(p)} stroke={colour} strokeWidth="2" strokeLinecap="round">
        {Array.from({ length: 14 }, (_, i) => <path key={i} d="M0-7V-22M0-27v-1" transform={`rotate(${(i * 360) / 14})`} />)}
        <circle r="3" fill="#fff" stroke="none" />
    </g>
)

const Bolt = ({ fill = '#fff6b0', ...p }: At & { fill?: string }) => (
    <path transform={at(p)} d="M6-46L-14 4h12l-10 42L16-10H3l12-36z" fill={fill} stroke="#ffb81f" strokeWidth="1.500" strokeLinejoin="round" />
)

const Heart = (p: At) => (
    <path transform={at(p)} d="M0 20C-34-4-20-26-8-22c5 1 8 6 8 9 0-3 3-8 8-9 12-4 26 18-8 42z" fill="#e01f48" stroke="#ffb3c4" strokeWidth="1.500" />
)

const Palm = (p: At) => (
    <g transform={at(p)}>
        <path d="M-3 50C-2 24 0 8 6-8l5 2C5 10 4 28 5 50z" fill="#8a5a2a" />
        {[-100, -62, -20, 24, 66, 104].map((r) => <path key={r} d="M0 0c10-14 26-16 38-6C26-6 14-4 0 0z" transform={`translate(8 -8) rotate(${r - 20})`} fill={r % 4 ? '#1f8f45' : '#2bb35a'} />)}
        <circle cx="6" cy="-4" r="3.500" fill="#6a3f16" /><circle cx="12" cy="-3" r="3.500" fill="#7a4a1c" />
    </g>
)

const Note = (p: At) => (
    <g transform={at(p)}>
        <rect x="-18" y="-9" width="36" height="18" rx="1.500" fill="#bfe0b0" stroke="#2f7a3c" /><circle r="6" fill="#2f7a3c" />
        <text className="art-text" y="4" fontSize="10" fill="#e8f7e0" textAnchor="middle">$</text>
    </g>
)

const Hand = ({ cards, ...p }: At & { cards: [string, 's' | 'h' | 'd' | 'c'][] }) => (
    <g transform={at(p)}>
        {cards.map(([rank, suit], i) => {
            const turn = (i - (cards.length - 1) / 2) * 15
            return <g key={i} transform={`rotate(${turn} 0 60)`}><Card x={0} y={0} rank={rank} suit={suit} /></g>
        })}
    </g>
)

// Gold block letters, one line per entry
function Title({ lines, x, y, size, gap = 1.02, anchor = 'start', fill = 'url(#art-gold)', edge = '#3a1c00', r = 0 }: {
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

/* ---------------- OUR PROVIDERS, 286×171 ---------------- */
const A: ['A', 's'] = ['A', 's']
const PROVIDERS: Record<string, { title: string[]; logo?: boolean; art: ReactNode }> = {
    'mac88-virtual': { title: ['VIRTUAL', 'GAME'], logo: true, art: <><Coin x={158} y={37} k={0.7} /><Coin x={256} y={49} k={1.35} /><Card x={140} y={90} r={-12} rank="A" suit="s" /><Slot x={206} y={82} k={1.15} /><Chip x={176} y={140} colour="#c1121f" r={17} /><Chip x={204} y={146} colour="#1466c4" r={17} /><Chip x={232} y={140} colour="#0a8f3c" r={17} /></> },
    mac88: { title: ['CASINO'], logo: true, art: <><Wheel x={122} y={150} k={1.05} /><Hand x={206} y={72} k={1.2} cards={[['K', 'h'], A, ['Q', 'd']]} /><Chip x={136} y={72} colour="#5a3fd0" r={14} /><Chip x={254} y={50} colour="#d8432f" r={18} /><Chip x={226} y={144} colour="#c1121f" r={16} /><Chip x={250} y={136} colour="#0a8f3c" r={16} /></> },
    'mac-excite': { title: ['MAC', 'EXCITE'], art: <><Hand x={170} y={86} k={1.45} cards={[['A', 'h'], ['Q', 's'], ['K', 'c'], ['J', 's']]} /><Coin x={236} y={48} k={0.45} /><Coin x={252} y={100} k={1.05} /><Die x={222} y={138} k={1.1} /></> },
    creed: { title: ['CREED', 'ROOMZ'], art: <><Card x={134} y={42} r={-24} rank="J" suit="c" /><Card x={252} y={42} r={28} rank="Q" suit="s" /><Card x={124} y={122} r={-62} k={1.05} rank="A" suit="d" /><Wheel x={194} y={92} k={1.15} /><Coin x={258} y={112} k={1.1} /><Chip x={196} y={12} colour="#d8432f" r={15} /></> },
    ezugi: { title: ['EZUGI'], art: <><Wheel x={150} y={148} k={1.15} /><Hand x={224} y={66} k={1.05} cards={[['A', 'h'], ['K', 'h'], ['Q', 'h']]} /><Chip x={138} y={70} colour="#16181d" r={16} /><Chip x={206} y={146} colour="#c1121f" r={15} /><Chip x={234} y={140} colour="#d8432f" r={15} /><Coin x={262} y={112} k={0.7} /></> },
    smartsoft: { title: ['SMART SOFT', 'GAMING'], art: <><Die x={180} y={33} k={1.05} /><Coin x={253} y={23} k={0.55} /><Prop x={196} y={82} k={1.25} r={12} /><Coin x={126} y={90} k={0.55} /><Coin x={200} y={147} k={0.9} /></> },
    turbo: { title: ['TURBO', 'GAMES'], art: <><Ball x={134} y={46} k={1.25} n="07" colour="#1c5a30" /><Ball x={246} y={27} k={0.75} n="01" colour="#8c1420" /><Ball x={122} y={134} k={1.6} n="10" colour="#7a27c4" /><Slot x={212} y={92} k={1.2} /><Chip x={246} y={140} colour="#c1121f" r={15} /></> },
    spribe: { title: ['SPRIBE'], art: <><Card x={126} y={72} r={-22} rank="A" suit="c" /><Card x={132} y={50} r={-10} rank="A" suit="s" /><Plane x={204} y={96} k={0.95} r={-14} body="#e0203a" wing="#8f1022" /><Chip x={234} y={30} colour="#d8432f" r={13} /><Coin x={258} y={64} k={1.2} /></> },
    insta: { title: ['INSTA', 'LIVE'], art: <><Die x={116} y={52} k={1.6} /><Ball x={246} y={67} k={0.8} n="10" colour="#0d3b3a" /><Ball x={198} y={84} k={1.95} n="2" colour="#3f9a2a" /><Die x={254} y={120} k={1.05} /><Ball x={166} y={166} k={2.6} n="8" colour="#a97a1c" /></> },
    evolution: { title: ['EVOLUTION'], art: <><Football x={244} y={37} k={1.25} /><Hand x={166} y={84} k={1.1} cards={[['A', 'd'], ['K', 's'], ['Q', 'h']]} /><Ball x={262} y={92} k={0.85} n="10" colour="#0d3b3a" /><Die x={132} y={92} k={0.6} /><Wheel x={214} y={134} k={0.8} /><Chip x={152} y={142} colour="#d8432f" r={14} /></> },
    jili: { title: ['JILI'], art: <><Gem x={158} y={32} k={0.6} r={18} /><Coin x={235} y={31} k={0.75} /><Crown x={200} y={88} k={0.95} /><Card x={132} y={103} r={12} k={0.65} rank="A" suit="s" /><Die x={266} y={92} k={0.9} /><Ball x={200} y={148} k={0.65} n="8" colour="#5a2a18" /></> },
    'mac-sexy': { title: ['MAC', 'SEXY'], art: <><Card x={104} y={28} r={24} k={0.85} rank="A" suit="d" /><Card x={256} y={42} r={18} k={0.7} rank="K" suit="c" /><Heart x={196} y={84} k={1.7} /><Hand x={146} y={84} k={0.8} cards={[['J', 'c'], ['Q', 'c'], ['K', 'c'], ['A', 'c']]} /><Chip x={222} y={146} colour="#c1121f" r={15} /><Chip x={248} y={140} colour="#d8432f" r={15} /><Card x={124} y={122} r={-60} k={0.5} rank="8" suit="h" /></> },
    gamzix: { title: ['GAMZIX'], art: <><Coin x={253} y={40} k={1.35} /><Slot x={204} y={86} k={1.35} /><Card x={148} y={66} r={-16} k={0.7} /><Card x={162} y={60} r={2} k={0.7} /><Die x={108} y={104} k={1.2} /><Chip x={232} y={144} colour="#5a3fd0" r={15} /></> },
    midas: { title: ['KING', 'MIDAS'], art: <><Ball x={142} y={48} k={1.25} n="07" colour="#1c5a30" /><Coin x={187} y={23} k={0.55} /><Ball x={240} y={46} k={0.75} n="01" colour="#8c1420" /><Ball x={200} y={80} k={1.7} n="10" colour="#16181d" /><Die x={168} y={132} k={1.45} /><Coin x={239} y={134} k={1.05} /></> },
    sexy: { title: ['SEXY'], art: <><Hand x={194} y={72} k={1.75} cards={[['A', 'h'], ['A', 'c'], ['A', 'd']]} /><Heart x={194} y={120} k={1.15} /><Coin x={134} y={33} k={0.5} /><Coin x={102} y={126} k={0.75} /><Coin x={252} y={138} k={1} /></> },
    '101bet': { title: ['101 BET', 'GAMES'], art: <><Coin x={112} y={102} k={1.2} /><Coin x={154} y={80} k={0.45} /><Coin x={276} y={92} k={1} /><Hand x={204} y={102} k={1.2} cards={[['10', 's'], ['J', 'h'], ['Q', 's'], ['K', 'h'], ['A', 's']]} /><Coin x={236} y={80} k={0.45} /></> },
    popok: { title: ['POPOK'], art: <><Slot x={112} y={76} k={1.05} r={-8} /><Coin x={161} y={39} k={0.6} /><Card x={262} y={56} r={20} k={1.2} /><Card x={244} y={60} r={8} k={1.2} /><Coin x={114} y={138} k={1.3} /><Die x={196} y={112} k={1.7} /></> },
    bikini: { title: ['BIKINI', 'GAMES'], art: <><circle cx="206" cy="82" r="34" fill="#ffcf4a" /><Palm x={196} y={76} k={1.35} /><Coin x={126} y={53} k={0.95} /><Coin x={257} y={78} k={0.75} /><path d="M112 146c40-20 120-20 162 0v25H112z" fill="#e2b56b" /><path d="M224 150l14-34 34 12z" fill="#e01f48" /><path d="M246 123l-7 24" stroke="#fff" strokeWidth="2" /></> },
}

const Provider = ({ id }: { id: string }) => {
    const { title, logo, art } = PROVIDERS[id]
    return (
        <svg viewBox="0 0 286 171" preserveAspectRatio="none" aria-hidden="true">
            <rect width="286" height="171" fill="#070301" />
            <rect width="286" height="171" fill="url(#art-glow)" />
            <circle cx="198" cy="84" r="66" fill="none" stroke="#6d3208" strokeWidth="15" />
            <circle cx="198" cy="84" r="108" fill="none" stroke="#9a4a0c" strokeWidth="0.700" /><circle cx="198" cy="84" r="146" fill="none" stroke="#9a4a0c" strokeWidth="0.500" />
            <path d="M214 0l28 9-8-9zM96 128l20 13-6-10zM262 164l-20-12 6 12z" fill="#ff3b1c" opacity="0.750" />
            {art}
            {logo && <text className="art-text" x="22" y="37" fontSize="15" fill="#ffcf4a">♠{'\uFE0E'} MAC88</text>}
            <Title lines={title} x={21} y={logo ? 69 : 41} size={23} gap={1.06} edge="none" />
        </svg>
    )
}

/* ---------------- NEW LAUNCH, 286×160 ---------------- */
const NIGHT = 'url(#art-night)'
const TEMPLE = 'M0 160v-34h14V92l10-12 10 12v18h16V70l14-20 14 20v40h18v-14l9-10 9 10v14h30v14h34v-8h18v8h36v-12l10-8 10 8v12h30v36z'
const LAUNCH: Record<string, { bg: string; art: ReactNode }> = {
    jili: { bg: NIGHT, art: <><circle cx="200" cy="88" r="74" fill="#c56a12" opacity="0.350" /><path d="M96 130c70 30 140 4 176-62" fill="none" stroke="#ffd06a" strokeWidth="3" opacity="0.700" /><Die x={146} y={54} k={1.15} /><Chip x={250} y={50} colour="#4c9a16" r={20} /><Hand x={204} y={96} k={1.35} cards={[['J', 'h'], ['Q', 'h'], ['K', 'h'], ['A', 'h']]} /><Title lines={['JILI']} x={38} y={104} size={56} /></> },
    dhamaka: { bg: NIGHT, art: <><Firework x={62} y={40} k={0.8} colour="#ffd06a" /><Firework x={206} y={38} k={1.35} colour="#ffe9b0" /><Firework x={160} y={82} k={0.8} colour="#ff9d2e" /><Firework x={252} y={84} k={0.9} colour="#ffc62b" /><path d={TEMPLE} fill="#3a1204" /><path d="M0 146h286v14H0z" fill="#1c0802" /><Title lines={['250X']} x={150} y={122} size={40} /><Title lines={['DHAMAKA']} x={16} y={94} size={35} /></> },
    jhandi: { bg: 'url(#art-blue)', art: <><path d="M60 160l20-24h96l20 24z" fill="#16338f" /><path d="M92 128L50 60l110-6-34 74z" fill="#7db4ff" opacity="0.250" /><Die x={40} y={42} k={1.05} top={1} /><Die x={44} y={86} k={0.95} /><Die x={150} y={36} k={0.85} /><Die x={144} y={76} k={0.8} /><Chip x={84} y={50} colour="#22252c" r={24} /><Chip x={118} y={48} colour="#4c9a16" r={18} /><Chip x={104} y={98} colour="#c1121f" r={32} /><text className="art-text" x="104" y="105" fontSize="19" fill="#fff" textAnchor="middle">10X</text><Title lines={['JHANDI', 'MUNDA']} x={164} y={84} size={27} gap={0.95} fill="#fff" edge="#1d55c8" r={-10} /></> },
    rooster: { bg: NIGHT, art: <><path d="M0 54h286M0 70h286M0 86h286" stroke="#ff8a1f" strokeWidth="1.500" opacity="0.450" /><Rooster x={78} y={58} k={1.35} /><g transform="matrix(-1 0 0 1 208 58)"><Rooster x={0} y={0} k={1.35} body="#a83414" /></g><Bolt x={143} y={42} k={1.05} /><Title lines={['ROOSTER', 'KNOCKOUT']} x={143} y={114} size={33} anchor="middle" /></> },
    heist: { bg: NIGHT, art: <><rect x="126" y="26" width="96" height="104" rx="6" fill="#8c8f96" stroke="#d5d8de" strokeWidth="3" /><rect x="138" y="38" width="72" height="80" fill="#2a1a0a" /><path d="M222 22l40-12v136l-40-14z" fill="#d79a2b" stroke="#8a4e00" strokeWidth="2" /><circle cx="243" cy="78" r="14" fill="none" stroke="#7a4300" strokeWidth="4" /><Note x={204} y={30} r={-38} /><Note x={168} y={58} r={16} /><Note x={196} y={78} r={-22} /><Note x={158} y={92} r={8} /><Note x={212} y={108} r={28} />{[96, 124, 150, 178, 204, 232].map((x, i) => <Coin key={x} x={x} y={i % 2 ? 142 : 136} k={0.65} />)}<g transform="translate(162 124) rotate(-14)"><rect x="-29" y="-16" width="58" height="32" rx="6" fill="#16181d" stroke="#e9b52b" strokeWidth="2" /><text className="art-text" y="8" fontSize="21" fill="#ffc62b" textAnchor="middle">2000X</text></g><Title lines={['MONEY', 'HEIST']} x={15} y={68} size={36} gap={0.98} /><Title lines={['EXPANDED BETS']} x={16} y={119} size={13} /></> },
    '7up': { bg: NIGHT, art: <><ellipse cx="143" cy="138" rx="136" ry="22" fill="#6a2e08" /><ellipse cx="143" cy="134" rx="112" ry="15" fill="#a8551a" /><Card x={52} y={104} r={-24} rank="A" suit="s" /><Card x={234} y={104} r={24} rank="A" suit="d" /><Die x={104} y={104} k={1.7} /><Die x={182} y={104} k={1.7} /><Die x={143} y={90} k={1.55} top={1} /><Chip x={84} y={70} colour="#c98a35" r={11} /><Chip x={204} y={68} colour="#c98a35" r={11} /><Title lines={['7UP & 7DOWN']} x={143} y={45} size={35} anchor="middle" /></> },
    twist: { bg: 'url(#art-violet)', art: <>{[30, 46, 62, 80, 100].map((r) => <ellipse key={r} cx="84" cy="82" rx={r * 1.25} ry={r} transform="rotate(-24 84 82)" fill="none" stroke="#b46bff" strokeWidth="1.500" opacity="0.450" />)}<circle cx="38" cy="70" r="24" fill="#12182c" /><path d="M38 56c14 4 14 24 0 28-10 1-16-8-12-16 3 5 8 6 10 3 1-4-3-8 2-15z" fill="#3aa0f0" /><circle cx="104" cy="52" r="29" fill="#0f2418" /><path d="M104 32l5 11 11-5-5 11 11 4-11 5 5 11-11-5-5 11-5-11-11 5 5-11-11-5 11-4-5-11 11 5z" fill="#2fa64f" /><circle cx="80" cy="106" r="31" fill="#1d1118" /><path d="M80 84c2 12 18 16 14 32-3 12-25 13-28 0-2-8 4-12 6-18 3 3 4 6 4 9 5-6 6-14 4-23z" fill="#f0703a" /><Title lines={['TWIST X']} x={208} y={88} size={27} anchor="middle" fill="#eef1f7" edge="#4a5170" /></> },
    rummy: { bg: NIGHT, art: <><ellipse cx="120" cy="150" rx="150" ry="34" fill="#1c5a30" /><ellipse cx="120" cy="150" rx="150" ry="34" fill="none" stroke="#a8551a" strokeWidth="7" /><Hand x={72} y={74} k={1.35} cards={[['7', 's'], ['8', 's'], ['9', 's'], ['10', 's']]} /><Card x={158} y={118} r={-10} k={1.15} rank="A" suit="d" /><Card x={190} y={118} r={9} k={1.15} rank="A" suit="h" /><Coin x={178} y={142} k={0.85} /><Title lines={['INSTANT', 'RUMMY']} x={144} y={60} size={35} r={-12} /></> },
    garuda: { bg: NIGHT, art: <><circle cx="196" cy="80" r="64" fill="#ffb81f" opacity="0.160" /><circle cx="196" cy="80" r="64" fill="none" stroke="#ffd06a" strokeWidth="4" opacity="0.750" /><circle cx="196" cy="80" r="50" fill="none" stroke="#ffb81f" strokeWidth="1.500" /><Eagle x={200} y={82} k={0.98} /><Title lines={['1000X']} x={196} y={41} size={28} anchor="middle" /><Title lines={['250X']} x={196} y={146} size={23} anchor="middle" /><Title lines={['GOLDEN', 'GARUDA', '1000']} x={24} y={64} size={31} gap={0.94} /></> },
    skyward: { bg: NIGHT, art: <><path d="M150 54l-16 26h10l-22 40M244 46l-10 20h8l-16 30" fill="none" stroke="#ffe9b0" strokeWidth="2.500" /><path d="M0 146L150 100" stroke="#ff2f3f" strokeWidth="6" opacity="0.800" /><path d="M0 154L156 104" stroke="#ffb0b0" strokeWidth="2" /><Plane x={196} y={90} k={1.05} r={-15} body="#d8202f" wing="#8f1022" /><Title lines={['250X']} x={38} y={132} size={30} r={-12} /><Title lines={['SKYWARD STORM']} x={143} y={44} size={35} anchor="middle" /></> },
    fishing: { bg: 'url(#art-dusk)', art: <><path d="M0 92l50-26 44 22 52-34 58 36 40-20 42 22v68H0z" fill="#33425c" /><path d="M0 112h286v48H0z" fill="#9fc3dc" /><ellipse cx="94" cy="134" rx="62" ry="15" fill="#17324c" /><path d="M66 128c2-16-10-18-8-32M94 126c0-20 6-26 2-44M122 128c0-14 10-16 8-28" fill="none" stroke="#e8f7ff" strokeWidth="4" strokeLinecap="round" /><Fish x={56} y={44} r={-34} k={1.1} colour="#e07a2c" /><Fish x={42} y={88} r={-58} k={0.85} colour="#d9a441" /><Fish x={104} y={34} r={-18} k={0.95} colour="#8fb7c9" /><Fish x={138} y={70} r={36} k={1.05} colour="#d8432f" /><path d="M94 134V62l64-54" fill="none" stroke="#3a2410" strokeWidth="3" /><g transform="translate(40 128) rotate(16)"><rect x="-20" y="-13" width="40" height="26" rx="3" fill="#1f6fa8" stroke="#ffc62b" strokeWidth="2" /><text className="art-text" y="7" fontSize="17" fill="#ffc62b" textAnchor="middle">500X</text></g><Title lines={['ICE', 'FISHING']} x={212} y={72} size={36} anchor="middle" /></> },
    kick: { bg: 'url(#art-field)', art: <><path d="M0 100h286v60H0z" fill="#2f6a1c" /><path d="M0 128h286" stroke="#cfe8b8" strokeWidth="2" /><path d="M106 126V58h160v68" fill="none" stroke="#fff" strokeWidth="4" />{[122, 138, 154, 170, 186, 202, 218, 234, 250].map((x) => <path key={x} d={`M${x} 60v64`} stroke="#fff" strokeWidth="0.800" opacity="0.500" />)}{[72, 86, 100, 114].map((y) => <path key={y} d={`M108 ${y}h156`} stroke="#fff" strokeWidth="0.800" opacity="0.500" />)}<path d="M40 150c40-10 74-28 104-56" fill="none" stroke="#ff7a1f" strokeWidth="9" strokeLinecap="round" opacity="0.550" /><Football x={164} y={88} k={0.95} /><path d="M12 160l18-34 30 6 34 14c6 4 2 10-4 9l-34-7-10 12z" fill="#16181d" /><path d="M84 142l22 6c4 4 0 9-6 8l-22-6z" fill="#e8ecf2" />{[18, 40, 62].map((x) => <circle key={x} cx={x} cy="18" r="6" fill="#fffbe0" opacity="0.900" />)}<Title lines={['GOLDEN KICK']} x={188} y={45} size={30} anchor="middle" /></> },
}

/* ---------------- THE ROW ON TOP, 142×109 ---------------- */
const TOP: Record<string, { bg: string; art: ReactNode }> = {
    creed: { bg: 'url(#art-violet)', art: <><Wheel x={98} y={52} k={1} /><Hand x={110} y={84} k={0.62} cards={[['Q', 'h'], ['K', 's'], ['A', 'h']]} /><Chip x={66} y={94} colour="#c1121f" r={9} /><Chip x={82} y={98} colour="#1466c4" r={9} /><Title lines={['CREED', 'ROOMZ']} x={14} y={32} size={21} /></> },
    lightning: { bg: 'url(#art-violet)', art: <><Bolt x={24} y={42} k={0.8} fill="#fff" /><Bolt x={122} y={40} k={0.8} fill="#fff" /><Hand x={72} y={42} k={0.78} cards={[['10', 's'], ['J', 's'], ['Q', 's'], ['K', 's'], A]} /><Title lines={['LIGHTNING']} x={71} y={95} size={21} anchor="middle" /></> },
    insta: { bg: 'url(#art-blue)', art: <>{[14, 36, 60, 84, 108, 130].map((x, i) => <path key={x} d={`M${x} 0l${(i - 2.500) * 9 - 9} 74h18z`} fill="#8fd0ff" opacity="0.280" />)}<ellipse cx="71" cy="76" rx="62" ry="9" fill="#2f6fe0" opacity="0.700" /><Ball x={50} y={50} k={0.55} n="7" colour="#c1121f" /><Ball x={72} y={40} k={0.62} n="2" colour="#3f9a2a" /><Ball x={95} y={50} k={0.55} n="9" colour="#7a27c4" /><Title lines={['INSTA LIVE']} x={71} y={95} size={21} anchor="middle" /></> },
    sexy: { bg: NIGHT, art: <><Hand x={34} y={44} k={0.62} cards={[['A', 'd'], ['A', 'c']]} /><Hand x={110} y={44} k={0.62} cards={[['A', 'h'], ['A', 's']]} /><Heart x={72} y={40} k={1.1} /><Chip x={22} y={74} colour="#c98a35" r={9} /><Chip x={120} y={74} colour="#c1121f" r={9} /><Title lines={['SEXY']} x={71} y={99} size={27} anchor="middle" /></> },
    aviator: { bg: 'url(#art-blue)', art: <><path d="M-4 104C40 100 70 84 92 52" fill="none" stroke="#ff2f3f" strokeWidth="3.500" /><path d="M-4 109V104C40 100 70 84 92 52V109z" fill="#ff2f3f" opacity="0.300" /><Prop x={92} y={46} k={0.75} r={-24} /><Title lines={['AVIATOR']} x={71} y={98} size={21} anchor="middle" /></> },
    mines: { bg: 'url(#art-violet)', art: <><Gem x={44} y={58} k={1.1} /><Bomb x={16} y={32} k={0.75} /><Bomb x={62} y={24} k={0.6} /><Star x={26} y={82} /><Star x={66} y={48} k={0.7} /><Title lines={['MINES']} x={106} y={62} size={22} anchor="middle" fill="#ffb03a" edge="#6a1050" /></> },
    bikini: { bg: 'url(#art-beach)', art: <><path d="M0 84c40-10 100-10 142 0v25H0z" fill="#f0cf8a" /><path d="M0 74h142v14H0z" fill="#1c9cd0" opacity="0.800" /><circle cx="108" cy="26" r="13" fill="#ffe25a" /><Palm x={106} y={52} k={0.95} /><path d="M72 98l8-22 24 9z" fill="#e01f48" /><path d="M88 80l-6 20" stroke="#fff" strokeWidth="2" /><Title lines={['BIKINI', 'GAMES']} x={9} y={52} size={23} fill="#fff" edge="#14327a" /></> },
    chicken: { bg: 'url(#art-violet)', art: <><Rooster x={36} y={42} k={0.62} /><g transform="translate(110 40)"><path d="M0-16l14 8v16L0 16l-14-8V-8z" fill="#fff" /><path d="M0-16l14 8L0 0l-14-8z" fill="#2fa64f" /><path d="M-14-8L0 0v16l-14-8z" fill="#1466c4" /><path d="M14-8L0 0v16l14-8z" fill="#d3122a" /></g><circle cx="126" cy="20" r="6" fill="#ffc62b" /><circle cx="94" cy="62" r="6" fill="#7a27c4" /><Title lines={['CHICKEN', 'ROAD', 'CROSS']} x={36} y={82} size={10} anchor="middle" /><Title lines={['COLOR', 'PREDICTION']} x={108} y={82} size={10} anchor="middle" /></> },
}

/* ---------------- THE PHONE'S OTHERS PAGE, 345×188 ---------------- */
const POSTER: Record<string, { bg: string; art: ReactNode }> = {
    binary: {
        bg: 'url(#art-steel)',
        art: (
            <>
                {[34, 70, 106, 142, 178, 214, 286, 318].map((x, i) => <path key={x} d={`M${x} 172V${150 - (i % 4) * 13}`} stroke="#2f6f8f" strokeWidth="16" opacity="0.450" />)}
                <path d="M14 150l42-20 34 10 46-34 40 14 40-32 28-6" fill="none" stroke="#6fc7ee" strokeWidth="3" strokeLinejoin="round" opacity="0.900" />
                <path d="M205 172l8-34 8 34zM292 172l10-46 10 46z" fill="#5b9fe0" opacity="0.750" />
                <path d="M250 50l27 34h-15l5 92h-34l5-92h-15z" fill="#d9f3ff" opacity="0.250" transform="translate(-37 -17) scale(1.150)" />
                <path d="M250 54l23 30h-14l4 90h-26l4-90h-14z" fill="#e6f8ff" />
            </>
        ),
    },
    matka: {
        bg: 'url(#art-steel)',
        art: (
            <>
                <circle cx="96" cy="76" r="70" fill="#ffb81f" opacity="0.160" />
                <Hand x={222} y={82} k={1.700} cards={[['J', 'h'], ['Q', 's'], ['K', 'd'], ['A', 's']]} />
                <path d="M34 78c-24 40-10 94 26 98h74c36-4 50-58 26-98z" fill="#7a4d12" /><path d="M34 78c-24 40-10 94 26 98h20C46 150 44 108 60 78z" fill="#a8701f" opacity="0.700" />
                <path d="M30 118c40 22 94 22 134 0" fill="none" stroke="#e7a92e" strokeWidth="5" />
                {[[52, 66], [142, 66], [76, 58], [118, 58], [97, 66], [64, 44], [130, 44], [97, 42], [82, 28], [112, 28], [66, 74], [130, 76], [97, 14]].map(([x, y]) => <Coin key={`${x}-${y}`} x={x} y={y} k={1.050} />)}
                <ellipse cx="97" cy="84" rx="70" ry="11" fill="none" stroke="#c98a2b" strokeWidth="9" />
                <Coin x={196} y={150} k={1.100} /><Coin x={226} y={148} k={0.900} /><Coin x={176} y={144} k={0.800} />
            </>
        ),
    },
}

export type TileKind = 'top' | 'launch' | 'provider' | 'poster'

export default function TileArt({ kind, id }: { kind: TileKind; id: string }) {
    if (kind === 'provider') return <Provider id={id} />
    const { pictures, box } = { top: { pictures: TOP, box: '0 0 142 109' }, launch: { pictures: LAUNCH, box: '0 0 286 160' }, poster: { pictures: POSTER, box: '0 0 345 188' } }[kind]
    const { bg, art } = pictures[id]
    return (
        <svg viewBox={box} preserveAspectRatio="none" aria-hidden="true">
            <rect width="100%" height="100%" fill={bg} />
            {art}
        </svg>
    )
}

// The colours every picture refers to. Once per page, before the tiles.
export function TileArtColours() {
    const linear = (id: string, stops: [string, string][]) => (
        <linearGradient id={id} x2="0" y2="1">{stops.map(([offset, colour]) => <stop key={offset} offset={offset} stopColor={colour} />)}</linearGradient>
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
