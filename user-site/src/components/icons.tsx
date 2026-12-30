import type { ReactNode } from 'react'
import { LOBBY_ICONS } from './lobbyIcons'

// A solid ball with its seams cut out in the background colour
const solid = (seams: string, width = 1.500) => (
    <>
        <circle cx="12" cy="12" r="11.800" fill="currentColor" stroke="none" />
        <path d={seams} stroke="var(--icon-cut, #fff)" strokeWidth={width} strokeLinecap="butt" />
    </>
)

// A Font Awesome Free 5 solid icon (CC BY 4.0, fontawesome.com), centred in the box
const solidGlyph = (width: number, d: string) => (
    <path d={d} transform={`translate(${12 - (width * 3) / 128}) scale(.046875)`} fill="currentColor" stroke="none" />
)

// A hand pointing down (Font Awesome Free 5, CC BY 4.0)
const POINT = 'M91.826 467.2V317.966c-8.248 5.841-16.558 10.57-24.918 14.153C35.098 345.752-.014 322.222 0 288c.008-18.616 10.897-32.203 29.092-40 28.286-12.122 64.329-78.648 77.323-107.534 7.956-17.857 25.479-28.453 43.845-28.464l.001-.002h171.526c11.812 0 21.897 8.596 23.703 20.269 7.25 46.837 38.483 61.76 38.315 123.731-.007 2.724.195 13.254.195 16 0 50.654-22.122 81.574-71.263 72.6-9.297 18.597-39.486 30.738-62.315 16.45-21.177 24.645-53.896 22.639-70.944 6.299V467.2c0 24.15-20.201 44.8-43.826 44.8-23.283 0-43.826-21.35-43.826-44.8zM112 72V24c0-13.255 10.745-24 24-24h192c13.255 0 24 10.745 24 24v48c0 13.255-10.745 24-24 24H136c-13.255 0-24-10.745-24-24zm212-24c0-11.046-8.954-20-20-20s-20 8.954-20 20 8.954 20 20 20 20-8.954 20-20z'

// 24×24 line icons, coloured by the text around them
const ICONS = {
    cricket: <><circle cx="12" cy="12" r="12" fill="currentColor" stroke="none" /><path d="M6.500 1C8.700 8.300 15 14.700 23.400 17M5 2.100C7.200 9.600 13.700 16.200 22.500 18.700M2.300 5C4.500 12.400 11 19.200 19.700 21.700M1.300 6.700C3.500 13.900 9.800 20.600 18.200 23" stroke="var(--icon-cut, #fff)" strokeWidth="0.900" strokeDasharray="1.500 0.500" strokeLinecap="butt" /></>,
    football: <><circle cx="12" cy="12" r="12" fill="currentColor" stroke="none" /><path d="M12.8 6.9L12.7 3.9L15.4 2.4L18.1 3.7L20.0 5.9L19.5 8.9L16.6 9.6zM17.1 11.2L19.9 10.1L22.1 12.2L21.8 15.2L20.3 17.8L17.3 18.1L15.7 15.6zM14.3 16.6L16.2 18.9L14.9 21.7L12.0 22.3L9.1 21.7L7.8 18.9L9.7 16.6zM8.3 15.6L6.7 18.1L3.7 17.8L2.2 15.2L1.9 12.2L4.1 10.1L6.9 11.2zM7.4 9.6L4.5 8.9L4.0 5.9L5.9 3.7L8.6 2.4L11.3 3.9L11.2 6.9z" fill="var(--icon-cut, #fff)" stroke="none" /></>,
    tennis: solid('M10.800 0C10.900 7.200 16.500 13.200 24 13.400M0 10.600C7.500 10.800 13.100 16.800 13.200 24', 1.700),
    fantasy: <><path d="M.500 2.300h5.300l1.500 21.200H3.300zM10 2.300h4v21.200h-4zM18.200 2.300h5.300l-2.800 21.200h-4zM1.500.500h5.200v1.200H1.500zM9.500.500h5v1.200h-5zM17.300.500h5.200v1.200h-5.200z" fill="currentColor" stroke="none" /><circle cx="12" cy="13.500" r="6.300" fill="currentColor" stroke="var(--icon-cut, #fff)" strokeWidth="1.100" /><path d="M8.200 9.700c2.900 1 6 4.200 7 7.300M10.300 8.500c2.600 1 5.500 3.900 6.500 6.600" stroke="var(--icon-cut, #fff)" strokeWidth="0.900" /></>,
    cock: (
        <g transform="translate(11.500 13) scale(.36 .32)" stroke="none">
            <path d="M-22 6c-20-4-26-26-18-40 2 10 8 14 14 16-2-8 0-16 6-20 0 12 6 20 12 28z" fill="#3b7d8c" />
            <path d="M-26 4C-22 26 0 32 16 22 28 14 26-4 22-18l-14-4C4-8-8-4-26 4z" fill="#dd8a62" />
            <path d="M6-20c0-14 20-16 22-2 1 8-2 14-6 18L6-8z" fill="#e79a72" />
            <path d="M10-30c0-8 5-8 6-3 1-7 7-6 6 1 4-4 8 0 4 6l-8 4zM27-15c5 2 5 9 1 11-4-2-4-8-1-11z" fill="#e23b32" />
            <path d="M28-24l12 4-11 4z" fill="#ffc83d" /><circle cx="21" cy="-23" r="2.500" fill="#16181d" />
            <path d="M-14 6c8 10 22 8 26-2" fill="none" stroke="#b5643f" strokeWidth="4" />
            <path d="M-2 26v14h-8M10 24v16H2" fill="none" stroke="#ffc83d" strokeWidth="4" />
        </g>
    ),
    predix: (
        <g stroke="none">
            <path d="M6 4.500C6 1.800 8 .300 11 .300s5 1.500 5 4.200z" fill="#c22a37" /><path d="M2.500 4h17v20h-17z" fill="#d93445" />
            <path d="M18.800 8h2.800V4.500h1.200V9.500h-4z" fill="#c9ced6" /><circle cx="22.200" cy="4" r="1.700" fill="#f4f4f4" />
            <path d="M4.500 5.500h4v6h-4zM9 5.500h4v6H9zM13.500 5.500h4v6h-4z" fill="#fff" /><path d="M6 6.700h1.300v3.600H6zM10.400 6.700h1.300v3.600h-1.300zM14.900 6.700h1.300v3.600h-1.300z" fill="#c22a37" />
            <path d="M3.500 13.200h15v1.300h-15z" fill="#fff" /><path d="M4 16h5v2H4zM13 16h5v2h-5z" fill="#fff" /><path d="M10 16h2v2h-2z" fill="#ffd257" />
            <path d="M6 20.200h10v2.600H6z" fill="#7a1420" />
        </g>
    ),
    horse: <g transform="translate(12 12) scale(1.550 1.250) translate(-12 -11.300)"><><path d="M23 9.200l-2.600-2-.400-1.700-1.300 1.200c-2 .300-3.300 1.500-4.300 3-2.200.300-4.400-.200-6.400.300-2 .500-3.300 1.300-4 2.800L.800 14.500l3-.200c.200.900.700 1.500 1.300 2L2.500 19l1.100.900 3.500-2.700 1.800-1.800c1.700.600 3.500.700 5.200.100l1.700 1.900 3.500.400 1 1.900 1.200-.600-1.200-2.700-2.900-.500-.700-1.900c1.200-1.200 1.700-2.800 2.100-4.300l2.500.700z" fill="currentColor" stroke="none" /><path d="M8.500 9.200l2.600-4 3.100.200 1.900 2-1.400.900-1.500-1.200-1.500 2.300z" fill="currentColor" stroke="none" /><circle cx="15.200" cy="4" r="1.500" fill="currentColor" stroke="none" /></></g>,
    dog: <g transform="translate(12 12) scale(1.650 1.200) translate(-11.500 -11.500)"><path d="M2 5.600L5.600 3.500l1 .100.800-1.100.600 1.800c.500 2.300 1.500 3.900 3.200 4.900 2.500 1 5-.200 7.300.900 1.500.700 1.900 2 1.700 3.400l2.500 4.600-.700.700-1.700-2 .500 1.900-.600 3.300h-1.500l.500-3-2.200-2.700-1.600.4.200 2.100-1 3.200h-1.500l.700-3.300-.500-2.800c-1.700.100-3-.100-4.400-.700l.600 6.800H8l-.800-6.900C5.800 13.200 6.200 9.600 5.500 7.300l-3.200-.200z" fill="currentColor" stroke="none" /></g>,
    other: <g strokeWidth="1.300"><path d="M15.500 5.200l4 1.200c1 .300 1.500 1.300 1.200 2.300l-3 9.300-5.500 2M19.500 9.700l2.500 1.600c.900.600 1.200 1.700.600 2.600L17.500 21l-5 .700" /><rect x="4" y="0.800" width="12.500" height="16.500" rx="2" fill="var(--icon-cut, #fff)" /><path d="M10.300 4.700l3 4.200-3 4.200-3-4.200z" /><circle cx="5.700" cy="18.300" r="5" fill="var(--icon-cut, #fff)" /><circle cx="5.700" cy="18.300" r="2.400" /><path d="M5.700 13.300v2.500M5.700 20.800v2.500M.700 18.300h2.500M8.200 18.300h2.500" /></g>,
    binary: <g strokeWidth="1.300">{[0, 180].map((turn) => <g key={turn} transform={`rotate(${turn} 12 12)`}><path d="M3.400 13.300V6.300H1L5.800.900l4.800 5.400H8.200v7" /><circle cx="5.800" cy="18.200" r="5.100" /><circle cx="5.800" cy="18.200" r="2.600" fill="currentColor" stroke="none" /></g>)}</g>,
    kabaddi: <><g stroke="none" fill="currentColor"><ellipse cx="10.700" cy="2.700" rx="2" ry="2.700" /><ellipse cx="11.400" cy="8" rx="2" ry="2.600" /></g><path d="M7.700 5.500c-1.200 3.200 0 5.500 2.600 6.700M14.700 8.500c.300 2.500-1 4.200-4 4.700M4.300 12l-.500 5-2.500 6M7 12.200l2.200 4-1.300 7M15.700 12.200l-.700 4 2.700 7M19 12l.900 5 2.900 6" strokeWidth="2" /></>,
    politics: <><path d="M2.300 6H4v4.500h16V6h1.700l1.800 6.800H.500zM1.300 14.700h21.400V24H1.300zM6.200 0h11.600v9H6.200z" fill="currentColor" stroke="none" /><path d="M9.300 4.600l2 2 3.700-4" stroke="var(--icon-cut, #fff)" strokeWidth="1.300" /></>,
    basketball: solid('M.500 8C7 7.800 12.500 5 15.500.500M7.500 1C14.500 5 21 12 23.500 16M19.500 2.800C12 7.500 6.500 14 4 21M12.500 24C12.800 17 15 11 19 8.700c1.700-1 3.500-.200 4.700 1.300', 1.100),
    baseball: <g strokeWidth="1.200"><circle cx="17" cy="5.500" r="4.700" /><path d="M14 2.200c1.500 2 1.500 4.700 0 6.700M20 2.200c-1.500 2-1.500 4.700 0 6.700" strokeWidth="1" /><path d="M1 1.300c1.200-1.200 2.800-.900 3.900.100L20.800 20l-1.700 1.700L1.100 5.300C0 4.200-.100 2.500 1 1.300zM18.700 22.300l3.400-3.600 1.400 1.400-3.400 3.400zM12.500 14.300l2.800-2.900M15 16.500l2.700-2.800M17.300 18.500l2.500-2.500" /><path d="M.800 9C.500 16.500 5 22.500 12 23.300M3.300 10.500c.200 4.700 2.700 8.700 6.500 10.700" /></g>,
    tabletennis: <><path d="M20.500 21.800L14 14.500" strokeWidth="3" /><circle cx="16.300" cy="7.700" r="7.700" fill="currentColor" stroke="none" /><path d="M3.500 21.800L10 14.500" stroke="var(--icon-cut, #fff)" strokeWidth="4.600" /><path d="M3.500 21.800L12 12.500" strokeWidth="3" /><circle cx="8.200" cy="9.700" r="8.300" fill="currentColor" stroke="var(--icon-cut, #fff)" strokeWidth="1" /><circle cx="12" cy="22" r="1.900" fill="currentColor" stroke="none" /></>,
    volleyball: <g strokeWidth="1.300"><circle cx="12" cy="12" r="11.300" />{[0, 120, 240].map((turn) => <path key={turn} transform={`rotate(${turn} 12 12)`} d="M12 12C8.500 9.500 7.500 5.500 8.800 1.200M15.400 10.900C12.600 8.600 11.600 4.800 12.600.800M19.200 11.900C16.800 9.600 15.700 5.800 16.600 1.800" />)}</g>,
    hockey: <><path d="M2.600.300L6 4.300l4-.300L12.700.500l-.500 4.700c0 3.200 1.500 5.300 4.500 7l4.900 2.300c1.700.900 2.400 2.500 2 4.100H2.300C.900 17 .500 15 .700 13.200 1 11 2.500 9.200 2.800 6.500z" fill="currentColor" stroke="none" /><path d="M9 7.200h.100M10 9.700h.100M12 12h.100M14.500 13.800h.100M17.300 15.200h.100" stroke="var(--icon-cut, #fff)" strokeWidth="1.300" /><path d="M1 20.500h22M5.500 20.500V23M17.500 20.500V23M1.500 23.200h18c1.800 0 3-.400 3.800-1.200" strokeWidth="1.400" strokeLinecap="butt" /></>,
    rugby: solid('M12 12c0-5 2.300-9 7-10.800M12 12c4.500 2.400 9 2 11.800-1M12 12c-4.500 2.400-6 7.300-4.500 11.800M12 12C7.500 9.600 3 10.300 0 13'),
    mma: <><path d="M7 2.500h9a3.500 3.500 0 0 1 3.500 3.500v6c0 2-1.200 3.500-3 4v1H7V15H6a2 2 0 0 1-2-2V5.500a3 3 0 0 1 3-3zM7 18.500h9.500V22H7z" fill="currentColor" stroke="none" /><path d="M9 6h6.500v4.500H9z" fill="var(--icon-cut, #116257)" stroke="none" /></>,
    darts: <><circle cx="11" cy="13" r="8" /><circle cx="11" cy="13" r="4" /><path d="M11 13l8-8M17 3v4h4" /></>,

    // A bank: the mark by a phone's balance
    bank: <path d="M12 .800L23 6.300V8.800H1V6.300zM2.500 10.300h3.200v8.200H2.500zM7.600 10.300h3.200v8.200H7.600zM13.200 10.300h3.200v8.200h-3.200zM18.300 10.300h3.200v8.200h-3.200zM1 20h22v3.200H1z" fill="currentColor" stroke="none" />,
    // The sidebar rows: a piggy bank with a coin going in, and a coin over an open hand
    deposit: <g fill="currentColor" stroke="none"><path d="M5.200 5.300a3.600 3.600 0 0 1 7.200 0z" /><path fillRule="evenodd" d="M3.300 12.500a9 6.800 0 1 0 18 0 9 6.800 0 1 0-18 0zM16.250 11.800a.950.950 0 1 0 1.900 0 .950.950 0 1 0-1.900 0z" /><path d="M15.200 7.300l2.600-3.900c.300-.400.900-.300 1 .200l.900 4.600zM19.300 9.800h2c.700 0 1.200.500 1.200 1.200v3c0 .700-.500 1.200-1.200 1.200h-2z" /><rect x="5" y="16.200" width="4.600" height="5.800" rx="2.100" /><rect x="13.800" y="16.200" width="4.600" height="5.800" rx="2.100" /><path d="M3.800 10.400c-1.500.200-2.900-.800-2.900-2.200 0-.900.700-1.600 1.500-1.600" fill="none" stroke="currentColor" strokeWidth="1.200" /></g>,
    withdraw: <><circle cx="15.200" cy="7.100" r="5.500" fill="currentColor" stroke="none" /><path d="M17.300 5.100c-.500-.700-1.300-1-2.200-1-1.300 0-2.300.700-2.300 1.700 0 2.200 4.600 1.200 4.600 3.300 0 1-1 1.800-2.400 1.800-1 0-1.900-.400-2.400-1.100M15.100 3v1.100M15.100 10.900v1.100" stroke="var(--icon-cut, #f00)" strokeWidth="1.200" strokeLinecap="butt" /><path d="M1.500 13.100h2.800v7.700H1.500zM5 13.700c2-1.200 4.200-1.400 6.200-.700l3.400 1.300c1 .400.800 1.900-.300 1.900h-4.100v.700h4.400l6.200-2.800c1.200-.500 2.200.800 1.300 1.700l-5.700 4.800c-.800.600-1.800.900-2.800.700L5 19.800z" fill="currentColor" stroke="none" /></>,
    // The header buttons: the same two pictures drawn in outline, the hand with a rising arrow
    depositLine: <g strokeWidth="1.300"><circle cx="13.100" cy="4.300" r="3" /><path d="M3.200 11.600L1.600 12v3.200l1.800.400c.600 1.600 1.600 2.800 2.800 3.600v2.200h3l.200-1c1.600.400 3.800.400 5.400 0v1h3v-2c2-1.400 3.200-3.400 3.200-5.600 0-3.200-2.800-5.600-6.400-5.900-2.400-.200-5.200.100-7 1L6.200 6.600l-.600 3.200c-1.200.600-2 1.200-2.400 1.800z" /><circle cx="6.700" cy="11.400" r=".500" fill="currentColor" /><path d="M21.200 14c1-.200 1.500-1 1-1.800" /></g>,
    withdrawLine: <g strokeWidth="1.100"><path d="M1.470 11.070L8.600 3.940l4.600 4.600 5.950-5.950-.810-.810L21.800 1l-.780 3.460-.810-.810-7.010 7.010-4.600-4.600-6.070 6.070z" /><path d="M.900 16.400h2.500v7H.900M3.400 17.400c2.200-1.400 4.600-1.900 7-1.400l4.600 1.100c1.200.300 1.100 2-.100 2h-4.500M14.900 19.100l5.500-2.400c1.300-.500 2.400.800 1.500 1.700l-4.500 3.500c-.800.600-1.900.900-2.900.700l-11.100-.200" /></g>,
    home: <path d="M12 2.800L.900 12.100l1.400 1.700L12 5.700l9.700 8.100 1.400-1.700-4.100-3.400V3.600h-3.200v2.400zM4.500 13.500v7.700h5.400v-5.400h4.200v5.400h5.400v-7.700L12 7.300z" fill="currentColor" stroke="none" />,
    search: <><circle cx="10" cy="10" r="6" strokeWidth="3" /><path d="M15 15l6 6" strokeWidth="3.600" /></>,
    zoom: <><circle cx="10" cy="10" r="7" strokeWidth="2.600" /><path d="M15.500 15.500L21 21" strokeWidth="3.400" /><path d="M10 7v6M7 10h6" strokeWidth="2.200" /></>,
    // The stadium scoreboard: a batter's helmet, the striker's bat and the bowler's ball, in colour
    helmet: <g strokeWidth="1.300"><path d="M3 13.200C3 7.400 7.300 3.200 12.800 3.200c5.300 0 9.200 3.900 9.200 9.200v2.800h-8.700l-1 3.300H6.400C4.300 18.500 3 16.600 3 13.200z" fill="#00eacf" stroke="#1b1b1b" /><path d="M2.200 12.400h11.400M6.500 15.200l-1.300 5.600M10 15.200l-.600 5.600M4.800 20.800h7.300" stroke="#1b1b1b" /><circle cx="17.800" cy="10.800" r="1.300" fill="#1b1b1b" stroke="none" /></g>,
    bat: <g transform="rotate(45 12 12)" strokeWidth="1.200" stroke="#1b1b1b"><rect x="8.800" y="9" width="6.400" height="14.200" rx="2" fill="#c54031" /><rect x="10.900" y=".600" width="2.200" height="8.400" rx=".800" fill="#00a9e4" /><path d="M11 3.200h2M11 5.400h2" stroke="#00eacf" strokeWidth=".900" /></g>,
    ball: <><circle cx="12" cy="12" r="11" fill="#c54031" stroke="none" /><path d="M8.200 2.600c3 4.600 3 14.200 0 18.800M15.800 2.600c-3 4.600-3 14.200 0 18.800" stroke="#fff" strokeWidth="1.100" strokeDasharray="1.600 1.300" strokeLinecap="butt" /></>,
    // The screen by "live stream started", wider than the match rows' one
    // Bar chart over the word SCORE: the phone match page's scoreboard toggle
    scoreChart: <><path d="M3.300 15.600h17.400" strokeWidth="1.300" /><path d="M5.600 15V9.600M9.900 15V4.800M14.200 15V3M18.500 15V7.400" strokeWidth="3.300" strokeLinecap="butt" /><text x="12" y="21.900" textAnchor="middle" fontSize="5.600" fontWeight="700" fill="currentColor" stroke="none" letterSpacing=".2">SCORE</text></>,
    // A small open chevron for the phone scoreboard's over row
    chevronLeft: <path d="M14 7.500 9.500 12l4.500 4.500" strokeWidth="1.500" />,
    chevronRight: <path d="M10 7.500 14.500 12 10 16.500" strokeWidth="1.500" />,
    liveTv: <><rect x="1.100" y="3" width="21.800" height="14.300" rx="1.200" strokeWidth="2.300" /><path d="M6.500 21h11" strokeWidth="2.600" /></>,
    tv: <><rect x="2" y="4" width="20" height="13" rx="1.500" strokeWidth="2.400" /><path d="M7 21h10" strokeWidth="2.400" /></>,
    pin: <path d="M8 3h8M9 3v7l-3 4h12l-3-4V3zM12 14v7" />,
    game: <path d="M7.600 5h8.800c2.300 0 3.900 1.400 4.500 3.600l1.900 7.300c.600 2.300-.800 3.600-2.300 3.600-1.100 0-1.800-.500-2.500-1.200L15.500 15.800h-7L6 18.300c-.700.700-1.400 1.200-2.500 1.200-1.500 0-2.900-1.300-2.300-3.600l1.900-7.300C3.700 6.400 5.300 5 7.600 5zm-.100 2.600v1.700H5.800v1.600h1.700v1.700h1.600v-1.700h1.700V9.300H9.100V7.600zm8.600-.200a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200zm-2 2.200a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200zm4 0a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200zm-2 2a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200z" fill="currentColor" stroke="none" fillRule="evenodd" />,
    info: <><circle cx="12" cy="12" r="11" fill="currentColor" stroke="none" /><path d="M12 10.500V17M12 6.500v1" stroke="var(--info-mark, #31756b)" strokeWidth="3" /></>,
    chevron: <path d="M4 8l8 8 8-8" strokeWidth="5" />,
    plus: <><rect x="2.500" y="2.500" width="19" height="19" rx="2" strokeWidth="2.400" /><path d="M12 7.500v9M7.500 12h9" strokeWidth="2.800" /></>,
    minus: <><rect x="2.500" y="2.500" width="19" height="19" rx="2" strokeWidth="2.400" /><path d="M7.500 12h9" strokeWidth="2.800" /></>,
    next: <path d="M8.500 4l8 8-8 8" strokeWidth="3" />,
    login: solidGlyph(512, 'M416 448h-84c-6.6 0-12-5.4-12-12v-40c0-6.6 5.4-12 12-12h84c17.7 0 32-14.3 32-32V160c0-17.7-14.3-32-32-32h-84c-6.6 0-12-5.4-12-12V76c0-6.6 5.4-12 12-12h84c53 0 96 43 96 96v192c0 53-43 96-96 96zm-47-201L201 79c-15-15-41-4.5-41 17v96H24c-13.3 0-24 10.7-24 24v96c0 13.3 10.7 24 24 24h136v96c0 21.5 26 32 41 17l168-168c9.3-9.4 9.3-24.6 0-34z'),
    close: <path d="M5 5l14 14M19 5L5 19" strokeWidth="4.600" />,
    point: solidGlyph(384, POINT),
    // A hand pointing right: the Cockfight bar by a match
    pointRight: <g stroke="none"><rect x=".600" y="9.600" width="3.600" height="11.600" rx=".600" fill="currentColor" /><path d="M5 10.500c0-1 .600-1.700 1.500-2.100l4-3.200c.800-.600 2-.400 2.400.500.300.700 0 1.400-.600 1.900h9.300c1 0 1.800.800 1.800 1.800s-.800 1.800-1.800 1.800H15c.800.200 1.300.900 1.300 1.700 0 .900-.700 1.600-1.600 1.600.700.300 1.100.900 1.100 1.600 0 .900-.700 1.600-1.600 1.600.600.300.900.900.900 1.500 0 .900-.700 1.600-1.600 1.600H7.600C6.200 20.800 5 19.600 5 18.200z" fill="currentColor" /><path d="M11 11.200h4M11.200 14.500h3.500M11.400 17.700h2.800" stroke="var(--icon-cut, #000)" strokeWidth=".700" /></g>,
    user: solidGlyph(448, 'M224 256c70.7 0 128-57.3 128-128S294.7 0 224 0 96 57.3 96 128s57.3 128 128 128zm89.6 32h-16.7c-22.2 10.2-46.9 16-72.9 16s-50.6-5.8-72.9-16h-16.7C60.2 288 0 348.2 0 422.4V464c0 26.5 21.5 48 48 48h352c26.5 0 48-21.5 48-48v-41.6c0-74.2-60.2-134.4-134.4-134.4z'),
    key: solidGlyph(512, 'M512 176.001C512 273.203 433.202 352 336 352c-11.22 0-22.19-1.062-32.827-3.069l-24.012 27.014A23.999 23.999 0 0 1 261.223 384H224v40c0 13.255-10.745 24-24 24h-40v40c0 13.255-10.745 24-24 24H24c-13.255 0-24-10.745-24-24v-78.059c0-6.365 2.529-12.47 7.029-16.971l161.802-161.802C163.108 213.814 160 195.271 160 176 160 78.798 238.797.001 335.999 0 433.488-.001 512 78.511 512 176.001zM336 128c0 26.51 21.49 48 48 48s48-21.49 48-48-21.49-48-48-48-48 21.49-48 48z'),
    angle: solidGlyph(320, 'M285.476 272.971L91.132 467.314c-9.373 9.373-24.569 9.373-33.941 0l-22.667-22.667c-9.357-9.357-9.375-24.522-.04-33.901L188.505 256 34.484 101.255c-9.335-9.379-9.317-24.544.04-33.901l22.667-22.667c9.373-9.373 24.569-9.373 33.941 0L285.475 239.03c9.373 9.372 9.373 24.568.001 33.941z'),

    // The bar over the casino lobby
    grid: <g strokeWidth="1.300"><rect x="-1.500" y="3.500" width="11" height="7" rx="1" /><path d="M19.500 2.200l6.500 5-6.500 5-6.500-5z" /><rect x="-1.500" y="14.500" width="11" height="7" rx="1" /><rect x="14" y="14.500" width="11" height="7" rx="1" /></g>,
    ...LOBBY_ICONS,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof ICONS

// `wide` stretches the drawing to the box the stylesheet gives it, as the
// lobby's row of game types does with its pictures
export default function Icon({ name, size = 16, className, wide = false }: { name: IconName; size?: number; className?: string; wide?: boolean }) {
    return (
        <svg
            className={`icon ${className ?? ''}`}
            viewBox={wide ? '-6 0 36 24' : '0 0 24 24'}
            preserveAspectRatio={wide ? 'none' : undefined}
            width={size}
            height={size}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.800"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {ICONS[name]}
        </svg>
    )
}
