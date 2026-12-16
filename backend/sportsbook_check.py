"""Check the Sportsbook Data API setup from this server.

Run it on every server that will call the API (its IP must be whitelisted by
the partner), with the SPORTSBOOK_* values in backend/.env:

    venv/bin/python sportsbook_check.py            # REST + 15 s of stream
    venv/bin/python sportsbook_check.py --seconds 60

It covers the go-live checklist items we can test ourselves: signing and IP
(GET /v1/ping), catalogue, markets and books, results, feed status, and a
stream connect -> hello -> subscribe -> snapshots, then a reconnect with a
new token. Exit code 0 = all good.
"""
import argparse
import asyncio
import json
import sys
import time

from app.core.config import settings
from app.services.sportsbook.client import SportsbookClient, SportsbookError
from app.services.sportsbook.stream import stream_endpoint

OK, FAIL = "  ok  ", " FAIL "
failures = 0


def step(name, fn):
    global failures
    t = time.monotonic()
    try:
        out = fn()
        print(f"[{OK}] {name} ({(time.monotonic() - t) * 1000:.0f} ms){': ' + out if out else ''}")
        return True
    except SportsbookError as exc:
        hint = {
            "AUTH_FAILED": "check key, secret, and that this server's clock is NTP-synced",
            "IP_NOT_ALLOWED": "send this server's public IP to the partner for whitelisting",
            "NOT_ENTITLED": "this sport / market category is not enabled on the account",
        }.get(exc.code, "")
        print(f"[{FAIL}] {name}: {exc}{'  -> ' + hint if hint else ''}")
    except Exception as exc:
        print(f"[{FAIL}] {name}: {type(exc).__name__}: {exc}")
    failures += 1
    return False


async def stream_once(client: SportsbookClient, url: str, event_id: str, seconds: float) -> str:
    from websockets.asyncio.client import connect

    token = await asyncio.to_thread(client.stream_token)
    counts: dict[str, int] = {}
    async with connect(f"{stream_endpoint(url)}?token={token}", open_timeout=15, ping_interval=None) as ws:
        hello = json.loads(await asyncio.wait_for(ws.recv(), 15))
        if hello.get("type") != "hello":
            raise RuntimeError(f"expected hello, got {hello}")
        sub = {"op": "subscribe", "id": "1", "events": [event_id]} if event_id else {"op": "ping", "id": "1"}
        await ws.send(json.dumps(sub))
        end = time.monotonic() + seconds
        while time.monotonic() < end:
            try:
                msg = json.loads(await asyncio.wait_for(ws.recv(), max(0.1, end - time.monotonic())))
            except asyncio.TimeoutError:
                break
            counts[msg.get("type", "?")] = counts.get(msg.get("type", "?"), 0) + 1
    if not counts.get("heartbeat") and seconds >= 12:
        raise RuntimeError(f"no heartbeat in {seconds:.0f} s: {counts}")
    return f"hello heartbeatMs={hello.get('heartbeatMs')}, received {counts}"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--seconds", type=float, default=15, help="how long to listen on the stream")
    args = ap.parse_args()

    client = SportsbookClient(settings.SPORTSBOOK_API_URL, settings.SPORTSBOOK_API_KEY,
                              settings.SPORTSBOOK_API_SECRET, settings.SPORTSBOOK_TIMEOUT)
    print(f"Sportsbook Data API at {client.base_url} with key {client.api_key[:8]}…\n")

    ctx: dict = {}
    step("GET /v1/ping (signing + IP)", lambda: json.dumps(client.ping()))

    def sports():
        ctx["sports"] = client.sports()
        return ", ".join(f"{s['sportId']}={s['name']}" for s in ctx["sports"]) or "none entitled"
    step("GET /v1/sports", sports)

    def events():
        ctx["events"] = client.events(limit=1000)
        live = [e for e in ctx["events"] if e.get("inPlay")]
        bad = [e for e in ctx["events"] if not str(e.get("eventId", "")).isdigit()]
        ctx["event"] = (live or ctx["events"] or [None])[0]
        note = f"; {len(bad)} with non-numeric ids (not shown on our sites)" if bad else ""
        return f"{len(ctx['events'])} events, {len(live)} in play{note}"
    step("GET /v1/events", events)

    ev = ctx.get("event")
    if ev:
        def markets():
            ctx["markets"] = client.event_markets(ev["eventId"])
            cats: dict[str, int] = {}
            for m in ctx["markets"]:
                cats[m.get("category")] = cats.get(m.get("category"), 0) + 1
            return f"{ev['name']}: {len(ctx['markets'])} markets {cats}"
        step("GET /v1/events/{id}/markets", markets)

        if ctx.get("markets"):
            ids = [m["marketId"] for m in ctx["markets"]][:50]
            step("POST /v1/markets/books",
                 lambda: f"{len(client.books(ids))} books for {len(ids)} markets")
            step("GET /v1/markets/{id}/book",
                 lambda: f"status={client.book(ids[0]).get('status')}")

    step("GET /v1/results (last 24 h)", lambda: f"{len(client.results())} results")
    step("GET /v1/status", lambda: json.dumps(client.status()))

    if settings.SPORTSBOOK_STREAM_URL:
        eid = str(ev["eventId"]) if ev else ""
        step(f"stream connect + subscribe ({args.seconds:.0f} s)",
             lambda: asyncio.run(stream_once(client, settings.SPORTSBOOK_STREAM_URL, eid, args.seconds)))
        step("stream reconnect with a new token",
             lambda: asyncio.run(stream_once(client, settings.SPORTSBOOK_STREAM_URL, eid, 3)))
    else:
        print(f"[{FAIL}] SPORTSBOOK_STREAM_URL is not set")

    print("\nAll checks passed." if not failures else f"\n{failures} check(s) failed.")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
