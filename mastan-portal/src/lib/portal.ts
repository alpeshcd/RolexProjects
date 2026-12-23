// Which Mastan domain this panel serves comes from the address bar:
// mastan99.localhost -> mastan99 today, admin.mastan99.com -> mastan99
// once it's hosted. The backend matches it against the Rolex domain portals.
// Plain localhost falls back to VITE_DEFAULT_PORTAL.
export function portalHost(): string {
    const host = window.location.hostname
    if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') {
        return import.meta.env.VITE_DEFAULT_PORTAL || 'mastan99'
    }
    return host
}
