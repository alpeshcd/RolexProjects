"""Check the transfer-wallet Casino API setup from this server.

Run it on every server that will call the API (its IP must be whitelisted by
the partner), with CASINO_API_URL, CASINO_API_KEY and CASINO_API_SECRET in
backend/.env:

    venv/bin/python casino_check.py              # signing, IP, studios, games
    venv/bin/python casino_check.py --webhook    # also ask for a test webhook

It opens no game and moves no money. Exit code 0 = all good.
"""
import argparse
import sys
import time
from collections import Counter

from app.core.config import settings
from app.services.casino.studio_client import CasinoApiError, get_client

HINTS = {
    "AUTH_FAILED": "check the key, the secret, that both are for this host, and that this server's clock is NTP-synced",
    "IP_NOT_ALLOWED": "send this server's public IP to the partner",
    "NOT_ENTITLED": "casino is not enabled on this key",
}
failures = 0


def step(name, fn):
    global failures
    t = time.monotonic()
    try:
        print(f"[  ok  ] {name}: {fn()} ({(time.monotonic() - t) * 1000:.0f} ms)")
        return
    except CasinoApiError as exc:
        hint = HINTS.get(exc.code)
        print(f"[ FAIL ] {name}: {exc}{'  -> ' + hint if hint else ''}")
    except Exception as exc:
        print(f"[ FAIL ] {name}: {type(exc).__name__}: {exc}")
    failures += 1


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--webhook", action="store_true", help="ask the API to send a test event to our webhook URL")
    args = ap.parse_args()
    client = get_client()
    print(f"Casino API at {client.base_url} with key {client.api_key[:8]}…\n")

    step("GET /v1/ping (signing + IP)", client.ping)
    step("GET /v1/casino/providers", lambda: ", ".join(f"{p['name']} {p.get('games', '')}".strip() for p in client.providers()))

    def games():
        found = client.games()
        no_image = sum(not g.get("image") for g in found)
        return f"{len(found)} games {dict(Counter(g.get('category') for g in found))}, {no_image} without a picture"
    step("GET /v1/casino/games", games)

    if args.webhook:
        def webhook():
            res = client.webhook_test()
            if not res.get("delivered"):
                raise RuntimeError(f"not delivered: HTTP {res.get('httpStatus')} {res.get('error') or ''}")
            return f"delivered, HTTP {res.get('httpStatus')}"
        step("POST /v1/casino/webhook/test", webhook)

    if settings.CASINO_PROVIDER.lower() != "transfer":
        print(f"\nNote: CASINO_PROVIDER is '{settings.CASINO_PROVIDER}'. The site uses this API only when it is 'transfer'.")
    print("\nAll checks passed." if not failures else f"\n{failures} check(s) failed.")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
