"""Bookmaker rates on the Betfair feed: no rate without a price on the exchange,
and no lay rate cheaper than the exchange's own.

Runs offline, with Betfair's answers written out below:

    venv/bin/python test_betfair_bookmaker.py
"""
import sys
from types import SimpleNamespace

from app.core.config import settings

settings.BETFAIR_USERNAME = settings.BETFAIR_PASSWORD = settings.BETFAIR_APP_KEY = "test"

from app.services.exchange import betfair_feed  # noqa: E402
from app.services.exchange.betting import BetRejected, _check  # noqa: E402

EVENT, MARKET = 36000001, "1.250000001"
# runner: (best back, best lay, status)
PRICES = {"India": (1.5, 1.52, "ACTIVE"), "Australia": (None, None, "ACTIVE"), "No Lay": (3.0, None, "ACTIVE"),
          "No Back": (None, 4.0, "ACTIVE"), "Tight": (1.5, 1.51, "ACTIVE"), "Gap": (2.5, 2.6, "ACTIVE"),
          "Empty Market": (1.01, 1000.0, "ACTIVE"), "Out": (2.0, 2.2, "REMOVED")}
failed = 0


def check(label, ok, detail=""):
    global failed
    failed += not ok
    print(f"  {'PASS' if ok else 'FAIL'} {label}{'' if ok else f'   {detail}'}")


def answer(self, method, params):
    event = {"id": str(EVENT), "name": "India v Australia", "openDate": "2026-12-26T10:00:00.000Z"}
    if method == "listEvents":
        return [{"event": event}]
    if method == "listMarketCatalogue":
        return [{"marketId": MARKET, "marketName": "Match Odds", "event": event, "eventType": {"id": "4", "name": "Cricket"},
                 "description": {"marketType": "MATCH_ODDS"},
                 "runners": [{"selectionId": i, "runnerName": n, "sortPriority": i} for i, n in enumerate(PRICES)]}]
    offers = lambda price: [{"price": price, "size": 100}] if price else []  # noqa: E731
    return [{"marketId": MARKET, "status": "OPEN", "inplay": False, "runners": [
        {"selectionId": i, "status": status, "ex": {"availableToBack": offers(back), "availableToLay": offers(lay)}}
        for i, (back, lay, status) in enumerate(PRICES.values())]}]


betfair_feed.BetfairFeed._call = answer
detail = betfair_feed.BetfairFeed().event(EVENT)
rates = {r["name"]: (r["back"], r["lay"]) for r in detail["markets"]["bookmaker"]["runners"]}

check("the Betfair answer is used, not the demo feed", detail["source"] == "betfair", detail["source"])
check("a normal runner keeps its rates", rates["India"] == (50, 52), rates)
check("no price at all: both sides closed", rates["Australia"] == (0, 0), rates)
check("no lay price: only back is open", rates["No Lay"] == (200, 0), rates)
check("no back price: both sides closed", rates["No Back"] == (0, 0), rates)
check("exchange lay closer than 2: lay stays 2 over back", rates["Tight"] == (50, 52), rates)
check("exchange lay further than 2: lay follows it", rates["Gap"] == (150, 160), rates)
check("back 1.01, lay 1000: lay is not opened at 1.03", rates["Empty Market"] == (1, 99900), rates)
check("a withdrawn runner is not listed", "Out" not in rates, rates)


def bet(selection, side, odds):
    try:
        _check(detail, SimpleNamespace(market_type="bookmaker", market_id=f"{EVENT}-bm", selection=selection,
                                       side=side, odds=odds, stake=1000))
        return "accepted"
    except BetRejected as exc:
        return str(exc)


check("a bet on a real rate is accepted", bet("India", "back", 1.5) == bet("India", "lay", 1.52) == "accepted")
for name, side, odds in (("Australia", "back", 2.0), ("Australia", "lay", 2.02), ("No Back", "back", 2.0),
                         ("No Back", "lay", 2.02), ("No Lay", "lay", 3.02)):
    got = bet(name, side, odds)
    check(f"{side} on '{name}' is refused", got == "No price available right now", got)
check("a lay at the old cheap rate is refused", bet("Empty Market", "lay", 1.03).startswith("Odds changed")
      and bet("Gap", "lay", 2.52).startswith("Odds changed"), (bet("Empty Market", "lay", 1.03), bet("Gap", "lay", 2.52)))
check("a lay at the exchange's rate is accepted", bet("Gap", "lay", 2.6) == "accepted", bet("Gap", "lay", 2.6))

print("\nALL PASSED" if not failed else f"\n{failed} FAILED")
sys.exit(1 if failed else 0)
