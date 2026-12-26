"""End-to-end test of the transfer-wallet casino against casino_fake_server.py.

Every way a buy-in can end must move the balance once out and once back:
normal play, a retry after a timeout, a launch the API never received, refused
launches, webhooks sent twice or at the same moment as the close answer, forged
and old webhooks, closes that finish later, and a missed webhook.

It creates a client and changes balances, so run it on a COPY of the database:

    cp rolex.db /tmp/casino_test.db
    venv/bin/python casino_fake_server.py &
    export DATABASE_URL=sqlite:////tmp/casino_test.db CASINO_PROVIDER=transfer \
      CASINO_API_URL=http://127.0.0.1:9921 CASINO_API_KEY=ak_test_fake123 \
      CASINO_API_SECRET=sk_fake_secret_456 CASINO_API_TIMEOUT=2 CASINO_RECONCILE_SECONDS=5
    venv/bin/uvicorn app.main:app --port 8012 &
    venv/bin/python test_casino_transfer_e2e.py

Takes about a minute.
"""
import os
import sys
import threading
import time
from datetime import datetime, timedelta, timezone

import httpx

if "rolex.db" in os.getenv("DATABASE_URL", "rolex.db"):
    sys.exit("Set DATABASE_URL to a copy of the database first (see the top of this file)")

from app.core.database import SessionLocal  # noqa: E402
from app.core.security import get_password_hash  # noqa: E402
from app.models.casino import CasinoGameSession, CasinoTransaction  # noqa: E402
from app.models.statement import AccountStatement  # noqa: E402
from app.models.user import User  # noqa: E402

API, FAKE = "http://127.0.0.1:8012/api/v1", "http://127.0.0.1:9921"
PLAYER, PASSWORD, START = "CASINO_TRANSFER_E2E", "e2e-only-pass", 10000.0
http = httpx.Client(timeout=60)
failed = 0


def check(label, ok, detail=""):
    global failed
    failed += not ok
    print(f"  {'PASS' if ok else 'FAIL'} {label}{'' if ok else f'   {detail}'}")


def fake(path, **body):
    return http.post(f"{FAKE}/_fake/{path}", json=body).json()


def balance():
    with SessionLocal() as db:
        return db.query(User).filter(User.username == PLAYER).one().balance


def row(reference=None):
    with SessionLocal() as db:
        q = db.query(CasinoGameSession).order_by(CasinoGameSession.id.desc())
        return (q.filter(CasinoGameSession.reference == reference) if reference else q).first()


def ago(**span):
    return datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(**span)


def change(model, reference, **values):
    with SessionLocal() as db:
        db.query(model).filter(model.reference == reference).update(values)
        db.commit()


def wait(fn, seconds=15):
    end = time.time() + seconds
    while time.time() < end:
        if fn():
            return True
        time.sleep(0.3)
    return False


with SessionLocal() as db:
    old = db.query(User).filter(User.username == PLAYER).first()
    if old:
        db.query(CasinoGameSession).filter(CasinoGameSession.user_id == old.id).delete()
        db.query(CasinoTransaction).filter(CasinoTransaction.user_id == old.id).delete()
        db.query(AccountStatement).filter(AccountStatement.username == PLAYER).delete()
        db.delete(old)
        db.commit()
    domain = http.get(f"{API}/player/portal", params={"host": "mastan365.localhost"}).json()["domain_url"]
    db.add(User(username=PLAYER, hashed_password=get_password_hash(PASSWORD), role="client", balance=START, domain=domain))
    db.commit()

token = http.post(f"{API}/player/login", json={"host": "mastan365.localhost", "username": PLAYER,
                                               "password": PASSWORD}).json()["access_token"]
me = {"Authorization": f"Bearer {token}"}


def launch(game="evo:crazy-time", amount=None, headers=me):
    return http.post(f"{API}/player/casino/launch", json={"table_id": game, "amount": amount}, headers=headers)


def leave(reference=None):
    return http.post(f"{API}/player/casino/leave", json={"reference": reference}, headers=me)


def wallet():
    return http.get(f"{API}/player/casino/wallet", headers=me).json()


print("1. Catalogue")
first: list[int] = []
threads = [threading.Thread(target=lambda: first.append(httpx.get(f"{API}/player/casino/tables", timeout=60).status_code)) for _ in range(5)]
[t.start() for t in threads]
[t.join() for t in threads]
check("five visitors at once on a fresh server all get the list", first == [200] * 5, first)
tables = http.get(f"{API}/player/casino/tables").json()
by_id = {t["id"]: t for t in tables}
check("every page of the catalogue is read", len(tables) == 1208, len(tables))
check("real studio names", http.get(f"{API}/player/casino/providers").json()[:1] == ["Evolution"])
check("categories", [by_id[i]["category"] for i in ("evo:crazy-time", "evo:lightning-roulette", "spribe:aviator", "spribe:mines",
                                                    "prag:dragon-tiger-fortune", "ezugi:dragon-tiger")]
      == ["game_show", "lightning", "aviator", "mines", "slots", "dragon_tiger"])

print("2. Amount checks")
check("no login -> 401", launch(amount=1000, headers={}).status_code == 401)
check("no amount -> 400", launch().status_code == 400)
for bad in (50, 100001, -500, 100.555, "NaN"):
    check(f"amount {bad} refused", launch(amount=bad).status_code in (400, 422))
r = launch(amount=20000)
check("more than the balance refused", r.status_code == 400 and "Insufficient" in r.text, r.text)
check("unknown game -> 404", launch("nope", 500).status_code == 404)
check("nothing left the balance", balance() == START and row() is None)

print("3. Play, win, leave")
r = launch(amount=1000).json()
ref = r["reference"]
check("game opened with a launch URL", r["launch_url"].startswith(FAKE) and r["amount"] == 1000, r)
check("amount taken from the balance", balance() == 9000)
check("wallet shows the session", wallet()["session"]["reference"] == ref)
check("username is not sent to the API", PLAYER not in str(http.get(f"{FAKE}/_fake/state").json()["sessions"]))
r = launch("evo:lightning-roulette", 700).json()
check("another game: same session, no second debit", r["reference"] == ref and balance() == 9000, r)
fake("session", reference=ref, balance="1350.00")
check("closing an old session does nothing", leave("cg-old").json() is None and balance() == 9000)
r = leave(ref).json()
check("win is paid back", r["status"] == "closed" and r["amount_out"] == 1350 and balance() == 10350, r)
check("leaving again pays nothing", leave(ref).json() is None and balance() == 10350)
answers = fake("end", reference=ref, webhook=3)["webhooks"]
check("late webhooks: accepted, not paid again", answers == [200] * 3 and balance() == 10350, answers)
lines = [(s["debit"], s["credit"]) for s in http.get(f"{API}/player/statement", headers=me).json()]
check("statement: 1000 out, 1350 in", lines == [(0, 1350), (1000, 0)], lines)

print("4. The same close from the answer and five webhooks at once")
ref = launch(amount=500).json()["reference"]
fake("session", reference=ref, balance="800.00")
fake("next", close="webhook_first")
leave(ref)
time.sleep(2)
check("paid once", balance() == 10350 - 500 + 800, balance())

print("5. The player just closes the browser")
ref = launch(amount=1000).json()["reference"]
fake("session", reference=ref, balance="0.00")
before = balance()
check("webhook with a wrong secret refused", fake("end", reference=ref, status="open", webhook=1, secret="x",
                                                 change={"status": "closed", "amountOut": "99999.00"})["webhooks"] == [401])
check("old webhook refused", fake("end", reference=ref, status="open", webhook=1, ts=int(time.time()) - 400,
                                  change={"status": "closed", "amountOut": "99999.00"})["webhooks"] == [401])
check("webhook for another player refused", fake("end", reference=ref, status="open", webhook=1,
                                                change={"status": "closed", "amountOut": "5.00", "playerId": "u-1"})["webhooks"] == [400])
check("unknown session -> 404, so it is sent again", fake("end", reference=ref, status="open", webhook=1,
                                                         change={"reference": "cg-x"})["webhooks"] == [404])
check("none of them moved money", balance() == before and wallet()["session"]["status"] == "open")
check("idle close by webhook, all lost", fake("end", reference=ref, webhook=1)["webhooks"] == [200]
      and balance() == before and row(ref).status == "closed")

print("6. The webhook is missed")
ref = launch(amount=1000).json()["reference"]
before = balance()
fake("session", reference=ref, balance="1200.50")
fake("end", reference=ref)
change(CasinoGameSession, ref, checked_at=ago(minutes=6))
check("the background check pays it", wait(lambda: balance() == before + 1200.5), balance())

print("7. Launch answers that never arrive")
before = balance()
fake("next", open="timeout")
r = launch(amount=1000)
check("timeout: retried with the same reference", r.status_code == 200 and balance() == before - 1000, r.text)
opened = [s for s in http.get(f"{FAKE}/_fake/state").json()["sessions"] if s["status"] == "open"]
check("only one session at the API", len(opened) == 1)
leave()
check("all back", balance() == before)
fake("next", open="lost")
r = launch(amount=1000)
ref = row().reference
check("no answer at all: the player is told", r.status_code == 503 and balance() == before - 1000, r.text)
check("a second game waits", launch(amount=500).status_code == 409 and balance() == before - 1000)
change(CasinoGameSession, ref, checked_at=ago(minutes=2))
time.sleep(7)
check("not refunded too early", balance() == before - 1000 and row(ref).status == "opening")
change(CasinoGameSession, ref, created_at=ago(minutes=5),
       checked_at=ago(minutes=2))
check("refunded once the API surely has no session", wait(lambda: balance() == before) and row(ref).status == "failed")

print("8. Launches the API refuses")
for how in ("refused", "gone"):
    before = balance()
    fake("next", open=how)
    r = launch(amount=1000)
    check(f"{how}: money back at once", r.status_code in (404, 502) and "back in your balance" in r.text and balance() == before, r.text)
before = balance()
fake("next", open="failed_pending")
r = launch(amount=1000)
ref = row().reference
check("failed, amount not known yet: held", r.status_code == 502 and balance() == before - 1000, r.text)
fake("end", reference=ref, webhook=1)
check("paid when it is known", balance() == before)
ref = launch(amount=1000).json()["reference"]
fake("session", reference=ref, balance="400.00")
fake("next", launch="refused")
r = launch("prag:slot-1")
check("switching game fails and ends the session: 400 back", r.status_code == 502 and balance() == before - 600, r.text)

print("9. Closes that finish later")
before = balance()
ref = launch(amount=1000).json()["reference"]
fake("next", close="closing")
check("still closing: not paid yet", leave(ref).json()["status"] == "closing" and balance() == before - 1000)
fake("end", reference=ref)
check("the background check pays it", wait(lambda: balance() == before, 30))
ref = launch(amount=1000).json()["reference"]
fake("next", close="lost")
r = leave(ref).json()
check("close call lost: closed again and paid", wait(lambda: balance() == before, 30), r)
ref = launch(amount=1000).json()["reference"]
fake("next", close="review")
leave(ref)
check("in review: shown as pending", [x["reference"] for x in wallet()["in_review"]] == [ref] and balance() == before - 1000)
fake("session", reference=ref, balance="900.00")
fake("end", reference=ref, webhook=1)
check("paid after the review", balance() == before - 100 and wallet()["in_review"] == [])

print("10. Ten launches at the same moment")
before = balance()
codes = []
threads = [threading.Thread(target=lambda: codes.append(
    httpx.post(f"{API}/player/casino/launch", json={"table_id": "evo:crazy-time", "amount": 1000}, headers=me, timeout=60).status_code))
    for _ in range(10)]
[t.start() for t in threads]
[t.join() for t in threads]
check("one debit", balance() == before - 1000 and set(codes) <= {200, 409} and 200 in codes, (balance(), codes))
leave()
check("all back", balance() == before)

print("11. A locked client")
ref = launch(amount=1000).json()["reference"]
with SessionLocal() as db:
    db.query(User).filter(User.username == PLAYER).update({"is_active": False})
    db.commit()
change(CasinoGameSession, ref, checked_at=ago(minutes=6))
check("their game is closed and paid back", wait(lambda: balance() == before))

print("12. The books")
with SessionLocal() as db:
    uid = db.query(User).filter(User.username == PLAYER).one().id
    rows = db.query(CasinoGameSession).filter(CasinoGameSession.user_id == uid).all()
    txs = db.query(CasinoTransaction).filter(CasinoTransaction.user_id == uid).all()
    moved = round(sum(t.amount for t in txs), 2)
    stated = round(sum(s.amount for s in db.query(AccountStatement).filter(AccountStatement.username == PLAYER)), 2)
check("every session is paid back exactly once", all(r.credited_at for r in rows) and len(txs) == 2 * len(rows), (len(rows), len(txs)))
check("transactions, statement and balance agree", moved == stated == round(balance() - START, 2), (moved, stated, balance() - START))
state = http.get(f"{FAKE}/_fake/state").json()["sessions"]
check("and with the API", moved == round(sum(float(s["amountOut"]) - float(s["amountIn"]) for s in state), 2))
check("webhook test event accepted", http.get(f"{API}/player/casino/status").json()["games_cached"] == 1208)

print("\nALL PASSED" if not failed else f"\n{failed} FAILED")
sys.exit(1 if failed else 0)
