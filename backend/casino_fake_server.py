"""A local stand-in for the transfer-wallet Casino API, for tests and demos.

    venv/bin/python casino_fake_server.py          # http://127.0.0.1:9921

Key ak_test_fake123, secret sk_fake_secret_456. It checks signatures, nonces
and timestamps like the real one, keeps sessions in memory, and sends signed
webhooks to WEBHOOK_URL (default http://127.0.0.1:8012/api/v1/casino/webhook).

Test controls (unsigned, not part of the API):
    POST /_fake/next     {"open": "..."} how the next open / close / launch call goes
    POST /_fake/session  {"reference": …, "balance": "1350.00"} what the player has now
    POST /_fake/end      {"reference": …, "status": …, "webhook": n} the session ends by itself
    GET  /_fake/state    every session, and what was called
"""
import hashlib
import hmac
import json
import os
import threading
import time
import urllib.request
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

PORT = int(os.getenv("FAKE_CASINO_PORT", "9921"))
KEY, SECRET = "ak_test_fake123", "sk_fake_secret_456"
WEBHOOK_URL = os.getenv("WEBHOOK_URL", "http://127.0.0.1:8012/api/v1/casino/webhook")

STUDIOS = [("evo", "Evolution"), ("prag", "Pragmatic Play"), ("spribe", "Spribe"), ("ezugi", "Ezugi")]
NAMED = [("Crazy Time", "evo", "live"), ("Lightning Roulette", "evo", "live"), ("Dragon Tiger", "ezugi", "live"),
         ("Aviator", "spribe", "crash"), ("Mines", "spribe", "instant"), ("Gates of Olympus", "prag", "slots"),
         ("Dragon Tiger Fortune", "prag", "slots"), ("Teen Patti", "ezugi", "live")]
GAMES = [{"gameId": f"{p}:{n.lower().replace(' ', '-')}", "name": n, "providerId": p, "providerName": dict(STUDIOS)[p],
          "category": c, "type": None, "image": None} for n, p, c in NAMED]
GAMES += [{"gameId": f"prag:slot-{i}", "name": f"Fruit Slot {i}", "providerId": "prag", "providerName": "Pragmatic Play",
           "category": "slots", "type": "video", "image": None} for i in range(1, 1201)]

lock = threading.RLock()
sessions: dict[str, dict] = {}
balances: dict[str, str] = {}
nonces: set[str] = set()
plan: dict[str, str] = {}
calls: list[str] = []


def now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def finish(s: dict, status: str = "closed", reason: str = "partner") -> None:
    s.update(status=status, closeReason=reason)
    if status in ("closed", "failed"):
        s.update(amountOut=balances.get(s["sessionId"], s["amountIn"]), closedAt=now())


def send_webhook(data: dict, kind: str = "casino.session.closed", secret: str = SECRET, ts: int = 0) -> int:
    raw = json.dumps({"type": kind, "eventId": f"evt_{data.get('sessionId', 'test')}", "data": data}).encode()
    stamp = str(ts or int(time.time()))
    sig = hmac.new(secret.encode(), stamp.encode() + b"\n" + raw, hashlib.sha256).hexdigest()
    req = urllib.request.Request(WEBHOOK_URL, raw, {
        "Content-Type": "application/json", "X-Api-Key": KEY, "X-Event-Id": "evt", "X-Timestamp": stamp, "X-Signature": sig})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return r.status
    except urllib.error.HTTPError as exc:
        return exc.code
    except OSError:
        return 0


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def reply(self, status: int, body, kind: str = "application/json"):
        raw = body.encode() if isinstance(body, str) else json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        try:
            self.wfile.write(raw)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def fail(self, status: int, code: str, data=None):
        self.reply(status, {"error": code, "message": code.lower(), **({"data": data} if data else {})})

    def signed(self, raw: bytes) -> bool:
        ts, nonce = self.headers.get("X-Timestamp", "0"), self.headers.get("X-Nonce", "")
        text = f"{ts}\n{self.command}\n{self.path}\n{hashlib.sha256(raw).hexdigest()}"
        good = hmac.new(SECRET.encode(), text.encode(), hashlib.sha256).hexdigest()
        ok = (self.headers.get("X-Api-Key") == KEY and abs(time.time() - int(ts)) <= 30 and nonce and nonce not in nonces
              and hmac.compare_digest(good, self.headers.get("X-Signature", "")))
        nonces.add(nonce)
        return bool(ok)

    def do_GET(self):
        self.handle_call(b"")

    def do_POST(self):
        self.handle_call(self.rfile.read(int(self.headers.get("Content-Length") or 0)))

    def handle_call(self, raw: bytes):
        url = urlsplit(self.path)
        path, query = url.path, {k: v[0] for k, v in parse_qs(url.query).items()}
        body = json.loads(raw) if raw else {}
        if path.startswith("/_fake/"):
            return self.control(path, body)
        if path == "/play":
            return self.reply(200, "<body style='margin:0;display:grid;place-items:center;height:100vh;background:#143;color:#fff;"
                                   "font:20px sans-serif'><div>Test game: " + query.get("g", "") + "</div></body>", "text/html")
        if not self.signed(raw):
            return self.fail(401, "AUTH_FAILED")
        calls.append(f"{self.command} {path}")
        if path == "/v1/ping":
            return self.reply(200, {"ok": True, "partner": "fake", "env": "sandbox"})
        if path == "/v1/casino/providers":
            return self.reply(200, {"data": [{"providerId": p, "name": n, "games": sum(g["providerId"] == p for g in GAMES),
                                              "categories": {}} for p, n in STUDIOS]})
        if path == "/v1/casino/games":
            limit, offset = min(int(query.get("limit", 100)), 500), int(query.get("offset", 0))
            return self.reply(200, {"data": GAMES[offset:offset + limit], "total": len(GAMES), "limit": limit, "offset": offset})
        if path == "/v1/casino/webhook/test":
            status = send_webhook({}, "casino.webhook.test")
            return self.reply(200, {"data": {"delivered": 200 <= status < 300, "httpStatus": status or None, "error": None}})
        if path == "/v1/casino/sessions":
            return self.open(body) if self.command == "POST" else self.reply(200, {"data": [
                s for s in reversed(sessions.values()) if s["playerId"] == query.get("playerId", s["playerId"])]})
        parts = path.split("/")
        s = sessions.get(parts[4]) if len(parts) > 4 else None
        if not s:
            return self.fail(404, "NOT_FOUND")
        if len(parts) == 5:
            return self.reply(200, {"data": s})
        if parts[5] == "close":
            return self.close(s)
        return self.launch_url(s, body)

    def launch(self, s: dict) -> dict:
        return {**s, "launchUrl": f"http://127.0.0.1:{PORT}/play?g={s['gameId']}&t={uuid.uuid4().hex}"}

    def open(self, body: dict):
        with lock:
            how = plan.pop("open", "")
            for s in sessions.values():
                if s["reference"] == body["reference"]:
                    if how == "timeout_again":
                        time.sleep(6)
                    return self.reply(200, {"data": self.launch(s) if s["status"] == "open" else s})
            if how == "lost":  # never reaches them, twice
                plan["open"] = "lost2"
                return self.reply(504, "gateway timeout", "text/plain")
            if how == "lost2":
                return self.reply(504, "gateway timeout", "text/plain")
            if float(body["amount"]) > 100000:
                return self.fail(400, "AMOUNT_TOO_HIGH")
            if how == "gone" or not any(g["gameId"] == body["gameId"] for g in GAMES):
                return self.fail(404, "GAME_NOT_FOUND")
            for s in sessions.values():
                if s["playerId"] == body["playerId"] and s["status"] in ("opening", "open", "closing"):
                    return self.fail(409, "PLAYER_HAS_OPEN_SESSION", s)
            s = {"sessionId": f"cs_{uuid.uuid4().hex[:24]}", "playerId": body["playerId"], "gameId": body["gameId"],
                 "reference": body["reference"], "currency": "INR", "amountIn": body["amount"], "amountOut": None,
                 "status": "open", "closeReason": None, "createdAt": now(), "openedAt": now(), "closedAt": None}
            sessions[s["sessionId"]] = s
            if how == "refused":
                finish(s, "failed", "launch_refused")
                return self.fail(502, "LAUNCH_REFUSED", s)
            if how == "failed_pending":
                s["status"] = "closing"
                return self.fail(502, "LAUNCH_FAILED", s)
        if how == "timeout":  # it opened, but the answer never arrives
            time.sleep(6)
        self.reply(201, {"data": self.launch(s)})

    def close(self, s: dict):
        how = plan.pop("close", "")
        with lock:
            if how == "lost":
                return self.reply(504, "gateway timeout", "text/plain")
            if how in ("closing", "review"):
                s["status"] = how
            elif s["status"] in ("open", "opening"):
                finish(s)
                if how == "webhook_first":
                    data = dict(s)
                    threads = [threading.Thread(target=send_webhook, args=(data,)) for _ in range(5)]
                    [t.start() for t in threads]
        self.reply(200, {"data": s})

    def launch_url(self, s: dict, body: dict):
        how = plan.pop("launch", "")
        with lock:
            if s["status"] != "open":
                return self.fail(409, "SESSION_NOT_OPEN")
            if how == "refused":
                finish(s, "closed", "launch_refused")
                return self.fail(502, "LAUNCH_REFUSED", s)
            s["gameId"] = body.get("gameId", s["gameId"])
        self.reply(200, {"data": self.launch(s)})

    def control(self, path: str, body: dict):
        if path == "/_fake/next":
            plan.update(body)
            return self.reply(200, plan)
        if path == "/_fake/state":
            return self.reply(200, {"sessions": list(sessions.values()), "calls": calls})
        s = next((x for x in sessions.values() if x["reference"] == body.get("reference")), None)
        if not s:
            return self.fail(404, "NOT_FOUND")
        if path == "/_fake/session":
            balances[s["sessionId"]] = body["balance"]
            return self.reply(200, s)
        if path == "/_fake/end":
            finish(s, body.get("status", "closed"), body.get("reason", "idle"))
        answers = [send_webhook({**s, **body.get("change", {})}, secret=body.get("secret", SECRET), ts=body.get("ts", 0))
                   for _ in range(body.get("webhook", 0))]
        self.reply(200, {"session": s, "webhooks": answers})


if __name__ == "__main__":
    print(f"Fake casino API on http://127.0.0.1:{PORT}, webhooks to {WEBHOOK_URL}")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
