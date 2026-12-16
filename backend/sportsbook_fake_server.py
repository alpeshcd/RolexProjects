"""Local stand-in for the client's Sportsbook Data API, built from the spec
(docs/SPORTSBOOK_DATA_API.md), to test our integration without real keys or a
whitelisted IP. It checks signatures (key, ±30 s timestamp, single-use nonce,
HMAC) the way the spec describes, serves the REST endpoints and the WebSocket
stream, and has unsigned /admin/* hooks to flip ballRunning, push results,
drop the stream, go silent or take REST down.

    venv/bin/python sportsbook_fake_server.py          # http://127.0.0.1:9911

Test key / secret: ak_test_fake123 / sk_fake_secret_456 (fake only).
How to run the full test: see test_sportsbook_e2e.py.
"""
import asyncio
import hashlib
import hmac
import json
import secrets
import time

import uvicorn
from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse

KEY, SECRET = "ak_test_fake123", "sk_fake_secret_456"
app = FastAPI()

S = {
    "nonces": set(), "auth_fail": 0, "tokens": {}, "tokens_issued": 0, "rest_calls": 0,
    "ball_running": False, "rest_down": False, "silence": False, "seq": 0,
    "results": [], "conns": set(), "last_auth_target": None,
}
SPORTS = [{"sportId": "4", "name": "Cricket"}, {"sportId": "1", "name": "Football"}]
now_iso = lambda: time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
EVENTS = [
    {"eventId": "36418986", "name": "Sharjah Warriors v MI Emirates", "sportId": "4", "sportName": "Cricket",
     "competitionId": "101", "competitionName": "International League T20", "startTime": "2026-12-16T10:00:00Z",
     "countryCode": "AE", "venue": "Sharjah", "inPlay": True, "hasBookmaker": True, "hasFancy": True},
    {"eventId": "36500001", "name": "Arsenal v Chelsea", "sportId": "1", "sportName": "Football",
     "competitionId": "201", "competitionName": "English Premier League", "startTime": "2026-12-17T15:00:00Z",
     "countryCode": "GB", "venue": None, "inPlay": False, "hasBookmaker": False, "hasFancy": False},
    {"eventId": "xyz-9", "name": "Odd Id v Test", "sportId": "4", "sportName": "Cricket",
     "competitionId": "101", "competitionName": "Weird", "startTime": "2026-12-18T10:00:00Z",
     "countryCode": None, "venue": None, "inPlay": False, "hasBookmaker": False, "hasFancy": False},
]
R = lambda sid, name, sp: {"selectionId": sid, "name": name, "sortPriority": sp}
MARKETS = [
    {"marketId": "1.266685505", "eventId": "36418986", "sportId": "4", "competitionId": "101", "name": "Match Odds",
     "marketType": "MATCH_ODDS", "bettingType": "ODDS", "category": "MATCH_ODDS", "status": "OPEN", "inPlay": True,
     "startTime": None, "runners": [R(101, "Sharjah Warriors", 1), R(102, "MI Emirates", 2)]},
    {"marketId": "4.236343061147-BM", "eventId": "36418986", "sportId": "4", "competitionId": "101", "name": "Bookmaker",
     "marketType": "BOOKMAKER", "bettingType": "BOOKMAKER", "category": "BOOKMAKER", "status": "OPEN", "inPlay": True,
     "startTime": None, "runners": [R(101, "Sharjah Warriors", 1), R(102, "MI Emirates", 2)]},
    {"marketId": "4.2363-F1", "eventId": "36418986", "sportId": "4", "competitionId": "101", "name": "6 Over Runs SW",
     "marketType": "FANCY", "bettingType": "LINE", "category": "FANCY", "status": "OPEN", "inPlay": True,
     "startTime": None, "runners": [R(201, "6 Over Runs SW", 1)]},
    {"marketId": "1.300000001", "eventId": "36500001", "sportId": "1", "competitionId": "201", "name": "Match Odds",
     "marketType": "MATCH_ODDS", "bettingType": "ODDS", "category": "MATCH_ODDS", "status": "OPEN", "inPlay": False,
     "startTime": None, "runners": [R(1, "Arsenal", 1), R(2, "Chelsea", 2), R(3, "The Draw", 3)]},
]


def book(m):
    S["seq"] += 1
    mid = m["marketId"]
    t = int(time.time())
    if m["category"] == "MATCH_ODDS":
        base = {101: 1.80, 102: 2.10, 1: 2.4, 2: 3.1, 3: 3.4}
        runners = [{"selectionId": r["selectionId"], "status": "ACTIVE",
                    "back": [{"price": round(base[r["selectionId"]] - i * 0.02, 2), "size": 500 + i} for i in range(3)][::-1],
                    "lay": [{"price": round(base[r["selectionId"]] + 0.02 + i * 0.02, 2), "size": 300 + i} for i in range(3)]}
                   for r in m["runners"]]
    elif m["category"] == "BOOKMAKER":
        runners = [{"selectionId": 101, "status": "ACTIVE", "back": [{"price": 80, "size": 0}], "lay": [{"price": 85, "size": 0}]},
                   {"selectionId": 102, "status": "ACTIVE", "back": [{"price": 115, "size": 0}], "lay": [{"price": 120, "size": 0}]}]
    else:
        runners = [{"selectionId": 201, "status": "ACTIVE", "back": [{"price": 100, "size": 0, "line": 52}],
                    "lay": [{"price": 100, "size": 0, "line": 51}]}]
    return {"marketId": mid, "eventId": m["eventId"], "status": "OPEN", "inPlay": m["inPlay"],
            "ballRunning": S["ball_running"] and m["sportId"] == "4", "updatedAt": t * 1000, "seq": S["seq"],
            "runners": runners}


def err(status, code, msg=""):
    return JSONResponse({"error": {"code": code, "message": msg}}, status_code=status)


@app.middleware("http")
async def auth(request: Request, call_next):
    if not request.url.path.startswith("/v1"):
        return await call_next(request)
    S["rest_calls"] += 1
    if S["rest_down"]:
        return err(503, "UNAVAILABLE")
    body = await request.body()
    target = request.scope["raw_path"].decode() + (("?" + request.scope["query_string"].decode())
                                                   if request.scope["query_string"] else "")
    h = request.headers
    ts, nonce, sig = h.get("x-timestamp", ""), h.get("x-nonce", ""), h.get("x-signature", "")
    expect = hmac.new(SECRET.encode(), f"{ts}\n{request.method}\n{target}\n{hashlib.sha256(body).hexdigest()}".encode(),
                      hashlib.sha256).hexdigest()
    ok = (h.get("x-api-key") == KEY and ts.isdigit() and abs(int(ts) - time.time()) <= 30
          and nonce and nonce not in S["nonces"] and hmac.compare_digest(expect, sig))
    if not ok:
        S["auth_fail"] += 1
        return err(401, "AUTH_FAILED")
    S["nonces"].add(nonce)
    S["last_auth_target"] = target
    return await call_next(request)


@app.get("/v1/ping")
def ping():
    return {"ok": True, "partner": "rolex-test", "env": "sandbox"}


@app.get("/v1/sports")
def sports():
    return {"data": SPORTS}


@app.get("/v1/events")
def events(sportId: str = None, inPlay: bool = None, limit: int = 200):
    ev = [e for e in EVENTS if (not sportId or e["sportId"] == sportId) and (inPlay is None or e["inPlay"] == inPlay)]
    return {"data": ev[:limit]}


@app.get("/v1/events/{event_id}/markets")
def markets(event_id: str):
    return {"data": [m for m in MARKETS if m["eventId"] == event_id]}


@app.get("/v1/markets/{market_id}/book")
def one_book(market_id: str):
    m = next((m for m in MARKETS if m["marketId"] == market_id), None)
    return {"data": book(m)} if m else err(404, "NOT_FOUND")


@app.post("/v1/markets/books")
async def books(request: Request):
    ids = (await request.json())["marketIds"]
    assert len(ids) <= 50
    return {"data": [book(m) for m in MARKETS if m["marketId"] in ids],
            "notFound": [i for i in ids if i not in {m["marketId"] for m in MARKETS}], "notEntitled": []}


@app.get("/v1/results")
def results():
    return {"data": S["results"]}


@app.get("/v1/markets/{market_id}/result")
def result(market_id: str):
    hits = [r for r in S["results"] if r["marketId"] == market_id]
    return {"data": hits[-1]} if hits else err(404, "NOT_FOUND")


@app.post("/v1/stream/token")
def token():
    t = "st_" + secrets.token_hex(8)
    S["tokens"][t] = time.time() + 300
    S["tokens_issued"] += 1
    return {"data": {"token": t, "expiresIn": 300}}


@app.get("/v1/status")
def status():
    return {"data": {"serverTime": now_iso(), "books": {"markets": len(MARKETS), "lastUpdateAgeMs": 120},
                     "catalogue": {"ok": True}, "results": {"lastResultAt": None}}}


@app.websocket("/v1/stream")
async def stream(ws: WebSocket):
    tok = ws.query_params.get("token", "")
    exp = S["tokens"].pop(tok, None)  # single use
    if not exp or exp < time.time():
        await ws.close(code=1008)  # rejected before upgrade -> HTTP 403
        return
    await ws.accept()
    S["conns"].add(ws)
    await ws.send_json({"type": "hello", "partner": "rolex-test", "serverTime": now_iso(),
                        "heartbeatMs": 10000, "maxUpdatesPerMarketSec": 4})
    subs: set = set()

    async def reader():
        while True:
            msg = json.loads(await ws.receive_text())
            if msg["op"] == "subscribe":
                subs.update(msg.get("sports", []))
                if S["silence"]:
                    continue
                mine = [m for m in MARKETS if m["sportId"] in subs]
                for m in mine:
                    await ws.send_json({"type": "market", "data": m})
                for m in mine:
                    await ws.send_json({"type": "snapshot", "data": book(m)})
                await ws.send_json({"type": "subscribed", "data": {"id": msg["id"], "snapshots": len(mine)}})
            elif msg["op"] == "ping":
                await ws.send_json({"type": "pong", "data": {"id": msg["id"]}})

    async def writer():
        last_hb = time.time()
        while True:
            await asyncio.sleep(1)
            if S["silence"]:
                continue
            for m in MARKETS:
                if m["sportId"] in subs and m["category"] == "MATCH_ODDS":
                    await ws.send_json({"type": "book", "data": book(m)})
            if time.time() - last_hb >= 10:
                await ws.send_json({"type": "heartbeat", "data": {"ts": int(time.time() * 1000)}})
                last_hb = time.time()

    try:
        await asyncio.gather(reader(), writer())
    except (WebSocketDisconnect, RuntimeError, Exception):
        pass
    finally:
        S["conns"].discard(ws)


# ---- control -------------------------------------------------------------

@app.post("/admin/set")
async def admin_set(request: Request):
    S.update(await request.json())
    return {k: S[k] for k in ("ball_running", "rest_down", "silence")}


@app.post("/admin/result")
async def admin_result(request: Request):
    r = await request.json()
    r.setdefault("resultAt", now_iso())
    S["results"].append(r)
    if r.pop("_stream", True):
        for ws in list(S["conns"]):
            await ws.send_json({"type": "result", "data": r})
    return r


@app.post("/admin/drop")
async def admin_drop():
    n = 0
    for ws in list(S["conns"]):
        await ws.close(code=1001)
        n += 1
    return {"dropped": n}


@app.get("/admin/stats")
def admin_stats():
    return {"auth_fail": S["auth_fail"], "tokens_issued": S["tokens_issued"], "rest_calls": S["rest_calls"],
            "conns": len(S["conns"]), "nonces": len(S["nonces"]), "last_auth_target": S["last_auth_target"]}


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=9911, log_level="warning")
