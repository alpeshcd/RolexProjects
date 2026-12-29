import type { ReactNode } from 'react'
import { at, Ball, Bolt, Bomb, Card, Chip, Coin, Crown, Die, Eagle, Firework, Fish, Football, Gem, GOLD, Hand, Note, Palm, Prop, Rooster, Slot, Star, type At, type Suit } from './artPieces'

// Drawn pictures for the games no picture is sent for: neon backgrounds, one
// drawing per kind of game and the name in big slanted letters, like the
// provider pictures on mastan99.com. Every drawing sits around 0,0 and is about
// 110 wide and high; the picture is 240×174 and is stretched to its tile.

/* ---------------- DRAWINGS ---------------- */
const SANS = 'Arial, Helvetica, sans-serif'

const Badge = ({ x, y, text, fill = '#c1121f' }: { x: number; y: number; text: string; fill?: string }) => (
    <g transform={`translate(${x} ${y}) rotate(-8)`}>
        <rect x={-text.length * 5 - 7} y="-11" width={text.length * 10 + 14} height="22" rx="11" fill={fill} stroke={GOLD} strokeWidth="2" />
        <text y="5" fontSize="14" fontWeight="700" fontFamily={SANS} fill="#fff" textAnchor="middle">{text}</text>
    </g>
)

const Arrow = ({ x, y, down = false, fill }: { x: number; y: number; down?: boolean; fill: string }) => (
    <path transform={`translate(${x} ${y}) scale(1 ${down ? -1 : 1})`} d="M0-24L17-3H7v25H-7V-3h-10z" fill={fill} stroke="#fff" strokeWidth="1.500" strokeLinejoin="round" />
)

// Three cards held in a hand
const Fan = ({ cards }: { cards: [string, Suit][] }) => (
    <>
        <Card x={-31} y={5} r={-17} k={1.1} rank={cards[0][0]} suit={cards[0][1]} />
        <Card x={31} y={5} r={17} k={1.1} rank={cards[2][0]} suit={cards[2][1]} />
        <Card x={0} y={-3} k={1.25} rank={cards[1][0]} suit={cards[1][1]} />
    </>
)

const Dragon = (p: At) => (
    <g transform={at(p)}>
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

const Tiger = (p: At) => (
    <g transform={at(p)}>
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
    const edge = (deg: number) => `${(46 * Math.sin((deg * Math.PI) / 180)).toFixed(2)} ${(-46 * Math.cos((deg * Math.PI) / 180)).toFixed(2)}`
    return <path key={i} d={`M0 0L${edge(i * 15)}A46 46 0 0 1 ${edge(i * 15 + 15)}z`} fill={i === 0 ? '#0a8f3c' : i % 2 ? '#c1121f' : '#16181d'} stroke="#e8c96a" strokeWidth="0.700" />
})
const RouletteWheel = (p: At) => (
    <g transform={at(p)}>
        <circle r="54" fill="#6b3a12" stroke={GOLD} strokeWidth="3" />
        {POCKETS}
        <circle r="28" fill="#8a4a17" stroke={GOLD} strokeWidth="2" />
        <path d="M0-24V24M-24 0H24M-17-17L17 17M17-17L-17 17" stroke="#c98a35" strokeWidth="2" />
        <circle r="8" fill={GOLD} /><circle r="3.500" fill="#8a4a17" />
        <circle cx="24" cy="-30" r="4" fill="#fff" />
    </g>
)

const PRIZES = ['#e8263f', '#ffb21f', '#1fae54', '#1e88e5', '#8e3bd6', '#ff6a1f', '#e8263f', '#ffb21f', '#1fae54', '#1e88e5', '#8e3bd6', '#ff6a1f']
const PrizeWheel = (p: At) => (
    <g transform={at(p)}>
        <circle r="54" fill="#7a1fb8" stroke="#ffe27a" strokeWidth="4" />
        {PRIZES.map((fill, i) => <path key={i} d="M0 0L-12.400-46.400A48 48 0 0 1 12.400-46.400z" transform={`rotate(${i * 30})`} fill={fill} stroke="#fff" strokeWidth="1" />)}
        {PRIZES.map((_, i) => <circle key={i} cy="-51" r="2.200" fill="#fff8d0" transform={`rotate(${i * 30 + 15})`} />)}
        <circle r="13" fill="#fff6d8" stroke={GOLD} strokeWidth="4" /><Star x={0} y={0} fill="#e8263f" />
        <path d="M-9-64H9L0-42z" fill="#fff" stroke="#e8263f" strokeWidth="2" strokeLinejoin="round" />
    </g>
)

const Pot = (p: At) => (
    <g transform={at(p)}>
        {[[-24, -30], [0, -34], [24, -30], [-12, -41], [12, -41], [0, -50]].map(([x, y]) => <Coin key={`${x}${y}`} x={x} y={y} k={0.85} />)}
        <path d="M-40-14c-14 34 12 58 40 58s54-24 40-58c-4-10-10-12-14-16h-52c-4 4-10 6-14 16z" fill="#c9781a" />
        <path d="M-40-14c-14 34 12 58 40 58-22-10-32-34-26-66-6 0-10 0-14 8z" fill="#f0b03a" opacity="0.700" />
        <ellipse cy="-26" rx="29" ry="7" fill="#7a3d00" /><ellipse cy="-28" rx="27" ry="5" fill={GOLD} />
        <path d="M-44 6c26 12 62 12 88 0" fill="none" stroke="#fff0a8" strokeWidth="3" strokeDasharray="6 5" />
        <Coin x={-42} y={44} k={0.7} /><Coin x={42} y={46} k={0.8} /><Coin x={20} y={52} k={0.6} />
    </g>
)

const Film = (p: At) => (
    <g transform={at(p)}>
        <rect x="-46" y="-14" width="92" height="56" rx="4" fill="#1d1f27" stroke={GOLD} strokeWidth="2" />
        {[-26, -44].map((y) => (
            <g key={y} transform={y === -44 ? 'rotate(-11 -46 -20)' : undefined}>
                <rect x="-46" y={y} width="92" height="13" fill="#fff" />
                <path d={`M-46 ${y + 13}l10-13h14l-10 13zM-18 ${y + 13}l10-13H6l-10 13zM10 ${y + 13}l10-13h14l-10 13z`} fill="#16181d" />
            </g>
        ))}
        <path d="M0-6l6 12 13 2-10 9 3 13-12-6-12 6 3-13-10-9 13-2z" fill={GOLD} />
    </g>
)

const Horse = (p: At) => (
    <g transform={at(p)}>
        <path d="M-62-22h30M-66-4h28M-60 16h22M-54 34h20" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.450" />
        <path d="M-32 56c2-26 14-34 12-50-6 8-20 14-32 12-8-2-10-12-4-18l28-26 4-18 12 10C20-34 46-10 46 34v22z" transform="matrix(-1 0 0 1 0 0)" fill="#7a3a16" />
        <path d="M12-34l-10-16C-18-40-46-14-46 34v22h20c-2-44 14-66 34-80z" fill="#2c1206" />
        <path d="M22-6l24 18M28-24c6 12 4 26-4 38" fill="none" stroke={GOLD} strokeWidth="3.500" strokeLinecap="round" />
        <circle cx="22" cy="-13" r="3.500" fill="#fff" /><circle cx="23" cy="-13" r="2" /><circle cx="52" cy="9" r="2" fill="#2c1206" />
    </g>
)

const Cricket = (p: At) => (
    <g transform={at(p)}>
        {[-40, -28, -16].map((x) => <path key={x} d={`M${x}-26V50`} stroke="#ffe0a0" strokeWidth="6" strokeLinecap="round" />)}
        <path d="M-43-31h15M-28-31h15" stroke="#ff5a3c" strokeWidth="4" strokeLinecap="round" />
        <g transform="translate(18 2) rotate(32)">
            <rect x="-4" y="-58" width="8" height="32" rx="3" fill="#1d2f8f" /><path d="M-4-50h8M-4-42h8M-4-34h8" stroke="#fff" strokeWidth="1.500" />
            <path d="M-10-28H10l4 10v66c0 8-28 8-28 0v-66z" fill="#e9b777" /><path d="M0-28h10l4 10v66c0 4-7 6-14 6z" fill="#c98f4c" />
        </g>
        <g transform="translate(32 42)"><circle r="15" fill="#d3122a" /><circle r="15" fill="url(#art-ball)" /><path d="M-9-12c6 7 6 17 0 24M-4-14c7 8 7 20 0 28" fill="none" stroke="#fff" strokeWidth="1.500" strokeDasharray="3 2" /></g>
    </g>
)

const Car = (p: At) => (
    <g transform={at(p)}>
        <path d="M-66-12h22M-70 4h20M-62 20h14" stroke="#7ff0ff" strokeWidth="3" strokeLinecap="round" opacity="0.800" />
        <path d="M-52 22C-54 6-44 0-26-2-14-18 0-24 18-22c14 2 22 10 28 20 12 2 16 10 14 24z" fill="#ff2f52" />
        <path d="M-14-2C-6-13 2-16 12-16v14zM17-16c9 1 15 6 20 14H17z" fill="#c9f6ff" />
        <path d="M-52 14h112" stroke="#ffd34d" strokeWidth="3" />
        {[-28, 36].map((x) => <g key={x}><circle cx={x} cy="24" r="13" fill="#12141c" /><circle cx={x} cy="24" r="6" fill="#d8dee8" /></g>)}
        <path d="M58 6l16 6-14 4z" fill="#fff6b0" opacity="0.850" />
    </g>
)

const Balloons = (p: At) => (
    <g transform={at(p)}>
        {([[-26, -14, '#ff3b6b'], [26, -20, '#22b8ff'], [0, 6, '#ffb21f']] as const).map(([x, y, fill]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
                <path d="M0 26c-4 12 4 16 0 28" fill="none" stroke="#fff" strokeWidth="1.500" opacity="0.800" />
                <path d="M0-28c16 0 22 12 22 24C22 12 8 22 0 26-8 22-22 12-22-4c0-12 6-24 22-24z" fill={fill} /><path d="M-4 25h8l-4 6z" fill={fill} />
                <ellipse cx="-8" cy="-14" rx="4" ry="8" transform="rotate(24 -8 -14)" fill="#fff" opacity="0.600" />
            </g>
        ))}
    </g>
)

const Snake = (p: At) => (
    <g transform={at(p)}>
        <path d="M-46 42c22 14 40 0 28-16s-34-22-14-38 42 4 52-2 6-18-4-22" fill="none" stroke="#0b5a2a" strokeWidth="21" strokeLinecap="round" />
        <path d="M-46 42c22 14 40 0 28-16s-34-22-14-38 42 4 52-2 6-18-4-22" fill="none" stroke="#39d96a" strokeWidth="15" strokeLinecap="round" />
        <path d="M-46 42c22 14 40 0 28-16s-34-22-14-38 42 4 52-2 6-18-4-22" fill="none" stroke="#ffe25a" strokeWidth="4" strokeDasharray="3 10" />
        <path d="M22-36c-16-2-22-12-14-20s28-4 32 6-4 16-18 14z" fill="#39d96a" stroke="#0b5a2a" strokeWidth="2" />
        <circle cx="26" cy="-50" r="3.500" fill="#fff" /><circle cx="27" cy="-50" r="1.800" /><path d="M39-46l12 2M46-45l6-4" stroke="#ff2f3f" strokeWidth="2" strokeLinecap="round" />
    </g>
)

const Chest = (p: At) => (
    <g transform={at(p)}>
        <path d="M-46-8c0-26 12-36 46-36S46-34 46-8z" fill="#7a3d12" stroke={GOLD} strokeWidth="3" /><path d="M-44-8h88l-6 14h-76z" fill="#2a1204" />
        {[-28, -10, 8, 26, -18, 0, 18].map((x, i) => <Coin key={x} x={x} y={i < 4 ? 0 : -8} k={0.7} />)}
        <path d="M-46 6h92v38h-92z" fill="#a8561a" stroke={GOLD} strokeWidth="3" /><path d="M-30 6v38M30 6v38" stroke={GOLD} strokeWidth="5" />
        <rect x="-9" y="2" width="18" height="20" rx="3" fill={GOLD} stroke="#7a3d00" strokeWidth="1.500" /><circle cy="11" r="3" fill="#7a3d00" />
    </g>
)

const Tower = (p: At) => (
    <g transform={at(p)}>
        {[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={-34 + i * 5} y={34 - i * 19} width={68 - i * 10} height="17" rx="3" fill={PRIZES[i + 1]} /><rect x={-34 + i * 5} y={34 - i * 19} width={68 - i * 10} height="5" rx="2.500" fill="#fff" opacity="0.350" /></g>)}
        <path d="M-8-44v-14h16v14z" fill={GOLD} /><path d="M0-58v-10l12 5-12 5" fill="#ff2f52" stroke="#fff" strokeWidth="1" />
    </g>
)

const Fruits = (p: At) => (
    <g transform={at(p)}>
        <path d="M-22 8C-20-20-4-36 18-44 8-30 6-8 8 12" fill="none" stroke="#2fae4f" strokeWidth="4" /><path d="M18-44c14-6 26 0 30 8-14 6-24 2-30-8z" fill="#39c95e" />
        <circle cx="-24" cy="24" r="20" fill="#e01230" /><circle cx="-24" cy="24" r="20" fill="url(#art-ball)" /><circle cx="10" cy="28" r="20" fill="#e01230" /><circle cx="10" cy="28" r="20" fill="url(#art-ball)" />
        <path d="M24 10c12-14 30-10 34 2s-6 26-20 26S14 22 24 10z" fill="#ffd21f" stroke="#c98a00" strokeWidth="1.500" />
        <path d="M-52-28c14 26 40 14 40-4z" fill="#39c95e" /><path d="M-48-28c12 20 32 12 33-3z" fill="#ff4a5e" />
    </g>
)

const Pyramid = (p: At) => (
    <g transform={at(p)}>
        <circle cx="22" cy="-28" r="20" fill="#ffe25a" /><circle cx="22" cy="-28" r="27" fill="none" stroke="#ffe25a" opacity="0.500" strokeWidth="2" />
        <path d="M-12-34L-60 42h48z" fill="#e8a33a" /><path d="M-12-34L42 42h-54z" fill="#a8651a" /><path d="M30-4L4 42h26z" fill="#f0b650" /><path d="M30-4L62 42H30z" fill="#8f5212" />
        <path d="M-23-16h23M-34 2H12M-46 21h72" stroke="#7a3d00" strokeWidth="1.500" opacity="0.500" /><path d="M-62 42H62v8H-62z" fill="#c98a35" />
    </g>
)

const Book = (p: At) => (
    <g transform={at(p)}>
        <path d="M-54-26C-34-36-14-34 0-22c14-12 34-14 54-4v60C34 26 14 28 0 38-14 28-34 26-54 34z" fill="#7a3d12" stroke={GOLD} strokeWidth="3" />
        <path d="M-47-22c16-7 34-6 47 5v48c-13-9-31-10-47-4zM47-22C31-29 13-28 0-17v48c13-9 31-10 47-4z" fill="#fff3d2" /><path d="M0-17v48" stroke="#c98a35" strokeWidth="2" />
        <path d="M-38-8c10-3 20-2 29 3M-38 4c10-3 20-2 29 3M-38 16c10-3 20-2 29 3" fill="none" stroke="#c98a35" strokeWidth="2" /><g transform="translate(24 5) scale(.8)"><path d="M0-18l5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1z" fill="#ff8a1f" /></g>
    </g>
)

const Pumpkin = (p: At) => (
    <g transform={at(p)}>
        <path d="M-4-30c0-10 4-18 14-20l3 7c-6 2-7 8-7 13z" fill="#2fae4f" /><ellipse cx="-24" cy="6" rx="26" ry="34" fill="#e8650c" /><ellipse cx="24" cy="6" rx="26" ry="34" fill="#e8650c" /><ellipse cy="6" rx="26" ry="37" fill="#ff8a1f" />
        <path d="M-30-6l18 8h-20zM30-6L12 2h20zM-4 8h8l-4-8zM-34 16c18 10 50 10 68 0-4 18-18 24-34 24s-30-6-34-24z" fill="#ffee7a" /><path d="M-18 21l5 9 6-7M18 21l-5 9-6-7" fill="#e8650c" />
    </g>
)

const Snowflake = (p: At) => (
    <g transform={at(p)} stroke="#e8fbff" strokeWidth="5" strokeLinecap="round" fill="none">
        {[0, 60, 120, 180, 240, 300].map((r) => <path key={r} d="M0 0V-50M0-32l-11-10M0-32l11-10M0-18l-8-8M0-18l8-8" transform={`rotate(${r})`} />)}
    </g>
)

const Candles = (p: At) => (
    <g transform={at(p)}>
        <path d="M-56 44L-34 22-16 30 8-6 26 6 56-42" fill="none" stroke="#7ff0ff" strokeWidth="3" strokeLinejoin="round" />
        {[[-48, 14, 24, 0], [-30, 2, 26, 1], [-12, 8, 24, 0], [6, -22, 34, 1], [24, -14, 24, 0], [42, -44, 40, 1]].map(([x, y, h, up]) => (
            <g key={x}><path d={`M${x + 5} ${y - 9}v${h + 18}`} stroke={up ? '#2fe07a' : '#ff4a5e'} strokeWidth="2" /><rect x={x} y={y} width="10" height={h} rx="1.500" fill={up ? '#1fae54' : '#e01230'} /></g>
        ))}
    </g>
)

const Pegs = (p: At) => (
    <g transform={at(p)}>
        {[0, 1, 2, 3, 4].flatMap((row) => Array.from({ length: row + 2 }, (_, i) => <circle key={`${row}${i}`} cx={(i - (row + 1) / 2) * 18} cy={-34 + row * 15} r="3.500" fill="#fff" />))}
        <circle cx="10" cy="-46" r="8" fill="#ff2f8f" /><circle cx="10" cy="-46" r="8" fill="url(#art-ball)" />
        {['#e8263f', '#ff8a1f', '#ffd21f', '#1fae54', '#ffd21f', '#ff8a1f', '#e8263f'].map((fill, i) => <rect key={i} x={-55 + i * 16} y="38" width="14" height="13" rx="3" fill={fill} />)}
    </g>
)

const Rocket = (p: At) => (
    <g transform={at(p)}>
        <g transform="rotate(38)">
            <path d="M-9 34C-14 50-4 58 0 72 4 58 14 50 9 34z" fill="#ffb21f" /><path d="M-5 34C-7 44-2 50 0 58 2 50 7 44 5 34z" fill="#fff6b0" />
            <path d="M-14 12l-16 20 2 10 16-10zM14 12l16 20-2 10-16-10z" fill="#e8263f" /><path d="M0-58c18 18 20 46 14 92h-28C-20-12-18-40 0-58z" fill="#f4f7ff" /><path d="M0-58c10 10 15 21 16 34h-32C-15-37-10-48 0-58z" fill="#e8263f" />
            <circle cy="-8" r="8" fill="#22b8ff" stroke="#1d2f8f" strokeWidth="3" />
        </g>
    </g>
)

const Climb = (p: At) => (
    <g transform={at(p)}>
        <path d="M-62 46C-24 44 10 26 34-10V52H-62z" fill="#ff2f3f" opacity="0.300" /><path d="M-62 46C-24 44 10 26 34-10" fill="none" stroke="#ff2f3f" strokeWidth="5" strokeLinecap="round" />
        <Prop x={16} y={-16} k={0.85} r={-24} />
    </g>
)

const Column = ({ x }: { x: number }) => <g transform={`translate(${x} 0)`}><path d="M-12-32h24v7h-24zM-13 42h26v8h-26z" fill="#fff3d2" /><path d="M-9-25H9v67H-9z" fill="#e8d3a0" /><path d="M-4-25v67M4-25v67" stroke="#b8965a" strokeWidth="1.500" /></g>

const Swords = (p: At) => (
    <g transform={at(p)}>
        {[-42, 42].map((r) => <g key={r} transform={`rotate(${r})`}><path d="M-5-58L0-68 5-58V24H-5z" fill="#dfe8f5" stroke="#6a7690" strokeWidth="1.500" /><path d="M0-66v90" stroke="#8b98b0" strokeWidth="1.500" /><rect x="-15" y="24" width="30" height="7" rx="3" fill={GOLD} /><rect x="-4" y="31" width="8" height="20" rx="3" fill="#7a1f10" /></g>)}
    </g>
)

const Figure = ({ text, fill = '#e0162b', size = 112 }: { text: string; fill?: string; size?: number }) => (
    <text y={size * 0.36} fontSize={size} className="art-title" fill={fill} stroke="#fff6d0" strokeWidth="6" textAnchor="middle">{text}</text>
)

/* ---------------- WHICH GAME GETS WHICH DRAWING ---------------- */
type Tone = 'violet' | 'blue' | 'magenta' | 'teal' | 'ember' | 'green'

interface Scene {
    art: ReactNode
    // The background; without one it follows from the name
    tone?: Tone
}

const ONE_DAY = <Badge x={38} y={-40} text="1 DAY" fill="#0b6e4f" />
const FACES = (
    <>
        <Dragon x={-31} y={-14} k={1.05} />
        <Tiger x={31} y={18} k={1.05} />
    </>
)
const ACES = <Fan cards={[['A', 's'], ['A', 'h'], ['A', 'c']]} />
const CHIPS = <><Chip x={-24} y={44} colour="#c1121f" /><Chip x={2} y={50} colour="#0a8f3c" /><Chip x={28} y={44} colour="#1466c4" /></>
const DICE = <><Die x={-24} y={-14} k={1.9} /><Die x={28} y={10} k={1.7} top={2} left={6} right={1} /><Die x={-14} y={40} k={1.1} top={3} /></>
const BALLS = <><Ball x={-26} y={-18} k={1.15} n="7" colour="#c1121f" /><Ball x={26} y={-24} k={0.95} n="24" colour="#1e88e5" /><Ball x={10} y={26} k={1.3} n="10" colour="#7a27c4" /><Ball x={-36} y={34} k={0.8} n="3" colour="#1fae54" /></>
const GEMS = <><Gem x={-4} y={6} k={2} /><Gem x={-42} y={-30} k={0.75} r={-16} /><Gem x={42} y={-34} k={0.85} r={16} /><Star x={44} y={36} k={1.3} /><Star x={-46} y={38} /></>
const REELS = <><Slot x={-2} y={0} k={1.6} /><Coin x={-42} y={44} k={0.8} /><Coin x={-14} y={50} k={0.7} /><Coin x={18} y={48} k={0.9} /></>
const FLIGHT = <Climb x={0} y={0} />

// First match on the name wins, so the special ones come first
const SCENES: (Scene & { match: RegExp })[] = [
    // The live tables
    { match: /fantasy/i, tone: 'ember', art: <><Cricket x={0} y={0} k={1.05} /><Star x={-46} y={-44} k={1.3} fill="#ffb21f" /></> },
    { match: /muflis/i, art: <><Fan cards={[['2', 'c'], ['3', 'd'], ['5', 's']]} /><Arrow x={52} y={-32} down fill="#e0322f" /></> },
    { match: /joker/i, art: <><Fan cards={[['K', 'd'], ['K', 's'], ['K', 'h']]} /><path d="M-30-42c-12-2-18 6-18 16M30-42c12-2 18 6 18 16M-30-34L0-62l30 28z" fill="#c21ad6" stroke={GOLD} strokeWidth="3" strokeLinejoin="round" /></> },
    { match: /(teen ?pat|\btp\b).*(1|one) ?-?day/i, art: <><Fan cards={[['K', 's'], ['K', 'h'], ['K', 'c']]} />{ONE_DAY}</> },
    { match: /(teen ?pat).*test|test.*(teen ?pat)/i, art: <><Fan cards={[['Q', 'd'], ['Q', 's'], ['Q', 'h']]} /><Badge x={38} y={-40} text="TEST" /></> },
    { match: /ak47/i, art: <Hand x={0} y={0} k={1.05} cards={[['A', 's'], ['K', 'h'], ['4', 'c'], ['7', 'd']]} /> },
    { match: /2 ?cards? (teen|tp)|two card/i, art: <><Card x={-20} y={0} r={-10} k={1.45} rank="A" suit="h" /><Card x={24} y={2} r={10} k={1.45} rank="A" suit="s" />{CHIPS}</> },
    { match: /teen ?pat|\btp\b|3 ?patti/i, art: <>{ACES}{CHIPS}</> },
    { match: /dragon ?&? ?tiger.*(1|one) ?day|(1|one) ?day.*dragon ?tiger/i, art: <>{FACES}{ONE_DAY}</> },
    { match: /dragon ?&? ?tiger|\bdtl?\b/i, art: FACES },
    { match: /amar akbar|aalam/i, art: <><Card x={-36} y={6} r={-10} k={1.15} rank="A" suit="h" /><Card x={36} y={6} r={10} k={1.15} rank="K" suit="d" /><Card x={0} y={-2} k={1.35} rank="8" suit="s" /><Star x={-20} y={-50} /><Star x={22} y={-50} /></> },
    { match: /judgement/i, art: <><Hand x={0} y={-4} k={0.85} cards={[['9', 's'], ['10', 'h'], ['J', 'c'], ['Q', 'd'], ['K', 's']]} /><Figure text="3" fill="#ffb21f" size={84} /></> },
    { match: /queen/i, art: <>{(['s', 'h', 'c', 'd'] as const).map((suit, i) => <Card key={suit} x={-42 + i * 28} y={[26, 12, 20, 8][i]} k={0.95} rank="Q" suit={suit} />)}<Crown x={0} y={-34} k={0.6} /></> },
    { match: /race ?(20|to|t20)|card race|horse/i, art: <Horse x={0} y={0} /> },
    { match: /war\b/i, art: <><Swords x={0} y={-4} /><Chip x={-32} y={-34} colour="#c1121f" r={15} /><Chip x={34} y={-32} colour="#1466c4" r={15} /><Card x={0} y={10} k={1.05} rank="A" suit="s" /></> },
    { match: /matka|jackpot bay/i, art: <><Card x={-38} y={-34} r={-20} k={0.8} rank="K" suit="h" /><Card x={38} y={-34} r={20} k={0.8} rank="7" suit="s" /><Pot x={0} y={6} /></> },
    { match: /\btrio\b/i, art: <><circle r="54" fill="none" stroke="#22b8ff" strokeWidth="4" opacity="0.700" /><Fan cards={[['7', 's'], ['7', 'h'], ['7', 'd']]} /></> },
    { match: /bollywood|sholay|\bbdlj\b|dilwale|gokuldham|mogambo/i, art: <><Card x={-40} y={-24} r={-18} k={0.8} rank="A" suit="h" /><Film x={4} y={4} /><Star x={48} y={-44} k={1.3} /></> },
    { match: /dus ka dum/i, art: <><g transform="translate(-28 0)"><Figure text="1" fill="#ff2f52" size={100} /></g><g transform="translate(24 0) scale(2.300)"><Chip x={0} y={0} colour="#c1121f" /></g></> },
    { match: /high card/i, art: <><Card x={-12} y={6} r={-8} k={1.5} rank="A" suit="s" /><Arrow x={42} y={-8} fill="#1fae54" /></> },
    { match: /one card|1 card|center card|centre card|card game/i, art: <><circle r="50" fill="#22b8ff" opacity="0.350" /><Card x={0} y={0} r={-6} k={1.7} rank="A" suit="s" /><Star x={44} y={-42} k={1.5} /></> },
    { match: /note number/i, art: <><Fan cards={[['5', 'h'], ['9', 's'], ['3', 'd']]} /><Note x={-26} y={46} k={1.2} r={-10} /><Note x={26} y={46} k={1.2} r={10} /></> },
    { match: /football|soccer|\bgoal\b|\bkicks?\b|penalty|maradona|ronaldinho|touchdown|foot fall|champion/i, tone: 'green', art: <><path d="M-54 44v-88H54v88" fill="none" stroke="#fff" strokeWidth="4" /><path d="M-54-26H54M-54-8H54M-54 10H54M-54 28H54M-36-44v88M-18-44v88M0-44v88M18-44v88M36-44v88" stroke="#fff" opacity="0.350" /><Football x={6} y={14} k={1.7} /></> },
    { match: /cricket|wicket|super over|ball by ball|fast fielder|\bunc ball/i, tone: 'blue', art: <Cricket x={0} y={0} /> },
    { match: /roulette|ruleta|roleta/i, art: <RouletteWheel x={0} y={0} /> },
    { match: /andar/i, art: <><Card x={-40} y={10} r={-10} k={1.1} rank="4" suit="c" /><Card x={40} y={10} r={10} k={1.1} rank="J" suit="d" /><Card x={0} y={-6} k={1.4} rank="J" suit="h" /></> },
    { match: /lightning storm/i, art: <><Bolt x={0} y={0} k={1.2} /><Bolt x={-38} y={-6} k={0.7} /><Bolt x={38} y={-6} k={0.7} /></> },
    { match: /32 ?card/i, art: ([['8', 's'], ['9', 'h'], ['10', 'c'], ['J', 'd']] as const).map(([rank, suit], i) => <g key={rank}><Card x={-42 + i * 28} y={-14} k={0.85} /><Card x={-40 + i * 28} y={12} k={0.95} rank={rank} suit={suit} /></g>) },
    { match: /7 ?up|up ?down/i, art: <><g transform="translate(-24 -4)"><Figure text="7" size={92} /></g><Die x={32} y={-22} k={1.4} top={1} /><Die x={30} y={28} k={1.5} top={6} /></> },
    { match: /lucky ?(5|6|7|15)|777|seven/i, art: <><Figure text="7" /><Star x={-46} y={-32} k={1.5} /><Star x={46} y={-40} k={1.8} /><Star x={-42} y={36} /><Star x={46} y={34} k={1.1} /></> },
    { match: /black ?jack|\b21\b/i, art: <><Card x={-22} y={-2} r={-10} k={1.4} rank="A" suit="s" /><Card x={24} y={0} r={10} k={1.4} rank="J" suit="c" /><Badge x={36} y={-44} text="21" /><Chip x={-40} y={42} colour="#16181d" r={16} /></> },
    { match: /poker|hold ?'?em/i, art: <><Hand x={0} y={-2} k={0.95} cards={[['10', 'h'], ['J', 'h'], ['Q', 'h'], ['K', 'h'], ['A', 'h']]} />{CHIPS}</> },
    { match: /baccarat|punto|bac bo|bacar/i, art: <><Card x={-38} y={-8} r={-10} k={1.05} rank="4" suit="h" /><Card x={-14} y={-10} r={4} k={1.05} rank="5" suit="s" /><Card x={18} y={-10} r={-5} k={1.05} rank="K" suit="c" /><Card x={42} y={-8} r={9} k={1.05} rank="9" suit="d" />{CHIPS}</> },
    { match: /\b(hi|high)[- ]?low?\b/i, art: <><Card x={0} y={0} k={1.45} rank="7" suit="d" /><Arrow x={-48} y={-4} fill="#1fae54" /><Arrow x={48} y={-4} down fill="#e0322f" /></> },

    // Everything else, by what the name says
    { match: /chicken|rooster|cock|chick/i, tone: 'violet', art: <><path d="M-60 48h120M-48 48l-6 10M0 48v10M48 48l6 10" stroke="#ffd34d" strokeWidth="3" strokeDasharray="12 7" /><Rooster x={-4} y={2} k={1.35} /></> },
    { match: /plinko|drop ball|pachinko/i, art: <Pegs x={0} y={0} /> },
    { match: /wheel|spin|dream (wheel|catcher)|crazy time|monopoly|extra chilli/i, art: <PrizeWheel x={0} y={2} /> },
    { match: /mines?\b|minei|bomb|tnt|defuse/i, art: <>{[-36, -4, 28].flatMap((x) => [-36, -4, 28].map((y) => <rect key={`${x}${y}`} x={x - 12} y={y - 12} width="28" height="28" rx="5" fill="#2a55e0" stroke="#7fb4ff" strokeWidth="1.500" />))}<Gem x={-34} y={-34} k={0.5} /><Gem x={30} y={-2} k={0.5} /><Gem x={-2} y={30} k={0.5} /><Bomb x={0} y={0} k={2.2} /></> },
    { match: /heist|money|vault|pocket|payout|payday|trader|crypto/i, tone: 'green', art: <><Note x={-28} y={-34} k={1.7} r={-18} /><Note x={28} y={-28} k={1.7} r={16} /><Note x={0} y={-2} k={2} r={-4} /><Coin x={-34} y={36} k={1.1} /><Coin x={4} y={42} k={1.3} /><Coin x={38} y={34} k={1} /></> },
    { match: /trade|stock|market|prediction|predix/i, tone: 'teal', art: <Candles x={0} y={0} /> },
    { match: /wingo|colou?r|k3|5d|pick3|ek balls|lucky bubbles/i, art: <><Ball x={-26} y={-20} k={1.15} n="2" colour="#e8263f" /><Ball x={24} y={-24} k={1.05} n="5" colour="#1fae54" /><Ball x={-24} y={28} k={1.05} n="8" colour="#8e3bd6" /><Ball x={26} y={24} k={1.2} n="0" colour="#ff8a1f" /></> },
    { match: /jhandi|rock ?paper|dice|sic ?bo|craps|sedie|prawn|xoc|belangkai|burmese|settebello/i, art: DICE },
    { match: /bingo|keno|lott|powerball|marble|balls?\b|minute|number|mighty|fortune 40|sporty 60|crazy 80|\bmarbles\b/i, art: BALLS },
    { match: /garuda|eagle|phoenix|bird|\bbirds\b/i, tone: 'ember', art: <Eagle x={0} y={-4} k={0.72} /> },
    { match: /aviator|jet|plane|pilot|baron|\bavi|sky|aero|crash|propel|hezarfen/i, tone: 'blue', art: FLIGHT },
    { match: /diwali|dhamaka|ladi|festival|fest\b|fiesta|party/i, tone: 'ember', art: <><Firework x={-30} y={-22} k={1} colour="#ffd34d" /><Firework x={32} y={-30} k={1.15} colour="#ff5ad0" /><Firework x={36} y={28} k={0.8} colour="#7ff0ff" /><Rocket x={-10} y={12} k={0.75} /></> },
    { match: /rocket|space|launch|go rush|limbo/i, art: <Rocket x={0} y={-4} k={0.95} /> },
    { match: /snake|python/i, tone: 'green', art: <Snake x={0} y={6} /> },
    { match: /mole|hamsta|kitty|cat|alice|piggy|piggies|rabbit|baboon|alpaca|toucano|couches/i, art: <><circle r="40" cy="8" fill="#a8652a" /><circle cx="-30" cy="-26" r="13" fill="#a8652a" /><circle cx="30" cy="-26" r="13" fill="#a8652a" /><circle cx="-30" cy="-26" r="7" fill="#ffb3c4" /><circle cx="30" cy="-26" r="7" fill="#ffb3c4" /><ellipse cy="22" rx="22" ry="17" fill="#ffe0b8" /><circle cx="-14" cy="0" r="6" fill="#fff" /><circle cx="14" cy="0" r="6" fill="#fff" /><circle cx="-13" cy="1" r="3" /><circle cx="15" cy="1" r="3" /><path d="M-7 13H7L0 21z" fill="#c4405a" /><path d="M0 21v6M-8 28c4 4 12 4 16 0" fill="none" stroke="#5a2f10" strokeWidth="2" strokeLinecap="round" /></> },
    { match: /balloon|cappadocia|popx|\bpop\b/i, art: <Balloons x={0} y={-4} /> },
    { match: /race|racer|\bcar|road|street|rush hour|fast lane|highway|drift/i, art: <Car x={0} y={4} /> },
    { match: /tower|stairs|castle|\btap/i, art: <Tower x={0} y={4} /> },
    { match: /fish|shark|ocean|duck|penguin|aqua|island/i, tone: 'teal', art: <><Fish x={-8} y={-26} k={1.5} colour="#ff8a1f" /><Fish x={14} y={14} k={1.25} colour="#ff3b6b" /><Fish x={-24} y={42} k={0.9} colour="#ffd21f" /><circle cx="46" cy="-34" r="5" fill="none" stroke="#fff" strokeWidth="1.500" /><circle cx="52" cy="-14" r="3" fill="none" stroke="#fff" strokeWidth="1.500" /></> },
    { match: /solitaire|rummy|pusoy|tongits|ace\b|card/i, art: <Hand x={0} y={0} k={1.05} cards={[['7', 's'], ['8', 's'], ['9', 's'], ['10', 's']]} /> },
    { match: /lankesh|\bgods?\b|goddess|zeus|olymp|hercules|gladiator|aphrodite|loki|midas|caesar|troy|thorfinn|viking/i, tone: 'ember', art: <><Column x={-40} /><Column x={40} /><Bolt x={0} y={2} k={1.15} /></> },
    { match: /egypt|cleo|giza|pyramid|pharaoh|horus|\bra\b|emperor'?s tomb|aztec|maya|inca|temple/i, tone: 'ember', art: <Pyramid x={0} y={2} /> },
    { match: /halloween|pumpkin|ghost|zombie|dracula|crypt|haunted|monster|cursed|goblin/i, tone: 'violet', art: <Pumpkin x={0} y={2} /> },
    { match: /christmas|xmas|santa|snow|ice\b|ices|frozen|winter|eggster/i, tone: 'teal', art: <Snowflake x={0} y={0} /> },
    { match: /book|spell|sherlock|puzzle|memory|word/i, tone: 'ember', art: <Book x={0} y={0} /> },
    { match: /pirate|treasure|loot|chest|captain|adventure|quest|robin hood|eldorado|sapphire bay/i, art: <Chest x={0} y={2} /> },
    { match: /dragon|dragao|loong/i, tone: 'ember', art: <Dragon x={0} y={0} k={1.5} /> },
    { match: /tiger|lion|leopard|jaguar|panda|safari|simba|savanna|buffalo|wild|calico|capinho/i, tone: 'ember', art: <Tiger x={0} y={0} k={1.5} /> },
    { match: /candy|sugar|bon ?bon|sweet|fruit|citrus|juicy|clover|cherry|foxy|samba|hot\b/i, tone: 'magenta', art: <Fruits x={0} y={0} /> },
    { match: /gem|jewel|diamond|crystal|prism|ruby|quartz|flash/i, tone: 'violet', art: GEMS },
    { match: /coin|gold|\bbao\b|golden|royal|crown|king|fortune|rich|prosper|heads|flip|pump/i, art: <><Crown x={0} y={-18} k={0.95} /><Coin x={-38} y={34} k={1.1} /><Coin x={-10} y={42} k={1.2} /><Coin x={20} y={36} k={1.1} /><Coin x={44} y={44} k={0.8} /></> },
    { match: /beach|paradise|lagoon|surf/i, tone: 'teal', art: <><circle cx="22" cy="-24" r="22" fill="#ffd34d" /><Palm x={-8} y={6} k={1.15} /></> },
    { match: /slot|lobby/i, art: REELS },
]

// A game whose name says nothing gets its game type's drawing
const KINDS: [RegExp, ReactNode][] = [
    [/slot|classic|^fun$|casual/, REELS],
    [/baccarat/, SCENES.find((s) => s.match.test('baccarat'))!.art],
    [/lace/, <><Crown x={0} y={-20} k={0.9} /><Hand x={0} y={22} k={0.7} cards={[['Q', 'h'], ['Q', 'd'], ['Q', 's']]} /></>],
    [/aviator|crash/, FLIGHT],
    [/roulette|wheel/, <RouletteWheel key="wheel" x={0} y={0} />],
    [/sic|dice|7 up/, DICE],
    [/lott|bingo|colou?r/, BALLS],
    [/dragon/, FACES],
    [/teen/, ACES],
]
const PLAIN: ReactNode = <><Card x={-24} y={-8} r={-12} k={1.3} rank="A" suit="s" /><Card x={24} y={-8} r={12} k={1.3} rank="K" suit="h" />{CHIPS}</>

function sceneOf(name: string, category: string): Scene {
    const scene = SCENES.find((s) => s.match.test(name))
    if (scene) return scene
    const kind = category.replace(/_/g, ' ')
    return SCENES.find((s) => kind !== 'other' && s.match.test(kind)) ?? { art: KINDS.find(([match]) => match.test(kind))?.[1] ?? PLAIN }
}

/* ---------------- THE NAME ---------------- */
// Splits a name over at most `most` lines of about the same length
function linesOf(name: string, most: number): string[] {
    const words = name.split(/[\s:]+/).filter((w) => w && w !== '-')
    let best = [words.join(' ')]
    const longest = (lines: string[]) => Math.max(...lines.map((l) => l.length))
    for (let width = 4; width < 24; width++) {
        const lines: string[] = []
        for (const word of words) {
            const last = lines[lines.length - 1]
            if (last !== undefined && last.length + 1 + word.length <= width) lines[lines.length - 1] = `${last} ${word}`
            else lines.push(word)
        }
        if (lines.length <= most && longest(lines) < longest(best)) best = lines
    }
    return best
}

// Letter fills and their edges: the first is for the line that stands out
const INKS = [
    ['url(#ink-gold)', '#3a1048', 'url(#ink-ice)', '#1a1060'],
    ['url(#ink-ice)', '#10206a', 'url(#ink-gold)', '#5a1a00'],
    ['url(#ink-lime)', '#0a3a2a', '#fff', '#2a0a5e'],
    ['url(#ink-rose)', '#fff', 'url(#ink-gold)', '#4a0a3a'],
    ['url(#ink-gold)', '#7a0a1a', '#fff', '#7a0a1a'],
]

function Name({ name, x, y, width, height, ink, most }: { name: string; x: number; y: number; width: number; height: number; ink: number; most: number }) {
    const lines = linesOf(name.toUpperCase(), most)
    // Anton's capitals are a little under half as wide as they are high
    const fit = (line: string) => width / (Math.max(line.length, 3) * 0.520)
    const shared = height / lines.length / 1.080
    const sizes = lines.map((line) => Math.min(fit(line), shared, 42))
    const total = sizes.reduce((sum, s) => sum + s * 1.080, 0)
    const big = sizes.indexOf(Math.max(...sizes))
    const [first, firstEdge, rest, restEdge] = INKS[ink]
    let top = y - total / 2
    return (
        <g transform={`rotate(-4 ${x} ${y}) translate(${x} 0) skewX(-7) translate(${-x} 0)`}>
            {lines.map((line, i) => {
                const size = sizes[i]
                top += size * 1.080
                const main = i === big
                return <text key={i} className="art-title" x={x} y={top - size * 0.120} fontSize={size} textAnchor="middle" fill={main ? first : rest} stroke={main ? firstEdge : restEdge} strokeWidth={size / 6.500}>{line}</text>
            })}
        </g>
    )
}

/* ---------------- THE PICTURE ---------------- */
const TONES: Tone[] = ['violet', 'blue', 'magenta', 'violet', 'blue', 'teal']
// A steady number per name, so a game always looks the same
const hash = (name: string) => [...name.toLowerCase()].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 100003, 7)
const DOTS = [[22, 30, 9], [60, 14, 5], [110, 26, 3], [206, 20, 8], [226, 66, 4], [14, 96, 5], [186, 150, 7], [96, 156, 4], [40, 148, 8], [150, 10, 4]]

export default function GameArt({ name, category = '' }: { name: string; category?: string }) {
    const { art, tone } = sceneOf(name, category)
    const n = hash(name)
    const colour = tone ?? TONES[n % TONES.length]
    // Long names go under the drawing, short ones beside it
    const layout = name.length > 22 ? 2 : n % 5 === 4 ? 2 : n % 2
    const spot = [{ x: 178, y: 86, k: 1.06 }, { x: 62, y: 86, k: 1.06 }, { x: 120, y: 58, k: 0.92 }][layout]
    const title = [{ x: 64, y: 92, width: 110, height: 92, most: 3 }, { x: 175, y: 92, width: 110, height: 92, most: 3 }, { x: 120, y: 140, width: 210, height: 54, most: name.length > 15 ? 2 : 1 }][layout]
    return (
        <svg className="game-art" viewBox="0 0 240 174" preserveAspectRatio="none" aria-hidden="true">
            <rect width="240" height="174" fill={`url(#neon-${colour})`} />
            <g transform={n % 3 ? undefined : 'matrix(-1 0 0 1 240 0)'}>
                <path d="M-20 0h70L-20 120zM90 0h34L30 174H-14zM170 0h50L120 174H84zM260 30v60L190 174h-30z" fill="#fff" opacity="0.060" />
                <path d="M-10 150C60 120 90 40 250 24M-10 164C70 140 110 60 250 50" fill="none" stroke="url(#neon-line)" strokeWidth="2" opacity="0.750" />
                {DOTS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" opacity={r > 6 ? 0.100 : 0.220} />)}
            </g>
            <circle cx={spot.x} cy={spot.y} r="84" fill={`url(#glow-${colour})`} />
            <ellipse cx={spot.x} cy={spot.y + 62 * spot.k} rx="62" ry="11" fill="#fff" opacity="0.140" />
            {/lightning/i.test(name) && <><Bolt x={spot.x - 50} y={spot.y - 14} k={0.9} /><Bolt x={spot.x + 50} y={spot.y - 14} k={0.9} /></>}
            <g transform={`translate(${spot.x} ${spot.y}) scale(${spot.k})`}>{art}</g>
            <path d="M0 174V120h240v54z" fill="url(#neon-floor)" />
            <Name name={name} ink={n % INKS.length} {...title} />
        </svg>
    )
}
