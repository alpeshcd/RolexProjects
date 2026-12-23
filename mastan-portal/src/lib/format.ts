const amountFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export function fmtAmount(value: number | null | undefined): string {
    return amountFormat.format(value ?? 0)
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

// "18/10/2026 09:30:00 AM" in the viewer's time zone, like the Mastan panel
export function fmtDateTime(iso: string | null | undefined): string {
    if (!iso) return '-'
    const d = parse(iso)
    if (Number.isNaN(d.getTime())) return '-'
    const h = d.getHours() % 12 || 12
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(h)}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${d.getHours() < 12 ? 'AM' : 'PM'}`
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

// 500000 -> "500k", the limits next to a market
export function fmtK(value: number): string {
    return value >= 1000 ? `${fmtPrice(value / 1000)}k` : String(value)
}

// yyyy-mm-dd for <input type="date">
export function isoDay(d: Date): string {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
