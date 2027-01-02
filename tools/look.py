#!/usr/bin/env python3
"""Walk through the built site in a real browser, with saved shop listings, and take pictures.

It needs Playwright, which the project itself doesn't: pip install playwright, then: playwright install chromium
usage: python3 tools/look.py OUTPUT_FOLDER
"""
import functools, http.server, json, re, sys, threading
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GUIDES = ("about", "questions", "eating-well", "not-all-supplements-are-equal")
LISTINGS = json.loads((ROOT / "evals/shop_listings.json").read_text(encoding="utf-8"))["items"]
bad = []


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def shop(route):
    """Answer as the shop would, from the saved listings. Nothing goes out to the internet."""
    url = route.request.url
    if "graphql" not in url:
        return route.abort()
    host, keys = re.match(r"https://([^/]+)", url)[1], re.findall(r"(\w+):search\(", route.request.post_data_json["query"])
    data = {k: {"nodes": [i["node"] for i in LISTINGS if i["shop"] == host and i["key"] == k]} for k in keys}
    route.fulfill(status=200, headers={"access-control-allow-origin": "*", "content-type": "application/json"}, body=json.dumps({"data": data}))


def need(ok, what):
    print("ok  " if ok else "BAD ", what)
    if not ok:
        bad.append(what)


def walk(browser, home, out, width, height):
    page = browser.new_page(viewport={"width": width, "height": height})
    page.on("pageerror", lambda e: bad.append(f"{width}: script error: {e}"))
    page.route(lambda u: not u.startswith(home), shop)

    def picture(name):
        page.wait_for_timeout(300)
        page.screenshot(path=str(out / f"{name}-{width}.png"), full_page=name != "recipe")
        need(not page.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{width} {name}: fits the screen")

    page.goto(home + "index.html"), picture("home")
    page.fill("#q", "salmon"), page.keyboard.press("Enter")
    need("dinner" in page.inner_text("#found"), f"{width} search finds dinners")
    page.fill("#rq", ""), picture("recipes")
    page.click("#menu .card h3 button"), picture("recipe"), page.keyboard.press("Escape")
    page.goto(home + "guides/about.html")  # so the next address loads fresh
    for country in ("CA", "US", "GB"):
        page.goto(home + "index.html#shop"), page.reload()
        page.select_option("#country", country)
        page.click("#go"), page.wait_for_timeout(300)
        need(not page.is_visible("#result"), f"{width} {country}: nothing is filled before the notice is ticked")
        page.check("#agree"), page.wait_for_selector("#result:not([hidden])", timeout=20000), page.wait_for_timeout(600)
        need(page.locator('#result a[href*="/cart/"]').count() > 0, f"{width} {country}: has a cart to open")
        picture(f"cart-{country}")
    before = page.inner_text("#sum")
    page.goto(home + "index.html#recipes"), page.click("#picknone")
    page.wait_for_timeout(300)
    need(page.inner_text("#sum") != before, f"{width} changing dinners changes the cart")
    page.goto(home + "index.html#supplements"), picture("supplements")
    for g in GUIDES:
        page.goto(home + f"guides/{g}.html"), picture(g)
    page.close()


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.exit("This check needs Playwright. " + __doc__)
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT / "docs")))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as play:
        browser = play.chromium.launch()
        for size in ((390, 844), (1280, 900)):
            walk(browser, f"http://127.0.0.1:{server.server_port}/", out, *size)
        browser.close()
    print(f"\nPictures are in {out}. Look at them: this can't tell you if a page is ugly.")
    if bad:
        sys.exit("Problems:\n" + "\n".join(bad))


if __name__ == "__main__":
    main()
