#!/usr/bin/env python3
"""Puts the checker, its word lists and the page into one file.

  build_web.py                 write docs/index.html
  build_web.py --check         fail if docs/index.html is out of date
"""
import base64, hashlib, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import shopper as L


BRAND = "LivLyfe"  # the name of the whole site. Household Shopper is the part that fills the cart.


def frame(part, home, guides, search, privacy):
    """The top or bottom of every page. home and guides are where the links start from."""
    launch = json.loads((ROOT / "web/launch.json").read_text(encoding="utf-8"))
    text = (ROOT / "web/parts" / part).read_text(encoding="utf-8").strip()
    return text.replace("{{H}}", home).replace("{{G}}", guides).replace("{{SEARCH}}", search).replace("{{FEEDBACK}}", launch["feedback"]).replace("{{PRIVACY}}", privacy).replace("{{BRAND}}", BRAND)


def build():
    def js(value):
        return json.dumps(value, separators=(",", ":")).replace("<", "\\u003c")
    read = lambda name: (ROOT / "web" / name).read_text(encoding="utf-8")
    data = "".join(f"const {n}={js(v)};\n" for n, v in
                   [("ALLERGENS", L.ALLERGENS), ("LIFE", L.LIFE), ("PLAIN", L.PLAIN), ("LABEL_WORDS", sorted(L.LABEL_WORDS))])
    launch = json.loads(read("launch.json"))
    if not re.match(r"https://" r"(github\.com/abrahamnash/|docs\.google\.com/forms/|forms\.gle/)", launch["feedback"]) or launch["pay"] and not re.match(r"https://" r"(buy|donate)\.stripe\.com/\w+$", launch["pay"]):
        sys.exit("web/launch.json: use a GitHub or Google Forms link for feedback, and a Stripe payment link for pay.")
    data += f"const LAUNCH={js(launch)},BRAND={js(BRAND)};\n"
    script = "\n" + data + read("gate.js") + read("marks.js") + read("shop.js") + read("supps.js") + read("cook.js") + read("basics.js") + read("pickup.js") + read("app.js")
    page = read("page.html")
    shops = " ".join("https://" + h for h in re.findall(r'^  "([\w.-]+)": \{ name:', read("shop.js"), re.M))
    fonts = "".join(f'@font-face{{font-family:"{name}";src:url(data:font/woff2;base64,{base64.b64encode((ROOT / "web/fonts" / file).read_bytes()).decode()}) format("woff2");font-weight:{weight};font-display:swap}}\n'
                    for name, file, weight in [("Hedvig", "hedvig-letters-serif.woff2", "400"), ("Hanken", "hanken-grotesk.woff2", "100 900")])
    page = page.replace("{{FONTS}}", fonts).replace("{{PIECES}}", read("site.css") + read("home.css") + read("cook.css") + read("basics.css") + read("pickup.css"))
    style = re.search(r"<style>(.*?)</style>", page, re.S)[1]
    sha = lambda t: "'sha256-" + base64.b64encode(hashlib.sha256(t.encode()).digest()).decode() + "'"
    policy = (f"default-src 'none'; script-src {sha(script)}; style-src {sha(style)}; connect-src {shops}; img-src 'self' https://cdn.shopify.com; font-src data:; base-uri 'none'; form-action 'none'")
    csp = f'<meta http-equiv="Content-Security-Policy" content="{policy}">\n<meta name="referrer" content="no-referrer">'
    privacy = ("No account, no tracking and no cookies. The browser lets this page contact only its own site, the shops it lists and the service that holds their photos. It asks for "
               "products by name, such as “red lentils”. Your allergies, health answers and budget are never sent. When you open a cart, the shop's own rules apply.")
    search = ('<form class="find" id="find" role="search"><svg aria-hidden="true" viewBox="0 0 24 24"><path class="seek" d="M10 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14ZM15 15l6 6"/></svg><label class="vh" for="q">Search</label>'
              '<input type="search" id="q" placeholder="Search recipes, foods and guides" autocomplete="off"><div id="hits" hidden></div></form>')
    page = page.replace("{{TOP}}", frame("top.html", "", "guides/", search, privacy)).replace("{{FOOT}}", frame("foot.html", "", "guides/", "", privacy)).replace("{{ART}}", read("parts/art.html").strip())
    return page.replace("{{CSP}}", csp).replace("{{BRAND}}", BRAND).replace("{{SCRIPT}}", script)



def guides():
    """Plain reading pages. They hold no script at all and can contact nothing. Each is web/guides/NAME.html, and becomes docs/guides/NAME.html."""
    main = build()
    fonts = "".join(re.findall(r"@font-face\{.*?\}\n", main))
    look = (ROOT / "web" / "guides" / "guide.css").read_text(encoding="utf-8")
    style = "\n" + fonts + look + (ROOT / "web/site.css").read_text(encoding="utf-8")
    privacy = re.search(r"<h3>Your privacy</h3><p>(.*?)</p>", main, re.S)[1]
    art = (ROOT / "web/parts/art.html").read_text(encoding="utf-8")
    few = '<svg class="sprite" aria-hidden="true" focusable="false" width="0" height="0"><defs>' + "".join(re.search(rf'<symbol id="a-{n}".*?</symbol>', art, re.S)[0] for n in ("sprout", "basket")) + "</defs></svg>"
    top = few + frame("top.html", "../index.html", "", '<a class="find toall" href="../index.html#recipes">Search the recipes</a>', privacy)
    foot = frame("foot.html", "../index.html", "", "", privacy)
    sha = base64.b64encode(hashlib.sha256(style.encode()).digest()).decode()
    head = (f"<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'sha256-{sha}'; img-src 'self'; font-src data:; base-uri 'none'; form-action 'none'\">\n"
            '<meta name="referrer" content="no-referrer">\n<meta name="viewport" content="width=device-width, initial-scale=1">')
    return {p.name: p.read_text(encoding="utf-8").replace("{{HEAD}}", head).replace("{{STYLE}}", f"<style>{style}</style>").replace("{{TOP}}", top).replace("{{FOOT}}", foot).replace("{{BRAND}}", BRAND).replace("{{PRIVACY}}", privacy).replace("{{FEEDBACK}}", json.loads((ROOT / "web/launch.json").read_text(encoding="utf-8"))["feedback"])
            for p in sorted((ROOT / "web" / "guides").glob("*.html"))}


if __name__ == "__main__":
    out = ROOT / "docs" / "index.html"
    if sys.argv[1:2] == ["--check"]:
        if not out.exists() or out.read_text(encoding="utf-8") != build():
            sys.exit("docs/index.html is out of date. Run tools/build_web.py.")
        for name, text in guides().items():
            f = ROOT / "docs" / "guides" / name
            if not f.exists() or f.read_text(encoding="utf-8") != text:
                sys.exit(f"docs/guides/{name} is out of date. Run tools/build_web.py.")
    else:
        out.write_text(build(), encoding="utf-8")
        for name, text in guides().items():
            (ROOT / "docs" / "guides").mkdir(exist_ok=True)
            (ROOT / "docs" / "guides" / name).write_text(text, encoding="utf-8")
