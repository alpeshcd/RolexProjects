import { useId } from 'react'
import supportBadge from '../assets/wp-support.webp'
import { SUPPORT } from '../lib/support'
import { useLayout } from './Layout'

export function WhatsAppMark({ size }: { size: number }) {
    const green = useId()
    return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
            <linearGradient id={green} x1="1" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#5fd067" />
                <stop offset="1" stopColor="#25b13b" />
            </linearGradient>
            <path d="M1.500 30.500l2.100-7.700A14 14 0 1 1 9.200 28.400z" fill={`url(#${green})`} stroke="#fff" strokeWidth="2.200" strokeLinejoin="round" />
            <path transform="translate(-2.4 -2.4) scale(1.15)" d="M11.500 9.500c1-.800 1.700-.300 2.100 1l.500 1.300c.200.700-1.100 1.600-.800 2.100 1 2 2.500 3.300 4.400 4.200.600.200 1.400-1.500 2-1.200l2 1c.800.400.600 1.300 0 2-1.500 1.700-3.800 1.400-6-.100-2.500-1.600-4.400-3.800-5.200-6.100-.600-1.800-.200-3.400 1-4.200z" fill="#fff" />
        </svg>
    )
}

// The support chat a signed-in player finds in the bottom right corner
export default function WhatsAppChat() {
    const { toast } = useLayout()
    const open = () => {
        if (SUPPORT.whatsapp) window.open(SUPPORT.whatsapp, '_blank', 'noopener')
        else toast('WhatsApp support is not set up yet. Please contact your master.', 'error')
    }
    return (
        <button type="button" className="wa-chat" onClick={open} aria-label="Chat with support on WhatsApp" title="Chat on WhatsApp">
            <img src={supportBadge} alt="" width={75} height={75} />
        </button>
    )
}
