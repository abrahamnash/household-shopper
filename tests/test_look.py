"""The first screen, the menu and the path to a filled cart."""
import json, re, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
read = lambda *names: "\n".join((ROOT / "web" / n).read_text(encoding="utf-8") for n in names)
PAGE, APP = read("page.html"), read("app.js", "store.js", "check.js", "start.js")
CSS = read("base.css", "site.css", "home.css", "store.css", "check.css")
TONE = dict(re.findall(r"--(\w+):(#\w+)", read("base.css")))


def contrast(a, b):
    def light(c):
        c = TONE.get(c, c).lstrip("#"); c = c * 2 if len(c) == 3 else c
        r, g, b = (v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in (int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)))
        return .2126 * r + .7152 * g + .0722 * b
    hi, lo = sorted((light(a), light(b)), reverse=True)
    return (hi + .05) / (lo + .05)


class Look(unittest.TestCase):
    def test_every_id_the_script_uses_is_on_the_page(self):
        ids = re.findall(r'\bid="([^"]+)"', PAGE)
        self.assertEqual(len(ids), len(set(ids)), "an id is used twice")
        made = {"supps-d3", "mix-0", "dishhead", "nav", "easy-metals"}  # the script makes these itself
        ids += re.findall(r'\bid="([^"]+)"', (ROOT / "web/parts/top.html").read_text(encoding="utf-8") + (ROOT / "tools/build_web.py").read_text(encoding="utf-8"))
        self.assertEqual(set(re.findall(r'\$\("([\w-]+)"\)', APP)) - set(ids) - made, set())

    def test_every_link_in_the_site_goes_somewhere(self):
        """Each #part is a real part of the site, each guide exists, and the top and bottom are the same on every page."""
        built = ROOT / "docs"
        aisles = json.loads(read("aisles.json"))
        parts = {"home", "shop", "recipes", "supplements", "check", "basket", "search", "ways", "practitioners", "research", "research/children", "kids", "discover"} | {f"aisle/{a}" for a in aisles} | {f"aisle/{a}/{re.sub('[^a-z0-9]+', '-', n.lower())}" for a, x in aisles.items() for n, _ in x["cats"]} | {"dish/" + i for i in re.findall(r'\{ id: "(\w+)", kind', read("shop.js"))} | {"recipes/" + k for k in ("fish", "meat", "eggs", "beans", "quick")}
        main = (built / "index.html").read_text(encoding="utf-8")
        ids = set(re.findall(r'\bid="([^"]+)"', main))
        for page in [built / "index.html", built / "map.html", *(built / "guides").glob("*.html"), *(built / "journal").glob("*.html")]:
            text = page.read_text(encoding="utf-8")
            self.assertNotIn("{{", re.sub(r"<script>.*?</script>", "", text, flags=re.S), page.name)
            self.assertIn('class="site"', text); self.assertIn('class="foot"', text)
            for href in re.findall(r'<a [^>]*?href="([^"]+)"', re.sub(r"<script>.*?</script>", "", text, flags=re.S)):
                if href.startswith("http"):
                    continue
                file, _, part = href.partition("#")
                target = page if not file else (page.parent / file).resolve()
                self.assertTrue(target.exists(), f"{page.name}: {href}")
                if part and target == (built / "index.html").resolve():
                    self.assertTrue(part in parts or part in ids, f"{page.name}: {href}")
                elif part:
                    self.assertIn(f'id="{part}"', target.read_text(encoding="utf-8"), f"{page.name}: {href}")

    def test_every_dinner_has_a_photo(self):
        for dinner in re.findall(r'\{ id: "(\w+)", kind', read("shop.js")):
            self.assertTrue((ROOT / f"docs/photos/dish-{dinner}.webp").exists(), dinner)
        for photo in re.findall(r'src="(?:\.\./)?photos/([\w.-]+)"', "".join(p.read_text(encoding="utf-8") for p in (ROOT / "docs").rglob("*.html"))):
            self.assertTrue((ROOT / "docs/photos" / photo).exists(), photo)

    def test_the_notice_is_in_full_view_before_the_tick_and_nothing_starts_without_it(self):
        """Short, but never folded away, and always read before the tick."""
        notice = re.search(r'<section class="terms".*?</section>', PAGE, re.S)[0]
        self.assertNotRegex(notice, r"<details|hidden|title=")
        self.assertLess(notice.index("No guarantee."), notice.index('id="agree"'))
        # The button comes first so people can see what to do. It starts nothing until the notice under it is ticked.
        self.assertLess(APP.index('if (!$("agree").checked) { waiting = true; return stopAt('), APP.index("await ask("))
        self.assertIn('if (waiting && $("agree").checked) fill();', APP)
        before = PAGE[:PAGE.index(notice)]
        self.assertEqual(before.count("<details"), before.count("</details>"))
        self.assertGreaterEqual(min(float(x) for x in re.findall(r"\.terms ul\{[^}]*?font-size:([\d.]+)px", CSS)), 15)

    def test_there_is_one_way_to_open_each_cart(self):
        """Every cart opens from the basket, and only once the notice is ticked."""
        self.assertEqual(APP.count("cartLink(shop, lines), \"big\")"), 1)
        self.assertEqual(APP.count("cartLink("), 4)  # the basket, the top-up two weeks later, and twice in the list to copy. The last three only exist after a filled shop, which needs the tick.
        self.assertIn('ready = $("agree").checked && !clash;', APP)  # without the tick, the page doesn't even hold the cart's address
        self.assertIn('if (ready) { a = out(`Open my ${SHOPS[shop].name} cart`, cartLink(shop, lines), "big");', APP)
        self.assertEqual(PAGE.count('id="agree"'), 1)
        self.assertIn('observe($("open"))', APP)  # the bar hides while the way to the basket is in sight

    def test_instacart_is_gone(self):
        """It can't fill a cart without an account, a secret key and a server."""
        self.assertNotIn("instacart", (APP + PAGE).lower())

    def test_progress_is_real(self):
        """The line moves only when a shop has answered, and a tick means something passed the gate."""
        self.assertIn('$("back").max = jobs.length', APP)
        self.assertIn('if (c.verdict === "OK") rows[k].className = "got"', APP)
        self.assertNotRegex(APP, r"setInterval")

    def test_text_is_easy_to_see(self):
        for a, b in [("ink", "page"), ("soft", "page"), ("soft", "mist"), ("leaf", "page"), ("green", "page"), ("green", "mist"), ("page", "green"), ("page", "soft"), ("soft", "paper"), ("green", "paper"), ("leaf", "paper"), ("clay", "page"), ("#616b64", "page"), ("#8a2b12", "page"), ("ink", "#fdf3dc")]:
            self.assertGreaterEqual(contrast(a, b), 4.5, (a, b))
        self.assertGreaterEqual(contrast("edge", "page"), 3)  # outlines of boxes and choices


if __name__ == "__main__":
    unittest.main()
