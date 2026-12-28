import type { ReactNode } from 'react'

// A solid ball with its seams cut out in the background colour
const solid = (seams: string, width = 1.500) => (
    <>
        <circle cx="12" cy="12" r="11.800" fill="currentColor" stroke="none" />
        <path d={seams} stroke="var(--icon-cut, #fff)" strokeWidth={width} strokeLinecap="butt" />
    </>
)

// 24×24 line icons, coloured by the text around them
const ICONS = {
    cricket: solid('M1.900 6.300C8.500 8.400 15.300 14.800 17.800 22.200M3.400 4.100C10.500 6.300 17.500 13 20 20.700M5.700 2.200C12.500 4.600 19.300 11 21.700 18.200M7.900 1C14.300 3.400 20.700 9.300 23 15.800', 0.800),
    football: <><circle cx="12" cy="12" r="11.800" fill="currentColor" stroke="none" /><path d="M12.0 7.7L16.1 10.7L14.5 15.5L9.5 15.5L7.9 10.7zM16.3 0.9L14.9 3.5L19.2 6.6L21.2 4.5zM23.9 12.6L21.0 12.2L19.4 17.2L22.0 18.5zM15.1 23.5L14.6 20.6L9.4 20.6L8.9 23.5zM2.0 18.5L4.6 17.2L3.0 12.2L0.1 12.6zM2.8 4.5L4.8 6.6L9.1 3.5L7.7 0.9z" fill="var(--icon-cut, #fff)" stroke="none" /><path d="M12.0 7.7L12.0 4.4M9.1 3.5L12.0 4.4L14.9 3.5M16.1 10.7L19.2 9.7M19.2 6.6L19.2 9.7L21.0 12.2M14.5 15.5L16.5 18.1M19.4 17.2L16.5 18.1L14.6 20.6M9.5 15.5L7.5 18.1M9.4 20.6L7.5 18.1L4.6 17.2M7.9 10.7L4.8 9.7M3.0 12.2L4.8 9.7L4.8 6.6" stroke="var(--icon-cut, #fff)" strokeWidth="1.300" strokeLinecap="butt" /></>,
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
    other: <g fill="currentColor" stroke="none"><rect x="2.500" y="2.500" width="8.500" height="8.500" rx="1.800" /><rect x="13" y="2.500" width="8.500" height="8.500" rx="1.800" /><rect x="2.500" y="13" width="8.500" height="8.500" rx="1.800" /><rect x="13.700" y="13.700" width="7" height="7" rx="1.500" transform="rotate(45 17.200 17.200)" /></g>,
    binary: <g strokeWidth="1.300"><path d="M4.500 9.500H2.300L6.500 3l4.200 6.500H8.500v5a3.500 3.500 0 1 1-4 0zM19.500 14.500h2.200L17.500 21l-4.200-6.500h2.200v-5a3.500 3.500 0 1 1 4 0z" /><circle cx="6.500" cy="17.500" r="1.200" fill="currentColor" /><circle cx="17.500" cy="6.500" r="1.200" fill="currentColor" /></g>,
    kabaddi: <g transform="translate(12 12) scale(1.550 1.200) translate(-12 -11)"><><circle cx="8" cy="5" r="2.500" fill="currentColor" stroke="none" /><circle cx="15.500" cy="4.500" r="2.500" fill="currentColor" stroke="none" /><path d="M8.500 9l3.500 3 4-3.500M9 9.500l-4 4.500-3.500 5M10 12.500L8.500 20M16 9l4 4.500 2.500 5M13.500 12.500L16 20" strokeWidth="2.700" /></></g>,
    politics: <><path d="M2.500 13h19v10h-19zM5.500 10.500h1.500v1.800H3.800zM17 10.500h1.500l1.700 1.800H17z" fill="currentColor" stroke="none" /><path d="M7 1h10v11.300H7z" fill="currentColor" stroke="none" /><path d="M9.300 6.300l2 2.100 3.500-4" stroke="var(--icon-cut, #fff)" strokeWidth="1.500" /><path d="M2.500 15.800h19" stroke="var(--icon-cut, #fff)" strokeWidth="1" /></>,
    basketball: solid('M0 12h24M12 0v24M3.500 3.500c5 4.800 5 12.200 0 17M20.500 3.500c-5 4.800-5 12.200 0 17', 1.200),
    baseball: <g strokeWidth="1.300"><circle cx="17" cy="6" r="4.600" /><path d="M14.200 2.700c1.500 1.800 1.600 4.700.200 6.500M19.800 2.700c-1.500 1.800-1.600 4.700-.200 6.500" strokeWidth="1" /><path d="M2.300 1.500c1-1 2.500-.800 3.500.300l8.700 11.700 6.300 7.200-1.700 1.700-7.200-6.300L1.500 5.200c-.800-1.200-.500-2.700.800-3.700zM21.500 19.800l2 2-1.700 1.700-2-2zM5 6.500l1.800-1.500M7.500 9l1.800-1.500" /></g>,
    tabletennis: <><circle cx="8" cy="8" r="7.300" fill="currentColor" stroke="none" /><path d="M12 13l4.500 6.500" strokeWidth="2.800" /><circle cx="16.200" cy="8" r="7" fill="currentColor" stroke="var(--icon-cut, #fff)" strokeWidth="1.200" /><path d="M12.300 13.200L7.500 20" strokeWidth="2.800" /><circle cx="12" cy="22" r="1.500" fill="currentColor" stroke="none" /></>,
    volleyball: <g strokeWidth="1.100"><circle cx="12" cy="12" r="11.300" /><path d="M12 12C12 7 14 3 18.300 2.500M12 12c4.500 2.500 9 2 11.200-1.200M12 12c-4.500 2.500-6 7.200-4.500 10.300M12 12C7.500 9.500 3 10.200.800 13.200M9 11C9 6.500 10.700 3 13.700.900M14 14.700c3.300 1 6.800.400 9-1.700M9 14C4.800 13.500 2.300 15 1.700 17M6 9.800C6.200 6 7.300 3.600 9.300 1.200M14.300 18c2.600.500 5 .200 6.700-1M13 21c-1.300-2.700-1-4.500.3-6.700" /></g>,
    hockey: <><path d="M6 2h6.500v7.500c1 1.800 7.500 2 7.500 5.500v1.500H4.500C5 12 6 7 6 2z" fill="currentColor" stroke="none" /><path d="M9.500 5.500h3M9.500 8h3" stroke="var(--icon-cut, #fff)" strokeWidth="1" /><path d="M2.500 20.500h17.500c1 0 1.700-.500 2-1.300M7 16.500v4M16.500 16.500v4" strokeWidth="1.800" /></>,
    rugby: solid('M12 12c0-5 2.300-9 7-10.800M12 12c4.500 2.400 9 2 11.800-1M12 12c-4.500 2.400-6 7.300-4.500 11.800M12 12C7.500 9.600 3 10.300 0 13'),
    mma: <><path d="M7 2.500h9a3.500 3.500 0 0 1 3.500 3.500v6c0 2-1.200 3.500-3 4v1H7V15H6a2 2 0 0 1-2-2V5.500a3 3 0 0 1 3-3zM7 18.500h9.500V22H7z" fill="currentColor" stroke="none" /><path d="M9 6h6.500v4.500H9z" fill="var(--icon-cut, #116257)" stroke="none" /></>,
    darts: <><circle cx="11" cy="13" r="8" /><circle cx="11" cy="13" r="4" /><path d="M11 13l8-8M17 3v4h4" /></>,

    home: <path d="M12 2.800L.900 12.100l1.400 1.700L12 5.700l9.700 8.100 1.400-1.700-4.100-3.400V3.600h-3.200v2.400zM4.500 13.500v7.700h5.400v-5.400h4.200v5.400h5.400v-7.700L12 7.300z" fill="currentColor" stroke="none" />,
    search: <><circle cx="10" cy="10" r="6" strokeWidth="3" /><path d="M15 15l6 6" strokeWidth="3.600" /></>,
    zoom: <><circle cx="10" cy="10" r="7" strokeWidth="2.600" /><path d="M15.500 15.500L21 21" strokeWidth="3.400" /><path d="M10 7v6M7 10h6" strokeWidth="2.200" /></>,
    tv: <><rect x="2" y="4" width="20" height="13" rx="1.500" strokeWidth="2.400" /><path d="M7 21h10" strokeWidth="2.400" /></>,
    pin: <path d="M8 3h8M9 3v7l-3 4h12l-3-4V3M12 14v7" />,
    game: <path d="M7.600 5h8.800c2.300 0 3.900 1.400 4.500 3.600l1.900 7.300c.600 2.300-.800 3.600-2.300 3.600-1.100 0-1.800-.500-2.500-1.200L15.500 15.800h-7L6 18.300c-.700.700-1.400 1.200-2.500 1.200-1.500 0-2.900-1.300-2.300-3.600l1.900-7.300C3.700 6.400 5.300 5 7.600 5zm-.100 2.600v1.700H5.800v1.600h1.700v1.700h1.600v-1.700h1.700V9.300H9.100V7.600zm8.600-.200a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200zm-2 2.200a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200zm4 0a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200zm-2 2a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200z" fill="currentColor" stroke="none" fillRule="evenodd" />,
    info: <><circle cx="12" cy="12" r="11" fill="currentColor" stroke="none" /><path d="M12 10.500V17M12 6.500v1" stroke="var(--info-mark, #31756b)" strokeWidth="3" /></>,
    chevron: <path d="M4 8l8 8 8-8" strokeWidth="5" />,
    plus: <><rect x="2.500" y="2.500" width="19" height="19" rx="2" strokeWidth="2.400" /><path d="M12 7.500v9M7.500 12h9" strokeWidth="2.800" /></>,
    minus: <><rect x="2.500" y="2.500" width="19" height="19" rx="2" strokeWidth="2.400" /><path d="M7.500 12h9" strokeWidth="2.800" /></>,
    next: <path d="M8.500 4l8 8-8 8" strokeWidth="3" />,
    login: <><path d="M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5" strokeWidth="2.600" /><path d="M2 9.500h6V5l7.500 7L8 19v-4.500H2z" fill="currentColor" stroke="none" /></>,
    close: <path d="M5 5l14 14M19 5L5 19" strokeWidth="4.600" />,
    point: <path d="M10.500 1h7A1.500 1.500 0 0 1 19 2.500V5H9V2.500A1.500 1.500 0 0 1 10.500 1zM9 6h10c1.500 1.500 2 3.500 2 6v1.500a2 2 0 0 1-3.600 1.300 2 2 0 0 1-3.200 1 2 2 0 0 1-2.200.400V21a2 2 0 0 1-4 0v-7.500l-1.500.900A2 2 0 0 1 4 11.500C6 10 7.500 8.500 9 6z" fill="currentColor" stroke="none" />,
    user: <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.400 0-9 2.200-9 5v3h18v-3c0-2.800-4.600-5-9-5z" fill="currentColor" stroke="none" />,
    key: <path fillRule="evenodd" d="M23 8.300A7.300 7.300 0 0 1 13.200 15.200L11.500 17H9v2.700H6.300V23H1v-4.800l7.800-7.800A7.300 7.300 0 1 1 23 8.300zM17.700 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" fill="currentColor" stroke="none" />,

    // The casino lobby's game types; they fill 36×24, like the row's 30×20 boxes
    cards: <g strokeWidth="1.100"><g transform="translate(6.5 12) rotate(-14)"><rect x="-4.5" y="-6.5" width="9" height="13" rx="1" fill="var(--icon-bg, none)" /></g><g transform="translate(14.5 13) rotate(12)"><rect x="-4.5" y="-6.5" width="9" height="13" rx="1" fill="var(--icon-bg, none)" /><text x="0" y="3" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♣</text></g></g>,
    teenpatti: <g strokeWidth="1.100"><g transform="translate(1 13) rotate(-26)"><rect x="-4.5" y="-6.5" width="9" height="13" rx="1" fill="var(--icon-bg, none)" /></g><g transform="translate(8 11) rotate(-10)"><rect x="-4.5" y="-6.5" width="9" height="13" rx="1" fill="var(--icon-bg, none)" /></g><g transform="translate(16 11) rotate(8)"><rect x="-4.5" y="-6.5" width="9" height="13" rx="1" fill="var(--icon-bg, none)" /></g><g transform="translate(23 13) rotate(22)"><rect x="-4.5" y="-6.5" width="9" height="13" rx="1" fill="var(--icon-bg, none)" /><text x="0" y="3" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♥</text></g></g>,
    baccarat: <g strokeWidth="1.100"><rect x="3" y="2" width="19" height="20" rx="1" /><circle cx="12.500" cy="14" r="4" /><circle cx="12.500" cy="14" r="1.300" fill="currentColor" stroke="none" /><path d="M5.500 5h5M5.500 8h3v3h-3zM12 5h3M17.500 5v4M20 5v6M14 8h2M5.500 14v5M19.500 14v5M11 20h4" /></g>,
    sicbo: <g strokeWidth="1.200"><path d="M2.500 17V11a9.500 9 0 0 1 19 0v6M0 17h24v4.500H0zM10 .500h4" /><path d="M7 11.500h4.500V16H7zM12.500 11.500H17V16h-4.500zM10 7h4.500v4H10z" /></g>,
    seven: <><text x="0" y="20" fontSize="25" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">7</text><text x="17" y="10" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">LUCKY</text><text x="17.5" y="19" fontSize="7.5" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♠♦♣♥</text></>,
    wheel: <g strokeWidth="1.200"><ellipse cx="12" cy="11.500" rx="15" ry="9" /><ellipse cx="12" cy="10" rx="11.500" ry="6.500" /><ellipse cx="12" cy="10" rx="5" ry="2.800" /><path d="M12 3.500v3.700M12 12.800v3.700M.5 10H7M17 10h6.500M4 5.500l4 2.500M20 5.500L16 8M4 14.500L8 12M20 14.500L16 12M-3 13c2 5 7 8.500 15 8.500S25 18 27 13" /></g>,
    spade: <g strokeWidth="1.100"><g transform="translate(0 11) rotate(-18)"><rect x="-4.5" y="-6.5" width="9" height="13" rx="1" fill="var(--icon-bg, none)" /></g><g transform="translate(9 11) rotate(8)"><rect x="-4.5" y="-6.5" width="9" height="13" rx="1" fill="var(--icon-bg, none)" /><text x="0" y="3" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♣</text></g><circle cx="19" cy="9" r="3.300" fill="var(--icon-bg, none)" /><circle cx="24" cy="15" r="3.300" fill="var(--icon-bg, none)" /><circle cx="17.500" cy="18.500" r="3.300" fill="var(--icon-bg, none)" /><text x="19" y="11" fontSize="5.5" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">$</text><text x="24" y="17" fontSize="5.5" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">$</text><text x="17.5" y="20.5" fontSize="5.5" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">$</text></g>,
    andar: <g strokeWidth="1.200"><g transform="translate(15 12) rotate(38)"><rect x="-5.5" y="-7.5" width="11" height="15" rx="1" fill="var(--icon-bg, none)" /></g><g transform="translate(9 12) rotate(-8)"><rect x="-5.5" y="-7.5" width="11" height="15" rx="1" fill="var(--icon-bg, none)" /><text x="0" y="3" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♣</text></g></g>,
    cards32: <><text x="12" y="23" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">32 CARDS</text><g transform="translate(6 8) rotate(-12)"><rect x="-5" y="-7" width="10" height="14" rx="1" strokeWidth="1.100" /><text x="0" y="3" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♠</text></g><g transform="translate(17 8) rotate(12)"><rect x="-5" y="-7" width="10" height="14" rx="1" fill="currentColor" stroke="none" /><text y="3" fontSize="8" textAnchor="middle" fill="var(--icon-bg, #fff)" stroke="none">♠</text></g></>,
    lottery: <g strokeWidth="1.200"><circle cx="12" cy="9.500" r="8.800" /><circle cx="8.500" cy="8" r="2.300" /><circle cx="14" cy="6.500" r="2.300" /><circle cx="15.500" cy="12" r="2.300" /><circle cx="10" cy="13" r="2.300" /><path d="M4 16.500L1.500 22h21L20 16.500" /></g>,
    cricketwar: <g strokeWidth="1.100"><path d="M-3 2L9 18M10 2L-2 18M2 1v3M6 1v3" strokeWidth="1.800" /><circle cx="3.500" cy="17" r="4.500" fill="var(--icon-bg, none)" /><path d="M1 14c3 1.500 4 4 4.500 7" /><g transform="translate(16 11) rotate(-16)"><rect x="-3.5" y="-5" width="7" height="10" rx="1" fill="var(--icon-bg, none)" /></g><g transform="translate(22 12) rotate(12)"><rect x="-3.5" y="-5" width="7" height="10" rx="1" fill="var(--icon-bg, none)" /><text x="0" y="3" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♥</text></g></g>,
    swap: <><text x="-1" y="10" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">HI</text><text x="0" y="18" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">LOW</text><path d="M12 19V6M8.500 9.500L12 5l3.500 4.500M21 4.500V18M17.500 14.500l3.500 4.500 3.500-4.500" strokeWidth="2.800" /></>,
    show: <g strokeWidth="1.300"><path d="M12 0l9 4.500v8L12 17l-9-4.500v-8zM-3 22.500h30M0 16v6M8 18v4M16 18v4M24 16v6M-2 16h5M6 18h5M13 18h5M21 16h5" /><text x="12" y="12" fontSize="10" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">?</text><path d="M-3 3v3M27 3v3M-4.500 4.500h3M25.500 4.500h3" /></g>,
    plane: <path d="M27-.500c1.500 1 1 3-1 5l-5.500 4.700 2.500 12.300-2.700 2-5.300-10-6 5.200.800 5-1.800 1.500L4.500 19.500-1 16l1.500-1.700 5 .500 5.300-6L.500 4.200 2.500 1.500l12.300 1.800L20-1.500c2.500-2 5.500-1.800 7 1z" fill="currentColor" stroke="none" />,
    mini: <g strokeWidth="1.100"><rect x="-4" y="1" width="14" height="19" rx="1" /><path d="M14 2l13 2-5 16M17 5l7 1M16 8l7 1" /><text x="3" y="12" fontSize="11" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♠</text><g transform="translate(14 15) rotate(0) scale(1.15)"><path d="M0-7l6.500 3.500v7L0 7l-6.500-3.500v-7z" fill="currentColor" stroke="none" /><path d="M-6-3.300L0 0l6-3.300M0 0v6.500" stroke="var(--icon-bg, #fff)" strokeWidth="0.900" /><path d="M0-3.600v.010M-3.500 1v.010M-2.500 3.500v.010M3 .600v.010M3.700 3v.010" stroke="var(--icon-bg, #fff)" strokeWidth="1.700" /></g></g>,
    crash: <g strokeWidth="1.300"><path d="M-6 17h2.500M2 17h5l2-4-4.500-1.500L1 7.500h-7M30 17h-2.500M22 17h-5l-2-4 4.500-1.500 3.500-4h7" /><circle cx="-1" cy="17" r="2.500" /><circle cx="25" cy="17" r="2.500" /><path d="M7 6L9.500 4 8.500.500l3.500 2.500 3.500-3-1 4L17 6" /></g>,
    burst: <path d="M12-1l1.700 7.500 6-6-2.700 7.700 12-2.700-9.500 6 8.500 4-9.500-.500 4 8.500-7.500-5.500-2 6-2.500-6-6.500 5 2.500-7-10.500.500 9.500-4L-3 6l9.500 2L3-.500l7 6z" fill="currentColor" stroke="none" />,
    slots: <g strokeWidth="1.300"><rect x="-4" y="5" width="28" height="13" rx="1.500" /><path d="M5.300 5v13M14.700 5v13M24 13.500h3.500V6.500M-4 8H-4.010" /><circle cx="27.500" cy="5" r="1.600" /><text x="0.7" y="15.5" fontSize="11" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">7</text><text x="10" y="15.5" fontSize="11" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">7</text><text x="19.3" y="15.5" fontSize="11" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">7</text></g>,
    mines: <><circle cx="9" cy="14" r="9.500" fill="currentColor" stroke="none" /><path d="M13.500 3l3.500 3.500L14.500 9 11 5.500z" fill="currentColor" stroke="none" /><path d="M16.500 5c1.500-3 3.500-3 5-1.500" strokeWidth="1.500" /><path d="M23.500 4.500l4 1M23.500 2.500l3.500-2.500M21.500 1L22-2.500M22 6.500l2 2.500" strokeWidth="1.500" /></>,
    blackjack: <g strokeWidth="1.200"><rect x="8" y="1" width="15" height="21" rx="1" /><circle cx="6" cy="16" r="7.500" fill="var(--icon-bg, none)" /><circle cx="6" cy="16" r="4.800" strokeDasharray="2.500 1.500" /><text x="6" y="18.5" fontSize="7" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♥</text><text x="16" y="10" fontSize="9" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♚</text></g>,
    dice2: <g><g transform="translate(5 15) rotate(-14) scale(1.2)"><path d="M0-7l6.500 3.500v7L0 7l-6.500-3.500v-7z" fill="currentColor" stroke="none" /><path d="M-6-3.300L0 0l6-3.300M0 0v6.500" stroke="var(--icon-bg, #fff)" strokeWidth="0.900" /><path d="M0-3.600v.010M-3.500 1v.010M-2.500 3.500v.010M3 .600v.010M3.700 3v.010" stroke="var(--icon-bg, #fff)" strokeWidth="1.700" /></g><g transform="translate(19 8) rotate(16) scale(1.2)"><path d="M0-7l6.500 3.500v7L0 7l-6.500-3.500v-7z" fill="currentColor" stroke="none" /><path d="M-6-3.300L0 0l6-3.300M0 0v6.500" stroke="var(--icon-bg, #fff)" strokeWidth="0.900" /><path d="M0-3.600v.010M-3.500 1v.010M-2.500 3.500v.010M3 .600v.010M3.700 3v.010" stroke="var(--icon-bg, #fff)" strokeWidth="1.700" /></g></g>,
    colour: <g strokeWidth="1.200"><circle cx="10" cy="12" r="10.500" /><circle cx="10" cy="12" r="4.500" /><path d="M10 1.500v6M10 16.500v6M-.5 12h6M14.500 12h6M2.600 4.600l4.200 4.200M17.400 19.400l-4.200-4.200M2.600 19.400l4.200-4.200M12 10l8-7M20 3l.500-3.500 3 3 3.500.500-3.500 3.500z" /></g>,
    rummy: <g strokeWidth="1.100"><g transform="translate(0 14) rotate(-28)"><rect x="-4.5" y="-6.5" width="9" height="13" rx="1" fill="var(--icon-bg, none)" /><text x="0" y="3" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♠</text></g><g transform="translate(8 11) rotate(-10)"><rect x="-4.5" y="-6.5" width="9" height="13" rx="1" fill="var(--icon-bg, none)" /><text x="0" y="3" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♥</text></g><g transform="translate(16 11) rotate(10)"><rect x="-4.5" y="-6.5" width="9" height="13" rx="1" fill="var(--icon-bg, none)" /><text x="0" y="3" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♣</text></g><g transform="translate(24 14) rotate(28)"><rect x="-4.5" y="-6.5" width="9" height="13" rx="1" fill="var(--icon-bg, none)" /><text x="0" y="3" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">♦</text></g></g>,
    virtual: <path d="M-3 5h30a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3h-7l-4-5h-6l-4 5h-7a3 3 0 0 1-3-3V7a2 2 0 0 1 2-2z" fill="currentColor" stroke="none" />,
    chart: <g strokeWidth="1.300"><path d="M-3 1v20h30M-3 17l5-3 4 3 6-8 4 3 9-9" /><path d="M4 2h7v5H4zM4 4.500h7" /></g>,
    dragon: (
        <>
            <path d="M-4 20c5 3 9 1 10-3s4-7 9-6 7 5 3 7-7-2-5-5" strokeWidth="3" />
            <path d="M5 13c-2-4-1-8 3-9l-1-4 4 3 3-3 1 4c4 .500 7 2 9 5l-5 .500 2 2.500-6-1c-2 0-3 1-3 3z" fill="currentColor" stroke="none" />
            <path d="M23 9c3 0 4-1.500 5-3.500M22 11.500c3 1.500 5 1 6.500 0M-4 20l-2-3M2 21.500l1 2.500M20 18l3.500 2M17 20l1 3.500M8 9L4.500 7.500M6.500 12L3 12" strokeWidth="1.300" />
            <path d="M14.500 6.500h.010" stroke="var(--icon-bg, #fff)" strokeWidth="2" />
        </>
    ),
    bolt: <><path d="M14.500 0L6 13h5L8.500 24 19 9.500h-5.500L16.500 0z" fill="currentColor" stroke="none" /><path d="M-5 11h5M24 11h5M-2 4l4 2M26 4l-4 2M-2 19l4-2.500M26 19l-4-2.500M3-1l1.500 2.500M21-1l-1.500 2.500" strokeWidth="1.500" /></>,
    slotmachine: <><path d="M3 9.500h18V22H3zM1 22h22v2H1zM5.500 9.500C5.500 5 8 2.500 12 2.500s6.500 2.500 6.500 7M12 .500v2" strokeWidth="1.800" /><text x="7" y="18.5" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">7</text><text x="12" y="18.5" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">7</text><text x="17" y="18.5" fontSize="8" fontWeight="900" textAnchor="middle" fill="currentColor" stroke="none">7</text><path d="M21 14h3V8" strokeWidth="1.800" /></>,
    grid: <><rect x="4" y="4" width="6" height="6" /><rect x="14" y="4" width="6" height="6" /><rect x="4" y="14" width="6" height="6" /><rect x="14" y="14" width="6" height="6" /></>,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof ICONS

export default function Icon({ name, size = 16, className }: { name: IconName; size?: number; className?: string }) {
    return (
        <svg
            className={`icon ${className ?? ''}`}
            viewBox="0 0 24 24"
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
