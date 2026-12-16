# Sportsbook Data API — client spec (copy)

Copied on 2026-12-16 from the client's Notion page
<https://decisive-nickel-74f.notion.site/Sportsbook-Data-API-4331a43a9532818897f4d79b80a124ae>
so the integration can be checked against it even if the page changes. If the
two differ, the Notion page wins — update this copy and the code.
The page also links a Postman collection (`Sportsbook-Data-API.postman_collection.json`).

How we implemented it: [../SPORTSBOOK_INTEGRATION.md](../SPORTSBOOK_INTEGRATION.md).

---

Live sportsbook data — sports, competitions, events, markets (match odds,
bookmaker, fancy/session, line), live odds and results — over REST and a
WebSocket stream. Server-to-server only.

## 1. Onboarding

They send, per environment (sandbox and production):

- the API host and stream host (`BASE_URL` below);
- an API key (`ak_test_…` / `ak_live_…`) and a secret (`sk_…`, shown once — store it like a password);
- the sports and market categories enabled for the account.

We send them the public IP addresses of our servers. Requests from any other address are refused.
Check the setup with `GET /v1/ping` → `{"ok":true,"partner":"…","env":"production"}`.

| | Sandbox | Production |
|---|---|---|
| API key | `ak_test_…` | `ak_live_…` |
| Data | the same live data as production | live |
| Use it for | building and testing the integration | the live site |

A key works only on the hosts of its own environment (a sandbox key sent to
production returns `401 AUTH_FAILED`). IPs are whitelisted per environment.
Start in sandbox; production keys are issued after the go-live checklist (section 6).

**Connection requirements:** HTTPS only (TLS 1.2/1.3) on 443. Server-to-server
only — never from a browser or app. Server clock NTP-synced (more than 30 s off
is refused). Reuse connections (keep-alive; idle connections kept up to 5 min).

## 2. Signing requests

Every `/v1` request carries:

| Header | Value |
|---|---|
| `X-Api-Key` | API key |
| `X-Timestamp` | unix time in seconds; within ±30 s of their clock |
| `X-Nonce` | new random value per request (UUID or 32 hex chars), never reused |
| `X-Signature` | hex HMAC-SHA256 of the string below, keyed with the secret |

```
string to sign = timestamp + "\n" + METHOD + "\n" + path_with_query + "\n" + sha256_hex(body)
```

`path_with_query` is exactly what is sent, e.g. `/v1/events?sportId=4&inPlay=true`.
`body` is the exact bytes sent; for GET use the SHA-256 of the empty string
(`e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`).
JSON bodies are sent with `Content-Type: application/json`.

Their Python 3 example:

```python
import hashlib, hmac, json, time, uuid, urllib.request

def b2b(method, path, body=None):
    raw = b"" if body is None else json.dumps(body, separators=(",", ":")).encode()
    ts = str(int(time.time()))
    to_sign = f"{ts}\n{method}\n{path}\n{hashlib.sha256(raw).hexdigest()}"
    headers = {
        "X-Api-Key": API_KEY, "X-Timestamp": ts, "X-Nonce": str(uuid.uuid4()),
        "X-Signature": hmac.new(SECRET.encode(), to_sign.encode(), hashlib.sha256).hexdigest(),
    }
    if raw:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(BASE_URL + path, data=raw or None, headers=headers, method=method)
    with urllib.request.urlopen(req) as r:
        return json.load(r)
```

(The page also has Node.js 18+ and PHP 7.4+ versions of the same.)

## 3. Typical integration

1. `GET /v1/sports`, `GET /v1/events?sportId=4` — build the fixture list (refresh every 1–5 min).
2. `GET /v1/events/{eventId}/markets` — market definitions and runners.
3. Open the stream and subscribe to the events shown; keep the latest book per market.
4. Settle from `result` stream messages; reconcile with `GET /v1/results` (e.g. hourly).
5. Watch `GET /v1/status` or stream heartbeats; if data stops, suspend markets.

## 4. Errors and limits

| HTTP | error | Meaning |
|---|---|---|
| 400 | `BAD_REQUEST` | invalid parameter |
| 401 | `AUTH_FAILED` | key, timestamp, nonce or signature wrong (they don't say which) |
| 403 | `IP_NOT_ALLOWED` | not from a whitelisted IP |
| 403 | `SUSPENDED` | account suspended |
| 403 | `NOT_ENTITLED` | sport / market category not enabled |
| 404 | `NOT_FOUND` | unknown or closed market / no book |
| 429 | `RATE_LIMITED` | default 20 requests per second per key |

## 5. Market data notes

- Categories: `MATCH_ODDS`, `BOOKMAKER`, `FANCY` (sessions: runs in overs, batsman runs, odd/even, …), `LINE` (innings over-line markets), `OTHER` (over/under goals, tied match, …).
- Match odds: decimal prices; `size` is available volume where provided (0 = not provided).
- Bookmaker: prices in the Indian bookmaker rate format (e.g. 85).
- Fancy: each level has `line` (the run line) and `price` (the rate, 100 = evens); back is YES, lay is NO.
- `ballRunning: true` — ball in play; do not accept bets on that market.
- Results: `winnerId` is the winning `selectionId`, or the result value (e.g. runs) for fancy markets. `ROLLBACK` cancels an earlier result; a new `DECLARED` may follow.

## 6. Go-live checklist

Complete in sandbox, then ask for production keys.

- `GET /v1/ping` returns 200 from every server that will call the API.
- Stream reconnect tested: a new token for every connect, subscribe again, snapshots restore books.
- Markets suspended on our side when `ballRunning` is true, when status is `SUSPENDED` or `CLOSED`, and when data stops (heartbeats missing, or `lastUpdateAgeMs` in `GET /v1/status` growing).
- Settlement uses result messages and handles `VOID` and `ROLLBACK`, with a regular check against `GET /v1/results`.
- Production server IP addresses sent to them.
- Secret stored like a password (not in source code or logs).
- Secret rotation: ask for a second secret; both work until the switch is confirmed, then the old one is disabled.

## Live odds stream (WebSocket)

Plain WebSocket, JSON text messages. Server-to-server only.

**Connect**

1. `POST /v1/stream/token` (signed) → `{"data":{"token":"st_…","expiresIn":300}}`. Valid 5 min, usable once; a new one for every (re)connect.
2. From a whitelisted IP: `wss://<stream host>/v1/stream?token=st_…`
3. Receive `{"type":"hello","partner":"…","serverTime":"…","heartbeatMs":10000,"maxUpdatesPerMarketSec":4}`

Rejected connects get an HTTP error instead of an upgrade: `401 AUTH_FAILED`
(bad/used/expired token), `403 IP_NOT_ALLOWED`, `403 SUSPENDED`,
`429 TOO_MANY_CONNECTIONS` (default 3 per account).

**Subscribe**

```json
{"op":"subscribe","id":"1","events":["36418986"]}
{"op":"subscribe","id":"2","markets":["1.266685505","4.236343061147-BM"]}
{"op":"subscribe","id":"3","sports":["4"]}
{"op":"unsubscribe","id":"4","events":["36418986"]}
{"op":"ping","id":"5"}
```

Limits per connection: 1000 markets, 200 events, 20 sports; 120 client messages
per minute. A subscription to an event or sport also covers markets that open
later (new fancy sessions etc.).

**Messages received**

| type | when | data |
|---|---|---|
| `market` | before the first book of a market, and again if its name/runners change | market definition (same as REST Market) |
| `snapshot` | right after subscribe, one per open market | Book |
| `book` | on every change, max 4 per market per second (latest wins) | Book — always the complete current book, not a delta |
| `result` | market declared / voided / rolled back | Result |
| `subscribed` / `unsubscribed` | reply to an op | `{id, snapshots}` |
| `heartbeat` | every 10 s | `{ts}` |
| `pong` / `error` | reply | `{id, code, message}` |

Every book is complete, so a missed message never leaves a wrong book. `seq`
only increases; gaps are normal (conflation). `SUSPENDED` / `CLOSED` are sent as
books too. Only entitled sports and categories are ever sent.

**Close codes:** `4003` access revoked (suspended / key revoked / IP removed —
checked every ~30 s) · `4008` too slow (more than 2 MB queued) · `4029` too many
client messages · `1001` server restart → reconnect with a new token.

**Expected volume** (measured 2026-12-11, evening IST): one live cricket match
(22 markets) ~13 books/s, ~5 KB/s; all cricket (535 markets) ~290 books/s,
~125 KB/s. Feed-to-wire latency p50 ~40 ms, p99 ~250 ms.

## REST reference

All paths relative to the API host; every call signed.

| Endpoint | Purpose | Parameters |
|---|---|---|
| `GET /v1/ping` | check signing and IP | — → `{ok, partner, env}` |
| `GET /v1/sports` | entitled sports | — → `data[]: {sportId, name}` |
| `GET /v1/competitions` | competitions with active events | `sportId` (required) → `data[]: {competitionId, name, sportId, eventCount}` |
| `GET /v1/events` | upcoming and in-play events | `sportId`, `competitionId`, `inPlay`, `from`, `to`, `limit` (default 200, max 1000) |
| `GET /v1/events/{eventId}/markets` | markets of an event (OPEN and SUSPENDED) | `includeInactive` (default false) |
| `GET /v1/markets/{marketId}/book` | odds snapshot of one market | — |
| `POST /v1/markets/books` | snapshots of up to 50 markets | body `{marketIds: [...]}` → `data[]`, `notFound[]`, `notEntitled[]` |
| `GET /v1/results` | results in a time range (max 7 days, default last 24 h) | `from`, `to`, `sportId`, `limit` (default 1000, max 5000) |
| `GET /v1/markets/{marketId}/result` | result of one market | — |
| `POST /v1/stream/token` | one-time stream token | — → `data: {token, expiresIn}` |
| `GET /v1/status` | feed health | — |

**Event** (`GET /v1/events` `data[]`): `eventId` string, `name` (e.g. "Sharjah
Warriors v MI Emirates"), `sportId`, `sportName`, `competitionId`,
`competitionName`, `startTime`, `countryCode` (nullable), `venue` (nullable),
`inPlay` bool, `hasBookmaker` bool, `hasFancy` bool.

**Market** (`GET /v1/events/{id}/markets` `data[]`, and stream `market`):
`marketId`, `eventId`, `sportId`, `competitionId`, `name`, `marketType` (e.g.
MATCH_ODDS), `bettingType` (ODDS / LINE / BOOKMAKER), `category` (MATCH_ODDS /
BOOKMAKER / FANCY / LINE / OTHER), `status` (OPEN / SUSPENDED / INACTIVE),
`inPlay`, `startTime` (nullable), `runners[]: {selectionId int, name, sortPriority int}`.

**Book** (`/book`, `/books`, stream `snapshot` / `book`): `marketId`, `eventId`,
`status` (OPEN / SUSPENDED / CLOSED / INACTIVE), `inPlay`, `ballRunning` (ball
in play — do not accept bets), `updatedAt` (ms since epoch when they received
it), `seq` (per market, only increases; gaps normal), `runners[]: {selectionId,
status (e.g. ACTIVE), back[]: {price, size, line*}, lay[]: {price, size, line*}}`
(*`line` on fancy/line markets only).

**Result** (`/results` `data[]`, `/result`, stream `result`): `marketId`,
`eventId`, `sportId`, `category`, `marketType`, `marketName`, `eventName` (all
nullable except marketId), `status` (DECLARED / VOID / ROLLBACK), `winnerId`
(winning selectionId, or the result value e.g. runs for fancy; nullable), `resultAt`.

**Status** (`GET /v1/status` `data`): `serverTime`, `books: {markets,
lastUpdateAgeMs (nullable)}`, `catalogue: {ok}`, `results: {lastResultAt (nullable)}`.
Suspend markets if `lastUpdateAgeMs` grows.
