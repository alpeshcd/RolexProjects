const amountFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export function fmtAmount(value: number | null | undefined): string {
    return amountFormat.format(value ?? 0)
}

const moneyFormat = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// 1500 -> "1,500.00", in the header and the reports
export function fmtMoney(value: number): string {
    return moneyFormat.format(value)
}

// 2.30 -> "2.3", 6.00 -> "6"
export function fmtPrice(value: number): string {
    return String(Number(value.toFixed(2)))
}

const pad = (n: number) => String(n).padStart(2, '0')

// Backend timestamps without a zone are UTC
function parse(iso: string): Date {
    return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`)
}

// "2026-10-28 09:30" in the viewer's time zone, in the reports
export function fmtStamp(iso: string): string {
    const d = parse(iso)
    return Number.isNaN(d.getTime()) ? '-' : `${isoDay(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Match start times are always shown in Indian time, whatever the viewer's zone
const istFormat = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
})
const istMonth = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', month: '2-digit' })

function istParts(iso: string): Record<string, string> | null {
    const d = parse(iso)
    if (Number.isNaN(d.getTime())) return null
    return { ...Object.fromEntries(istFormat.formatToParts(d).map((p) => [p.type, p.value])), mm: istMonth.format(d) }
}

// "Oct 28 2026 14:00 (IST)", the match start time in the event lists
export function fmtEventDate(iso: string): string {
    const p = istParts(iso)
    return p ? `${p.month} ${p.day} ${p.year} ${p.hour}:${p.minute} (IST)` : ''
}

// "28/10/2026 14:00", as on the ticker cards; with seconds on the match page
export function fmtSlashDate(iso: string, seconds = false): string {
    const p = istParts(iso)
    return p ? `${p.day}/${p.mm}/${p.year} ${p.hour}:${p.minute}${seconds ? `:${p.second}` : ''}` : ''
}

// "17:00", a race's start time
export function fmtTime(iso: string): string {
    const p = istParts(iso)
    return p ? `${p.hour}:${p.minute}` : ''
}

// 500000 -> "500k", the bookmaker limit under a rate
export function fmtK(value: number): string {
    return value >= 1000 ? `${fmtPrice(value / 1000)}k` : String(value)
}

// yyyy-mm-dd for <input type="date">
export function isoDay(d: Date): string {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// The last `n` days up to today, for the reports' date filters
export function lastDays(n: number) {
    const start = new Date()
    start.setDate(start.getDate() - n)
    return { start_date: isoDay(start), end_date: isoDay(new Date()) }
}

// Price ladder steps, as on the exchange: 1.01, 1.02 … 2.02, 2.04 … 3.05 …
const TICKS: [number, number][] = [
    [2, 0.01],
    [3, 0.02],
    [4, 0.05],
    [6, 0.1],
    [10, 0.2],
    [20, 0.5],
    [30, 1],
    [50, 2],
    [100, 5],
    [1000, 10],
]

export function tickUp(price: number): number {
    for (const [limit, step] of TICKS) {
        if (price < limit - 1e-9) return Math.min(1000, Number((price + step).toFixed(2)))
    }
    return price
}

export function tickDown(price: number): number {
    for (const [limit, step] of TICKS) {
        if (price <= limit + 1e-9) return Math.max(1.01, Number((price - step).toFixed(2)))
    }
    return price
}
