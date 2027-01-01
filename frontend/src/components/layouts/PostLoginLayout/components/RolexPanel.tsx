import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import classNames from 'classnames'
import {
    FaTh,
    FaSearch,
    FaUser,
    FaPiggyBank,
    FaUsers,
    FaChartLine,
    FaKey,
    FaRegCircle,
    FaSignOutAlt,
    FaBars,
    FaAngleLeft,
} from 'react-icons/fa'
import { FaMoneyBillTransfer } from 'react-icons/fa6'
import { useSessionUser } from '@/store/authStore'
import { useThemeStore } from '@/store/themeStore'
import { useAuth } from '@/auth'
import { LayoutContext } from '@/utils/hooks/useLayout'
import { LAYOUT_COLLAPSIBLE_SIDE } from '@/constants/theme.constant'
import { RpWordmark } from '@/components/rolexpanel'
import type { CommonProps } from '@/@types/common'
import type { ReactNode } from 'react'

type MenuChild = { label: string; to: string }
type MenuItem = {
    key: string
    label: string
    icon: ReactNode
    iconClass?: string
    to?: string
    children?: MenuChild[]
}

const MENU: MenuItem[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <FaTh />, to: '/home' },
    { key: 'search', label: 'Global search', icon: <FaSearch />, to: '/global-search' },
    {
        key: 'clients',
        label: 'Clients',
        icon: <FaUser />,
        iconClass: 'rp-nav-icon-sm',
        children: [
            { label: 'Add', to: '/clients/create' },
            { label: 'List', to: '/clients' },
        ],
    },
    {
        key: 'accounts',
        label: 'Accounts',
        icon: <FaPiggyBank />,
        iconClass: 'rp-nav-icon-sm',
        children: [
            { label: 'Add', to: '/accounts/create' },
            { label: 'List', to: '/accounts' },
            { label: 'Disabled', to: '/accounts/disabled' },
        ],
    },
    {
        key: 'deposit',
        label: 'Deposit',
        icon: <FaMoneyBillTransfer />,
        iconClass: 'rp-nav-icon-sm rp-nav-icon-money',
        children: [
            { label: 'List', to: '/deposits' },
            { label: 'History', to: '/deposits/history' },
            { label: 'UTR Form', to: '/deposits/utr-entry' },
            { label: 'UTR Pending list', to: '/deposits/utr-entry/list' },
            { label: 'UTR Removed list', to: '/deposits/utr-entry/removed-list' },
        ],
    },
    {
        key: 'withdraw',
        label: 'Withdraw',
        icon: <FaMoneyBillTransfer />,
        iconClass: 'rp-nav-icon-sm rp-nav-icon-money',
        children: [
            { label: 'List', to: '/withdrawals' },
            { label: 'History', to: '/withdrawals/history' },
            { label: 'Manual', to: '/withdrawals/manual/create' },
        ],
    },
    {
        key: 'users',
        label: 'Extra Users',
        icon: <FaUsers />,
        children: [
            { label: 'Add', to: '/users/create' },
            { label: 'Active', to: '/users' },
            { label: 'Inactive', to: '/users/inactive' },
        ],
    },
    { key: 'statement', label: 'A/C Statement', icon: <FaChartLine />, to: '/account-statement' },
    { key: 'stats', label: 'Site user stats', icon: <FaChartLine />, to: '/users/site-user-stats' },
    { key: 'password', label: 'Change Password', icon: <FaKey />, to: '/change-password' },
]

// Pages render straight into the content area, without the template's page gutters.
const LAYOUT_VALUE = {
    type: LAYOUT_COLLAPSIBLE_SIDE,
    pageContainerReassemble: ({ children }: { children?: ReactNode }) => children,
} as const

const RolexPanel = ({ children }: CommonProps) => {
    const location = useLocation()
    const user = useSessionUser((state) => state.user)
    const mode = useThemeStore((state) => state.mode)
    const setMode = useThemeStore((state) => state.setMode)
    const themeSchema = useThemeStore((state) => state.themeSchema)
    const setSchema = useThemeStore((state) => state.setSchema)
    const { signOut } = useAuth()

    const [open, setOpen] = useState<Record<string, boolean>>({})
    const [collapsed, setCollapsed] = useState(false)
    const [mobileOpen, setMobileOpen] = useState(false)

    const username = user?.username || user?.userName || ''

    // The panel only has a light look.
    useEffect(() => {
        if (mode !== 'light') setMode('light')
        if (themeSchema !== 'teal') setSchema('teal')
        document.documentElement.classList.remove('dark')
        document.documentElement.classList.add('light')
    }, [mode, setMode, themeSchema, setSchema])

    // Close the phone menu after moving to another page.
    useEffect(() => {
        setMobileOpen(false)
        window.scrollTo(0, 0)
    }, [location.pathname])

    const togglePush = () => {
        if (window.innerWidth < 992) setMobileOpen((v) => !v)
        else setCollapsed((v) => !v)
    }

    return (
        <LayoutContext.Provider value={LAYOUT_VALUE}>
        <div
            className={classNames('rp-app', {
                'rp-collapsed': collapsed,
                'rp-open': mobileOpen,
            })}
        >
            <aside className="rp-sidebar">
                <div className="rp-sidebar-inner">
                    <div className="rp-user-panel">
                        <Link to="/home" className="rp-brand" aria-label="Dashboard">
                            <RpWordmark />
                        </Link>
                        <div className="rp-user-info">
                            <Link to="/home">{username}</Link>
                        </div>
                    </div>
                    <nav className="rp-nav">
                        <ul>
                            {MENU.map((item) =>
                                item.children ? (
                                    <li
                                        key={item.key}
                                        className={classNames({ 'rp-menu-open': open[item.key] })}
                                    >
                                        <button
                                            type="button"
                                            className="rp-nav-link"
                                            onClick={() =>
                                                setOpen((s) => ({ ...s, [item.key]: !s[item.key] }))
                                            }
                                        >
                                            <span className={classNames('rp-nav-icon', item.iconClass)}>
                                                {item.icon}
                                            </span>{' '}
                                            <p>{item.label}</p>
                                            <span className="rp-nav-angle">
                                                <FaAngleLeft />
                                            </span>
                                        </button>
                                        <ul className="rp-treeview">
                                            {item.children.map((child) => (
                                                <li key={child.to}>
                                                    <Link to={child.to} className="rp-nav-link">
                                                        <span className="rp-nav-icon">
                                                            <FaRegCircle />
                                                        </span>{' '}
                                                        <p>{child.label}</p>
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                    </li>
                                ) : (
                                    <li key={item.key}>
                                        <Link to={item.to as string} className="rp-nav-link">
                                            <span className={classNames('rp-nav-icon', item.iconClass)}>
                                                {item.icon}
                                            </span>{' '}
                                            <p>{item.label}</p>
                                        </Link>
                                    </li>
                                ),
                            )}
                            <li className="rp-nav-logout">
                                <button type="button" className="rp-nav-link" onClick={() => signOut()}>
                                    <FaSignOutAlt />{' '}
                                    <p>Logout</p>
                                </button>
                            </li>
                        </ul>
                    </nav>
                </div>
            </aside>

            <nav className="rp-navbar">
                <button type="button" className="rp-pushmenu" onClick={togglePush} aria-label="Menu">
                    <FaBars />
                </button>
            </nav>

            <div className="rp-content-wrapper">{children}</div>

            <footer className="rp-footer" />

            <div className="rp-overlay" onClick={() => setMobileOpen(false)} />
        </div>
        </LayoutContext.Provider>
    )
}

export default RolexPanel
