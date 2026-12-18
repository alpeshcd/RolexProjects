import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/icons'
import { usePageTitle } from '../components/Layout'

// How this site really works (see backend services/exchange/betting.py). Change
// a line here only together with the behaviour it describes.
const RULES: { title: string; lines: string[] }[] = [
    {
        title: 'Match',
        lines: [
            'A back bet wins when the chosen team wins. A lay bet wins when it does not.',
            'Back profit is the stake multiplied by the odds minus 1. Lay liability is worked out the same way.',
            'If the price moves before your bet is accepted, the bet is refused and the new price is shown.',
            'Bets on a match that is in play are checked for a few seconds before they are accepted.',
            'Markets are settled on the declared result.',
        ],
    },
    {
        title: 'Bookmaker',
        lines: [
            'Bookmaker rates are per 100: a back bet of 100 at rate 85 wins 85.',
            'The minimum and maximum stake are shown at the top of the market.',
            'No bets are accepted while the market shows SUSPENDED or BALL RUNNING.',
        ],
    },
    {
        title: 'Cancelled Markets',
        lines: [
            'When a market is declared void, every bet on it is cancelled and the blocked amount is released.',
            'Void bets make no profit and no loss. They stay visible under My Bets, Settled.',
        ],
    },
    {
        title: 'Fancy Market',
        lines: ['Fancy rates are shown for information. Fancy betting is not open yet.'],
    },
    {
        title: 'Casino',
        lines: [
            'Tables marked DEMO TABLE are played with demo points. Your real balance is not used.',
            'On live tables the result given by the game provider decides the bet.',
        ],
    },
    {
        title: 'Balance and Exposure',
        lines: [
            'Exposure is the most you can lose on your open bets. It stays blocked until the market is settled.',
            'Each bet needs enough available balance to cover its possible loss.',
        ],
    },
    {
        title: 'Account',
        lines: [
            'You must be 18 or older to play.',
            'Keep your password private. You can change it from the menu under your username.',
            'A locked account can only be opened again by your master.',
        ],
    },
]

export default function Rules() {
    usePageTitle('Rules')
    const navigate = useNavigate()
    const [open, setOpen] = useState<string | null>(RULES[0].title)

    return (
        <div className="rules">
            <div className="rules-head">
                <h1>Rules</h1>
                <button type="button" onClick={() => navigate('/home')} aria-label="Close rules"><Icon name="close" size={13} /></button>
            </div>
            <div className="rules-body">
                {RULES.map(({ title, lines }) => (
                    <section key={title}>
                        <h2>
                            <button type="button" aria-expanded={open === title} onClick={() => setOpen(open === title ? null : title)}>{title}</button>
                        </h2>
                        {open === title && <ol>{lines.map((line) => <li key={line}>{line}</li>)}</ol>}
                    </section>
                ))}
            </div>
        </div>
    )
}
