import os
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Rolex Admin Backend"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "rolex-super-secret-jwt-key-2026-exchange-panel")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7  # 7 days
    
    # Shared OTP accepted for every 2FA account, for local testing only.
    # Set DEMO_OTP_CODE="" in production so only real authenticator codes work.
    DEMO_OTP_CODE: str = os.getenv("DEMO_OTP_CODE", "123456")

    # Market data source for the Mastan master panel.
    # "mock"   – generated fixtures/odds (default, works offline)
    # "mastan" – real Mastan exchange API (requires EXCHANGE_API_KEY + EXCHANGE_API_URL)
    # "betfair" – Betfair Exchange API (requires BETFAIR_*)
    # "sportsbook" – the client's Sportsbook Data API (requires SPORTSBOOK_*)
    EXCHANGE_PROVIDER: str = os.getenv("EXCHANGE_PROVIDER", "mock")

    # Real Mastan exchange API credentials (only needed when EXCHANGE_PROVIDER=mastan)
    EXCHANGE_API_URL: str = os.getenv("EXCHANGE_API_URL", "")
    EXCHANGE_API_KEY: str = os.getenv("EXCHANGE_API_KEY", "")

    # Betfair API credentials (only needed when EXCHANGE_PROVIDER=betfair)
    BETFAIR_USERNAME: str = os.getenv("BETFAIR_USERNAME", "")
    BETFAIR_PASSWORD: str = os.getenv("BETFAIR_PASSWORD", "")
    BETFAIR_APP_KEY: str = os.getenv("BETFAIR_APP_KEY", "")
    BETFAIR_PROXY: str = os.getenv("BETFAIR_PROXY", "")

    # ---- Sportsbook Data API (EXCHANGE_PROVIDER=sportsbook) ---------------
    # The client's data partner. Per environment (sandbox / production) they
    # send an API host, a stream host, an API key (ak_test_… / ak_live_…) and a
    # secret (sk_…). Calls only work from server IPs they have whitelisted.
    SPORTSBOOK_API_URL: str = os.getenv("SPORTSBOOK_API_URL", "")
    # wss://<stream host>  (the /v1/stream path is added when it is missing)
    SPORTSBOOK_STREAM_URL: str = os.getenv("SPORTSBOOK_STREAM_URL", "")
    SPORTSBOOK_API_KEY: str = os.getenv("SPORTSBOOK_API_KEY", "")
    # Store like a password: only ever in .env / the secret store, never in code or logs
    SPORTSBOOK_API_SECRET: str = os.getenv("SPORTSBOOK_API_SECRET", "")
    SPORTSBOOK_TIMEOUT: float = float(os.getenv("SPORTSBOOK_TIMEOUT", "10"))
    # Their limit is 20 requests/s per key; we stay under it
    SPORTSBOOK_MAX_RPS: float = float(os.getenv("SPORTSBOOK_MAX_RPS", "15"))
    # Live odds over the WebSocket stream. Off = every price is fetched over REST.
    SPORTSBOOK_STREAM_ENABLED: bool = os.getenv("SPORTSBOOK_STREAM_ENABLED", "true").lower() == "true"
    # Sport ids to subscribe to (comma-separated, max 20). Empty = every sport we are entitled to.
    SPORTSBOOK_STREAM_SPORTS: str = os.getenv("SPORTSBOOK_STREAM_SPORTS", "")
    # The stream sends a heartbeat every 10 s. With nothing received for this
    # long it is treated as down: prices come from REST and, if that fails too,
    # every market shows SUSPENDED so no bet is taken on an old price.
    SPORTSBOOK_STALE_SECONDS: int = int(os.getenv("SPORTSBOOK_STALE_SECONDS", "30"))
    # How often the fixture list is refreshed (they ask for every 1-5 min)
    SPORTSBOOK_CATALOGUE_SECONDS: int = int(os.getenv("SPORTSBOOK_CATALOGUE_SECONDS", "60"))
    # Settle bets automatically from the feed's results (DECLARED / VOID / ROLLBACK).
    # Admins can still declare by hand from the panel.
    SPORTSBOOK_AUTO_SETTLE: bool = os.getenv("SPORTSBOOK_AUTO_SETTLE", "true").lower() == "true"
    # Regular check of GET /v1/results, in case a result message was missed
    SPORTSBOOK_RECONCILE_MINUTES: int = int(os.getenv("SPORTSBOOK_RECONCILE_MINUTES", "15"))
    # Stake limits are ours: the feed does not send any
    SPORTSBOOK_MATCH_ODDS_MIN: float = float(os.getenv("SPORTSBOOK_MATCH_ODDS_MIN", "100"))
    SPORTSBOOK_MATCH_ODDS_MAX: float = float(os.getenv("SPORTSBOOK_MATCH_ODDS_MAX", "200000"))
    SPORTSBOOK_BOOKMAKER_MIN: float = float(os.getenv("SPORTSBOOK_BOOKMAKER_MIN", "100"))
    SPORTSBOOK_BOOKMAKER_MAX: float = float(os.getenv("SPORTSBOOK_BOOKMAKER_MAX", "500000"))
    SPORTSBOOK_FANCY_MIN: float = float(os.getenv("SPORTSBOOK_FANCY_MIN", "100"))
    SPORTSBOOK_FANCY_MAX: float = float(os.getenv("SPORTSBOOK_FANCY_MAX", "50000"))

    # Password given to the auto-created top account of each domain portal, for
    # local testing only. Change it from the panel (or set this) before going live.
    EXCHANGE_DEMO_PASSWORD: str = os.getenv("EXCHANGE_DEMO_PASSWORD", "master123")

    # Player site betting. In-play bets wait this long and are re-checked
    # against the live price before they are accepted.
    PLAYER_BET_DELAY_SECONDS: int = int(os.getenv("PLAYER_BET_DELAY_SECONDS", "3"))
    # Accept bets on mock (demo) odds, e.g. while Betfair is unreachable, so the
    # client can test the flow. Set PLAYER_ALLOW_DEMO_ODDS=false before going live.
    PLAYER_ALLOW_DEMO_ODDS: bool = os.getenv("PLAYER_ALLOW_DEMO_ODDS", "true").lower() == "true"

    # "Login with Demo ID" on the player site: one shared play-money client per
    # portal, topped up to this many points when someone opens it.
    PLAYER_DEMO_LOGIN: bool = os.getenv("PLAYER_DEMO_LOGIN", "true").lower() == "true"
    PLAYER_DEMO_POINTS: float = float(os.getenv("PLAYER_DEMO_POINTS", "100000"))

    # ---- Live Casino (Operator API & Seamless/Exposure wallet) -------------
    # Which casino catalog the player site is served:
    #   "mock" – the built-in demo table list (default, works offline)
    #   "live" – the client's Live Casino Platform (needs CASINO_API_* below)
    #   "transfer" – the client's signed Casino API with a transfer wallet
    #                (needs CASINO_API_URL, CASINO_API_KEY, CASINO_API_SECRET)
    CASINO_PROVIDER: str = os.getenv("CASINO_PROVIDER", "mock")

    # Inbound (Operator -> Platform). Base URL the platform shared with us,
    # e.g. https://api.example.com/api/operator/e_w/v1
    CASINO_API_URL: str = os.getenv("CASINO_API_URL", "")
    CASINO_API_USERNAME: str = os.getenv("CASINO_API_USERNAME", "")
    CASINO_API_PASSWORD: str = os.getenv("CASINO_API_PASSWORD", "")
    CASINO_API_TIMEOUT: int = int(os.getenv("CASINO_API_TIMEOUT", "15"))

    # ---- CASINO_PROVIDER=transfer ----
    # API key (ak_test_… / ak_live_…) and secret (sk_…) for CASINO_API_URL. The
    # secret signs our calls and their webhook: only ever in .env, never in logs
    CASINO_API_KEY: str = os.getenv("CASINO_API_KEY", "")
    CASINO_API_SECRET: str = os.getenv("CASINO_API_SECRET", "")
    # Their limit is 20 requests/s per key; we stay under it
    CASINO_API_MAX_RPS: float = float(os.getenv("CASINO_API_MAX_RPS", "15"))
    # What a player may take into a game at once (their limit is 1,00,000)
    CASINO_BUYIN_MIN: float = float(os.getenv("CASINO_BUYIN_MIN", "100"))
    CASINO_BUYIN_MAX: float = float(os.getenv("CASINO_BUYIN_MAX", "100000"))
    # How often unfinished game sessions are checked, in case a webhook was missed
    CASINO_RECONCILE_SECONDS: int = int(os.getenv("CASINO_RECONCILE_SECONDS", "30"))

    # Wallet model agreed with the platform: "exposure" or "seamless".
    # Exposure matches how our own sports book works (the worst case is held
    # back, the balance moves once on settlement), so it is the default.
    CASINO_WALLET_MODEL: str = os.getenv("CASINO_WALLET_MODEL", "exposure")

    # Outbound (Platform -> Operator). The platform must send this value in the
    # `Api-Key` header of every wallet call. Generate a long random string and
    # hand it to the platform together with CASINO_WALLET_BASE_PATH.
    CASINO_OPERATOR_API_KEY: str = os.getenv("CASINO_OPERATOR_API_KEY", "")

    # Where our wallet endpoints are mounted. The operator base URL we give the
    # platform is  https://<our-host><CASINO_WALLET_BASE_PATH>  and it then calls
    # e.g. POST <base>/accounts/exposure exactly as the spec describes.
    CASINO_WALLET_BASE_PATH: str = os.getenv("CASINO_WALLET_BASE_PATH", "/casino/operator")

    # Our production IPs must be whitelisted by the platform; theirs are
    # whitelisted here. Comma-separated; empty disables the check.
    CASINO_ALLOWED_IPS: str = os.getenv("CASINO_ALLOWED_IPS", "")

    # Launch URL defaults sent with POST /launch-url
    CASINO_RETURN_URL: str = os.getenv("CASINO_RETURN_URL", "")
    CASINO_CURRENCY: str = os.getenv("CASINO_CURRENCY", "INR")
    CASINO_COUNTRY: str = os.getenv("CASINO_COUNTRY", "IN")
    CASINO_LANG: str = os.getenv("CASINO_LANG", "en-US")
    # How long a player session token we issue stays valid (hours)
    CASINO_SESSION_HOURS: int = int(os.getenv("CASINO_SESSION_HOURS", "12"))
    # Games list is refreshed at most this often (the platform asks for
    # once or twice a day)
    CASINO_GAMES_CACHE_HOURS: int = int(os.getenv("CASINO_GAMES_CACHE_HOURS", "6"))

    # How live tables are labelled on the player site, and the per-session bet
    # limit we send with each launch (the platform's games list carries no
    # limits, so these are ours).
    CASINO_PROVIDER_NAME: str = os.getenv("CASINO_PROVIDER_NAME", "Live Casino")
    CASINO_MIN_BET: float = float(os.getenv("CASINO_MIN_BET", "100"))
    CASINO_MAX_BET: float = float(os.getenv("CASINO_MAX_BET", "200000"))

    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./rolex.db")

    # Uploaded files (e.g. account QR images), served at /api/uploads
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", str(Path(__file__).resolve().parents[2] / "uploads"))
    
    # CORS Origins
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000"
    ]

    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()
