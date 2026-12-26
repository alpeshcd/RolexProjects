# Casino API integration (transfer wallet)

Implements the client's signed *Casino API* (Notion page "Casino API"): slots,
live casino, crash and other games from many studios. It is one more
`CASINO_PROVIDER` next to `mock` and `live`; the older username/password
Operator API is in [CASINO_INTEGRATION.md](CASINO_INTEGRATION.md) and is not
used by it.

## 1. Settings (`backend/.env`)

```
CASINO_PROVIDER=transfer
CASINO_API_URL=https://<api host they sent>
CASINO_API_KEY=ak_live_…
CASINO_API_SECRET=sk_…
```

The secret is only ever in `.env`; it is never logged. Optional:
`CASINO_BUYIN_MIN` (100), `CASINO_BUYIN_MAX` (100000, their default limit),
`CASINO_RECONCILE_SECONDS` (30), `CASINO_GAMES_CACHE_HOURS` (6).

Start with the sandbox key (`ak_test_…`) on a test environment. A key only works
on the host of its own environment.

## 2. Webhook

Send the partner this URL, one per environment:

```
https://<our API host>/api/v1/casino/webhook
```

It must be reachable from outside and get the body unchanged. Until it is set,
closed sessions are still found by the background check.

## 3. Deploy

1. Put the settings in `.env`, deploy the backend and the player site together.
   The table `casino_game_sessions` is created on start.
2. `venv/bin/python casino_check.py` on the server: signing, IP, studios, games.
3. Give the partner the webhook URL, then `venv/bin/python casino_check.py --webhook`.
4. Open a game with a small amount, leave it, and check the A/C statement.

To switch it off, set `CASINO_PROVIDER=mock` only when no session is open: with
another provider, nobody pays back what is still in a game.

```sql
SELECT * FROM casino_game_sessions WHERE credited_at IS NULL;
```

## 4. How the money moves

| Step | Balance | `casino_game_sessions` |
|---|---|---|
| Player enters an amount and presses Play | debited, in one transaction with the row | `opening` |
| `POST /v1/casino/sessions` with our `reference` | – | `open` |
| Another game while one is open | – (balance comes along) | same row |
| Player leaves, or it goes idle | credited `amountOut`, once | `closed` |
| Launch refused | credited back in full | `failed` |
| Partner checks the result by hand | – ("being checked" on the site) | `review` |

- **No answer is not a refusal.** The open call is sent once more with the same
  reference. Still nothing: the row stays `opening`, and the background check
  asks the API. The money is returned only when the API has no such session after
  3 minutes (it refuses a signed request after 30 s, so none can arrive later).
- **Credited exactly once**, whether the close answer, the webhook, a status
  read or the background check reports it first: the row is claimed with
  `UPDATE … WHERE credited_at IS NULL` in the same transaction.
- One unfinished session per player, checked with the player's row locked.
- The studios see `u-<user id>`, never the username.

## 5. Files

| Piece | File |
|---|---|
| Signed client | `app/services/casino/studio_client.py` |
| Games list and categories | `StudioCatalog` in `app/services/casino/catalog.py` |
| Debit, credit, sessions, background check | `app/services/casino/transfer.py` |
| Webhook | `app/api/v1/endpoints/casino_webhook.py` |
| Player endpoints (`/player/casino/wallet`, `launch`, `leave`) | `app/api/v1/endpoints/casino.py` |
| Amount form and game page | `user-site/src/pages/CasinoGame.tsx` |
| "Money in a game" bar | `user-site/src/components/GameMoney.tsx` |
| Check from a server | `casino_check.py` |
| Fake API and end-to-end test | `casino_fake_server.py`, `test_casino_transfer_e2e.py` |
