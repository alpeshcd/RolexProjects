import type { ReactNode } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext'
import Layout from './components/Layout'
import { Deposit, Withdraw } from './pages/Banking'
import BetHistory from './pages/BetHistory'
import ButtonValues from './pages/ButtonValues'
import ChangePassword from './pages/ChangePassword'
import Casino from './pages/Casino'
import CasinoGame from './pages/CasinoGame'
import EventPage from './pages/EventPage'
import Home from './pages/Home'
import Others from './pages/Others'
import Rules from './pages/Rules'
import Statement from './pages/Statement'
import UnsettledBets from './pages/UnsettledBets'

function RequireAuth({ children }: { children: ReactNode }) {
    const { ready, account } = useAuth()
    if (!ready) return <div className="loading full">Loading…</div>
    if (!account) return <Navigate to="/login" replace />
    return <>{children}</>
}

// Opened by a protected page: back to the matches once signed in
function LoginRoute() {
    const { account } = useAuth()
    return account ? <Navigate to="/home" replace /> : <Home />
}

function NotFound() {
    return (
        <div className="empty-panel">
            This page doesn't exist. <Link to="/home">Go to matches</Link>
        </div>
    )
}

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    {/* Main Layout containing Public & Authenticated Pages */}
                    <Route element={<Layout />}>
                        <Route index element={<Navigate to="/home" replace />} />
                        {/* Publicly Accessible Live Odds & Matches */}
                        <Route path="/home" element={<Home />} />
                        {/* The home page with the login popup open */}
                        <Route path="/login" element={<LoginRoute />} />
                        <Route path="/sport/:sportId" element={<Home />} />
                        <Route path="/event/:eventId" element={<EventPage />} />
                        <Route path="/others" element={<Others />} />
                        <Route path="/rules" element={<Rules />} />
                        <Route path="/casino" element={<Casino />} />
                        <Route path="/casino/:tableId" element={<CasinoGame />} />

                        {/* Protected Account Pages */}
                        <Route
                            path="/bets"
                            element={
                                <RequireAuth>
                                    <UnsettledBets />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path="/bet-history"
                            element={
                                <RequireAuth>
                                    <BetHistory />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path="/statement"
                            element={
                                <RequireAuth>
                                    <Statement />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path="/change-password"
                            element={
                                <RequireAuth>
                                    <ChangePassword />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path="/button-values"
                            element={
                                <RequireAuth>
                                    <ButtonValues />
                                </RequireAuth>
                            }
                        />

                        <Route
                            path="/deposit"
                            element={
                                <RequireAuth>
                                    <Deposit />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path="/withdraw"
                            element={
                                <RequireAuth>
                                    <Withdraw />
                                </RequireAuth>
                            }
                        />

                        <Route path="*" element={<NotFound />} />
                    </Route>
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    )
}
