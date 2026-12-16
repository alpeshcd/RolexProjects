"""End-to-end test of the Sportsbook integration against sportsbook_fake_server.py.

Covers the go-live checklist: catalogue and shapes, bets, ballRunning, stream
silence + REST failure -> SUSPENDED, DECLARED / ROLLBACK / re-DECLARE / VOID
settlement (stream and reconciliation), reconnect with a new token.

It creates a client and moves chips, so run it on a COPY of the database:

    cp rolex.db /tmp/rolex_test.db
    venv/bin/python sportsbook_fake_server.py &
    EXCHANGE_PROVIDER=sportsbook DATABASE_URL=sqlite:////tmp/rolex_test.db \
      SPORTSBOOK_API_URL=http://127.0.0.1:9911 SPORTSBOOK_STREAM_URL=ws://127.0.0.1:9911 \
      SPORTSBOOK_API_KEY=ak_test_fake123 SPORTSBOOK_API_SECRET=sk_fake_secret_456 \
      SPORTSBOOK_RECONCILE_MINUTES=1 PLAYER_BET_DELAY_SECONDS=1 \
      venv/bin/uvicorn app.main:app --port 8011 &
    venv/bin/python test_sportsbook_e2e.py

Needs MASTER365TEST (password master123) on mastan365.localhost with at least
10,000 chips. Takes about 2 minutes (it waits out the 30 s stale window and
one reconciliation).
"""
import time

import httpx

API = "http://127.0.0.1:8011/api/v1"
FAKE = "http://127.0.0.1:9911"
s = httpx.Client(timeout=30)
EID = 36418986
MO, BM = "1.266685505", "4.236343061147-BM"


def check(cond, msg):
    print(("  PASS " if cond else "  FAIL ") + msg)
    if not cond:
        raise SystemExit(1)


def fake(path, **body):
    return s.post(FAKE + path, json=body).json()


def detail(headers=None):
    r = s.get(f"{API}/player/events/{EID}", headers=headers)
    r.raise_for_status()
    return r.json()


def wait_for(fn, timeout, what):
    end = time.time() + timeout
    while time.time() < end:
        v = fn()
        if v:
            return v
        time.sleep(1)
    check(False, f"timed out waiting for {what}")


print("1. Catalogue and shapes")
time.sleep(3)
sports = s.get(f"{API}/player/sports").json()
check({x["name"] for x in sports} == {"Cricket", "Football"}, f"sports {sports}")
cricket = next(x for x in sports if x["id"] == 4)
check(cricket["event_count"] == 1 and cricket["inplay_count"] == 1, "non-numeric event id skipped; counts right")
events = s.get(f"{API}/player/events").json()
check([e["event_id"] for e in events] == [EID, 36500001], "in-play first, ids are ints")
ev = events[0]
check(ev["odds"][0]["back"]["price"] == 1.8 and ev["odds"][1] is None and ev["odds"][2]["lay"]["price"] == 2.12,
      f"cricket list odds [home, None, away]: {ev['odds']}")
fb = events[1]
check(fb["odds"][1] is not None and fb["odds"][1]["back"]["price"] == 3.4, f"football draw in the middle slot: {fb['odds']}")
check(ev["badges"]["fancy"] and ev["badges"]["bookmaker"] and ev["source"] == "sportsbook", "badges + source")

d = detail()
mo, bm, fancy = d["markets"]["match_odds"], d["markets"]["bookmaker"], d["markets"]["fancy"]
check(d["home"] == "Sharjah Warriors" and d["away"] == "MI Emirates", "home/away split")
check(mo["id"] == MO and mo["status"] == "OPEN", f"match odds OPEN ({mo['status']})")
check([l["price"] for l in mo["runners"][0]["back"]] == [1.8, 1.78, 1.76], "back ladder best first")
check([l["price"] for l in mo["runners"][0]["lay"]] == [1.82, 1.84, 1.86], "lay ladder best first")
check(bm["id"] == BM and bm["runners"][0]["back"] == 80 and bm["runners"][0]["lay"] == 85, f"bookmaker rates {bm['runners'][0]}")
check(len(fancy) == 1 and fancy[0]["yes"] == {"value": 52, "rate": 100} and fancy[0]["no"] == {"value": 51, "rate": 100},
      f"fancy session yes/no {fancy}")
check(d["betting_open"] is True, "betting open on live (non-demo) data")

print("2. Feed status (admin)")
r = s.post(f"{API}/exchange/login", json={"host": "mastan365.localhost", "username": "MASTER365TEST", "password": "master123"})
master = {"Authorization": f"Bearer {r.json()['access_token']}"}
st = s.get(f"{API}/exchange/feed/status", headers=master)
check(st.status_code == 403, "feed status refused for a non-admin account")

print("3. Client + bet")
ts = int(time.time()) % 100000
r = s.post(f"{API}/exchange/downline", headers=master, json={
    "username": f"SBT{ts}", "full_name": "Sportsbook Test", "password": "ClientPass@123", "role": "client",
    "mobile": "9898989898", "credit_reference": 0.0, "partnership": 0.0})
check(r.status_code == 201, f"client created {r.status_code} {r.text[:120]}")
cid = r.json()["id"]
r = s.post(f"{API}/exchange/downline/client/{cid}/chips", headers=master,
           json={"amount": 10000.0, "action": "deposit", "remark": "sportsbook test"})
check(r.status_code == 200, "chips transferred")
r = s.post(f"{API}/player/login", json={"host": "mastan365.localhost", "username": f"SBT{ts}", "password": "ClientPass@123"})
player = {"Authorization": f"Bearer {r.json()['access_token']}"}

bet = {"event_id": EID, "market_type": "match_odds", "market_id": MO, "selection": "Sharjah Warriors",
       "side": "back", "odds": 1.8, "stake": 1000}
r = s.post(f"{API}/player/bets", headers=player, json=bet)
check(r.status_code == 201, f"back bet accepted {r.status_code} {r.text[:150]}")
check(r.json()["account"]["exposure"] == 1000, f"exposure 1000: {r.json()['account']}")
r = s.post(f"{API}/player/bets", headers=player, json={**bet, "odds": 1.95})
check(r.status_code == 400 and "Odds changed" in r.text, f"better-than-market back rejected: {r.text[:80]}")
r = s.post(f"{API}/player/bets", headers=player, json={"event_id": EID, "market_type": "bookmaker", "market_id": BM,
                                                       "selection": "MI Emirates", "side": "back", "odds": 2.15, "stake": 500})
check(r.status_code == 201, f"bookmaker bet at rate 115 accepted {r.status_code} {r.text[:150]}")

print("4. Ball running blocks bets")
fake("/admin/set", ball_running=True)
wait_for(lambda: detail()["markets"]["match_odds"]["status"] == "BALL_RUNNING", 5, "BALL_RUNNING via stream")
r = s.post(f"{API}/player/bets", headers=player, json=bet)
check(r.status_code == 400 and "ball running" in r.text.lower(), f"bet refused while ball running: {r.text[:80]}")
fake("/admin/set", ball_running=False)
wait_for(lambda: detail()["markets"]["match_odds"]["status"] == "OPEN", 5, "OPEN again")
check(True, "market reopens")

print("5. Result DECLARED via stream -> auto settle")
bal0 = s.get(f"{API}/player/me", headers=player).json()["account"]["balance"]
fake("/admin/result", marketId=MO, eventId=str(EID), status="DECLARED", winnerId="101")
def settled():
    bets = s.get(f"{API}/player/bets", headers=player).json()
    return [b for b in bets if b["market_id"] == MO and b["status"] != "open"]
bets = wait_for(settled, 10, "settlement")
check(bets[0]["status"] == "won" and bets[0]["pl"] == 800, f"back bet on winner won 800: {bets[0]['status']} {bets[0]['pl']}")
acc = s.get(f"{API}/player/me", headers=player).json()["account"]
check(round(acc["balance"] - bal0, 2) == 800, f"balance +800 ({bal0} -> {acc['balance']})")
check(acc["exposure"] == 500, f"only the bookmaker bet still exposed: {acc['exposure']}")

print("6. ROLLBACK -> reopened, balance restored; re-DECLARED other winner")
fake("/admin/result", marketId=MO, eventId=str(EID), status="ROLLBACK", winnerId=None)
wait_for(lambda: not settled(), 10, "rollback")
acc = s.get(f"{API}/player/me", headers=player).json()["account"]
check(round(acc["balance"], 2) == round(bal0, 2) and acc["exposure"] == 1500, f"balance back to {bal0}, exposure 1500: {acc}")
fake("/admin/result", marketId=MO, eventId=str(EID), status="DECLARED", winnerId="102")
bets = wait_for(settled, 10, "re-declare")
check(bets[0]["status"] == "lost" and bets[0]["pl"] == -1000, f"now lost -1000: {bets[0]['status']} {bets[0]['pl']}")
acc = s.get(f"{API}/player/me", headers=player).json()["account"]
check(round(bal0 - acc["balance"], 2) == 1000, f"balance -1000 ({acc['balance']})")
stmt = s.get(f"{API}/player/statement", headers=player).json()
check(any("rolled back" in (x["description"] or "") for x in stmt), "rollback shows in the statement")

print("7. VOID via reconciliation only (no stream message)")
fake("/admin/result", marketId=BM, eventId=str(EID), status="VOID", winnerId=None, _stream=False)
bal1 = acc["balance"]
def bm_void():
    return [b for b in s.get(f"{API}/player/bets", headers=player).json() if b["market_id"] == BM and b["status"] == "void"]
wait_for(bm_void, 100, "reconcile VOID (runs every minute)")
acc = s.get(f"{API}/player/me", headers=player).json()["account"]
check(acc["balance"] == bal1 and acc["exposure"] == 0, f"VOID: balance unchanged, exposure released: {acc}")

print("8. Stream drop (1001) -> reconnect with new token")
tokens0 = s.get(FAKE + "/admin/stats").json()["tokens_issued"]
fake("/admin/drop")
wait_for(lambda: s.get(FAKE + "/admin/stats").json()["tokens_issued"] > tokens0 and
         s.get(FAKE + "/admin/stats").json()["conns"] == 1, 15, "reconnect")
check(True, "reconnected with a fresh token")
time.sleep(2)
check(detail()["markets"]["match_odds"]["status"] == "OPEN", "books restored by snapshots")

print("9. Stream silent -> REST fallback; REST down too -> SUSPENDED")
fake("/admin/set", silence=True)
time.sleep(33)
d = detail()
check(d["markets"]["match_odds"]["status"] == "OPEN" and d["markets"]["match_odds"]["runners"][0]["back"],
      "stream stale: prices still served from REST")
fake("/admin/set", rest_down=True)
time.sleep(1.5)
d = detail()
check(d["markets"]["match_odds"]["status"] == "SUSPENDED" and d["markets"]["bookmaker"]["status"] == "SUSPENDED",
      f"stream stale + REST down: all SUSPENDED ({d['markets']['match_odds']['status']})")
r = s.post(f"{API}/player/bets", headers=player, json=bet)
check(r.status_code == 400, f"bet refused: {r.text[:80]}")
fake("/admin/set", rest_down=False, silence=False)

stats = s.get(FAKE + "/admin/stats").json()
check(stats["auth_fail"] == 0, f"no signature failures over the whole run ({stats})")
print("\nALL PASSED")
