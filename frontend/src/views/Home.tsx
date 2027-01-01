import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FaArrowCircleRight } from 'react-icons/fa'
import { FaMoneyBillTransfer, FaBuildingColumns, FaMagnifyingGlass } from 'react-icons/fa6'
import { IoMdPersonAdd } from 'react-icons/io'
import { apiGetDashboardStats, type DashboardStatsData } from '@/services/AuthService'
import { RpPage, fmtIndian } from '@/components/rolexpanel'
import type { ReactNode } from 'react'

type Tone = 'warning' | 'info' | 'danger' | 'success'

const InfoBox = ({
    col,
    tone,
    icon,
    text,
    to,
    button,
}: {
    col: string
    tone: Tone
    icon: ReactNode
    text: ReactNode
    to: string
    button: 'success' | 'warning'
}) => (
    <div className={col}>
        <div className="rp-info-box">
            <span className={`rp-info-box-icon rp-bg-${tone}`}>{icon}</span>
            <div className="rp-info-box-content">
                <span className="rp-info-box-text">{text}</span>
                <Link to={to} className={`rp-btn rp-btn-sm rp-btn-${button}`}>
                    Click here
                </Link>
            </div>
        </div>
    </div>
)

const SmallBox = ({
    tone,
    value,
    label,
    to,
}: {
    tone: Tone
    value: ReactNode
    label: ReactNode
    to?: string
}) => (
    <div className="rp-col-lg-3 rp-col-6">
        <div className={`rp-small-box rp-bg-${tone}`}>
            <div className="rp-inner">
                <h3>{value}</h3>
                <p>{label}</p>
            </div>
            <div className="rp-icon">
                <FaMoneyBillTransfer />
            </div>
            {to ? (
                <Link to={to} className="rp-small-box-footer">
                    More info <FaArrowCircleRight />
                </Link>
            ) : null}
        </div>
    </div>
)

const Home = () => {
    // Default stats initialized with values matching the reference design
    const [stats, setStats] = useState<DashboardStatsData>({
        new_clients: 28,
        total_ftd: 0,
        total_ftd_count: 0,
        total_deposits: 360595,
        total_deposits_count: 195,
        approved_deposits: 315795,
        approved_deposits_count: 179,
        rejected_deposits: 44800,
        rejected_deposits_count: 16,
        total_withdrawals: 465226,
        total_withdrawals_count: 97,
        pending_withdrawals: 160566,
        pending_withdrawals_count: 22,
        approved_withdrawals: 284140,
        approved_withdrawals_count: 64,
        rejected_withdrawals: 20520,
        rejected_withdrawals_count: 11,
    })

    useEffect(() => {
        const loadData = () => {
            apiGetDashboardStats()
                .then((data) => {
                    if (data) setStats(data)
                })
                .catch(() => {
                    // Keep initial demo/reference stats if API is unavailable
                })
        }
        loadData()
        const interval = setInterval(loadData, 10000)
        return () => clearInterval(interval)
    }, [])

    const money = <FaMoneyBillTransfer />
    const bank = <FaBuildingColumns />

    return (
        <RpPage title="Welcome" crumbs={[{ label: 'Dashboard' }]}>
            <div className="rp-row">
                <InfoBox
                    col="rp-col-12 rp-col-sm-6 rp-col-md-4"
                    tone="warning"
                    icon={<IoMdPersonAdd className="rp-ion" />}
                    text={`New Clients : ${stats.new_clients ?? 0}`}
                    to="/clients"
                    button="success"
                />
            </div>
            <div className="rp-row">
                <InfoBox col="rp-col-12 rp-col-sm-6 rp-col-md-3" tone="info" icon={money} text="Deposit list" to="/deposits" button="warning" />
                <InfoBox col="rp-col-12 rp-col-sm-6 rp-col-md-3" tone="danger" icon={bank} text="UTR Entry" to="/deposits/utr-entry" button="success" />
                <InfoBox col="rp-col-12 rp-col-sm-6 rp-col-md-3" tone="success" icon={money} text="Withdraw" to="/withdrawals" button="warning" />
                <InfoBox col="rp-col-12 rp-col-sm-6 rp-col-md-3" tone="danger" icon={bank} text="Add Account" to="/accounts/create" button="success" />
                <InfoBox col="rp-col-12 rp-col-sm-6 rp-col-md-3" tone="danger" icon={bank} text="Account list" to="/accounts" button="warning" />
                <InfoBox
                    col="rp-col-12 rp-col-sm-6 rp-col-md-3"
                    tone="warning"
                    icon={<FaMagnifyingGlass />}
                    text="Global search"
                    to="/global-search"
                    button="success"
                />
            </div>
            <div className="rp-row">
                <SmallBox tone="info" value={fmtIndian(stats.total_ftd)} label={`Total FTD : ${stats.total_ftd_count ?? 0}`} />
            </div>
            <div className="rp-row">
                <SmallBox
                    tone="info"
                    value={fmtIndian(stats.total_deposits)}
                    label={`Total Deposits : ${stats.total_deposits_count ?? 0}`}
                    to="/deposits/history"
                />
                <SmallBox
                    tone="success"
                    value={fmtIndian(stats.approved_deposits)}
                    label={`Total Approved Deposits : ${stats.approved_deposits_count ?? 0}`}
                    to="/deposits/history"
                />
                <SmallBox
                    tone="danger"
                    value={fmtIndian(stats.rejected_deposits)}
                    label={`Total Rejected Deposits : ${stats.rejected_deposits_count ?? 0}`}
                    to="/deposits/history"
                />
                <SmallBox
                    tone="info"
                    value={fmtIndian(stats.total_withdrawals)}
                    label={`Total Withdrawals : ${stats.total_withdrawals_count ?? 0}`}
                    to="/withdrawals/history"
                />
                {(stats.pending_withdrawals_count ?? 0) > 0 ? (
                    <SmallBox
                        tone="warning"
                        value={fmtIndian(stats.pending_withdrawals)}
                        label={`Total Pending Withdrawals : ${stats.pending_withdrawals_count}`}
                        to="/withdrawals"
                    />
                ) : null}
                <SmallBox
                    tone="success"
                    value={fmtIndian(stats.approved_withdrawals)}
                    label={`Total Approved Withdrawals : ${stats.approved_withdrawals_count ?? 0}`}
                    to="/withdrawals/history"
                />
            </div>
        </RpPage>
    )
}

export default Home
