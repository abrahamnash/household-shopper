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


def build():
    def js(value):
        return json.dumps(value, separators=(",", ":")).replace("<", "\\u003c")
    read = lambda name: (ROOT / "web" / name).read_text(encoding="utf-8")
    data = "".join(f"const {n}={js(v)};\n" for n, v in
                   [("ALLERGENS", L.ALLERGENS), ("LIFE", L.LIFE), ("PLAIN", L.PLAIN), ("LABEL_WORDS", sorted(L.LABEL_WORDS))])
    launch = json.loads(read("launch.json"))
    if not re.match(r"https://" r"(github\.com/abrahamnash/|docs\.google\.com/forms/|forms\.gle/)", launch["feedback"]) or launch["pay"] and not re.match(r"https://" r"(buy|donate)\.stripe\.com/\w+$", launch["pay"]):
        sys.exit("web/launch.json: use a GitHub or Google Forms link for feedback, and a Stripe payment link for pay.")
    data += f"const LAUNCH={js(launch)};\n"
    script = "\n" + data + read("gate.js") + read("marks.js") + read("shop.js") + read("supps.js") + read("app.js")
    page = read("page.html")
    shops = " ".join("https://" + h for h in re.findall(r'^  "([\w.-]+)": \{ name:', read("shop.js"), re.M))
    fonts = "".join(f'@font-face{{font-family:"{name}";src:url(data:font/woff2;base64,{base64.b64encode((ROOT / "web/fonts" / file).read_bytes()).decode()}) format("woff2");font-weight:{weight};font-display:swap}}\n'
                    for name, file, weight in [("Hedvig", "hedvig-letters-serif.woff2", "400"), ("Hanken", "hanken-grotesk.woff2", "100 900")])
    page = page.replace("{{FONTS}}", fonts)
    style = re.search(r"<style>(.*?)</style>", page, re.S)[1]
    sha = lambda t: "'sha256-" + base64.b64encode(hashlib.sha256(t.encode()).digest()).decode() + "'"
    policy = (f"default-src 'none'; script-src {sha(script)}; style-src {sha(style)}; connect-src {shops}; img-src 'self' https://cdn.shopify.com; font-src data:; base-uri 'none'; form-action 'none'")
    csp = f'<meta http-equiv="Content-Security-Policy" content="{policy}">\n<meta name="referrer" content="no-referrer">'
    privacy = ("No account, no tracking and no cookies. The browser lets this page contact only its own site, the shops it lists and the service that holds their photos. It asks for "
               "products by name, such as “red lentils”. Your allergies, health answers and budget are never sent. When you open a cart, the shop's own rules apply.")
    return page.replace("{{CSP}}", csp).replace("{{PRIVACY}}", privacy).replace("{{SCRIPT}}", script)


if __name__ == "__main__":
    out = ROOT / "docs" / "index.html"
    if sys.argv[1:2] == ["--check"]:
        if not out.exists() or out.read_text(encoding="utf-8") != build():
            sys.exit("docs/index.html is out of date. Run tools/build_web.py.")
    else:
        out.write_text(build(), encoding="utf-8")
