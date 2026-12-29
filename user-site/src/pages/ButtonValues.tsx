import { useState, type FormEvent } from 'react'
import { useLayout, usePageTitle } from '../components/Layout'
import { DEFAULT_STAKES, quickStakes, saveStakes, type Stake } from '../lib/stakes'

const asText = (stakes: Stake[]) => stakes.map((s) => ({ label: s.label, value: String(s.value) }))

// The text and the amount of the bet slip's quick buttons
export default function ButtonValues() {
    usePageTitle('Change Button Values')
    const { toast } = useLayout()
    const [rows, setRows] = useState(() => asText(quickStakes()))
    const [error, setError] = useState<string | null>(null)

    const change = (row: number, part: Partial<(typeof rows)[number]>) => setRows(rows.map((r, i) => (i === row ? { ...r, ...part } : r)))

    const submit = (e: FormEvent) => {
        e.preventDefault()
        const stakes = rows.map((r) => ({ label: r.label.trim(), value: Number(r.value) }))
        if (stakes.some((s) => !s.label || !s.value)) {
            setError('Enter a label and an amount for every button')
            return
        }
        setError(null)
        if (saveStakes(stakes)) toast('Button values saved')
        else setError('This browser does not allow saving. Turn off private browsing and try again.')
    }

    return (
        <div className="account-card">
            <h1>Change Button Values</h1>
            <form onSubmit={submit}>
                <div className="button-values">
                    <b>Price Label</b>
                    <b>Price Value</b>
                    {rows.map((r, i) => [
                        <input key={`label-${i}`} value={r.label} maxLength={8} onChange={(e) => change(i, { label: e.target.value })} aria-label={`Label of button ${i + 1}`} required />,
                        <input
                            key={`value-${i}`}
                            inputMode="numeric"
                            value={r.value}
                            onChange={(e) => change(i, { value: e.target.value.replace(/\D/g, '').slice(0, 9) })}
                            aria-label={`Amount of button ${i + 1}`}
                            required
                        />,
                    ])}
                </div>
                {error && <p className="form-error" role="alert">{error}</p>}
                <button type="submit">Save</button>
                <button type="button" className="plain" onClick={() => setRows(asText(DEFAULT_STAKES))}>Reset</button>
            </form>
        </div>
    )
}
