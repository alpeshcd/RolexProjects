import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import { apiCreateClientFromForm } from '@/services/AuthService'
import { apiGetPortals } from '@/services/GlobalSearchService'
import { RpPage, RpFormCard, RpFormField } from '@/components/rolexpanel'
import type { DomainPortal } from '@/@types/globalSearch'

/** The API's error text, if it sent one */
const errorDetail = (err: unknown) =>
    (err as { response?: { data?: { detail?: unknown } } })?.response?.data
        ?.detail

type MasterOption = {
    label: string
    value: string
    /** lower-case ids the ?master= query may use (portal id, username, domain...) */
    keys: string[]
}

const makeOption = (
    label: string,
    keys: (string | number | undefined | null)[],
): MasterOption => ({
    label,
    value: label,
    keys: [label, ...keys]
        .filter((k) => k !== undefined && k !== null && k !== '')
        .map((k) => String(k).toLowerCase()),
})

const DEFAULT_MASTERS: MasterOption[] = [
    makeOption('Mastan777(mastan247.club)', [
        'Mastan777',
        'mastan247.club',
        'mastan247',
    ]),
    makeOption('Mastan365m(mastan365.com)', [
        'Mastan365m',
        'mastan365.com',
        'mastan365',
    ]),
    makeOption('Mastan99m(mastan99.com)', [
        'Mastan99m',
        'mastan99.com',
        'mastan99',
    ]),
    makeOption('Mastanreddymas(mastanreddy.com)', [
        'Mastanreddymas',
        'mastanreddy.com',
        'mastanreddy',
    ]),
]

/** "MASTAN99M(MASTAN99)" -> "Mastan99m" */
const portalUser = (p: DomainPortal) => {
    const u = (p.domain_title || p.domain_key || '').split('(')[0].trim()
    return u.charAt(0).toUpperCase() + u.slice(1).toLowerCase()
}

/** Option text "Mastan99m(mastan99.com)" */
const portalOption = (p: DomainPortal) =>
    makeOption(`${portalUser(p)}(${p.domain_url})`, [
        p.id,
        portalUser(p),
        p.domain_key,
        p.domain_url,
        p.domain_title,
    ])

const AddClientsView = () => {
    const navigate = useNavigate()
    const location = useLocation()
    const wanted = (new URLSearchParams(location.search).get('master') || '')
        .trim()
        .toLowerCase()
    const pick = (list: MasterOption[]) =>
        (wanted && list.find((m) => m.keys.includes(wanted))) || list[0]

    const [masterList, setMasterList] =
        useState<MasterOption[]>(DEFAULT_MASTERS)
    const [selectedMaster, setSelectedMaster] = useState<string>(
        () => pick(DEFAULT_MASTERS)?.value ?? '',
    )
    const [referralCode, setReferralCode] = useState<string>('')
    const [username, setUsername] = useState<string>('')
    const [password, setPassword] = useState<string>('')
    const [submitting, setSubmitting] = useState<boolean>(false)

    useEffect(() => {
        const loadPortals = async () => {
            try {
                const portals = await apiGetPortals()
                if (portals && portals.length > 0) {
                    const list = portals.map(portalOption)
                    setMasterList(list)
                    setSelectedMaster(pick(list).value)
                }
            } catch {
                // Keep default
            }
        }
        loadPortals()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [wanted])

    const handleSubmit = async () => {
        if (!username.trim() || !password.trim()) {
            toast.push(
                <Notification type="warning" title="Required Fields">
                    Username and Password are required.
                </Notification>,
            )
            return
        }

        setSubmitting(true)
        try {
            const client = await apiCreateClientFromForm({
                master: selectedMaster,
                referral_code: referralCode.trim() || undefined,
                username: username.trim(),
                password: password.trim(),
            })

            toast.push(
                <Notification
                    type="success"
                    title="Client Created Successfully"
                >
                    Client <strong>{client.username}</strong> registered under{' '}
                    <strong>{client.site || client.master}</strong>!
                </Notification>,
            )

            navigate('/clients')
        } catch (err) {
            const detail = errorDetail(err)
            const errMsg =
                typeof detail === 'string' && detail
                    ? detail
                    : 'Failed to create client'
            toast.push(
                <Notification type="danger" title="Error">
                    {errMsg}
                </Notification>,
            )
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <RpPage
            title="Clients"
            crumbs={[{ label: 'List', to: '/clients' }, { label: 'Add' }]}
        >
            <RpFormCard
                title="Add"
                small="Clients"
                submitting={submitting}
                onSubmit={handleSubmit}
            >
                <RpFormField label="Master">
                    <select
                        className="rp-input rp-select2"
                        value={selectedMaster}
                        onChange={(e) => setSelectedMaster(e.target.value)}
                    >
                        {masterList.map((m) => (
                            <option key={m.value} value={m.value}>
                                {m.label}
                            </option>
                        ))}
                    </select>
                </RpFormField>
                <RpFormField label="Referral code">
                    <input
                        className="rp-input"
                        type="text"
                        placeholder="Enter Referral code"
                        value={referralCode}
                        onChange={(e) => setReferralCode(e.target.value)}
                    />
                </RpFormField>
                <RpFormField label="Username">
                    <input
                        required
                        className="rp-input"
                        type="text"
                        placeholder="Enter Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    />
                </RpFormField>
                <RpFormField label="Password">
                    <input
                        required
                        className="rp-input"
                        type="password"
                        placeholder="Enter password"
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </RpFormField>
            </RpFormCard>
        </RpPage>
    )
}

export default AddClientsView
