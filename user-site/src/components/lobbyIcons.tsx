import type { ReactNode } from 'react'

// The casino lobby's game types, drawn 195×130 and squeezed into the row's
// 30×30 boxes. Suits, digits and letters are shapes, so copying the page's text
// doesn't pick them up.
const CARD = 'var(--icon-bg, #ccc)'
const INK = { fill: 'currentColor', stroke: 'none' }
const CUT = { fill: CARD, stroke: 'none' }

const SUITS = {
    heart: 'M0 20C-12 8-28 2-27-9C-26-21-8-23 0-10C8-23 26-21 27-9C28 2 12 8 0 20Z',
    spade: 'M0-20C8-10 23-3 23 7C23 17 8 17 3 10L8 20H-8L-3 10C-8 17-23 17-23 7C-23-3-8-10 0-20Z',
    club: 'M-5-3A12 9 0 1 1 5-3A12 9 0 1 1 3 9L8 20H-8L-3 9A12 9 0 1 1-5-3Z',
    diamond: 'M0-20L16 0L0 20L-16 0Z',
}
const LETTERS = {
    A: 'M-7 8L0-8L7 8M-4 3H4',
    K: 'M-5-8V8M7-8L-5 1M-1-2L7 8',
    dollar: 'M7-4C5-8-7-8-7-3C-7 1 7-1 7 3C7 8-5 8-7 4M0-9V9',
}

type Look = 'ink' | 'line' | 'cut'
function Suit({ of, x, y, size = 1, turn = 0, look = 'ink', width = 4 }: { of: keyof typeof SUITS; x: number; y: number; size?: number; turn?: number; look?: Look; width?: number }) {
    const paint = look === 'ink' ? INK : look === 'cut' ? CUT : { fill: 'none', strokeWidth: width / size }
    return <path d={SUITS[of]} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} {...paint} />
}
function Letter({ of, x, y, size = 1, turn = 0, colour = 'currentColor', width = 3 }: { of: keyof typeof LETTERS; x: number; y: number; size?: number; turn?: number; colour?: string; width?: number }) {
    return <path d={LETTERS[of]} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} fill="none" stroke={colour} strokeWidth={width / size} />
}
const Dot = ({ x, y, r = 6, fill = 'currentColor' }: { x: number; y: number; r?: number; fill?: string }) => <ellipse cx={x} cy={y} rx={r * 1.15} ry={r * 0.85} fill={fill} stroke="none" />
const Ring = ({ x, y, r = 10, fill = CARD }: { x: number; y: number; r?: number; fill?: string }) => <ellipse cx={x} cy={y} rx={r * 1.2} ry={r * 0.85} fill={fill} />

// Stretched to undo the squeeze, so a turned die keeps its shape
const Die = ({ x, y, turn, size }: { x: number; y: number; turn: number; size: number }) => (
    <g transform={`translate(${x} ${y}) scale(1.5 1) rotate(${turn}) scale(${size})`}>
        <path d="M0-7L6.5-3.5V3.7L0 7.2L-6.5 3.7V-3.5Z" {...INK} />
        <path d="M-6.5-3.5L0 0L6.5-3.5M0 0V7" stroke={CARD} strokeWidth=".8" />
        <path d="M0-3.5h.01M-4.8-.3v.01M-1.7 4.2v.01M-3.2 2v.01M1.7 1.5v.01M4.9-.3v.01M1.7 4.5v.01M4.9 2.7v.01" stroke={CARD} strokeWidth="1.5" />
    </g>
)
const Mirror = ({ at, children }: { at: number; children: ReactNode }) => <>{children}<g transform={`translate(${2 * at}) scale(-1 1)`}>{children}</g></>

const draw = (children: ReactNode, strokeWidth = 5) => <g transform="translate(-6) scale(.184615)" strokeWidth={strokeWidth}>{children}</g>

const SEVEN = 'M-17-17H17V-6L3 17H-12L2-6H-17Z'
const clubCards = draw(
    <>
        <path d="M93 12L169 42L108 117L26 94Z" />
        <rect x="37" y="28" width="90" height="91" rx="2" fill={CARD} />
        <Suit of="club" x={82} y={75} size={1.05} look="line" width={5} />
    </>,
    5.5,
)
const reels = draw(
    <>
        <rect x="9" y="45" width="166" height="48" rx="7" />
        <path d="M64 45V93M120 45V93M175 76H183V46" />
        <Ring x={183} y={36} r={7} />
        {[37, 92, 148].map((x) => <path key={x} d={SEVEN} transform={`translate(${x} 69)`} strokeWidth="4" />)}
    </>,
)
const car = (
    <>
        <path d="M0 45H26C52 49 68 60 98 63V76H0Z" fill="currentColor" />
        <path d="M0 76V102H40M84 102H98V66" />
        <Ring x={62} y={104} r={15} />
    </>
)
const wreck = draw(
    <>
        <Mirror at={98}>{car}</Mirror>
        <path d="M58 40L68 46L62 26L80 34L84 10L97 28L112 12L116 32L134 26L128 44L138 40M88 48L94 40M108 48L102 40" />
    </>,
    7,
)
const roulette = draw(
    <>
        <path d="M6 58C8 84 44 105 97 105S186 84 188 58M12 74C30 90 58 97 97 97S164 90 182 74" />
        <ellipse cx="97" cy="56" rx="91" ry="32" fill={CARD} />
        <ellipse cx="97" cy="56" rx="74" ry="25" strokeWidth="3" />
        <ellipse cx="97" cy="56" rx="62" ry="20" strokeWidth="10" strokeDasharray="11 4" strokeLinecap="butt" />
        <path d="M97 56L58 62M97 56L136 62M97 56L74 71M97 56L120 71M97 56L62 48M97 56L132 48" strokeWidth="2.5" />
        <path d="M90 58L93 38H101L104 58Z" {...INK} />
        <Ring x={97} y={30} r={6} />
    </>,
    4.5,
)

export const LOBBY_ICONS = {
    cards: clubCards,
    andar: clubCards,
    bolt: draw(
        <>
            <path d="M102 20L107 51L142 56L93 110L88 76L54 72Z" {...INK} />
            <path d="M4 66H28M168 66H191M53 14L61 21M142 14L134 21M53 117L61 110M142 117L134 110" strokeWidth="9" strokeOpacity=".8" />
        </>,
    ),
    teenpatti: draw(
        <>
            <path d="M10 39L55 28L88 105L40 113Z" fill={CARD} />
            <Letter of="A" x={24} y={46} turn={-16} />
            <Suit of="diamond" x={45} y={72} size={0.8} turn={-14} />
            <path d="M47 29L100 23L112 107L60 111Z" fill={CARD} />
            <Letter of="A" x={60} y={37} turn={-7} />
            <Suit of="club" x={84} y={55} size={1.05} turn={-5} />
            <path d="M107 20L188 38L155 109L73 90Z" fill={CARD} />
            <Letter of="A" x={112} y={31} turn={12} />
            <Letter of="A" x={150} y={98} turn={192} />
            <Suit of="heart" x={132} y={65} size={1.05} turn={12} />
        </>,
        4,
    ),
    baccarat: draw(
        <>
            <rect x="37" y="11" width="58" height="53" rx="6" /><rect x="99" y="11" width="60" height="53" rx="6" />
            <rect x="37" y="67" width="58" height="54" rx="6" /><rect x="99" y="67" width="60" height="54" rx="6" />
            <Ring x={54} y={25} r={7} /><Ring x={54} y={51} r={7} /><Ring x={80} y={25} r={7} />
            <path d="M113 20H132V38H116M132 28H144M54 76V88M54 100V111M80 102V111M131 76V89L145 78V91M113 111V98L128 108L144 98V111" />
            <rect x="69" y="39" width="58" height="55" rx="4" fill={CARD} />
            <ellipse cx="98" cy="66" rx="17" ry="13" /><ellipse cx="98" cy="66" rx="7" ry="5" />
        </>,
        4.5,
    ),
    dragon: draw(
        <>
            <path d="M68 20C80 8 98 14 95 29C92 43 71 44 75 53C80 62 102 58 111 45C119 33 133 29 138 40C142 50 129 52 132 58C142 63 158 50 170 40" strokeWidth="6.5" />
            <path d="M48 28L56 14L50 10L64 11L72 6L74 13L84 12L79 22L68 28L58 25L53 32Z" {...INK} />
            <path d="M94 18L103 14M96 30L105 30M74 45L65 44M84 57L82 65M104 52L110 60M120 34L114 28M139 42L148 40M146 60L150 67M170 40L176 38M166 43L172 48M60 30L56 38M80 40L74 34" strokeWidth="3" />
            <path d="M36 77C62 66 98 73 128 70C146 64 166 70 174 84C178 92 170 100 160 97L150 95C149 105 156 113 162 122L148 124C140 114 134 105 128 100C112 105 90 103 74 98C68 107 58 110 52 118L36 120C44 108 42 98 36 92C28 86 22 80 14 86" />
            <path d="M118 100C122 108 118 114 126 121M62 100C66 108 80 110 86 118M54 74L58 86M66 73L70 88M80 73L82 90M94 74L95 90M108 74L107 90M120 73L118 88M134 70L132 82M146 69L150 78M46 88L56 92M164 82V83" strokeWidth="3.5" />
        </>,
        3,
    ),
    sicbo: draw(
        <>
            <path d="M42 102V58C42 32 66 16 99 16S158 32 158 58V102M36 102H164M99 25C122 25 140 36 146 53M52 67V78M52 87V97" />
            <rect x="23" y="107" width="152" height="9" rx="4" />
            <path d="M81 59H115V80H81ZM67 80H99V102H67ZM99 80H131V102H99Z" />
            <ellipse cx="98" cy="70" rx="5" ry="4" />
            <Dot x={77} y={87} r={3} /><Dot x={89} y={95} r={3} /><Dot x={108} y={87} r={3} /><Dot x={122} y={87} r={3} /><Dot x={108} y={95} r={3} /><Dot x={122} y={95} r={3} />
        </>,
    ),
    seven: draw(
        <>
            <path d="M12 38H78V56L56 100H18L38 62H12Z" {...INK} />
            <path d="M85 38V53H98M103 38V48Q103 53 109 53T116 48V38M136 40Q122 36 122 46T136 52M143 38V54M157 38L145 47L158 54M164 38L173 46L182 38M173 46V54" strokeWidth="6" />
            <Suit of="club" x={89} y={69} size={0.5} /><Suit of="heart" x={119} y={69} size={0.5} /><Suit of="spade" x={149} y={69} size={0.5} /><Suit of="diamond" x={174} y={69} size={0.5} />
        </>,
    ),
    wheel: roulette,
    spade: draw(
        <>
            <path d="M65 14L127 19L118 78L56 73Z" fill={CARD} />
            <Suit of="spade" x={99} y={46} size={0.75} turn={6} look="line" width={3} />
            <path d="M33 26L90 39L71 96L14 82Z" fill={CARD} />
            <Suit of="club" x={56} y={58} size={0.95} turn={12} look="line" width={3.5} />
            {[[152, 52], [129, 80], [163, 84], [105, 103]].map(([x, y]) => (
                <g key={x}><ellipse cx={x} cy={y} rx="20" ry="13" fill={CARD} /><Letter of="dollar" x={x} y={y} size={0.85} /></g>
            ))}
        </>,
        3.5,
    ),
    cards32: draw(
        <>
            <rect x="-29" y="-36" width="58" height="72" rx="6" transform="translate(56 52) rotate(-8)" />
            <Letter of="A" x={45} y={31} turn={-8} />
            <Suit of="spade" x={68} y={52} size={0.6} turn={-8} />
            <rect x="-32" y="-37" width="64" height="74" rx="6" transform="translate(130 51) rotate(10)" {...INK} />
            <Letter of="K" x={119} y={25} turn={10} colour={CARD} width={4} />
            <Suit of="spade" x={129} y={52} size={0.65} turn={10} look="cut" />
            <Letter of="K" x={140} y={77} turn={10} colour={CARD} width={4} />
            <path
                d="M25 98H37L31 103Q38 103 37 107T25 109M43 100Q48 96 53 99T44 110H55M84 99Q69 95 69 104T84 109M88 110L95 98L102 110M91 107H99M107 110V98H116Q120 101 116 105H107M113 105L119 110M125 98V110H132Q139 109 139 104T132 98ZM158 99Q146 95 146 101Q147 104 152 104T158 107Q157 112 145 109"
                strokeWidth="4.5"
            />
        </>,
        3.5,
    ),
    lottery: draw(
        <>
            <path d="M66 95L54 118H146L133 95" fill={CARD} />
            <ellipse cx="98" cy="53" rx="64" ry="43" fill={CARD} />
            <ellipse cx="120" cy="39" rx="29" ry="18" transform="rotate(22 120 39)" strokeWidth="3" />
            <path d="M46 34C52 24 62 18 72 19C70 28 60 34 46 34Z" strokeWidth="3" />
            {[[60, 52, 0], [82, 54, 1], [142, 62, 0], [63, 68, 1], [118, 67, 1], [100, 65, 0], [84, 72, 0], [135, 74, 1], [102, 82, 1], [120, 81, 0]].map(([x, y, ink]) => (
                <ellipse key={x} cx={x} cy={y} rx="12" ry="8" strokeWidth="3" fill={ink ? 'currentColor' : CARD} />
            ))}
        </>,
        5,
    ),
    cricketwar: draw(
        <>
            <path d="M48 58V24Q54 18 60 24V58M62 58V24Q68 18 74 24V58M76 58V24Q82 18 88 24V58" />
            <path d="M22 18L58 60M112 18L78 60" strokeWidth="7" />
            <path d="M58 56L18 98L22 110L36 112L76 66ZM78 56L114 98L108 110L96 112L60 66Z" fill={CARD} />
            <ellipse cx="62" cy="90" rx="34" ry="21" fill={CARD} />
            <ellipse cx="60" cy="88" rx="14" ry="9" /><Dot x={60} y={88} r={5} />
            <path d="M30 96C44 106 78 108 94 94" />
            <path d="M98 50L132 42L144 80L110 88Z" fill={CARD} /><path d="M112 46L148 40L156 82L120 86Z" fill={CARD} />
            <path d="M134 42L187 54L170 90L118 78Z" fill={CARD} />
            <Suit of="heart" x={152} y={67} size={0.6} turn={12} look="line" width={3} />
        </>,
        3,
    ),
    swap: draw(
        <>
            <path d="M27 40V56M43 40V56M27 48H43M53 40V56M12 72V87H24M39 76Q29 76 29 82T39 87T49 82T39 76ZM54 76L59 87L65 78L71 87L76 76" strokeWidth="6.5" />
            <path d="M102 99V38M72 63L102 34L132 63M153 31V90M123 67L153 95L183 67" strokeWidth="16" strokeLinejoin="miter" strokeLinecap="butt" />
        </>,
    ),
    show: draw(
        <>
            <path d="M62 14L38 24V63L98 86L159 63V24L98 1L78 8" />
            <path d="M98 13L51 31V57L98 74L146 57V31Z" strokeWidth="4" />
            <path d="M83 35C83 21 114 21 114 35C114 45 98 44 98 54M98 63V64" />
            <path d="M26 2V8M26 14V20M13 11H20M32 11H39M171 2V8M171 14V20M158 11H165M177 11H184M13 37V43M13 50V56M1 46H8M18 46H25M184 37V43M184 50V56M172 46H179M189 46H196" strokeWidth="4" />
            {[30, 98, 166].map((x) => (
                <path key={x} transform={`translate(${x})`} d="M-29 82H29M-22 82Q-20 92-12 92H12Q20 92 22 82M-12 92C-24 98-24 106-12 110H12C24 106 24 98 12 92M-10 110L-20 126M10 110L20 126" />
            ))}
            <path d="M0 128H195" />
        </>,
    ),
    plane: draw(
        <>
            <path d="M168 4C188-5 203 7 194 19C176 42 122 72 94 92L78 104L68 101L58 86L34 79L62 72C84 60 134 20 168 4Z" {...INK} />
            <path d="M27 11L50 0L117 31L84 48ZM125 82L158 56L196 102L180 114ZM80 6C84-3 108-4 107 7L94 13ZM174 66C180 56 197 57 196 67L186 76Z" {...INK} />
            <path d="M5 122L42 97M24 126L54 106" strokeWidth="9" strokeLinecap="butt" />
        </>,
    ),
    mini: draw(
        <>
            <path d="M34 106H8Q2 106 2 101V10Q2 5 8 5H92Q98 5 98 10V60" />
            <Letter of="A" x={17} y={18} />
            <Suit of="spade" x={50} y={50} size={1.1} />
            <path d="M114 3L194 15L160 108L148 106M115 4L172 82M134 6L180 62M155 9L188 42M115 38L134 64" />
            <Die x={97} y={101} turn={0} size={4.2} />
        </>,
    ),
    crash: draw(
        <>
            <Mirror at={98}>
                <path d="M16 57H32C48 57 52 64 64 66L82 70C90 74 91 84 86 92H70M36 92H16M16 73C32 78 46 74 58 66" />
                <Ring x={53} y={92} r={12} />
            </Mirror>
            <path d="M74 50L86 47L80 36L94 40L94 28L104 38L112 28L116 40L128 34L122 46L132 50" />
        </>,
    ),
    crashInstant: wreck,
    pad: draw(
        <>
            <path d="M52 26H142C160 26 166 36 170 50L183 86C187 100 178 107 166 106C154 104 150 90 142 82Q138 77 130 77H64Q56 77 52 82C44 92 40 104 28 106C16 107 8 98 12 86L24 50C28 36 34 26 52 26Z" {...INK} />
            <path d="M60 40V66M41 53H79" stroke={CARD} strokeWidth="10" strokeLinecap="butt" />
            <Dot x={134} y={42} fill={CARD} /><Dot x={134} y={64} fill={CARD} /><Dot x={118} y={53} fill={CARD} /><Dot x={150} y={53} fill={CARD} />
        </>,
    ),
    slots: reels,
    mines: draw(
        <>
            <ellipse cx="73" cy="82" rx="74" ry="49" {...INK} />
            <path d="M104 40L128 28L154 46L136 62Z" {...INK} />
            <path d="M134 42C146 40 142 26 158 24" strokeWidth="8" />
            <path d="M126 9L137 19M153 2L155 12M179 8L168 18M176 28H193M167 36L180 46" strokeWidth="8" />
            <path d="M28 82C30 67 42 57 56 53" stroke={CARD} strokeWidth="7" />
        </>,
    ),
    blackjack: draw(
        <>
            <rect x="81" y="14" width="91" height="84" rx="6" />
            <path d="M104 46L100 36L113 41L125 34L137 41L150 36L146 46Z" strokeWidth="4" />
            <Suit of="heart" x={125} y={64} size={0.75} look="line" />
            <Dot x={93} y={24} r={3} /><Dot x={160} y={89} r={3} />
            <ellipse cx="67" cy="89" rx="43" ry="28" fill={CARD} />
            <ellipse cx="67" cy="89" rx="34" ry="22" strokeWidth="4" strokeDasharray="16 8" /><ellipse cx="67" cy="89" rx="24" ry="16" strokeWidth="3" />
            <Suit of="heart" x={67} y={90} size={0.45} look="line" />
        </>,
        4.5,
    ),
    dice2: draw(<><Die x={58} y={89} turn={-12} size={5.5} /><Die x={137} y={47} turn={14} size={5.7} /></>),
    craps: draw(<><Die x={61} y={39} turn={0} size={5.5} /><Die x={125} y={89} turn={16} size={5.7} /></>),
    colour: draw(
        <>
            <path d="M138 28C122 21 108 18 92 18C48 18 14 41 14 70S48 122 92 122S170 99 170 70C170 62 167 54 162 47" />
            <path d="M112 46C106 44 99 43 92 43C71 43 54 55 54 70S71 97 92 97S130 85 130 70C130 66 129 62 126 59" />
            <path d="M92 18V43M92 97V122M14 70H54M130 70H170M37 34L64 51M37 106L64 89M147 106L120 89M92 58C98 66 104 70 104 76Q103 83 92 83T80 76C80 70 86 66 92 58Z" />
            <path d="M112 60L118 49L148 28L160 36L128 56Z" fill={CARD} /><path d="M140 22L168 42L158 24Q176 26 182 16Q184 8 170 8Q158 10 156 24Z" fill={CARD} />
        </>,
    ),
    rummy: draw(
        <>
            <path d="M9 54L56 33L94 88L50 106Z" fill={CARD} /><path d="M55 33L105 24L124 80L76 96Z" fill={CARD} />
            <path d="M84 36L132 36L122 95L74 90Z" fill={CARD} /><path d="M126 37L185 53L156 106L97 95Z" fill={CARD} />
            <Suit of="diamond" x={141} y={72} size={0.6} turn={12} look="line" />
            <Dot x={26} y={58} r={3} /><Dot x={72} y={42} r={3} /><Dot x={98} y={46} r={3.5} /><Dot x={90} y={80} r={3.5} /><Dot x={134} y={49} r={3} /><Dot x={150} y={94} r={3} /><Dot x={56} y={94} r={3} />
        </>,
        4,
    ),
    virtual: draw(
        <>
            <ellipse cx="98" cy="33" rx="98" ry="21" {...INK} />
            <path d="M38 36H158V60C122 74 74 74 38 60Z" {...INK} />
            <Mirror at={98}><path d="M0 42C6 50 18 54 28 57V98L8 93Q0 91 0 84Z" {...INK} /></Mirror>
            <path d="M56 118V88Q58 73 76 72H120Q138 73 140 88V118H122Q118 103 98 103T74 118Z" {...INK} />
            <Dot x={80} y={89} fill={CARD} /><Dot x={116} y={89} fill={CARD} />
        </>,
    ),
    live: draw(
        <>
            <path d="M70 32H12Q3 32 3 40V92Q3 99 12 99H154Q164 99 164 92V40Q164 32 154 32H94M82 32V32.1M167 53L194 36V94L167 77" />
            <ellipse cx="27" cy="65" rx="8" ry="6" />
            <path d="M54 53V77H69M80 53V77M90 53L101 77L112 53M137 53H123V77H137M123 65H135" strokeWidth="7" />
        </>,
    ),
    amar: draw(
        <>
            <Mirror at={98}>
                <path d="M10 56L34 42L74 94L58 104Z" fill="currentColor" stroke={CARD} />
                <path d="M38 34L66 29V92L74 100Z" fill="currentColor" stroke={CARD} />
            </Mirror>
            <rect x="66" y="24" width="64" height="66" rx="5" fill="currentColor" stroke={CARD} />
            <path d={SUITS.heart} transform="translate(98 58) scale(.72)" fill="none" stroke={CARD} strokeWidth="5.5" />
            <path d="M76 32V38M120 76V82" stroke={CARD} />
        </>,
        4,
    ),
    drumstick: draw(
        <>
            <path d="M104 40L112 56L130 52C126 60 120 64 120 74C118 108 78 130 40 130C10 130 0 118 0 104C2 78 40 58 78 57C92 57 100 50 104 40Z" {...INK} />
            <path d="M118 50L160 21" strokeWidth="15" strokeLinecap="butt" />
            <Dot x={158} y={11} r={13} /><Dot x={180} y={25} r={13} />
            <path d="M160 80V130M122 105H198" strokeWidth="17" strokeLinecap="butt" />
            <path d="M16 98C20 86 32 78 46 74" stroke={CARD} />
        </>,
    ),
    screen: draw(
        <>
            <path d="M84 11H22Q13 11 13 19V82Q13 90 22 90H169Q178 90 178 82V19Q178 11 169 11H108M96 11V11.1M13 79H178M84 90L80 103M108 90L112 103M58 114Q60 103 74 103H118Q132 103 134 114Z" />
            <path d="M31 27H80V39H109V51H67V39H31ZM31 39V63H60V39M31 51H60M45 27V63M60 27V39M80 39V51M96 39V51M96 60H109V70H96ZM124 25V69M134 60H136M144 60H164" strokeWidth="4" />
            <Suit of="heart" x={150} y={38} size={0.5} look="line" />
        </>,
    ),
    ferris: draw(
        <>
            <path d="M97 61L56 128M97 61L138 128M40 128H154" />
            <ellipse cx="97" cy="61" rx="68" ry="44" />
            <path d="M97 14V108M22 61H172M46 28L148 94M148 28L46 94" strokeWidth="4" />
            {[[97, 8], [97, 114], [15, 61], [180, 61], [40, 24], [154, 24], [40, 98], [154, 98]].map(([x, y]) => <Ring key={`${x} ${y}`} x={x} y={y} r={8} />)}
            <Dot x={97} y={61} r={9} />
        </>,
        4.5,
    ),
    card: draw(
        <>
            <path d="M120 9H187V123H84M134 23H171V107H152" />
            <path d="M10 22L112 3L158 105L58 127Z" fill={CARD} />
            <Suit of="heart" x={84} y={62} size={1} turn={-14} look="line" width={5} />
            <Dot x={28} y={29} r={3.5} /><Dot x={142} y={99} r={3.5} />
        </>,
        6,
    ),
    bingo: draw(
        <>
            <Mirror at={98}><path d="M4 17L30 11V94Z" {...INK} /></Mirror>
            <rect x="35" y="0" width="127" height="101" rx="4" {...INK} />
            <rect x="50" y="4" width="97" height="21" rx="3" {...CUT} /><path d="M66 14H131" />
            {[33, 52, 71].map((y) => [52, 77, 102, 127].map((x) => <rect key={`${x} ${y}`} x={x} y={y} width="18" height="13" {...CUT} />))}
            <ellipse cx="52" cy="111" rx="23" ry="17" fill={CARD} /><ellipse cx="144" cy="111" rx="23" ry="17" fill={CARD} />
            <ellipse cx="98" cy="111" rx="25" ry="18" fill="currentColor" stroke={CARD} />
            <path d="M45 106Q52 99 58 106T45 119H60M136 104H152L142 119" /><path d="M90 104H105L98 110Q108 112 104 117T90 118" stroke={CARD} />
        </>,
        4.5,
    ),
    knot: draw(
        <>
            <rect x="67" y="3" width="61" height="124" rx="30" /><rect x="84" y="17" width="27" height="96" rx="13" />
            <path d="M118 38L142 24H188M124 46L146 34H188M76 92L54 97H8M70 84L50 87H8" />
            <rect x="44" y="44" width="110" height="15" rx="7" fill={CARD} /><rect x="44" y="59" width="110" height="15" rx="7" fill={CARD} /><rect x="50" y="74" width="98" height="10" rx="5" fill={CARD} />
        </>,
    ),
    bow: draw(
        <>
            <Mirror at={97}>
                <path d="M76 43C54 26 28 13 2 18V95C24 84 50 86 76 73M2 36C26 34 50 42 76 52M6 72C26 66 48 66 70 64M80 74L40 106L60 105L70 113L94 80" />
            </Mirror>
            <rect x="76" y="40" width="42" height="34" rx="6" fill={CARD} />
        </>,
        6,
    ),
    felt: draw(
        <>
            <rect x="30" y="35" width="134" height="58" rx="28" strokeWidth="3.5" /><rect x="39" y="41" width="116" height="46" rx="22" strokeWidth="2.5" /><rect x="50" y="48" width="94" height="32" rx="15" strokeWidth="3.5" />
            <path d="M80 27Q82 15 97 15T114 27ZM80 101Q82 113 97 113T114 101ZM22 50Q4 52 4 64T22 78ZM172 50Q190 52 190 64T172 78Z" {...INK} />
            <Mirror at={97}><path d="M32 36Q30 18 62 16L64 24Q44 26 40 36ZM32 92Q30 110 62 112L64 104Q44 102 40 92Z" strokeWidth="3" /></Mirror>
        </>,
    ),
    burst: draw(
        <>
            <path d="M2 28L62 50V22L79 44L90 3L98 38L118 24L116 42L152 28L130 52L190 45L134 63L182 78L138 80L182 124L120 98L112 126L98 100L78 118L76 96L28 124L54 90L4 95L52 74L18 68L54 61Z" {...INK} />
            <path d="M40 70L82 71L74 86L108 64L102 82L156 48" stroke={CARD} strokeWidth="4" />
        </>,
    ),
    fast: draw(
        <>
            <path d="M60 36C72 26 94 20 121 20C158 20 186 40 186 64S158 107 121 107C98 107 80 102 68 92M168 48C182 74 160 98 132 100" />
            <path d="M0 51H72M14 65H88M0 79H72M38 107H150M170 107H195" />
            <Ring x={135} y={38} r={6} /><Ring x={156} y={41} r={6} /><Ring x={134} y={54} r={6} />
        </>,
    ),
    chart: draw(
        <>
            <path d="M22 24V104H174M22 31H37M22 46H37M22 62H37M22 76H37M22 90H37M24 102L44 80L73 91L75 68L118 60L152 37" strokeWidth="4" />
            {[[44, 80], [73, 91], [75, 68], [118, 60], [152, 37]].map(([x, y]) => <Ring key={`${x} ${y}`} x={x} y={y} r={5} />)}
            <path d="M63 29V52Q64 59 84 59T105 52V29M63 36Q66 43 84 43T105 36M63 44Q66 51 84 51T105 44" strokeWidth="3.5" /><ellipse cx="84" cy="29" rx="21" ry="6" strokeWidth="3.5" fill={CARD} />
        </>,
    ),
    sofa: draw(
        <>
            <rect x="13" y="11" width="132" height="35" /><path d="M24 36L52 37L82 27L100 32L122 21L136 27" strokeWidth="4" />
            <path d="M19 74V68Q20 61 32 61H60Q71 61 71 70V88M71 70Q72 61 84 61H110Q122 61 122 72V80M20 102H2V84Q3 76 13 76T24 86V92H94V101H24M4 104V119M22 104V119H88M34 110H80" />
            <path d="M190 48C174 44 164 54 158 72C152 90 138 92 116 92C104 93 106 102 118 104H160C178 98 194 72 190 48ZM124 106L114 120M158 106L176 120M128 113H162" />
        </>,
    ),
    pillar: draw(
        <>
            <rect x="52" y="10" width="91" height="11" /><rect x="62" y="21" width="72" height="13" />
            <path d="M73 34V66M73 80V110M121 34V66M121 80V110M85 43V60M97 43V60M109 43V60M88 110V74H106V110M97 84V110" />
            <Ring x={73} y={73} r={8} /><Ring x={121} y={73} r={8} /><rect x="27" y="110" width="140" height="11" />
        </>,
    ),
    fan: draw(
        <>
            <path d="M2 48L28 32L130 108L104 126Z" fill={CARD} /><path d="M27 31L56 17L128 104L104 124Z" fill={CARD} /><path d="M56 16L92 7L118 100L104 122Z" fill={CARD} />
            <rect x="93" y="3" width="101" height="102" rx="7" fill={CARD} />
            <Letter of="A" x={106} y={15} /><Letter of="A" x={181} y={80} /><Suit of="club" x={106} y={28} size={0.32} /><Suit of="club" x={181} y={93} size={0.32} />
            <Letter of="K" x={68} y={25} turn={-16} size={0.8} /><Suit of="diamond" x={74} y={36} size={0.32} /><Suit of="diamond" x={50} y={46} size={0.32} /><Suit of="club" x={34} y={66} size={0.4} turn={-30} /><path d="M37 34L44 39M16 50L24 54" />
            <Suit of="spade" x={143} y={54} size={0.85} look="line" />
        </>,
        4,
    ),
    cardStack: draw(
        <>
            <path d="M37 18L142 0L171 88L112 104V32Q112 24 104 24H40Z" {...INK} />
            <path d="M160 28L195 40L176 74ZM116 113L160 105L138 129Z" {...INK} />
            <rect x="0" y="31" width="104" height="98" rx="5" {...INK} />
            <path d={SUITS.diamond} transform="translate(52 81) scale(1.1 .85)" fill="none" stroke={CARD} strokeWidth="6" />
            <rect x="17" y="43" width="12" height="13" {...CUT} /><rect x="74" y="104" width="12" height="13" {...CUT} />
        </>,
    ),
    pachinko: draw(
        <>
            <path d="M20 26V122Q21 129 32 129H164Q175 129 175 122V10Q174 3 164 3H32Q20 4 20 14M20 102H175M70 18H56Q44 18 44 28V80Q45 88 56 88H140Q152 88 152 80V28Q152 18 140 18H86M80 100V94H116V100" />
            <path d="M42 4Q51 16 60 4M65 4Q74 16 83 4M88 4Q97 16 106 4M112 4Q121 16 130 4M135 4Q144 16 153 4M62 28H78M62 36H78M116 28H132M116 36H132M74 76H120" strokeWidth="4" />
            <Ring x={97} y={45} r={8} /><Ring x={73} y={60} r={8} /><Ring x={121} y={60} r={8} />
            {[51, 74, 97, 121, 144].map((x) => <Ring key={x} x={x} y={115} r={6} />)}
        </>,
    ),
    scratch: draw(
        <>
            <path d="M112 95H16V88Q24 85 16 80Q24 76 16 71Q24 67 16 62Q24 58 16 53Q24 49 16 44Q24 40 16 35Q24 31 16 26V21H164V26Q156 31 164 35Q156 40 164 44Q156 49 164 53Q156 58 164 62M38 54Q44 65 38 76H112M38 54H138L146 62M28 30H152V46" />
            {[58, 89, 120].map((x) => <path key={x} transform={`translate(${x} 40)`} d="M0-7L3-2L10-2L5 2L7 7L0 4L-7 7L-5 2L-10-2L-3-2Z" strokeWidth="3" />)}
            {[69, 91, 113].map((x) => <Letter key={x} of="dollar" x={x} y={65} size={0.9} />)}
            <g transform="rotate(-14 144 90)"><path d="M112 90V97Q114 112 144 112T177 97V90" fill={CARD} /><ellipse cx="144" cy="90" rx="33" ry="16" fill={CARD} /><path d="M128 92L146 82M142 96L158 87" strokeWidth="3" /></g>
        </>,
        3.5,
    ),
    laptop: draw(
        <>
            <path d="M52 43H22V108H174V43H158" strokeWidth="9" strokeLinejoin="miter" strokeLinecap="butt" /><path d="M8 115H188L176 127H20Z" {...INK} />
            <path d="M24 32L44 20L98 78L88 80ZM42 20L62 10L98 72L90 78ZM60 10L80 5L100 66L94 76ZM80 5L128 8L100 72Z" fill="currentColor" stroke={CARD} strokeWidth="3" />
            <rect x="95" y="13" width="61" height="64" rx="5" fill="currentColor" stroke={CARD} strokeWidth="4" />
            <Suit of="club" x={125} y={45} size={0.75} look="cut" /><Suit of="club" x={107} y={24} size={0.3} look="cut" /><Suit of="club" x={143} y={66} size={0.3} look="cut" />
            <rect x="71" y="89" width="50" height="10" rx="2" {...INK} />
        </>,
    ),
} satisfies Record<string, ReactNode>
