"""Keeps the project small and dull on purpose, so anyone can see that it's safe to install."""
import ast, hashlib, json, re, subprocess, sys, unicodedata, unittest
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
SKIP = {".git", "__pycache__"}
FILES = [p for p in ROOT.rglob("*") if p.is_file() and not SKIP & set(p.relative_to(ROOT).parts)
         and p.suffix not in {".woff2", ".webp", ".jpg", ".png"} and not p.name.startswith(("my-household", "my-basket"))]
TEXT = {".md", ".json", ".py", ".yml", ".js", ".css", ".html", ""}
STDLIB_OK = {"__future__", "argparse", "datetime", "json", "re", "sys", "unicodedata", "functools", "pathlib", "urllib"}
BANNED_CALLS = {"eval", "exec", "compile", "__import__", "open", "input", "breakpoint", "getattr", "globals", "vars"}
BANNED_ATTRS = {"system", "popen", "write_text", "write_bytes", "unlink", "rmdir", "mkdir", "rename", "chmod", "urlopen",
                "import_module", "environ", "getenv", "home", "expanduser"}
HOSTS = {"www.integrativeasheville.org", "www.w3.org", "checkout.wholefoodearth.com", "environment.ec.europa.eu", "nordic-swan-ecolabel.org", "www.cosmos-standard.org", "www.allergyuk.org", "www.kiwa.com", "ocean.org", "www.coeliac.org.uk", "www.gov.uk", "www.nhs.uk", "www.food.gov.uk", "www.nccih.nih.gov", "wholefoodearth.com", "www.planetorganic.com", "www.eversfieldorganic.co.uk", "www.metabolics.com", "igennus.com", "github.com", "claude.ai", "polyformproject.org", "www.canada.ca", "www.foodsafety.gov", "www.foodstandards.gov.scot", "www.cdc.gov", "inspection.canada.ca", "recalls-rappels.canada.ca",
         "food-guide.canada.ca", "www.celiac.ca", "foodallergycanada.ca", "www.toronto.ca", "www.healthlinkbc.ca",
         "goodnessme.ca", "lamoisson.com", "www.vitacost.com", "grasslandbeef.com", "example.com", "shop.example.com", "SHOP", "www.fda.gov", "www.epa.gov", "www.endocrine.org", "www.ul.com", "cdn.shopify.com", "scripts.sil.org", "openfontlicense.org", "ods.od.nih.gov", "abrahamnash.github.io", "stocksnap.io", "pxhere.com", "www.rawpixel.com", "creativecommons.org", "www.ewg.org", "index.madeworks.com", "www.ecocert.com", "fsc.org", "regenorganic.org", "certifiedhumane.org", "www.msc.org", "detoxproject.org", "www.nongmoproject.org", "www.usp.org", "docs.github.com"}
HOSTS |= {"drhyman.com", "doi.org", "medlineplus.gov", "pmc.ncbi.nlm.nih.gov", "consumer.ftc.gov", "assets.publishing.service.gov.uk", "www.nsf.org", "certifications.nutrasource.ca", "sport.wetestyoutrust.com"}  # the supplement guide's sources
# The journal, the health check, the makers and the photo pages link to these.
HOSTS |= {"988.ca", "988lifeline.org", "aquaomega.com", "bbbprograms.org", "bcfooddirectory.gov.bc.ca", "bihsoc.org", "bluebirdprovisions.co", "blueprint.bryanjohnson.com", "boldbeanco.com", "boroughbroth.co.uk", "ca.atplab.com", "canprev.ca", "carlsonlabs.com", "ceramics.org", "citizensofsoil.com", "doh.wa.gov", "encha.com", "ers.usda.gov", "eur-lex.europa.eu", "exhalecoffee.com", "fishchoice.com", "foodbankscanada.ca", "foodfoundation.org.uk", "forestwholefoods.co.uk", "healthspan.co.uk", "hypertension.ca", "images.unsplash.com", "ippodotea.com", "lotusfoods.com", "mcevoyranch.com", "medical.andonline.com", "naturalfoodpantry.ca", "navitasorganics.com", "omronhealthcare.com", "onedegreeorganics.com", "organicbutchery.co.uk", "pranafoods.ca", "protocol.bryanjohnson.com", "puritycoffee.com", "safecatch.helpscoutdocs.com", "seatopia.fish", "skipperotto.com", "static.ewg.org", "steenbergs.co.uk", "thorne.com", "thrivemarket.com", "unsplash.com", "whiteoakpastures.com", "wildplanetfoods.com", "www.albertahealthservices.ca", "www.artisanaorganics.com", "www.avocadogreenmattress.com", "www.barebiology.com", "www.bcorporation.net", "www.bda.uk.com", "www.bfr.bund.de", "www.bulksupplements.com", "www.cancer.org", "www.consumerlab.com", "www.diasporaco.com", "www.dwi.gov.uk", "www.efsa.europa.eu", "www.healthspan.co.uk", "www.healthystart.nhs.uk", "www.heights.com", "www.kettleandfire.com", "www.kleanathlete.com", "www.matchaful.com", "www.nordic.com", "www.nsfsport.com", "www.nutrition.org.uk", "www.pca.state.mn.us", "www.pexels.com", "www.piquelife.com", "www.saltspringcoffee.com", "www.samaritans.org", "www.sportsresearch.com", "www.usa.gov", "www.validatebp.org", "www.who.int"}
HOSTS |= {"advocacy.consumerreports.org", "agriculture.ny.gov", "article.images.consumerreports.org", "blog.hbbf.org", "ca.style.yahoo.com", "cleanlabelproject.org", "data.food.gov.uk", "inventory.consumerreports.org", "oehha.ca.gov", "open-science.canada.ca", "open.canada.ca", "pubmed.ncbi.nlm.nih.gov", "science.food.gov.uk", "tdsi.fda.gov", "www.cdph.ca.gov", "www.consumerreports.org", "www.eurekalert.org", "www.fox5atlanta.com", "www.hbbf.org", "www.hfpappexternal.fda.gov", "www.hhs.gov", "www.washingtontimes.com", "www.which.co.uk", "zenodo.org"}  # the Tested page
HOSTS |= {"cot.food.gov.uk", "efsa.europa.eu", "experiencelife.lifetime.life", "fda.gov", "fortune.com", "lovefood.com", "med.stanford.edu", "michaelpollan.com", "nutritionfacts.org", "nutritionsource.hsph.harvard.edu", "oceanconservancy.org", "publications.gc.ca", "smartwatermagazine.com", "thedoctorskitchen.com", "www.ams.usda.gov", "www.cs.ox.ac.uk", "www.data.gov.uk", "www.drweil.com", "www.food-safety.com", "www.foundmyfitness.com", "www.nbcboston.com", "www.plasticlist.org", "www.ucl.ac.uk", "zoe.com"}  # plastics on the Tested page, the ways of eating and the About page
HOSTS |= {"artsandculture.google.com", "commons.wikimedia.org", "daily.jstor.org", "edwebprofiles.ed.ac.uk", "embryo.asu.edu", "epi-snow.ph.ucla.edu", "gizmodo.com", "history.rcplondon.ac.uk", "horiishichimeien.com", "ich.unesco.org", "issuu.com", "japan-food.jetro.go.jp", "modernfarmer.com", "premiumbeautynews.com", "royalsociety.org", "scielosp.org", "www.afar.com", "www.al-monitor.com", "www.bl.uk", "www.foodnavigator.com", "www.gavi.org", "www.jameslindlibrary.org", "www.jetro.go.jp", "www.kcl.ac.uk", "www.londonmuseum.org.uk", "www.physoc.org", "www.rcpe.ac.uk", "www.rcseng.ac.uk", "www.sugimotousa.com", "www.vancouverisawesome.com"}  # the true stories
HOSTS |= {"apim.org", "doulton.com", "drbojana.com", "familymedicine.uw.edu", "global-standard.org", "hcpc-uk.org", "healthcare.utah.edu", "ifm.org", "info.nsf.org", "mcc.ca", "my.clevelandclinic.org", "nationaleczema.org", "naturamed.org", "necfunctionalmedicine.com", "netherton-foundry.co.uk", "nm.org", "osher.ucsf.edu", "providers.clevelandclinic.org", "rainfresh.ca", "register.cpso.on.ca", "ssihi.uci.edu", "weillcornell.org", "wholehealthpediatrics.com", "www.abms.org", "www.allinahealth.org", "www.americangrassfed.org", "www.bant.org.uk", "www.beatthemicrobead.org", "www.brighamandwomens.org", "www.cdrnet.org", "www.cpsbc.ca", "www.dukehealth.org", "www.fsmb.org", "www.gmc-uk.org", "www.imhc.arizona.edu", "www.jenniferchungmd.com", "www.leapingbunny.org", "www.lodgecastiron.com", "www.lundberg.com", "www.natracare.com", "www.nursys.com", "www.oeko-tex.com", "www.parsleyhealth.com", "www.professionalstandards.org.uk", "www.soilassociation.org", "www.uofmhealth.org", "www.uwhealth.org", "www.vanderbilthealth.com", "www.vumc.org"}  # clinics, licence registers, more makers and marks
HOSTS |= {"beechillclinic.com", "drsallybramley.com", "functional-nexus.co.uk", "mosaic-medical.com", "myprivategp.co.uk", "themarispractice.com", "www.clinique-cmie.com", "www.connecthealthcare.ca", "www.drbryn.ca", "www.drtatyana.co.uk", "www.manussolis.ca"}  # clinics in Canada and the UK
HOSTS |= {"albertaopenfarmdays.ca", "caringforkids.cps.ca", "chop.edu", "cps.ca", "csepguidelines.ca", "farmsunday.org", "gosh.nhs.uk", "healthychildren.org", "infopoison.ca", "kentwildlifetrust.org.uk", "ncc-ccn.gc.ca", "news.mcmaster.ca", "www.aboutkidshealth.ca", "www.bcfarmfresh.com", "www.cps.ca", "www.farmgarden.org.uk", "www.healthychildren.org", "www.hey.nhs.uk", "www.localharvest.org", "www.nhslanarkshire.scot.nhs.uk", "www.niaid.nih.gov", "www.pickyourown.org", "www.poison.org", "www.rhs.org.uk", "www.rospa.com", "www.uhsussex.nhs.uk"}  # children, farms and activities
LEAFLET = "dc71f8a6880bc3ca1bd9fa8dc5f1af48c702dc510b0a78240a07c5feed7ce935"  # the map library, version 1.9.4
HOSTS |= {"4-h-canada.ca", "4-h.org", "advicefromacaterpillar.ca", "agamihealth.co.uk", "bclung.ca", "bhfood.org.uk", "bluntumbrellas.co.nz", "bodymapping.squarespace.com", "carefreespace.org", "civileats.com", "communitysupportedagriculture.org.uk", "earlyrider.com", "elephantbox.co.uk", "enbrightenme.com", "farmstayus.com", "gastropod.com", "harrowsmithmag.com", "laleche.org.uk", "lifespanmedical.ca", "littlegreenradicals.com", "llli.org", "menssheds.ca", "menssheds.org.uk", "monks.org", "muddyfaces.co.uk", "norwichprivategp.com", "novascotia.com", "orchidpediatrics.ca", "parks.canada.ca", "rangerrick.org", "sakiproducts.com", "scargillmovement.org", "scouts.ca", "seeds.ca", "shop.artnoise.ca", "shopping.rspb.org.uk", "socialprescribingacademy.org.uk", "thenarwhal.ca", "thewoollythistle.com", "us.earlyrider.com", "walkwithadoc.org", "winnipeg.ca", "www.abbaye.ca", "www.airgradient.com", "www.atlasobscura.com", "www.backerkit.com", "www.bluntumbrellas.co.uk", "www.cardiffwellnesscentre.com", "www.communitygarden.org", "www.crateandbarrel.com", "www.crowdfunder.co.uk", "www.cspi.org", "www.devonduvets.com", "www.draminadavison.com", "www.drindra.co.uk", "www.familyholidaycharity.org.uk", "www.farmstay.co.uk", "www.fastcompany.com", "www.firststepsnutrition.org", "www.geturbanleaf.com", "www.girlguiding.org.uk", "www.holeinthewallgang.org", "www.homecrux.com", "www.incredibleedible.org.uk", "www.kickstarter.com", "www.kitchengarden.co.uk", "www.larchwoodcanada.com", "www.leevalley.com", "www.lllc.ca", "www.nuffieldhealth.com", "www.parkrun.com", "www.positive.news", "www.repaircafe.org", "www.scouts.org.uk", "www.silverbay.org", "www.sorrentocentre.ca", "www.spirehealthcare.com", "www.surreycc.gov.uk", "www.target.com", "www.toogoodtogo.com", "www.torontobioidenticalhormones.com", "www.usatla.org", "www.vittlesmagazine.com", "www.warwickshire.gov.uk", "www.ymcagta.org", "www.ymcahbb.ca", "www.ymcarockies.org"}  # more clinics, and the Discover page
HOSTS |= {"www.openstreetmap.org", "tile.openstreetmap.org", "overpass-api.de", "overpass.kumi.systems", "nominatim.openstreetmap.org", "www.google.com", "leafletjs.com", "bugs.chromium.org", "bugzilla.mozilla.org", "developer.mozilla.org"}


def rel(p):
    return p.relative_to(ROOT).as_posix()


class Security(unittest.TestCase):
    def test_the_checker_only_reads_files_and_prints(self):
        """No network, no shell, no writing, no hidden code, no packages to install."""
        tree = ast.parse((ROOT / "scripts/shopper.py").read_text(encoding="utf-8"))
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for a in node.names:
                    self.assertIn(a.name.split(".")[0], STDLIB_OK)
            elif isinstance(node, ast.ImportFrom):
                self.assertIn((node.module or "").split(".")[0], STDLIB_OK)
                if node.module and node.module.startswith("urllib"):
                    self.assertEqual(node.module, "urllib.parse")
            elif isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
                self.assertNotIn(node.func.id, BANNED_CALLS)
            if isinstance(node, ast.Attribute):
                self.assertNotIn(node.attr, BANNED_ATTRS)

    def test_nothing_runs_by_itself(self):
        """No hooks, servers, agents or commands: a plugin with these could act without being asked."""
        for name in ("hooks", ".mcp.json", ".lsp.json", "agents", "commands", "bin", "monitors", "settings.json",
                     "setup.py", "package.json", "requirements.txt", ".claude"):
            self.assertFalse((ROOT / name).exists(), name)
        manifest = json.loads((ROOT / ".claude-plugin/plugin.json").read_text())
        self.assertLessEqual(set(manifest), {"name", "version", "description", "author", "homepage", "repository", "license", "keywords"})
        market = json.loads((ROOT / ".claude-plugin/marketplace.json").read_text())
        self.assertEqual([p["source"] for p in market["plugins"]], ["./"])
        self.assertEqual({p.name for p in (ROOT / "scripts").iterdir()} - {"__pycache__"}, {"shopper.py", "data"})

    def test_skills_ask_for_no_extra_powers_and_run_one_script(self):
        for p in (ROOT / "skills").rglob("*.md"):
            text = p.read_text(encoding="utf-8")
            if p.name == "SKILL.md":
                head = text.split("---")[1]
                self.assertEqual(set(re.findall(r"^(\S+):", head, re.M)), {"name", "description"}, rel(p))
            self.assertNotRegex(text, r"!`|curl |wget |\bnpx\b|pip install|\bbase64\b|\bsudo\b", rel(p))
            for script in re.findall(r"[\w./${}\"-]+\.(?:py|sh|js|exe|ps1)\b", text):
                if "SHOP/products" in script:  # the shape of a shop's public product address, not a file here
                    continue
                self.assertTrue(script.endswith("shopper.py"), f"{rel(p)}: {script}")

    def test_no_hidden_or_binary_content(self):
        for p in FILES:
            self.assertIn(p.suffix, TEXT, rel(p))
            self.assertFalse(p.is_symlink(), rel(p))
            for i, c in enumerate(p.read_text(encoding="utf-8")):  # fails on anything that isn't plain text
                if c in "\n\t" or c == "\u200b" and p.name == "tricky_labels.json":
                    continue
                self.assertFalse(unicodedata.category(c) in {"Cc", "Cf", "Co", "Cn"}, f"{rel(p)}: hidden character U+{ord(c):04X} at {i}")

    def test_the_two_fonts_are_the_published_ones(self):
        """People can't read a font file, so their fingerprints are fixed."""
        got = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in ROOT.rglob("*.woff2") if ".git" not in p.parts}
        self.assertEqual(got, {"hanken-grotesk.woff2": "d13336905b9d4300fcc457ec86a8d1ae52b64ee16fa9e208c6e81e061af51c85", "hedvig-letters-serif.woff2": "ebeed4837936338f221655260bedbe599a015f2d31adbd3d02128d7fd3db83c4"})

    def test_the_pictures_are_the_chosen_ones(self):
        """Fixed fingerprints for the photos, the tab icon and the picture shown when the page is shared."""
        got = {rel(p): p.read_bytes() for p in ROOT.rglob("*") if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".ico"} and ".git" not in p.parts}
        self.assertTrue(got.pop("docs/preview.png").startswith(b"\x89PNG\r\n"))
        listed = {f"docs/photos/{k}.webp": v["sha256"] for k, v in json.loads((ROOT / "web/photos.json").read_text(encoding="utf-8")).items()}
        self.assertEqual({k: hashlib.sha256(v).hexdigest() for k, v in got.items()}, {**listed,
            "docs/photos/icon.png": "523b4cfdb67acecf0eadcb2288f1e0d8ed3dfc83d994dd9de66f3b4c5db327f5",
            "docs/photos/share.jpg": "0430a12df0fdca60b7174a461c5afda395cb90077bfd836621d9c8165b445dd2"})

    def test_links_go_only_to_known_sites(self):
        for p in FILES:
            for url in re.findall(r"https?://[^\s\"'`<>)\]\\;,]+", p.read_text(encoding="utf-8")):
                if "{" in url or "[" in url:
                    continue
                self.assertIn(urlparse(url).netloc, HOSTS, f"{rel(p)}: {url}")

    def test_no_secrets_or_real_people(self):
        for p in FILES:
            if p == Path(__file__).resolve():
                continue
            text = p.read_text(encoding="utf-8")
            self.assertNotRegex(text, r"sk-ant-|ghp_|github_pat_|AKIA[0-9A-Z]{16}|BEGIN [A-Z ]*PRIVATE KEY", rel(p))
            self.assertNotRegex(text, r"[\w.+-]+@(?!v\d)[\w-]+\.(?:com|ca|org|uk|co)\b", f"{rel(p)}: an email address")

    def test_build_checks_are_locked_down(self):
        for p in (ROOT / ".github/workflows").glob("*.yml"):
            text = p.read_text()
            self.assertIn("permissions:\n  contents: read", text)
            self.assertNotIn("pull_request_target", text)
            self.assertNotIn("secrets.", text)
            for use in re.findall(r"uses: (\S+)", text):
                self.assertRegex(use, r"^actions/[\w-]+@[0-9a-f]{40}$")

    def test_web_page_is_current_and_locked_down(self):
        out = subprocess.run([sys.executable, str(ROOT / "tools/build_web.py"), "--check"], capture_output=True, text=True)
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        page = (ROOT / "docs/index.html").read_text(encoding="utf-8")
        policy = re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', page)[1]
        self.assertIn("default-src 'none'", policy)
        shops = set(re.search(r"connect-src ([^;]+)", policy)[1].split())
        self.assertEqual(shops, {"https://goodnessme.ca", "https://lamoisson.com", "https://www.vitacost.com", "https://grasslandbeef.com",
                                 "https://wholefoodearth.com", "https://www.planetorganic.com", "https://www.eversfieldorganic.co.uk", "https://www.metabolics.com", "https://igennus.com"})
        code = page.split("<script>")[1]
        self.assertEqual(code.count("fetch("), 1)  # one place talks to shops, and it sends only search words
        self.assertIn('body: JSON.stringify({ query: searchQuery(keys, country, many) })', code)
        self.assertIn("img-src 'self' https://cdn.shopify.com;", policy)
        # Nobody can use it before ticking the notice, and the tick is never remembered or set for them.
        self.assertLess(code.index('if (!$("agree").checked)'), code.index("const top = Math.max(pillMode"))
        self.assertEqual(re.findall(r'\$\("agree"\)\.checked = ', code), [])
        for words in ("This is experimental", "You're responsible for every food, supplement and household item", "built with AI, which makes mistakes", "It isn't medical advice", "You place and pay for every order"):
            self.assertIn(words, page)
        self.assertNotRegex(code, r"innerHTML|XMLHttpRequest|sendBeacon|WebSocket|EventSource|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|document\.cookie")
        self.assertNotRegex(policy.split("script-src")[1].split(";")[0], r"unsafe|https?:")
        self.assertNotRegex(page, r"<(?:script|link|img|iframe)[^>]+(?:src|href)=[\"']?https?:")

    def test_the_map_page_asks_first_and_sends_little(self):
        page = (ROOT / "docs/map.html").read_text(encoding="utf-8"); policy = re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', page)[1]
        self.assertIn("default-src 'none'", policy)
        self.assertEqual(set(re.search(r"connect-src ([^;]+)", policy)[1].split()), {"https:/" + "/overpass-api.de", "https:/" + "/overpass.kumi.systems", "https:/" + "/nominatim.openstreetmap.org"})
        self.assertNotRegex(policy.split("script-src")[1].split(";")[0], r"unsafe|https?:"); self.assertNotIn("tile.openstreetmap", (ROOT / "docs/index.html").read_text(encoding="utf-8"))
        code = (ROOT / "web/map/map.js").read_text(encoding="utf-8")
        self.assertEqual(code.count("getCurrentPosition"), 1); self.assertIn('$("near").onclick', code); self.assertNotIn("watchPosition", code)
        self.assertIn("lat.toFixed(3)", code)  # about 100 metres, never the exact spot
        self.assertNotRegex(code, r"innerHTML|localStorage|setItem|sendBeacon|WebSocket|insertAdjacentHTML|eval\(")
        self.assertIn("Tell the staff every time", page); self.assertIn("isn’t a review", page)
        self.assertEqual(hashlib.sha256((ROOT / "web/map/leaflet.js").read_bytes()).hexdigest(), LEAFLET)


if __name__ == "__main__":
    unittest.main()
