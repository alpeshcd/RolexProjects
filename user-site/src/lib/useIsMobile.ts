import { useEffect, useState } from 'react'

// Phones get the mobile layout: under 768px wide, or a touch screen under
// 500px high (a phone held sideways). Tablets get the desktop one, as on
// mastan99.com. Same queries as the stylesheet.
export const PHONE_QUERY = '(max-width: 767.98px), (max-height: 500px) and (pointer: coarse)'

export function useIsMobile(): boolean {
    const [mobile, setMobile] = useState(() => window.matchMedia(PHONE_QUERY).matches)
    useEffect(() => {
        const mq = window.matchMedia(PHONE_QUERY)
        const onChange = () => setMobile(mq.matches)
        onChange()
        mq.addEventListener('change', onChange)
        return () => mq.removeEventListener('change', onChange)
    }, [])
    return mobile
}
