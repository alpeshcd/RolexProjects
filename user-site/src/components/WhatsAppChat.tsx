import { SUPPORT } from '../lib/support'
import { useLayout } from './Layout'

export function WhatsAppMark({ size }: { size: number }) {
    return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
            <path d="M3 29l2-7A13 13 0 1 1 10 27z" fill="#39c655" stroke="#fff" strokeWidth="2" />
            <path d="M11.500 9.500c1-.800 1.700-.300 2.100 1l.500 1.300c.200.700-1.100 1.600-.800 2.100 1 2 2.500 3.300 4.400 4.200.600.200 1.400-1.500 2-1.200l2 1c.800.400.600 1.300 0 2-1.500 1.700-3.800 1.400-6-.100-2.500-1.600-4.400-3.800-5.200-6.100-.600-1.800-.200-3.400 1-4.200z" fill="#fff" />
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
            <WhatsAppMark size={34} />
        </button>
    )
}
