import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import {
    apiCreateUser,
    apiGetStaff,
    apiGetUsers,
    apiUpdateStaffStatus,
} from '@/services/AuthService'
import type { StaffUser } from '@/services/AuthService'
import {
    RpPage,
    RpFilterCard,
    RpField,
    RpFilterButton,
    RpFormCard,
    RpFormField,
    RpFormGroup,
    RpTable,
    fmtDateTime,
} from '@/components/rolexpanel'
import type { RpColumn } from '@/components/rolexpanel'

/** The staff endpoint returns the full user record; only some fields are typed in the service. */
type StaffRow = StaffUser & { upline?: string | null; master?: string | null }

type ListRow = StaffRow & { totalClients: number; todayClients: number }

/** Roles offered on the Add form, with the value stored by the API. */
const CREATE_ROLES = [
    { label: 'Deposit Manager', value: 'deposit_manager' },
    { label: 'Withdraw Manager', value: 'withdraw_manager' },
]

/** Role filter on the lists: each option matches one or more stored role values. */
const FILTER_ROLES: { label: string; value: string; roles: string[] }[] = [
    { label: 'Master', value: 'master', roles: ['master', 'supermaster'] },
    {
        label: 'Deposit manager',
        value: 'deposit_manager',
        roles: ['deposit_manager'],
    },
    {
        label: 'Withdraw manager',
        value: 'withdraw_manager',
        roles: ['withdraw_manager'],
    },
    { label: 'Site manager', value: 'site_manager', roles: ['site_manager'] },
    { label: 'Supervisor', value: 'supervisor', roles: ['supervisor'] },
]

const ROLE_LABELS: Record<string, string> = {
    admin: 'Admin',
    supermaster: 'Super Master',
    master: 'Master',
    operator: 'Operator',
    deposit_manager: 'Deposit Manager',
    withdraw_manager: 'Withdraw Manager',
    site_manager: 'Site Manager',
    supervisor: 'Supervisor',
}

const LOGIN_COUNTS = [1, 2, 3, 4, 5, 10, 15, 20]

const normRole = (role?: string | null) =>
    (role || '')
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, '_')

const roleLabel = (role?: string | null) =>
    ROLE_LABELS[normRole(role)] || (role || '-').replace(/_/g, ' ')

/** Timestamps from the API are UTC without a zone suffix. */
const utc = (value?: string | null) => {
    if (!value) return value
    return /[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`
}

const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()

const errorText = (err: unknown, fallback: string): string => {
    const e = err as {
        response?: { data?: { detail?: string } }
        message?: string
    }
    return e?.response?.data?.detail || e?.message || fallback
}

const warn = (title: string, text: string) =>
    toast.push(
        <Notification title={title} type="warning">
            {text}
        </Notification>,
    )

/* ---------- Add user ---------- */

const AddUserForm = () => {
    const navigate = useNavigate()
    const [name, setName] = useState('')
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [role, setRole] = useState('')
    const [contactVisible, setContactVisible] = useState('no')
    const [logins, setLogins] = useState('1')
    const [status, setStatus] = useState('')
    const [creating, setCreating] = useState(false)

    const handleCreate = async () => {
        if (!username.trim() || !name.trim() || !password) {
            warn(
                'Missing Fields',
                'Please provide username, full name and password.',
            )
            return
        }
        if (!/^[a-zA-Z0-9]{6,}$/.test(username.trim())) {
            warn(
                'Invalid Username',
                'Username must be alphanumeric and more than 5 letters.',
            )
            return
        }
        if (password.length < 6) {
            warn('Weak Password', 'Password must be at least 6 characters.')
            return
        }
        if (!role) {
            warn('Missing Fields', 'Please select a role.')
            return
        }
        if (!status) {
            warn('Missing Fields', 'Please select a status.')
            return
        }

        setCreating(true)
        try {
            const created = await apiCreateUser({
                username: username.trim(),
                password,
                full_name: name.trim(),
                role,
            })
            // New accounts are created active; apply the chosen status.
            if (status === 'inactive' && created.id !== undefined) {
                await apiUpdateStaffStatus(Number(created.id), false)
            }
            toast.push(
                <Notification title="User Created" type="success">
                    User {created.username} added.
                    {status === 'active' ? ' They can now sign in.' : ''}
                </Notification>,
            )
            navigate(status === 'inactive' ? '/users/inactive' : '/users')
        } catch (err) {
            toast.push(
                <Notification title="Create Failed" type="danger">
                    {errorText(err, 'Could not create user.')}
                </Notification>,
            )
        } finally {
            setCreating(false)
        }
    }

    return (
        <RpPage
            title="Users"
            crumbs={[{ label: 'List', to: '/users' }, { label: 'Add' }]}
        >
            <RpFormCard
                title="Add"
                small="User"
                submitting={creating}
                onSubmit={handleCreate}
                raw
            >
                <RpFormGroup>
                    <div className="rp-row">
                        <RpFormField label="Name">
                            <input
                                className="rp-input"
                                placeholder="Enter name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </RpFormField>
                        <RpFormField
                            label="Username"
                            hint="(Must be contains alphanumeric and more than 5 letters)"
                        >
                            <input
                                className="rp-input"
                                placeholder="Enter Username"
                                value={username}
                                autoComplete="off"
                                onChange={(e) => setUsername(e.target.value)}
                            />
                        </RpFormField>
                    </div>
                </RpFormGroup>
                <RpFormGroup>
                    <div className="rp-row">
                        <RpFormField
                            label="Password"
                            hint="(Must be more than 6 letters)"
                        >
                            <input
                                type="password"
                                className="rp-input"
                                placeholder="Enter Password"
                                value={password}
                                autoComplete="new-password"
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </RpFormField>
                        <RpFormField label="Role">
                            <select
                                className="rp-input"
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                            >
                                <option value="">--Select role--</option>
                                {CREATE_ROLES.map((r) => (
                                    <option key={r.value} value={r.value}>
                                        {r.label}
                                    </option>
                                ))}
                            </select>
                        </RpFormField>
                        <RpFormField label="Is Contact Visible?">
                            <select
                                className="rp-input"
                                value={contactVisible}
                                onChange={(e) =>
                                    setContactVisible(e.target.value)
                                }
                            >
                                <option value="no">No</option>
                                <option value="yes">Yes</option>
                            </select>
                        </RpFormField>
                        <RpFormField label="No of logins">
                            <select
                                className="rp-input"
                                value={logins}
                                onChange={(e) => setLogins(e.target.value)}
                            >
                                {LOGIN_COUNTS.map((n) => (
                                    <option key={n} value={String(n)}>
                                        {n}
                                    </option>
                                ))}
                            </select>
                        </RpFormField>
                        <RpFormField label="Status">
                            <select
                                className="rp-input"
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                            >
                                <option value="">--Select status--</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </RpFormField>
                    </div>
                </RpFormGroup>
            </RpFormCard>
        </RpPage>
    )
}

/* ---------- Active / inactive lists ---------- */

const UserList = ({ inactive }: { inactive: boolean }) => {
    const [users, setUsers] = useState<StaffRow[]>([])
    const [clientCounts, setClientCounts] = useState<
        Record<string, { total: number; today: number }>
    >({})
    const [loading, setLoading] = useState(true)
    const [togglingId, setTogglingId] = useState<number | null>(null)
    const [roleDraft, setRoleDraft] = useState('')
    const [roleFilter, setRoleFilter] = useState('')

    const loadUsers = async () => {
        setLoading(true)
        try {
            const staff = await apiGetStaff()
            setUsers(staff as StaffRow[])
        } catch (err) {
            toast.push(
                <Notification title="Could not load users" type="danger">
                    {errorText(err, 'Please try again.')}
                </Notification>,
            )
        } finally {
            setLoading(false)
        }

        // Client counts per parent account; the columns stay at 0 if this fails.
        try {
            const clients = await apiGetUsers()
            const today = new Date()
            const counts: Record<string, { total: number; today: number }> = {}
            clients.forEach((c) => {
                const parents = new Set(
                    [c.master, c.upline]
                        .filter(Boolean)
                        .map((p) => String(p).toLowerCase()),
                )
                const created = c.created_at
                    ? new Date(utc(c.created_at) as string)
                    : null
                const isToday = Boolean(
                    created &&
                        !Number.isNaN(created.getTime()) &&
                        sameDay(created, today),
                )
                parents.forEach((p) => {
                    counts[p] = counts[p] || { total: 0, today: 0 }
                    counts[p].total += 1
                    if (isToday) counts[p].today += 1
                })
            })
            setClientCounts(counts)
        } catch {
            setClientCounts({})
        }
    }

    useEffect(() => {
        loadUsers()
    }, [])

    const handleToggleStatus = async (user: StaffRow) => {
        const activate = !user.is_active
        setTogglingId(user.id)
        try {
            const updated = await apiUpdateStaffStatus(user.id, activate)
            setUsers((prev) =>
                prev.map((u) => (u.id === user.id ? { ...u, ...updated } : u)),
            )
            toast.push(
                <Notification title="Status Changed" type="info">
                    User {user.username} marked as{' '}
                    {activate ? 'Active' : 'Inactive'}.
                </Notification>,
            )
        } catch (err) {
            toast.push(
                <Notification title="Status Change Failed" type="danger">
                    {errorText(err, 'Could not update status.')}
                </Notification>,
            )
        } finally {
            setTogglingId(null)
        }
    }

    const filterRoles = FILTER_ROLES.find((r) => r.value === roleFilter)?.roles
    const rows: ListRow[] = users
        .filter((u) => (inactive ? !u.is_active : u.is_active))
        .filter((u) => !filterRoles || filterRoles.includes(normRole(u.role)))
        .map((u) => {
            const counts = clientCounts[(u.username || '').toLowerCase()]
            return {
                ...u,
                totalClients: counts?.total ?? 0,
                todayClients: counts?.today ?? 0,
            }
        })

    const columns: RpColumn<ListRow>[] = [
        { key: 'id', title: 'ID', render: (u) => u.id },
        { key: 'username', title: 'Username', render: (u) => u.username },
        { key: 'parent', title: 'Parent', render: (u) => u.upline || '-' },
        { key: 'total', title: 'Total clients', render: (u) => u.totalClients },
        {
            key: 'today',
            title: "Today's clients",
            render: (u) => u.todayClients,
        },
        {
            key: 'created',
            title: 'Created On',
            render: (u) => fmtDateTime(utc(u.created_at)),
        },
        { key: 'role', title: 'Role', render: (u) => roleLabel(u.role) },
        // No lock flag in the API yet
        { key: 'lock', title: 'User lock', render: () => '-' },
        {
            key: 'action',
            title: 'Action',
            render: (u) => (
                <button
                    type="button"
                    className={`rp-btn rp-btn-sm ${u.is_active ? 'rp-btn-danger' : 'rp-btn-success'}`}
                    disabled={togglingId === u.id}
                    onClick={() => handleToggleStatus(u)}
                >
                    {u.is_active ? 'Deactivate' : 'Activate'}
                </button>
            ),
        },
    ]

    return (
        <RpPage title="Users" crumbs={[{ label: 'Users' }]}>
            <RpFilterCard
                bare
                onSubmit={() => {
                    setRoleFilter(roleDraft)
                    loadUsers()
                }}
            >
                <RpField label="Role" col="md-3">
                    <select
                        className="rp-input"
                        value={roleDraft}
                        onChange={(e) => setRoleDraft(e.target.value)}
                    >
                        <option value="">Select role</option>
                        {FILTER_ROLES.map((r) => (
                            <option key={r.value} value={r.value}>
                                {r.label}
                            </option>
                        ))}
                    </select>
                </RpField>
                <RpFilterButton>Search</RpFilterButton>
            </RpFilterCard>

            <RpTable<ListRow>
                dt={false}
                footerBar
                columns={columns}
                rows={rows}
                loading={loading}
                rowKey={(u) => u.id}
            />
        </RpPage>
    )
}

/* ---------- screen picker ---------- */

const ExtraUsersView = () => {
    const { pathname } = useLocation()
    const path = pathname.replace(/\/+$/, '')

    if (path === '/users/create') return <AddUserForm />
    if (path === '/users/inactive') return <UserList key="inactive" inactive />
    return <UserList key="active" inactive={false} />
}

export default ExtraUsersView
