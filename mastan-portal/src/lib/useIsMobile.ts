import { useEffect, useState } from 'react'

// Same breakpoint as the stylesheet's mobile layout
const QUERY = '(max-width: 768px)'

export function useIsMobile(): boolean {
    const [mobile, setMobile] = useState(() => window.matchMedia(QUERY).matches)
    useEffect(() => {
        const mq = window.matchMedia(QUERY)
        const onChange = () => setMobile(mq.matches)
        onChange()
        mq.addEventListener('change', onChange)
        return () => mq.removeEventListener('change', onChange)
    }, [])
    return mobile
}
