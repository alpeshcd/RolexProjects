""""Login with Demo ID" on the player site, on a throwaway database.

    venv/bin/python test_demo_login.py
"""
import os
import tempfile

os.environ["DATABASE_URL"] = "sqlite:///" + os.path.join(tempfile.mkdtemp(), "demo.db")
os.environ["EXCHANGE_PROVIDER"] = "mock"
os.environ["CASINO_PROVIDER"] = "mock"
os.environ["PLAYER_BET_DELAY_SECONDS"] = "0"

from fastapi.testclient import TestClient  # noqa: E402

from app.api.v1.endpoints import casino  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.database import SessionLocal  # noqa: E402
from app.main import app  # noqa: E402
from app.models.user import User  # noqa: E402
from app.services.casino.catalog import StudioCatalog  # noqa: E402

P = "/api/v1/player"
HOST = {"host": "mastan365.localhost"}


def check(what, ok, extra=""):
    print(("ok   " if ok else "FAIL ") + what, extra if not ok else "")
    assert ok, what


def main():
    http = TestClient(app)

    r = http.post(f"{P}/demo-login", json=HOST)
    check("demo login signs in", r.status_code == 200, r.text)
    body = r.json()
    account = body["account"]
    check("with demo points", account["balance"] == settings.PLAYER_DEMO_POINTS and account["is_demo"], account)
    auth = {"Authorization": f"Bearer {body['access_token']}"}
    check("the token works", http.get(f"{P}/me", headers=auth).json()["account"]["username"] == account["username"])

    again = http.post(f"{P}/demo-login", json=HOST).json()["account"]
    check("the same demo client every time", again["id"] == account["id"])
    other = http.post(f"{P}/demo-login", json={"host": "mastan99.localhost"}).json()["account"]
    check("one per portal", other["id"] != account["id"])
    check("unknown site is refused", http.post(f"{P}/demo-login", json={"host": "nobody.example"}).status_code == 404)

    # A bet, end to end
    details = (http.get(f"{P}/events/{e['event_id']}").json() for e in http.get(f"{P}/events", params={"sport_id": 4}).json())
    event = next(d for d in details if (d["markets"].get("match_odds") or {}).get("status") == "OPEN")
    market = event["markets"]["match_odds"]
    runner = next(r for r in market["runners"] if r["back"])
    r = http.post(f"{P}/bets", headers=auth, json={
        "event_id": event["event_id"], "market_type": "match_odds", "market_id": str(market["id"]),
        "selection": runner["name"], "side": "back", "odds": 1.01, "stake": int(market.get("min") or 100),
    })
    check("a demo bet is accepted", r.status_code == 201, r.text)
    check("and is held as exposure", r.json()["account"]["exposure"] > 0)

    # The panel
    r = http.post("/api/v1/exchange/login", json={**HOST, "username": "MASTAN365M", "password": settings.EXCHANGE_DEMO_PASSWORD})
    check("panel login", r.status_code == 200, r.text)
    panel = {"Authorization": f"Bearer {r.json()['access_token']}"}
    r = http.get("/api/v1/exchange/downline", headers=panel)
    check("not in the panel's downline", r.status_code == 200 and account["username"] not in r.text, r.text[:200])
    r = http.get("/api/v1/exchange/results/pending", headers=panel)
    check("nor in its book", r.status_code == 200 and r.json() == [], r.text[:200])

    r = http.post(f"{P}/change-password", headers=auth, json={"old_password": "x", "new_password": "hijack123"})
    check("its password can't be changed", r.status_code == 403, r.text)
    r = http.post(f"{P}/login", json={**HOST, "username": account["username"], "password": "demo"})
    check("nor guessed on the normal form", r.status_code == 401)

    # Points never reach a real casino provider
    real, casino.get_catalog = casino.get_catalog, lambda: StudioCatalog()
    try:
        r = http.post(f"{P}/casino/launch", headers=auth, json={"table_id": "x", "amount": 100})
    finally:
        casino.get_catalog = real
    check("live casino refuses the demo client", r.status_code == 403, r.text)
    r = http.post(f"{P}/casino/launch", headers=auth, json={"table_id": "aura-tp-1"})
    check("demo tables open", r.status_code == 200, r.text)

    with SessionLocal() as db:
        db.query(User).filter(User.id == account["id"]).update({"balance": 5.0})
        db.commit()
    r = http.post(f"{P}/demo-login", json=HOST)
    check("points are topped up at the next login", r.json()["account"]["balance"] == settings.PLAYER_DEMO_POINTS)

    settings.PLAYER_DEMO_LOGIN = False
    check("can be switched off", http.post(f"{P}/demo-login", json=HOST).status_code == 403)
    print("\nAll demo login checks passed")


if __name__ == "__main__":
    main()
