# Sportsbook Data API integration

Implements the client's *Sportsbook Data API* (copy of the spec:
[docs/SPORTSBOOK_DATA_API.md](docs/SPORTSBOOK_DATA_API.md)) as a market feed.

It is one more `EXCHANGE_PROVIDER` next to `mock`, `mastan` and `betfair`.
Everything the Mastan panel and the player site show about sports, events and
odds already goes through the `MarketFeed` interface, so **no frontend
changes**: the new feed returns exactly the shapes `MockFeed` returns.

| Piece | File |
|---|---|
| Signed REST client (HMAC-SHA256, rate limit, error codes) | `app/services/sportsbook/client.py` |
| WebSocket stream: token → connect → subscribe → keep latest book per market; reconnect | `app/services/sportsbook/stream.py` |
| Feed: maps sports / events / markets / books to our shapes, decides OPEN / BALL_RUNNING / SUSPENDED | `app/services/exchange/sportsbook_feed.py` |
| Settlement from results: DECLARED / VOID / ROLLBACK, stream + reconciliation | `app/services/sportsbook/settlement.py` |
| Runner ids of markets with bets (results name winners by `selectionId`) | `FeedMarket` in `app/models/exchange.py` (table `feed_markets`, created on start) |
| Go-live check from a server | `sportsbook_check.py` |
| Local fake of the API + end-to-end test | `sportsbook_fake_server.py`, `test_sportsbook_e2e.py` |

---

## 1. What to send the partner

- The **public IP addresses** of every server that will run this backend —
  separately for sandbox and production. Requests from any other IP are refused.

## 2. What to get from the partner

Per environment (start with sandbox), into `backend/.env` (all documented in `.env.example`):

```
EXCHANGE_PROVIDER=sportsbook
SPORTSBOOK_API_URL=https://<API host they send>
SPORTSBOOK_STREAM_URL=wss://<stream host they send>
SPORTSBOOK_API_KEY=ak_test_…
SPORTSBOOK_API_SECRET=sk_…
```

The secret is shown once: keep it in `.env` / the secret store only. It is
never logged; the status endpoint shows only the first 8 characters of the key.

Leave `EXCHANGE_PROVIDER=mock` (the default) and nothing changes until the keys arrive.

## 3. Check the setup

On each server (keep its clock NTP-synced — requests more than 30 s off are refused):

```bash
cd backend && venv/bin/python sportsbook_check.py
```

It signs and calls every REST endpoint, opens the stream, subscribes, listens
for heartbeats, and reconnects with a new token. On failure it says what to fix
(`AUTH_FAILED` → key/secret/clock, `IP_NOT_ALLOWED` → whitelist this IP).

When the backend runs, the portal **Admin** account can see live health at
`GET /api/v1/exchange/feed/status` (stream connected, last message age, books
held, the partner's `/v1/status`, settlement queue and last reconciliation).

## 4. How it behaves

**Fixtures** — `GET /v1/sports` and `GET /v1/events` every
`SPORTSBOOK_CATALOGUE_SECONDS` (60). If a refresh fails, the last good list is served.

**Prices** — the stream is subscribed to every entitled sport (or
`SPORTSBOOK_STREAM_SPORTS`, max 20). Each book is complete, so the latest one per
market is kept. On every (re)connect the books are cleared and rebuilt from the
subscribe snapshots, so a market that closed while we were disconnected never
lingers as open. If the stream is down or silent for `SPORTSBOOK_STALE_SECONDS`
(30; heartbeats come every 10 s), prices are fetched over REST instead.

**When bets are refused** (go-live checklist) — a market is shown and treated as:

| Feed | Our status | Bets |
|---|---|---|
| `OPEN` | `OPEN` | accepted |
| `ballRunning: true` | `BALL_RUNNING` | refused |
| `SUSPENDED` / `INACTIVE` | `SUSPENDED` | refused |
| `CLOSED` | `CLOSED` | refused |
| stream stale **and** REST failing | `SUSPENDED` | refused |

The existing in-play bet delay (`PLAYER_BET_DELAY_SECONDS`) still re-checks the
live price before a bet is accepted.

**Mapping** to the shapes the frontends use:

| Feed category | Our market | Notes |
|---|---|---|
| `MATCH_ODDS` (marketType `MATCH_ODDS`) | `markets.match_odds` | decimal prices, 3 levels, best first; list odds as [team 1, draw, team 2] |
| `BOOKMAKER` | `markets.bookmaker` | rates as sent (85 = 1.85); bets use them as before |
| `FANCY`, `LINE` | `markets.fancy[]` | session lines: YES = back (`line`, `price`), NO = lay; two-runner markets (odd/even) as `oddeven` |
| `OTHER` | not shown | no UI slot for it yet |

Bets stay limited to Match Odds and Bookmaker, as before; fancy lines are display only.
Stake limits are ours (`SPORTSBOOK_*_MIN/MAX`): the feed sends none. The feed has
no scores, so the score panel stays empty.

**Settlement** (`SPORTSBOOK_AUTO_SETTLE=true`) — results arrive as stream
`result` messages and are also checked against `GET /v1/results` every
`SPORTSBOOK_RECONCILE_MINUTES` (15), plus once 30 s after start-up.

| Result | What happens, per portal |
|---|---|
| `DECLARED` | open bets settled with the winner (`winnerId` → runner name via `feed_markets`) |
| `VOID` | open bets voided: stakes released, balances unchanged |
| `ROLLBACK` | our earlier result undone: bets reopened, each balance reversed with a "Result rolled back" statement line |
| `DECLARED` with a different winner later | undone and settled again with the new winner |

Results show as declared by `SPORTSBOOK` in the panel. A result an admin
declared by hand is never changed by the feed. Applying the same result twice
changes nothing. A winner id we can't map is logged and left for the admin to declare.

## 5. Things to confirm with the partner

The spec leaves a few details open; the code accepts either form, but it is worth confirming:

1. **Event ids are numeric?** Our ids are integers end to end (database, URLs,
   frontends). Every id in the spec is numeric; an event with a non-numeric id
   would be skipped (and logged, and counted by `sportsbook_check.py`).
2. **Error body format** — we read `{"error":{"code","message"}}`, `{"error":"CODE"}` or `{"code"}`.
3. **Stream message envelope** — we accept the payload either under `data` or at the top level.
4. **Date format for `from` / `to`** — we send ISO 8601 UTC (`2026-12-16T10:00:00Z`).
5. **Bookmaker rates** — we treat them as Indian rates (85 = 1.85 decimal), as the spec says.

## 6. Running it

Run **one** backend worker with this provider: each worker opens its own stream
connection (the partner allows 3 per account) and its own settlement thread.

Test without keys, against the local fake: see the header of `test_sportsbook_e2e.py`.
