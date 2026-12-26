import type { CasinoPlaySession } from '../types'
import { api } from './api'

// Money a player takes into a casino game comes back when the game is closed.
// The next game, and anything that shows the balance, waits for that call.
let leaving: Promise<unknown> = Promise.resolve()

export function leaveGame(reference: string): Promise<CasinoPlaySession | null> {
    const call = api.casinoLeave(reference)
    leaving = call.catch(() => undefined)
    return call
}

export const lastGameClosed = () => leaving

// A game's own exit button opens our lobby inside the game's frame. Tells the
// page around it to leave the game; false when this is not such a frame.
const EXIT = 'casino-exit'

export function exitFromFrame(): boolean {
    try {
        if (window.self === window.top || window.top?.location.origin !== window.location.origin) return false
    } catch {
        return false // some other site around us
    }
    window.top.postMessage(EXIT, window.location.origin)
    return true
}

export function onGameExit(handler: () => void): () => void {
    const listen = (e: MessageEvent) => {
        if (e.origin === window.location.origin && e.data === EXIT) handler()
    }
    window.addEventListener('message', listen)
    return () => window.removeEventListener('message', listen)
}
