import type { ReactNode } from 'react'

const ball = <circle cx="12" cy="12" r="9" />
// A solid ball with its seams cut out in the background colour
const solid = (seams: string, dash?: string) => (
    <>
        <circle cx="12" cy="12" r="10.500" fill="currentColor" stroke="none" />
        <path d={seams} stroke="var(--icon-cut, #fff)" strokeWidth="1.500" strokeDasharray={dash} strokeLinecap="butt" />
    </>
)

// 24×24 line icons, coloured by the text around them
const ICONS = {
    cricket: (
        <>
            <circle cx="12" cy="12" r="10.500" fill="currentColor" stroke="none" />
            <path d="M4.300 4.800C10 7 16.500 13.500 19.200 19.700M7 2.800c5.500 2.400 11.600 8.400 14.200 14" stroke="var(--icon-cut, #fff)" strokeWidth="1.300" strokeLinecap="butt" />
            <path d="M5.700 3.800C11.200 6.100 17.500 12.200 20.200 18.300" stroke="var(--icon-cut, #fff)" strokeWidth="1.500" strokeDasharray="1.100 1.300" strokeLinecap="butt" />
        </>
    ),
    football: <>{ball}<path d="M12 7.500l4.300 3.100-1.600 5.100H9.300l-1.600-5.100zM12 3l3 1.500-3 1.800-3-1.800zM20.800 10l-.300 4-2.500-2.500.800-2.800zM3.200 10l.300 4L6 11.500l-.800-2.800zM8 20l-2.500-2.500 3.300.200 1.200 2.800zM16 20l2.500-2.500-3.300.200-1.200 2.800z" fill="currentColor" strokeWidth="0.800" /></>,
    tennis: solid('M4.500 4.500c4 4.500 4 10.500 0 15M19.500 4.500c-4 4.500-4 10.500 0 15'),
    fantasy: <><path d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H3v2a3 3 0 0 0 3 3M18 5h3v2a3 3 0 0 1-3 3M12 15v4M8 21h8M8.500 19h7" /></>,
    cock: <><path d="M4 6c2-1 3 0 4 2 2 4 6 1 8-3 1 2 4 2 4 5 0 6-4 9-8 9S5 15 6 10L4 8zM11 19l-1 3M14 19l1 3M6 4l1 2 2-2" /></>,
    predix: <><path d="M3 20h18M5 16l5-6 4 3 6-8M16 5h4v4" /></>,
    horse: <><path d="M6 21c0-5 1-7 4-9l-4 1-2-3 5-5 1-2 2 2c5 1 8 5 8 10v6M10 7.500h.01M13 12c0 3-1 5-1 9" /></>,
    dog: <><path d="M3 8l4-2 2 3h7l3-3 1 2-2 3v3l2 5M16 14l-1 5M8 13l-1 6M5 10l3 3h8" /></>,
    other: <><circle cx="6" cy="12" r="2.200" /><circle cx="12" cy="12" r="2.200" /><circle cx="18" cy="12" r="2.200" /></>,
    binary: <><rect x="4" y="4" width="6" height="7" rx="3" /><path d="M15 4h2v7M14 11h5M5 14h2v7M4 21h5" /><rect x="14" y="14" width="6" height="7" rx="3" /></>,
    kabaddi: <><circle cx="9" cy="5" r="2" /><path d="M9 7l3 5 5-1M12 12l-4 3-1 6M12 12l3 4 5 1M9 7l-4 4" /></>,
    politics: <><path d="M3 9l9-5 9 5zM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18" /></>,
    basketball: solid('M1.500 12h21M12 1.500v21M5 4.500c4 4.500 4 10.500 0 15M19 4.500c-4 4.500-4 10.500 0 15'),
    baseball: <><path d="M5 21L17 5c1-1.500 4 .500 3 2L7 21zM4 19l3 3" /><circle cx="6" cy="7" r="3" /></>,
    tabletennis: (
        <>
            <path d="M3.700 3.900c3.600-3.300 9.600-2.700 13 .800 2.900 3 3.400 6.700 2 9.800L14.200 19c-3.100 1.300-6.900.800-9.800-2.200C1 13.300.300 7.100 3.700 3.900z" transform="translate(-1 -1)" fill="currentColor" stroke="none" />
            <path d="M12.500 17.800l5.200-5.200" stroke="var(--icon-cut, #fff)" strokeWidth="1.500" />
            <path d="M16 16l5 5" strokeWidth="3.600" />
            <circle cx="20.500" cy="6" r="2.500" fill="currentColor" stroke="none" />
        </>
    ),
    volleyball: solid('M12 12c0-4.500 2-8 6-9.500M12 12c4 2.200 8 1.800 10.500-1M12 12c-4 2.200-5.300 6.500-4 10.500M12 12C8 9.800 4 10.500 1.500 13'),
    hockey: <><path d="M17 3l-5 13c-.500 1.500-1.500 2-3 2H4v3h6c2 0 4-1 5-3l5-14z" /><ellipse cx="18" cy="19.500" rx="3" ry="1.500" /></>,
    rugby: <><path d="M4 20C2 12 8 4 20 4c2 8-4 16-16 16zM9 15l6-6M9.500 12l2.500 2.500M12 9.500l2.500 2.500" /></>,
    mma: <><path d="M7 4h7a5 5 0 0 1 5 5v3a5 5 0 0 1-3 4.500V21H7v-5a4 4 0 0 1-3-4V9h4V7M7 18h9M8 9h5" /></>,
    darts: <><circle cx="11" cy="13" r="8" /><circle cx="11" cy="13" r="4" /><path d="M11 13l8-8M17 3v4h4" /></>,

    home: <path d="M3 12l9-8 9 8h-2.500v8h-5v-5.500h-3V20h-5v-8z" fill="currentColor" stroke="none" />,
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
    point: <path d="M7 3h9a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-3v5a2 2 0 0 1-4 0v-6H7a2 2 0 0 1-2-2 2 2 0 0 1-.500-3A2 2 0 0 1 5 6a2 2 0 0 1 2-3z" fill="currentColor" stroke="none" />,
    user: <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.400 0-9 2.200-9 5v3h18v-3c0-2.800-4.600-5-9-5z" fill="currentColor" stroke="none" />,
    key: <><circle cx="8" cy="15.500" r="4" strokeWidth="3.200" /><path d="M11 12.500L20 3.500M16.500 7l3.500 3.500" strokeWidth="3.200" /></>,

    cards: <><rect x="3" y="5" width="10" height="14" rx="1.500" transform="rotate(-10 8 12)" /><rect x="11" y="5" width="10" height="14" rx="1.500" transform="rotate(10 16 12)" fill="var(--icon-bg, none)" /><path d="M16 9.500l2 2.800-2 2.800-2-2.800z" /></>,
    teenpatti: <><rect x="2" y="7" width="8" height="12" rx="1.200" transform="rotate(-16 6 13)" /><rect x="14" y="7" width="8" height="12" rx="1.200" transform="rotate(16 18 13)" /><rect x="8" y="5" width="8" height="12" rx="1.200" fill="var(--icon-bg, none)" /><path d="M12 9v4M10 11h4" /></>,
    dragon: <path d="M4 18c3 1 5-1 5-4s2-5 6-5l-2-4 5 2 3 4-3 1-1 3c-1 4-5 6-9 6M15 9h.010M9 14c-2 0-4-1-5-3" />,
    seven: <path d="M6 5h12l-7 15M6 5v3" strokeWidth="3.200" />,
    wheel: <><circle cx="12" cy="12" r="9.500" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /><path d="M12 2.500V7M12 17v4.500M2.500 12H7M17 12h4.500M5.300 5.300l3.200 3.200M15.500 15.500l3.200 3.200M18.700 5.300l-3.200 3.200M8.500 15.500l-3.200 3.200" /></>,
    spade: <path d="M12 3c3 4 8 6 8 10a4 4 0 0 1-7 2.600c.200 2.400 1 4 2.500 5.400h-7c1.500-1.400 2.300-3 2.500-5.400A4 4 0 0 1 4 13c0-4 5-6 8-10z" />,
    swap: <path d="M7 20V5M3.500 8.500L7 5l3.500 3.500M17 4v15M13.500 15.500L17 19l3.500-3.500" strokeWidth="2.400" />,
    grid: <><rect x="4" y="4" width="6" height="6" /><rect x="14" y="4" width="6" height="6" /><rect x="4" y="14" width="6" height="6" /><rect x="14" y="14" width="6" height="6" /></>,
    bolt: <path d="M13.500 2L5 13.500h5.500L9 22l9-12h-6z" />,
    plane: <path d="M2.500 13.500l3-1 2.500 2 4.500-2L7 6l2.500-1 7 5.500L20 9c1.500-.500 2.300 1.500.800 2.300L8 18.500H5z" />,
    chip: <><path d="M4 12a8 8 0 0 1 16 0v7H4zM2 19h20M9 12h6M12 4V2" /></>,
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
