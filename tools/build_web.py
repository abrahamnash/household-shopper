#!/usr/bin/env python3
"""Puts the checker, its word lists and the page into one file.

  build_web.py                 write docs/index.html
  build_web.py --check         fail if docs/index.html is out of date
"""
import base64, datetime, hashlib, html, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import shopper as L


TILES = [("Weekly shop", "cat-weekly", "shop"), ("Tea and matcha", "cat-tea", "aisle/food/matcha-and-tea"), ("Pantry", "cat-pantry", "aisle/food"), ("Household", "cat-home", "aisle/household"),
         ("Body and baby", "cat-body", "aisle/body"), ("Supplements", "cat-supplements", "aisle/supplements")]
ORDER = ["thirty-plants", "sleep", "matcha", "seed-oils", "cleaning-cupboard", "healthy-on-a-budget", "supplements-worth-it", "tinned-fish", "pans", "breakfast", "longevity-sense", "water", "reading-labels", "stress-and-nature"]
STORY = "True story"  # the topic that marks one: real people and real processes, each with its sources
ORDER += ["how-matcha-is-made", "lucy-wills", "three-makers", "john-snow", "elsie-widdowson", "aleppo-soap", "james-lind"]  # the journal, first to last
KIDTOPIC = "Children"
ORDER[1:1] = ["mud-farms-and-friendly-germs"]
ORDER += ["fussy-eaters", "lunchbox-ideas", "good-gut-foods-for-children", "vitamins-children-need", "first-foods-and-allergens", "sleep-screens-and-play"]
BRAND = "LivLyfe"  # the name of the whole site. Household Shopper is the part that fills the cart.


CERT = "A shop’s page can’t prove that meat is halal or kosher, so we leave all meat out and plan fish, beans and eggs. Other foods aren’t certified either, so look for the symbol on the pack."


def load(name):
    return json.loads((ROOT / "web" / name).read_text(encoding="utf-8"))


def day(iso):
    d = datetime.date.fromisoformat(iso)
    return f"{d.day} {d:%B %Y}"


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower())


def menu():
    """The main menu. The aisles come from web/aisles.json, so the menu, the pages and the search always agree."""
    def drop(label, inner, nav):
        return f'<details class="drop" data-nav="{nav}"><summary>{label}</summary><div>{inner}</div></details>'
    aisles = load("aisles.json")
    out = '<a href="{{H}}#shop" data-nav="shop">Weekly shop</a>'
    for a, x in aisles.items():
        out += drop(x["name"], f'<a class="all" href="{{{{H}}}}#aisle/{a}">All {x["name"].lower()}</a>' + "".join(f'<a href="{{{{H}}}}#aisle/{a}/{slug(n)}">{n}</a>' for n, _ in x["cats"]), a)
    kinds = [("All recipes", ""), ("Fish", "/fish"), ("Chicken and beef", "/meat"), ("Eggs and tofu", "/eggs"), ("Beans and lentils", "/beans"), ("45 minutes or less", "/quick")]  # and the ways of eating, below
    out += drop("Recipes", "".join(f'<a{" class=" + chr(34) + "all" + chr(34) if not k else ""} href="{{{{H}}}}#recipes{k}">{n}</a>' for n, k in kinds) + '<a href="{{H}}#ways">Ways of eating</a><a href="{{M}}map.html">Eat well when you’re out</a>', "recipes")
    return out + '<a href="{{G}}tested.html" data-nav="tested">Tested</a>' + drop("Journal", '<a class="all" href="{{J}}index.html">All articles</a><a href="{{J}}index.html#stories">True stories</a><a href="{{H}}#kids">Healthy kids</a><a href="{{H}}#discover">Discover</a>', "journal") + '' + drop("Clinic", '<a class="all" href="{{H}}#check">Health check</a><a href="{{H}}#practitioners">Find a practitioner</a><a href="{{H}}#research">Research library</a><a href="{{G}}clinic.html">Our clinic, coming soon</a>', "clinic")


def articles():
    """The journal, newest first. Each is web/journal/NAME.json."""
    return sorted((json.loads(p.read_text(encoding="utf-8")) for p in (ROOT / "web/journal").glob("*.json")), key=lambda a: ORDER.index(a["slug"]))


def frame(part, home, guides, journal, search, privacy, place="", count=""):
    """The top or bottom of every page. home and guides are where the links start from."""
    launch = json.loads((ROOT / "web/launch.json").read_text(encoding="utf-8"))
    text = (ROOT / "web/parts" / part).read_text(encoding="utf-8").strip()
    return text.replace("{{MENU}}", menu()).replace("{{PLACE}}", place).replace("{{COUNT}}", count).replace("{{J}}", journal).replace("{{H}}", home).replace("{{M}}", "../" if home.startswith("../") else "").replace("{{G}}", guides).replace("{{SEARCH}}", search).replace("{{FEEDBACK}}", launch["feedback"]).replace("{{PRIVACY}}", privacy).replace("{{BRAND}}", BRAND)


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
    reads = [{"title": a["title"], "slug": a["slug"], "words": " ".join([a["title"], a["dek"], a["topic"]]).lower()} for a in articles()]
    data += f"const AISLES={js(load('aisles.json'))},MAKERS={js(load('makers.json')['makers'])},CHECK={js(load('check.json'))},HEALTH={js(load('health.json'))},TESTED={js(shelf_notes())},WAYS={js(load("ways.json")["ways"])},ALERTS={js(load('tested.json')['alerts'])},READS={js(reads)},SHELVES={js({k: v for k, v in load("shelves.json").items() if k != "about"})},CLINICS={js(load("clinics.json"))},PAPERS={js(load("research.json"))},STORIES={js(load("cases.json"))},ACTIVITIES={js(load("activities.json"))},DISCOVER={js(load("discover.json"))},KIDS={js({k: v for k, v in load("kids.json").items() if k in ("items", "caps", "safety")})};\n"
    script = "\n" + data + read("gate.js") + read("marks.js") + read("shop.js") + read("supps.js") + read("kids.js") + read("cook.js") + read("basics.js") + read("pickup.js") + read("app.js") + read("store.js") + read("check.js") + read("ways.js") + read("clinic.js") + read("family.js") + read("start.js")
    page = read("page.html")
    shops = " ".join("https://" + h for h in re.findall(r'^  "([\w.-]+)": \{ name:', read("shop.js"), re.M))
    fonts = "".join(f'@font-face{{font-family:"{name}";src:url(data:font/woff2;base64,{base64.b64encode((ROOT / "web/fonts" / file).read_bytes()).decode()}) format("woff2");font-weight:{weight};font-display:swap}}\n'
                    for name, file, weight in [("Hedvig", "hedvig-letters-serif.woff2", "400"), ("Hanken", "hanken-grotesk.woff2", "100 900")])
    page = page.replace("{{FONTS}}", fonts).replace("{{PIECES}}", read("base.css") + read("site.css") + read("home.css") + read("cook.css") + read("basics.css") + read("pickup.css") + read("store.css") + read("check.css") + read("clinic.css") + read("family.css"))
    style = re.search(r"<style>(.*?)</style>", page, re.S)[1]
    sha = lambda t: "'sha256-" + base64.b64encode(hashlib.sha256(t.encode()).digest()).decode() + "'"
    policy = (f"default-src 'none'; script-src {sha(script)}; style-src {sha(style)}; connect-src {shops}; img-src 'self' https://cdn.shopify.com; font-src data:; base-uri 'none'; form-action 'none'")
    csp = f'<meta http-equiv="Content-Security-Policy" content="{policy}">\n<meta name="referrer" content="no-referrer">'
    privacy = ("No account, no tracking and no cookies. This page contacts only its own site, the shops it lists and the service that holds their photos, and it asks for "
               "products by name, such as “red lentils”. Your allergies, health check answers and budget are never sent. Your basket and choices stay in this browser tab until you close it, unless you tick “Remember my choices”, which keeps your choices on this device until you untick it. When you open a cart, the shop's own rules apply. The map for eating out is separate: when you ask it to look, it sends your rough area to free map services.")
    search = ('<form class="find" id="find" role="search"><svg class="i" aria-hidden="true"><use href="#i-search"/></svg><label class="vh" for="q">Search</label>'
              '<input type="search" id="q" placeholder="Search food, home, recipes and articles" autocomplete="off"><div id="hits" hidden></div></form>')
    place = '<label class="where"><span>Shops in</span> <select id="place"><option value="CA">Canada</option><option value="US">USA</option><option value="GB">UK</option></select></label>'
    credits = load("photos.json")
    tiles = "".join(f'<li><a href="#{to}"><img src="photos/{img}.webp" width="1200" height="900" loading="lazy" alt=""><b>{name}</b></a></li>' for name, img, to in TILES)
    news = "".join(f'<li><a href="journal/{a["slug"]}.html"><img src="photos/{a["photo"]}.webp" width="1200" height="900" loading="lazy" alt=""><small>{a["topic"]}</small><h3>{a["title"]}</h3><p>{a["dek"]}</p></a></li>' for a in articles()[:4])
    told = [a for a in articles() if a["topic"] == STORY]
    tales = "".join(f'<li><a href="journal/{a["slug"]}.html"><img src="photos/{a["photo"]}.webp" width="1200" height="900" loading="lazy" alt=""><h3>{a["title"]}</h3><p>{a["dek"]}</p></a></li>' for a in told[:3])
    kidreads = "".join(f'<li><a href="journal/{a["slug"]}.html"><img src="photos/{a["photo"]}.webp" width="1200" height="900" loading="lazy" alt=""><h3>{a["title"]}</h3><p>{a["dek"]}</p></a></li>' for a in articles() if a["topic"] == KIDTOPIC)
    page = re.sub(r"\{\{ALT:([\w-]+)\}\}", lambda m: credits[m[1]]["alt"], page).replace("{{TILES}}", tiles).replace("{{READS}}", news).replace("{{TALES}}", tales).replace("{{KIDREADS}}", kidreads)
    page = page.replace("{{TOP}}", read("parts/icons.html").strip() + frame("top.html", "", "guides/", "journal/", search, privacy, place, '<b id="count"></b>')).replace("{{FOOT}}", frame("foot.html", "", "guides/", "journal/", "", privacy))
    return page.replace("{{CERT}}", CERT).replace("{{KIDWARN}}", load("kids.json")["warning"]).replace("{{CLINDATE}}", day(load("clinics.json")["checked"])).replace("{{DISCDATE}}", day(load("discover.json")["checked"])).replace("{{PAPERDATE}}", day(load("research.json")["checked"])).replace("{{CSP}}", csp).replace("{{BRAND}}", BRAND).replace("{{SCRIPT}}", script)



def reading():
    """Plain reading pages: the guides and the journal. They hold no script at all and can contact nothing.
    Each guide is web/guides/NAME.html, and becomes docs/guides/NAME.html. Each article is web/journal/NAME.json, and becomes docs/journal/NAME.html."""
    main, esc = build(), html.escape
    fonts = "".join(re.findall(r"@font-face\{.*?\}\n", main))
    css = lambda name: (ROOT / "web" / name).read_text(encoding="utf-8")
    style = "\n" + fonts + css("guides/guide.css") + css("site.css")
    privacy = re.search(r"<h3>Your privacy</h3><p>(.*?)</p>", main, re.S)[1]
    icons = css("parts/icons.html").strip()
    search = '<a class="find toall" href="../index.html#search"><svg class="i" aria-hidden="true"><use href="#i-search"/></svg>Search food, home and recipes</a>'
    sha = base64.b64encode(hashlib.sha256(style.encode()).digest()).decode()
    head = (f"<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'sha256-{sha}'; img-src 'self'; font-src data:; base-uri 'none'; form-action 'none'\">\n"
            '<meta name="referrer" content="no-referrer">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<link rel="icon" href="../photos/icon.png">')
    feedback, photos, out = load("launch.json")["feedback"], load("photos.json"), {}

    def finish(text, folder):
        g, j = ("", "../journal/") if folder == "guides" else ("../guides/", "")
        top, foot = icons + frame("top.html", "../index.html", g, j, search, privacy), frame("foot.html", "../index.html", g, j, "", privacy)
        here = "journal" if folder == "journal" else "clinic" if "<title>Clinic" in text else "tested" if "<title>Tested" in text else ""
        top = top.replace(f'data-nav="{here}"', f'data-nav="{here}" aria-current="page"') if here else top
        for a, b in [("HEAD", head), ("STYLE", f"<style>{style}</style>"), ("TOP", top), ("FOOT", foot), ("CREDITS", credits(photos)), ("TESTED", tested()), ("MAKERS", makers()), ("SHOPS", shops()), *[("KIDS:" + n, t) for n, t in kids_advice().items()], ("KIDWARN", load("kids.json")["warning"]), ("PRIVACY", privacy), ("FEEDBACK", feedback), ("BRAND", BRAND)]:
            text = text.replace("{{" + a + "}}", b)
        return text

    for p in sorted((ROOT / "web/guides").glob("*.html")):
        out["guides/" + p.name] = finish(p.read_text(encoding="utf-8"), "guides")
    every = articles()
    shell = lambda title, about, body: f'<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n{{{{HEAD}}}}\n<title>{esc(title)} | {BRAND}</title>\n<meta name="description" content="{esc(about)}">\n{{{{STYLE}}}}\n</head>\n<body>\n{{{{TOP}}}}\n{body}\n{{{{FOOT}}}}\n</body>\n</html>\n'
    tile = lambda a: f'<li><a href="{a["slug"]}.html"><img src="../photos/{a["photo"]}.webp" width="1200" height="900" loading="lazy" alt=""><small>{a["topic"]}</small><h3>{esc(a["title"])}</h3><p>{esc(a["dek"])}</p></a></li>'
    told, guides, kids = [a for a in every if a["topic"] == STORY], [a for a in every if a["topic"] not in (STORY, KIDTOPIC)], [a for a in every if a["topic"] == KIDTOPIC]
    first = told[0] if told else None
    if first:
        lead = f'<a class="leadread" href="{first["slug"]}.html"><img src="../photos/{first["photo"]}.webp" width="1200" height="900" alt=""><span><small>{first["topic"]}</small><b>{esc(first["title"])}</b><i>{esc(first["dek"])}</i></span></a>'
        out["journal/index.html"] = finish(shell("Journal", "Clear reading on food, home and everyday health.", f'<main id="main" class="wide"><h1>Journal</h1><p class="lead">Food, home and everyday health, in plain English, with sources you can open.</p>{lead}<h2 id="stories">True stories</h2><p>Real people, real discoveries, and how good things are really made.</p><ul class="reads">{"".join(map(tile, told[1:]))}</ul><h2 id="kids">Healthy kids</h2><p>Mud, lunchboxes, sleep and the vitamins that matter. <a href="../index.html#kids">Things to do together</a></p><ul class="reads">{"".join(map(tile, kids))}</ul><h2 id="guides">Everyday guides</h2><p>Plain answers to common questions about food, home and health.</p><ul class="reads">{"".join(map(tile, guides))}</ul></main>'), "journal")
    dishes = dict(re.findall(r'\{ id: "(\w+)", kind: "\w+", name: "([^"]+)"', css("shop.js")))
    shelves = {n: (f"aisle/{a}/{slug(n)}", n) for a, v in load("aisles.json").items() for n, _ in v["cats"]}
    for n, a in enumerate(every):
        body = tidy(a["body"])
        links = [(f"#{shelves[c][0]}", f"Shop {c[0].lower() + c[1:]}") for c in a["related"]["categories"]] + [(f"#dish/{d}", "Cook " + dishes[d][0].lower() + dishes[d][1:]) for d in a["related"]["dinners"][:3]]
        go = "".join(f'<li><a href="../index.html{to}">{esc(t)}</a></li>' for to, t in links) or '<li><a href="../index.html#shop">Plan your weekly shop</a></li>'
        src = "".join(f'<li><a href="{esc(s["url"])}">{esc(s["text"])}</a></li>' for s in a["sources"])
        kin = told if a in told else kids if a in kids else guides
        more = "".join(tile(kin[(kin.index(a) + k) % len(kin)]) for k in (1, 2, 3))
        shot = photos[a["photo"]]
        by = f'<p class="shot">{"Picture" if a["photo"] == "story-lind" else "Photo"}: <a href="{esc(shot["source"])}">{esc(shot["by"])}</a>{licence(shot)}</p>' if a in told else ""
        out[f'journal/{a["slug"]}.html'] = finish(shell(a["title"], a["dek"], f'<main id="main"><article><p class="topic"><a href="index.html">Journal</a> <i aria-hidden="true">/</i> <span>{a["topic"]}</span></p><h1 class="serif">{esc(a["title"])}</h1><p class="lead">{esc(a["dek"])}</p><p class="date">{a["minutes"]} minute read. Checked 2 January 2027.</p><img class="top" src="../photos/{a["photo"]}.webp" width="1200" height="900" alt="{esc(shot["alt"])}">{by}{body}<div class="do"><h2>Put it to use</h2><ul>{go}</ul></div><details class="src"><summary>Sources</summary><ol>{src}</ol></details><p class="note">Written with AI from the sources above, and not yet checked by a dietitian. It’s general reading, not medical advice. See your doctor about anything that worries you, and before changing medicine or supplements.</p></article></main><section class="wide more"><h2>Read next</h2><ul class="reads">{more}</ul></section>'), "journal")
    return out


def eating_out():
    """The map for eating out. It's a page of its own, so the map service is never part of the main site. Leaflet, the map library, is kept in web/map and goes into the page."""
    main, css = build(), lambda name: (ROOT / "web" / name).read_text(encoding="utf-8")
    style = "\n" + "".join(re.findall(r"@font-face\{.*?\}\n", main)) + css("guides/guide.css") + css("site.css") + re.sub(r"[^{}]*\{[^{}]*url\([^{}]*\}", "", css("map/leaflet.css")) + css("map/map.css")
    script = "\n" + css("map/leaflet.js").replace("</script", "<\\/script") + "\nconst RULES=" + json.dumps(json.loads(css("map/rules.json")), separators=(",", ":"), ensure_ascii=False).replace("<", "\\u003c") + ";\n" + css("map/map.js")
    sha = lambda t: "'sha256-" + base64.b64encode(hashlib.sha256(t.encode()).digest()).decode() + "'"
    privacy, search = re.search(r"<h3>Your privacy</h3><p>(.*?)</p>", main, re.S)[1], '<a class="find toall" href="index.html#search"><svg class="i" aria-hidden="true"><use href="#i-search"/></svg>Search food, home and recipes</a>'
    head = (f"<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src {sha(script)}; style-src {sha(style)}; connect-src https://overpass-api.de https://overpass.kumi.systems https://nominatim.openstreetmap.org; img-src 'self' https://tile.openstreetmap.org; font-src data:; base-uri 'none'; form-action 'none'\">\n"
            '<meta name="referrer" content="strict-origin-when-cross-origin">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<link rel="icon" href="photos/icon.png">')  # the free map asks to be told which site is using it
    text = css("map/page.html")
    for a, b in [("HEAD", head), ("STYLE", f"<style>{style}</style>"), ("TOP", css("parts/icons.html").strip() + frame("top.html", "index.html", "guides/", "journal/", search, privacy).replace('data-nav="recipes"', 'data-nav="recipes" aria-current="page"')), ("FOOT", frame("foot.html", "index.html", "guides/", "journal/", "", privacy)), ("BRAND", BRAND), ("MAPSCRIPT", script)]:
        text = text.replace("{{" + a + "}}", b)
    return {"map.html": text}


SAFE = {"p", "h2", "h3", "ul", "ol", "li", "strong", "em", "table", "caption", "thead", "tbody", "tr", "th", "td", "a", "br"}


def tidy(body):
    """An article may hold plain text marks and https links, and nothing else."""
    for tag in re.findall(r"<[^>]*>", body):
        m = re.fullmatch(r'</?(\w+)(?: scope="(?:col|row)")?>|<a href="https://[^"<>\s]+">', tag)
        if not m or m[1] and m[1] not in SAFE:
            sys.exit(f"web/journal: this isn't allowed in an article: {tag}")
    return body.replace("<table>", '<div class="scroll"><table>').replace("</table>", "</table></div>")


def kids_advice():
    """Children's vitamins: what each country's official pages say. Written out in full, so it can be printed."""
    k, esc, host = load("kids.json"), html.escape, {"CA": "Canada", "US": "USA", "GB": "UK"}
    rows = "".join(f'<section class="topic" id="{a["id"]}"><h3>{esc(a["name"])}</h3><p class="most"><b>{esc(a["who"])}.</b> {esc(a["most_children"])}</p><dl>' + "".join(f'<dt>{n}</dt><dd>{esc(a[c]["say"])} <a href="{esc(a[c]["source"])}">Official page</a></dd>' for c, n in host.items()) + f'<dt>From food</dt><dd>{esc(a["food"])}</dd><dt>Ask first</dt><dd>{esc(a["ask_first"])}</dd><dt>Why it matters</dt><dd>{esc(a["why"])}</dd></dl></section>' for a in k["advice"])
    line = lambda x: f'<li>{esc(x["say"])} <a href="{esc(x["source"])}">Source</a></li>'
    return {"jump": '<nav class="jump" aria-label="Jump to">' + "".join(f'<a href="#{a["id"]}">{esc(a["name"])}</a>' for a in k["advice"]) + "</nav>", "rows": rows, "avoid": '<ul class="rows">' + "".join(f'<li><h3>{esc(x["what"])}</h3><p>{esc(x["why"])} <a href="{esc(x["source"])}">Source</a></p></li>' for x in k["avoid"]) + "</ul>",
            "safe": "<ul>" + "".join(line(x) for x in k["safety"] if not x["id"].startswith("poison_")) + "</ul>", "poison": "<ul>" + "".join(line(x) for x in k["safety"] if x["id"].startswith("poison_")) + "</ul>"}


def licence(c):
    """Creative Commons pictures need their licence named and linked, and any change said."""
    m = re.fullmatch(r"CC (BY(?:-SA)?) (\d\.\d)", c.get("licence", ""))
    return f', <a href="https://creativecommons.org/licenses/{m[1].lower()}/{m[2]}/">{c["licence"]}</a>, cropped' if m else f', {c["licence"]}' if c.get("licence") else ""


def credits(photos):
    return "<ul>" + "".join(f'<li><a href="{html.escape(c["source"])}">{html.escape(c["alt"])}</a>{", by " + html.escape(c["by"]) if c["by"] else ""}{licence(c)}</li>' for c in photos.values() if not c.get("cropped")) + "</ul>"


def shops():
    found = re.findall(r'^  "([\w.-]+)": \{ name: "([^"]+)", country: "(\w+)".*?about: "([^"]+)"', (ROOT / "web/shop.js").read_text(encoding="utf-8"), re.M)
    return "".join(f'<h3>{place}</h3><ul class="rows">' + "".join(f'<li><h4><a href="https://{h}">{n}</a></h4><p>{a}</p></li>' for h, n, c, a in found if c == code) + "</ul>" for code, place in [("CA", "Canada"), ("US", "USA"), ("GB", "UK")])


def shelf_notes():
    """A short note for each shelf: how to take in less, and two findings for each country."""
    out = {}
    for t in load("tested.json")["topics"]:
        for shelf in t["shelves"]:
            note = out.setdefault(shelf, {"topics": [], "tips": [], "found": []})
            note["topics"].append([t["name"], t["id"]])
            note["tips"] += t["tips"][:3]
            note["found"] += [{"what": f["what"], "who": f["who"], "when": f["when"], "where": f["where"], "url": f["sources"][0]["url"]} for f in t["findings"]]
    return out


SURE = {"good": "Good evidence", "some": "Some evidence", "early": "Early or thin evidence"}
PLACE = {"CA": "Canada", "US": "USA", "GB": "UK", "EU": "Europe", "AU": "Australia", "CN": "China", "WW": "Worldwide"}


def tested():
    """The Tested page: what independent tests found, how to take in less, named results, and open data."""
    data, e = load("tested.json"), lambda s: html.escape(str(s), quote=False)
    link = lambda url, text: f'<a href="{html.escape(url)}">{e(text)}</a>'
    where = lambda codes: ", ".join(PLACE[c] for c in codes)
    out = ""
    for group, title, say in [("metals", "Heavy metals", "Lead, cadmium, arsenic and mercury are in soil and water, so small amounts reach many foods. The aim is less over the years, not none."),
                              ("plastics", "Plastics and packaging chemicals", "Microplastics are tiny bits of plastic. BPA and phthalates are chemicals used to make plastic harder or softer. PFAS are long-lasting chemicals that repel grease and water. Tests find them in many foods, and what the amounts in food do to people isn’t settled yet."),
                              ("pesticides", "Pesticides", "Farmers use these to protect crops, and small traces can stay on food. Most food is well within the legal limits.")]:
        topics = [t for t in data["topics"] if t["group"] == group]
        if not topics:
            continue
        out += f'<h2 id="{group}">{title}</h2><p>{say}</p><nav class="jump" aria-label="{title}">' + "".join(f'<a href="#{t["id"]}">{e(t["name"])}</a>' for t in topics) + "</nav>"
        for t in topics:
            out += f'<section class="topic" id="{t["id"]}"><h3>{e(t["name"])}</h3><div class="tips"><b>To take in less</b><ul>' + "".join(f"<li>{e(x)}</li>" for x in t["tips"]) + "</ul></div>"
            for f in t["findings"]:
                sources = ", ".join(link(s["url"], s["title"]) + ("" if s["full"] else " (we read a summary)") for s in f["sources"])
                out += (f'<details><summary><span>{e(f["what"])}</span><small>{e(f["who"])}, {e(f["when"])}. {where(f["where"])}</small></summary><dl><dt>How many</dt><dd>{e(f["how_many"])}</dd><dt>Measured against</dt><dd>{e(f["limit"])}</dd>'
                        f'<dt>Keep in mind</dt><dd>{e(f["caveat"])}</dd><dt>How sure</dt><dd>{SURE[f["sure"]]}</dd><dt>Sources</dt><dd>{sources}</dd></dl></details>')
            shelves = {n: f"aisle/{a}/{slug(n)}" for a, x in load("aisles.json").items() for n, _ in x["cats"]}
            out += '<p class="go">' + " ".join(f'<a href="../index.html#{shelves[s]}">Shop {e(s[0].lower() + s[1:])}</a>' for s in t["shelves"]) + "</p></section>"
    table = lambda rows, last: '<div class="scroll"><table><thead><tr><th scope="col">Product</th><th scope="col">Result</th><th scope="col">' + last + '</th></tr></thead><tbody>' + "".join(f'<tr><td><b>{e(b["brand"])}</b><br>{e(b["product"])}</td><td>{e(b["result"])}</td><td>{link(b["url"], b["who"].split(" (")[0])}, {e(b["when"])}. {e(b["said"])}</td></tr>' for b in rows) + "</tbody></table></div>"
    named = data["low"]
    out += ('<h2 id="named">Products that tested low</h2><p>These are a few of the lower results, in the testers’ own words. Each is for certain batches in one year, so it doesn’t prove that today’s pack is the same. Open the link for the full test, with the higher results too. We list more only where a tester’s rules allow it.</p>'
            + "".join(f"<details><summary><span>{e(topic)}</span></summary>{table([b for b in named if b['topic'] == topic], 'Who tested it, and what they said')}</details>" for topic in dict.fromkeys(b["topic"] for b in named)))
    out += ('<h2 id="listed">Named by a government</h2><p>Officials have told people not to use certain batches of these. Our cinnamon shelf holds back every brand on the FDA’s list. The list changes often, so <a href="https://www.fda.gov/food/alerts-advisories-safety-information/more-ground-cinnamon-products-added-fda-public-health-alert-due-presence-elevated-levels-lead">check the latest one</a>.</p>'
            f'<details><summary><span>See the {len(data["listed"])} entries</span></summary>{table(data["listed"], "Who listed it")}</details>')
    out += '<h2 id="data">Look it up yourself</h2><p>These are official or open collections that anyone can search or download.</p>' + "".join(f'<h3>{PLACE[c]}</h3><ul class="rows">' + "".join(f'<li><h4>{link(d["url"], d["name"])}</h4><p>{e(d["what"])} <span class="date">{e(d["format"][0].upper() + d["format"][1:])}.</span></p></li>' for d in data["data"] if d["covers"][0] == c) + "</ul>" for c in ("CA", "US", "GB", "EU") if any(d["covers"][0] == c for d in data["data"]))
    return out


def makers():
    data, out = load("makers.json")["makers"], ""
    for a, x in load("aisles.json").items():
        rows = "".join(f'<li><h4><a href="{html.escape(m["url"])}">{html.escape(m["name"])}</a></h4><p>{html.escape(m["makes"])}' + "".join(f' <a href="{html.escape(k["url"])}">{html.escape(k["name"])}</a>.' for k in m.get("marks", [])) + "</p></li>" for m in data if m["aisle"] == a)
        out += f'<h3>{x["name"]}</h3><ul class="rows">{rows}</ul>' if rows else ""
    return out


if __name__ == "__main__":
    pages = {"index.html": build(), **reading(), **eating_out()}
    if sys.argv[1:2] == ["--check"]:
        for name, text in pages.items():
            f = ROOT / "docs" / name
            if not f.exists() or f.read_text(encoding="utf-8") != text:
                sys.exit(f"docs/{name} is out of date. Run tools/build_web.py.")
    else:
        for name, text in pages.items():
            (ROOT / "docs" / name).parent.mkdir(exist_ok=True)
            (ROOT / "docs" / name).write_text(text, encoding="utf-8")
