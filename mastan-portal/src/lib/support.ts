// The site's own support contacts, from the .env file. A button whose link is
// not set says so instead of opening someone else's account.
const digits = (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '')

export const SUPPORT = {
    whatsapp: digits ? `https://wa.me/${digits}` : '',
    telegram: import.meta.env.VITE_TELEGRAM_URL || '',
    instagram: import.meta.env.VITE_INSTAGRAM_URL || '',
}
