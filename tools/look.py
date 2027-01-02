#!/usr/bin/env python3
"""Walk through the built site in a real browser, with saved shop listings, and take pictures.

It needs Playwright, which the project itself doesn't: pip install playwright, then: playwright install chromium
usage: python3 tools/look.py OUTPUT_FOLDER
"""
import functools, http.server, json, re, sys, threading
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
READING = ("guides/about", "guides/questions", "guides/eating-well", "guides/not-all-supplements-are-equal", "guides/how-we-choose", "guides/makers", "guides/clinic", "guides/tested", "guides/kids-vitamins", "guides/credits", "journal/index", "journal/sleep", "journal/mud-farms-and-friendly-germs")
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
    page.goto(home + "index.html#aisle/food/beans-and-lentils"), page.wait_for_selector(".put"), picture("aisle")
    page.locator(".put").first.click()
    need(page.inner_text("#count") == "1", f"{width} adding from an aisle fills the basket")
    page.goto(home + "journal/sleep.html"), page.goto(home + "index.html#basket"), picture("basket")
    need(page.inner_text("#count") == "1", f"{width} the basket is still there after reading an article")
    page.locator("#bagshops .big").first.click()
    need(page.inner_text("#bagstop") != "", f"{width} no cart opens before the notice is ticked")
    page.goto(home + "index.html#check"), page.reload(), picture("check")
    page.click("#checkwhole")
    for _ in range(12):
        for question in page.locator("#askqs fieldset").all():
            question.locator("label").nth(2).click()
        page.click("#asknext")
    page.wait_for_timeout(500), picture("results")
    need("988" in page.inner_text("#endwarn"), f"{width} low mood shows where to get help")
    page.click("#planfill")
    need(page.is_visible("#frombox"), f"{width} the health check fills the week")
    page.goto(home + "guides/about.html"), page.goto(home + "index.html#recipes"), page.reload()
    page.fill("#rq", "salmon")
    need("dinner" in page.inner_text("#found"), f"{width} search finds dinners")
    page.fill("#rq", ""), picture("recipes")
    page.click("#menu .card h3 button"), picture("recipe"), page.keyboard.press("Escape"), page.wait_for_timeout(400)
    page.goto(home + "guides/about.html")  # so the next address loads fresh
    page.evaluate("sessionStorage.clear()")  # start afresh, without the health check's dinners
    for country in ("CA", "US", "GB"):
        page.goto(home + "index.html#shop"), page.reload()
        page.select_option("#country", country)
        page.click("#go"), page.wait_for_timeout(300)
        need(not page.is_visible("#result"), f"{width} {country}: nothing is filled before the notice is ticked")
        page.check("#agree"), page.wait_for_selector("#result:not([hidden])", timeout=20000), page.wait_for_timeout(600)
        need(page.inner_text("#count") != "", f"{width} {country}: the filled shop is in the basket")
        picture(f"cart-{country}")
    before = page.inner_text("#sum")
    page.goto(home + "index.html#recipes"), page.click("#picknone")
    page.wait_for_timeout(300)
    need(page.inner_text("#sum") != before, f"{width} changing dinners changes the cart")
    page.goto(home + "index.html#supplements"), picture("supplements")
    page.evaluate("sessionStorage.clear()"), page.goto(home + "guides/about.html")
    page.goto(home + "index.html#practitioners"), page.select_option("#place", "US"), picture("practitioners")
    need(page.locator("#clinics li.clin").count() > 0, f"{width} practitioners are listed")
    page.goto(home + "index.html#research"), picture("research")
    page.fill("#paperq", "sleep")
    need("papers" in page.inner_text("#papersay"), f"{width} the research library can be searched")
    page.goto(home + "index.html#kids"), picture("kids")
    page.click("#dosurprise"), need("How about this" in page.inner_text("#dosay"), f"{width} surprise us picks something to do")
    page.goto(home + "index.html#research/case-stories"), picture("cases")
    page.goto(home + "index.html#aisle/supplements/for-children"), picture("children")
    need(page.locator("#goods .item").count() == 0, f"{width} no children's vitamins show before the age is known")
    for part in ("things", "science", "reads", "places"):
        page.goto(home + "index.html#discover/" + part), picture("discover-" + part)
    page.goto(home + "index.html#recipes"), page.wait_for_timeout(200), page.locator("#cook [data-keeps]").click()
    page.locator("#keepchips label", has_text="Halal").click(), page.wait_for_timeout(200), picture("eats")
    page.click("#keepdone"), page.wait_for_timeout(300)
    need(page.evaluate("can.every(m => m.kind !== 'meat')") and page.locator("#menu .card.meat").count() == 0, f"{width} choosing halal takes meat out of the dinners")
    for name in READING:
        page.goto(home + name + ".html"), picture(name.replace("/", "-"))
    places = [{"type": "node", "id": i, "lat": 51.5 + i / 2000, "lon": -.1 + i / 3000, "tags": t} for i, t in enumerate([{"amenity": "cafe", "name": "Corner Coffee", "outdoor_seating": "yes"}, {"amenity": "cafe", "name": "Happy Boba"}, {"amenity": "restaurant", "name": "Olive Tree", "cuisine": "greek", "diet:vegetarian": "yes"}, {"amenity": "fast_food", "name": "Big Burger", "cuisine": "burger"}, {"shop": "greengrocer", "name": "Green Stall"}, {"amenity": "drinking_water"}])]
    page.route("https://nominatim.openstreetmap.org/**", lambda r: r.fulfill(json=[{"lat": "51.5", "lon": "-0.1"}], headers={"access-control-allow-origin": "*"}))
    page.route("https://overpass-api.de/**", lambda r: r.fulfill(json={"elements": places}, headers={"access-control-allow-origin": "*"}))
    page.goto(home + "map.html"), page.evaluate("document.querySelectorAll('#diets input:checked').forEach(x => x.click())"), page.fill("#town", "London"), page.press("#town", "Enter"), page.wait_for_selector("#places .place"), picture("map")
    need(page.locator("#places .place").count() == 6 and "Olive Tree" in page.inner_text("#places"), f"{width} the map lists places")
    page.locator("#diets label", has_text="Vegetarian").click(), need("Big Burger" not in page.inner_text("#places"), f"{width} food choices narrow the map")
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
