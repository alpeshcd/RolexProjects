// Shapes returned by the Rolex backend under /api/v1/player

export interface Portal {
    domain_key: string
    domain_url: string
    brand_name: string
    domain_title: string
}

export interface Account {
    id: number
    username: string
    full_name: string | null
    balance: number
    exposure: number
    available: number
    master: string | null
    // The shared play-money account behind "Login with Demo ID"
    is_demo?: boolean
}

export interface Me {
    account: Account
    portal: Portal
}

export interface LoginResponse extends Me {
    access_token: string
}

export interface Sport {
    id: number
    name: string
    event_count: number
    inplay_count: number
}

export interface PriceSize {
    price: number
    size: number
}

export interface OddsSlot {
    back: PriceSize | null
    lay: PriceSize | null
}

export interface Badges {
    fancy: boolean
    bookmaker: boolean
    premium: boolean
    tv: boolean
    // A toss market is open; feeds without one leave it out
    toss?: boolean
}

export interface ExchangeEvent {
    event_id: number
    sport_id: number
    sport_name: string
    name: string
    competition: string
    open_date: string
    inplay: boolean
    badges: Badges
    // Runner 1, the draw, runner 2
    odds: (OddsSlot | null)[]
    // "mock" while the live feed is unavailable: demo prices
    source?: string
    // Two letters, on racing events
    country_code?: string | null
}

export type MarketStatus = 'OPEN' | 'SUSPENDED' | 'BALL_RUNNING' | string

export interface Runner {
    name: string
    back: PriceSize[]
    lay: PriceSize[]
}

export interface MatchOddsMarket {
    id: string
    name: string
    status: MarketStatus
    min: number
    max: number
    runners: Runner[]
}

export interface BookmakerMarket {
    id: string
    name: string
    status: MarketStatus
    min: number
    max: number
    runners: { name: string; back: number; lay: number }[]
}

export interface FancyLine {
    id: string
    name: string
    // "session" or "oddeven"; the live feed adds the provider's category
    type: string
    category?: string | null
    status: MarketStatus
    min: number
    max: number
    no: { value: number; rate: number | string }
    yes: { value: number; rate: number | string }
}

export interface CricketScore {
    type: 'cricket'
    format: string
    innings: number
    batting: string
    bowling: string
    runs: number
    wickets: number
    balls: number
    overs: string
    crr: number
    max_overs: number
    first_innings: string | null
    first_innings_rr: number | null
    target: number | null
    message: string
    complete: boolean
    rr_series: number[]
    // The stadium scoreboard: the side batting first is listed first
    teams?: { name: string; short: string; score: { runs: number; wickets: number; overs: string; crr: number } | null }[]
    rrr?: number | null
    target_text?: string
    last_ball?: string
    partnership?: { runs: number; balls: number }
    last_wicket?: { name: string; runs: number; balls: number } | null
    // The over being bowled (or just finished) first, then the one before it
    recent_overs?: { number: number; balls: string[] }[]
    batters: { name: string; runs: number; balls?: number; fours?: number; sixes?: number; sr?: number; striker?: boolean }[]
    bowler?: { name: string; overs: string; runs: number; maidens: number; wickets: number; eco: number } | null
}

export interface BallGameScore {
    type: string
    home: string
    away: string
    // Tennis: the points in the game being played
    points?: [string, string]
    status: string
}

export interface EventDetail extends ExchangeEvent {
    home: string
    away: string
    score: CricketScore | BallGameScore | null
    markets: {
        match_odds: MatchOddsMarket | null
        bookmaker: BookmakerMarket | null
        toss?: BookmakerMarket | null
        fancy: FancyLine[]
        last_digit: unknown | null
    }
    // {market_id: {runner: profit/loss if that runner wins}}
    positions: Record<string, Record<string, number>>
    betting_open: boolean
}

export type MarketType = 'match_odds' | 'bookmaker'
export type Side = 'back' | 'lay'

// What the player clicked: becomes a bet slip
export interface Selection {
    marketType: MarketType
    marketId: string
    runner: string
    runners: string[]
    side: Side
    // Decimal odds (Match Odds) or rate (Bookmaker) as shown
    rate: number
    min: number
    max: number
}

export interface Bet {
    id: number
    client: string
    event_id: number
    event_name: string
    sport_name: string | null
    market: MarketType
    market_id: string
    market_name: string
    runner: string
    side: Side
    rate: number
    stake: number
    pl: number
    liability: number
    status: 'open' | 'won' | 'lost' | 'void'
    demo_odds: boolean
    placed_at: string
    settled_at: string | null
}

export interface StatementRow {
    id: number
    date: string
    type: string | null
    description: string | null
    credit: number
    debit: number
    balance: number
}

export interface CasinoTable {
    id: string
    name: string
    category: string
    provider: string
    image: string
    min_bet: number
    max_bet: number
    // 0 when the provider does not publish a live headcount
    players_count: number
    is_active: boolean
}

export interface CasinoLaunch {
    table_id: string
    table_name: string
    // The provider's game URL, or the built-in demo table's page
    launch_url: string
    token: string | null
    provider: string
    // Set when an amount was taken into the game: the session it is in
    reference?: string | null
    amount?: number | null
}

// Money of the player that is in a casino game
export interface CasinoPlaySession {
    reference: string
    game_id: string
    game_name: string | null
    amount: number
    status: 'opening' | 'open' | 'closing' | 'review' | 'closed' | 'failed'
    // What came back; null while it has not
    amount_out: number | null
}

export interface CasinoWallet {
    // "transfer": an amount is taken from the balance into each game
    mode: 'direct' | 'transfer'
    min_amount: number
    max_amount: number
    session: CasinoPlaySession | null
    in_review: CasinoPlaySession[]
}

// ---- Deposits and withdrawals -------------------------------------------

export type RequestStatus = 'Pending' | 'Approved' | 'Rejected' | 'Canceled'

export interface DepositAccount {
    id: number
    name: string
    type: string
    account_number: string | null
    ifsc_code: string | null
    bank_name: string | null
    qr_code_url: string | null
    min_amount: number
    max_amount: number
}

export interface DepositRequest {
    id: number
    deposit_id: number
    utr_number: string
    amount: number
    status: RequestStatus
    account_name: string | null
    date: string
}

export interface WithdrawAccount {
    id: number
    account_name: string
    account_no: string
    ifsc_code: string
    bank_name: string
}

export interface WithdrawalRequest {
    id: number
    withdrawal_id: number
    amount: number
    status: RequestStatus
    account_name: string | null
    account_no: string | null
    bank_name: string | null
    reason: string | null
    date: string
}
