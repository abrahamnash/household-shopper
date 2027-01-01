"""The first screen, the menu and the path to a filled cart."""
import re, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGE, APP = ((ROOT / "web" / n).read_text(encoding="utf-8") for n in ("page.html", "app.js"))
TONE = dict(re.findall(r"--(\w+):(#\w+)", PAGE))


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
        made = {"supps-d3", "mix-0"}  # app.js makes these itself
        self.assertEqual(set(re.findall(r'\$\("([\w-]+)"\)', APP)) - set(ids) - made, set())

    def test_the_menu_goes_to_all_four_parts(self):
        menu = re.search(r"<nav.*?</nav>", PAGE, re.S)[0]
        self.assertEqual(re.findall(r'href="([^"]+)"[^>]*>([^<]+)', menu), [("#shop", "Shop"), ("#cook", "Cook"), ("#supplements", "Supplements"), ("guides/not-all-supplements-are-equal.html", "Guides")])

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
        self.assertGreaterEqual(min(float(x) for x in re.findall(r"\.terms ul\{[^}]*?font-size:([\d.]+)px", PAGE)), 15)

    def test_there_is_one_way_to_open_each_cart(self):
        self.assertEqual(APP.count("cartLink(shop, lines), \"big\")"), 1)
        self.assertIn('observe($("open"))', APP)  # the bar hides while that button is in sight

    def test_instacart_gets_a_food_name_and_nothing_else(self):
        self.assertEqual(APP.count("INSTACART +"), 1)
        self.assertIn("INSTACART + encodeURIComponent(f)", APP)
        self.assertIn("nothing on Instacart has been checked for your allergies", PAGE)

    def test_progress_is_real(self):
        """The line moves only when a shop has answered, and a tick means something passed the gate."""
        self.assertIn('$("back").max = jobs.length', APP)
        self.assertIn('if (c.verdict === "OK") rows[k].className = "got"', APP)
        self.assertNotRegex(APP, r"setInterval")

    def test_text_is_easy_to_see(self):
        for a, b in [("ink", "page"), ("soft", "page"), ("soft", "mist"), ("leaf", "page"), ("green", "page"), ("green", "mist"), ("page", "green"), ("page", "soft"), ("#64766d", "page"), ("#8a2b12", "page"), ("ink", "#fdf3dc")]:
            self.assertGreaterEqual(contrast(a, b), 4.5, (a, b))
        self.assertGreaterEqual(contrast("edge", "page"), 3)  # outlines of boxes and choices


if __name__ == "__main__":
    unittest.main()
