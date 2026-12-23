import { SUPPORT } from '../lib/support'
import Icon from './icons'

export default function ContactLinks({ onMissing }: { onMissing: () => void }) {
    const open = (url: string) => () => {
        if (url) window.open(url, '_blank', 'noopener')
        else onMissing()
    }
    return (
        <>
            <div className="auth-social">
                <span className="auth-hand" aria-hidden="true">👉🏻</span>
                <button type="button" onClick={open(SUPPORT.instagram)}>
                    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
                        <circle cx="16" cy="16" r="16" fill="#c9327d" />
                        <rect x="8" y="8" width="16" height="16" rx="5" fill="none" stroke="#fff" strokeWidth="2.200" />
                        <circle cx="16" cy="16" r="4" fill="none" stroke="#fff" strokeWidth="2.200" />
                        <circle cx="21" cy="11.200" r="1.300" fill="#fff" />
                    </svg>
                    INSTAGRAM
                </button>
                <button type="button" onClick={open(SUPPORT.telegram)}>
                    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
                        <circle cx="16" cy="16" r="16" fill="#2aa1da" />
                        <path d="M6.500 15.800L24.500 9l-3 15.200-5.300-4-2.700 2.600.300-4.200 7.200-6.600-9 5.600z" fill="#fff" />
                    </svg>
                    TELEGRAM
                </button>
            </div>
            <button type="button" className="auth-whatsapp" onClick={open(SUPPORT.whatsapp)}>
                <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
                    <path d="M3 29l2-7A13 13 0 1 1 10 27z" fill="#39c655" stroke="#fff" strokeWidth="2" />
                    <path d="M11.500 9.500c1-.800 1.700-.300 2.100 1l.500 1.300c.200.700-1.100 1.600-.800 2.100 1 2 2.500 3.300 4.400 4.200.600.200 1.400-1.500 2-1.200l2 1c.800.400.600 1.300 0 2-1.500 1.700-3.800 1.400-6-.100-2.500-1.600-4.400-3.800-5.200-6.100-.600-1.800-.200-3.400 1-4.200z" fill="#fff" />
                </svg>
                Contact On Whatsapp
                <Icon name="next" size={16} />
            </button>
        </>
    )
}
