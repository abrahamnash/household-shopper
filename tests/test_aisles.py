"""The aisles, the basket, the health check and the journal."""
import json, re, shutil, subprocess, sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import shopper as L
load = lambda name: json.loads((ROOT / "web" / name).read_text(encoding="utf-8"))
text = lambda name: (ROOT / "web" / name).read_text(encoding="utf-8")
AISLES, HEALTH, CHECK, MAKERS = load("aisles.json"), load("health.json"), load("check.json"), load("makers.json")["makers"]
JOURNAL = [load(f"journal/{p.name}") for p in (ROOT / "web/journal").glob("*.json")]

# The part of the aisles that decides what may be added, with the form's answers handed in.
RUN = """
const fs=require('fs'),d=JSON.parse(fs.readFileSync(0,'utf8')),dir=process.argv[1],r=f=>fs.readFileSync(dir+'/'+f,'utf8');
let form={place:'CA',switches:[],choices:[],who:[],about:[],other:[],stop:false};
const on=k=>form[k]||[],place=()=>form.place,others=()=>({entries:form.other,stop:form.stop,unsure:[],fix:[]}),today=()=>'2027-01-02';
const S=new Function('on','place','others','today','AISLES','ALERTS','TESTED','SHELVES','ALLERGENS','LIFE','PLAIN','LABEL_WORDS',['gate.js','marks.js','shop.js','supps.js'].map(r).join('')+'const G=makeGate(ALLERGENS,LIFE,PLAIN,LABEL_WORDS);'+r('store.js').split('// Asks each shop')[0]+';return {NEEDS,MORE,SUPPS,CATS,judge,passes,homeFor}')(on,place,others,today,d.aisles,d.alerts,{},d.shelves,d.a,d.l,d.p,d.w);
const shop={CA:'goodnessme.ca',US:'www.vitacost.com',GB:'www.planetorganic.com'};
const node=(title,description)=>({title,vendor:'Maker',handle:'x',tags:[],description,requiresSellingPlan:false,variants:{nodes:[{id:'gid://shopify/ProductVariant/1',title:'Default Title',availableForSale:true,price:{amount:'9.99'}}]}});
const ask=(key,title,description,f={})=>{form={place:'CA',switches:[],choices:[],who:[],about:[],other:[],stop:false,...f};const c=S.judge(key,shop[form.place],node(title,description));return c?(S.passes(c)?'yes':'held'):'not this'};
console.log(JSON.stringify(new Function('S','ask','form',d.code)(S,ask,form)));
"""


def js(code):
    data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), "aisles": AISLES, "shelves": load("shelves.json"), "alerts": load("tested.json")["alerts"], "code": code}
    r = subprocess.run(["node", "-e", RUN, str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[-2000:]
    return json.loads(r.stdout)


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class Aisles(unittest.TestCase):
    def test_every_shelf_holds_things_we_can_look_for(self):
        needs, supps, cats = js("return [Object.keys(S.NEEDS),Object.keys(S.SUPPS),S.CATS.map(c=>c.to)]")
        used = [k for a in AISLES.values() for _, keys in a["cats"] for k in keys]
        self.assertEqual(len(used), len(set(used)))
        self.assertLessEqual(set(used) | {k for a in AISLES.values() for k in a["start"]}, set(needs))
        self.assertEqual(len(cats), len(set(cats)))
        self.assertEqual({k for _, keys in AISLES["supplements"]["cats"] for k in keys}, set(supps))

    def test_the_plain_thing_passes_and_the_sweet_one_does_not(self):
        got = js("""return [ask('x_matcha','Organic Matcha Powder, 30 g','Ingredients: organic green tea powder.'),ask('x_matcha','Vanilla Matcha Latte','Ingredients: matcha, sugar.'),
          ask('x_darkchoc','Dark Chocolate 90%, 80 g','Ingredients: cocoa mass, cocoa butter, cane sugar.'),ask('x_sauerkraut','Raw Sauerkraut, 500 g','Ingredients: cabbage, salt.'),
          ask('x_avooil','Avocado Oil Mayo','Ingredients: avocado oil, egg.'),ask('x_lotion','Body Lotion, Lavender','Ingredients: water, lavender essential oil.'),
          ask('x_lotion','Body Lotion, Fragrance Free, 400 ml','Ingredients: water, glycerin, shea butter.')]""")
        self.assertEqual(got, ["yes", "not this", "held", "yes", "not this", "not this", "yes"])

    def test_beans_are_beans_and_jars_are_not_called_dried(self):
        got = js("""const uk={place:'GB'},say=(k,n)=>{form={place:'GB',switches:[],choices:[],who:[],about:[],other:[],stop:false};const c=S.judge(k,shop.GB,node(n,'A lovely thing.'));return !!(c&&c.dried)};
          return [ask('chickpeas','Profusion Chickpea Fusilli 250g','Organic.',uk),ask('chickpeas','Chickpea & Bean Tagine Ready meal 400g','Organic.',uk),ask('chickpeas','Biona Chickpeas 400g','Organic.',uk),ask('whitebeans','White Bean Hummus','x'),
          say('chickpeas','Bold Bean Queen Chickpeas 570g'),say('chickpeas','Planet Organic Chickpeas 500g')]""")
        self.assertEqual(got, ["not this", "not this", "yes", "not this", False, True])

    def test_every_new_shelf_item_is_what_it_says(self):
        """Names that should and shouldn't get in, for each thing in web/shelves.json."""
        names = json.loads((ROOT / "tests/shelf_names.json").read_text(encoding="utf-8"))
        self.assertEqual(set(names), set(load("shelves.json")["items"]))
        got = js("const t=%s;return Object.entries(t).flatMap(([k,v])=>['CA','GB'].flatMap(c=>[...v.pass.map(n=>[k,n,1,ask(k,n,'',{place:c})]),...v.refuse.map(n=>[k,n,0,ask(k,n,'',{place:c})])]))" % json.dumps(names))
        ok = {(k, n) for k, n, want, said in got if said != "not this"}
        for k, n, want, said in got:
            if want: self.assertIn((k, n), ok)  # in Canada, in Britain or both, as the words differ
            else: self.assertEqual(said, "not this", (k, n))

    def test_baby_and_unsweetened_things_are_not_turned_away(self):
        got = js("""return [ask('x_babywash','Baby Wash Fragrance Free, 400 ml','Ingredients: water, glycerin.'),ask('x_wipes','Baby Wipes Fragrance Free, 60','Ingredients: water.'),ask('x_almondbutter','Almond Butter Unsweetened, 250 g','Ingredients: almonds.'),
          ask('laundry','Laundry Powder Fragrance Free, 1 kg','Ingredients: sodium carbonate.'),ask('x_almondbutter','Sweetened Almond Butter, 250 g','Ingredients: almonds.'),ask('x_babywash','Baby Wash Lavender, 400 ml','Ingredients: water.')]""")
        self.assertEqual(got, ["yes"] * 4 + ["not this"] * 2)

    def test_what_people_eat_is_kept_on_every_shelf(self):
        got = js("""return [ask('x_lamb','Lamb Mince, 400 g','Ingredients: lamb.',{choices:['halal'],place:'GB'}),ask('x_broth','Beef Bone Broth, 500 ml','Ingredients: water, beef bones.',{choices:['no_beef']}),ask('sardines','Sardines in Olive Oil, 120 g','Ingredients: sardines, olive oil, salt.',{choices:['kosher']}),
          ask('sardines','Sardines in Olive Oil, 120 g','Ingredients: sardines, olive oil, salt.',{choices:['vegetarian']}),ask('x_barsoap','Unscented Bar Soap','Ingredients: sodium tallowate, water.',{choices:['vegan']}),ask('omega','Fish Oil Omega-3 1000 mg, 60 softgels','Ingredients: fish oil, gelatin.',{choices:['halal']})]""")
        self.assertEqual(got[2], "yes"); self.assertNotIn("yes", got[:2] + got[3:])

    def test_young_children_and_choking(self):
        got = js("return [['x_brazils','Organic Brazil Nuts, 200 g'],['x_hazelnuts','Organic Hazelnuts, 200 g'],['x_olives','Kalamata Olives, 300 g'],['x_popcorn','Organic Popping Corn, 500 g'],['x_dates','Medjool Dates, 200 g']].map(([k,n])=>ask(k,n,'',{who:['child']}))")
        self.assertEqual(set(got), {"held"})

    def test_allergies_hold_things_back_in_every_aisle(self):
        got = js("""return [ask('x_almonds','Organic Raw Almonds, 200 g','Ingredients: organic almonds.',{switches:['nut_free']}),ask('x_almondbutter','Almond Butter, 250 g','Ingredients: almonds.',{switches:['nut_free']}),
          ask('x_ghee','Grass-Fed Ghee, 300 g','Ingredients: clarified butter (milk).',{switches:['dairy_free']}),ask('x_miso','Organic Miso Paste, 300 g','Ingredients: soybeans, rice, salt.',{switches:['soy_free']}),
          ask('x_sauerkraut','Raw Sauerkraut, 500 g','Ingredients: cabbage, salt. May contain mustard.',{switches:['mustard_free']}),ask('x_barsoap','Unscented Bar Soap','Ingredients: sodium almondate, water.',{switches:['nut_free']}),
          ask('x_chia','Organic Chia Seeds, 300 g','A lovely seed.',{switches:['nut_free']}),ask('x_sauerkraut','Raw Sauerkraut, 500 g','Ingredients: cabbage, salt.',{other:['kiwi'],stop:true})]""")
        self.assertNotIn("yes", got)

    def test_latin_names_and_animal_soaps_are_known(self):
        got = js("""return [ask('hand','Hand Soap Fragrance Free','Ingredients: water, apium graveolens extract.',{other:['celery']}),ask('hand','Hand Soap Fragrance Free','Ingredients: water, lactis proteinum.',{switches:['dairy_free']}),
          ask('hand','Hand Soap Fragrance Free','Ingredients: water, actinidia extract.',{other:['kiwi']}),ask('x_barsoap','Unscented Bar Soap','Ingredients: sodium tallowate, water.',{choices:['vegetarian']}),
          ask('x_broth','Organic Chicken Bone Broth, 500 ml','Ingredients: water, chicken bones, salt.',{choices:['vegetarian']}),ask('x_lotion','Body Lotion, Fragrance Free','Ingredients: water, lanolin, cera alba.',{choices:['vegan']}),
          ask('prenatal','Prenatal Multivitamin, 60 tablets','Ingredients: vitamin A (as palmitate), folate.',{who:['pregnant']}),ask('bcomplex','Vitamin B Complex, 60 capsules','Ingredients: vitamin B6 150 mg, B12.')]""")
        self.assertNotIn("yes", got)

    def test_a_baby_matters_for_food_and_not_for_an_adults_pills(self):
        food, pill, mum = js("""form.who=[];const f=w=>{ask('oil','x','x',{who:w});return [S.homeFor(false).people.length,S.homeFor(true).people.length,S.homeFor(true).people[0].life_stage]};return [f(['baby'])[0],f(['baby'])[1],f(['pregnant'])[2]]""")
        self.assertEqual((food, pill, mum), (2, 1, ["pregnant"]))

    def test_makers_show_proof_and_no_one_is_said_to_endorse_us(self):
        for m in MAKERS:
            self.assertIn(m["aisle"], AISLES)
            self.assertIn(m["cat"], [n for n, _ in AISLES[m["aisle"]]["cats"]], m["name"])
            self.assertLessEqual(set(m["countries"]), {"CA", "US", "GB"})
            for link in [m, *m["marks"], *m["from"]]:
                self.assertTrue(link["url"].startswith("https://"), m["name"])
            self.assertNotRegex(json.dumps(m), r"recommend(s|ed) by|endorse|toxin|cure")
            if m["aisle"] in ("household", "body", "supplements"):
                self.assertTrue(m["marks"], m["name"])


class Tested(unittest.TestCase):
    def test_every_finding_names_its_yardstick_and_source(self):
        data, shelves = load("tested.json"), {n for a in AISLES.values() for n, _ in a["cats"]}
        for t in data["topics"]:
            self.assertLessEqual(set(t["shelves"]), shelves, t["id"])
            self.assertTrue(t["tips"] and t["findings"], t["id"])
            for f in t["findings"]:
                self.assertTrue(f["limit"] and f["caveat"] and f["when"] and f["sources"], f["id"])
                self.assertIn(f["sure"], ("good", "some", "early"))
                self.assertNotRegex(f["what"] + " ".join(f["choose"] + t["tips"]), r"(?i)toxin|poison|dangerous|safe to eat|unsafe")
        for b in data["low"] + data["listed"]:
            self.assertTrue(b["url"].startswith("https://") and b["who"] and b["when"], b["brand"])

    @unittest.skipUnless(shutil.which("node"), "needs Node.js")
    def test_cinnamon_on_the_fda_list_is_held_back(self):
        got = js("""return [ask('x_cinnamon','SWAD Organic Ground Cinnamon, 200 g','Ingredients: cinnamon.'),ask('x_cinnamon','Organic Ceylon Cinnamon, 50 g','Ingredients: cinnamon.'),
          ask('x_herbaltea','Organic Peppermint Tea, 20 bags','Ingredients: peppermint, senna leaf.'),ask('x_seaweed','Hijiki Seaweed, 50 g','Ingredients: seaweed.')]""")
        self.assertEqual(got, ["held", "yes", "not this", "not this"])


class Clinic(unittest.TestCase):
    def test_practitioners_are_real_checked_pages_with_no_praise(self):
        c = load("clinics.json"); areas = {"Digestion", "Hormones", "Energy and sleep", "Mood and stress", "Immune and allergies", "Heart and blood sugar", "Women’s health", "Men’s health", "Children", "Long-term illness", "Healthy ageing"}
        self.assertEqual(len({x["id"] for x in c["list"]}), len(c["list"]))
        for x in c["list"]:
            self.assertIn(x["country"], ("CA", "US", "GB")); self.assertTrue(x["who"] and x["region"] and x["about"], x["name"])
            self.assertLessEqual(set(x["helps_with"]), areas, x["name"])
            self.assertTrue(any(re.search(r"(?i)medical doctor|osteopathic doctor", w["role"]) for w in x["who"]), x["name"])  # Abraham's rule: a medical doctor in every clinic
            self.assertNotRegex(json.dumps(x), r"(?i)naturopath", x["name"])
            for u in ("url", "proof_url"): self.assertTrue(x[u].startswith("https://"), x[u])
            self.assertNotRegex(json.dumps(x), r"(?i)\bbest\b|leading|world.class|\bcures?\b|star rating|\d{3}[- .]\d{3}[- .]\d{4}", x["name"])
        for part in ("licence", "more"):
            for where in ("CA", "US", "GB"): self.assertTrue(c[part][where], (part, where))
        page = re.sub(r"<[^>]+>", "", text("page.html"))
        self.assertIn("Being listed isn’t a recommendation", page); self.assertIn("Nobody pays to be here", page)

    def test_research_is_sourced_plain_and_makes_no_promises(self):
        papers = load("research.json")["list"]; self.assertGreater(len(papers), 120)
        for key in ("url", "pmid"): self.assertEqual(len({p[key].lower() for p in papers}), len(papers))
        for p in papers:
            self.assertRegex(p["url"], r"^https:/" r"/doi\.org/10\."); self.assertRegex(p["pmid"], r"^\d+$")
            self.assertIn(p["sure"], ("good", "some", "early")); self.assertTrue(p["limits"], p["title"])
            self.assertLessEqual(len(p["found"].split()), 36, p["found"])
            self.assertNotRegex(p["found"], r"(?i)\byou should\b|\bcures?\b|miracle|proven to")
        self.assertIn("don’t replace treatment", text("clinic.js")); self.assertNotRegex(text("clinic.js"), r"fetch\(|localStorage|sessionStorage")

    def test_the_whole_check_comes_first(self):
        page = text("page.html"); self.assertLess(page.index('id="checkwhole"'), page.index('id="areas"')); self.assertIn("works best taken whole", page)


class HealthCheck(unittest.TestCase):
    def test_all_twelve_areas_and_71_questions_are_there(self):
        self.assertEqual([a["id"] for a in CHECK], list(HEALTH))
        self.assertEqual(sum(len(a["q"]) for a in CHECK), 71)
        self.assertNotRegex(json.dumps(CHECK), r"(?i)institute|\bIFM\b")

    def test_answers_never_leave_or_stay(self):
        code = text("check.js")
        self.assertNotRegex(code, r"Storage|fetch\(|ask\(s|location|history|cookie")
        self.assertIn('GROUPS = ["switches", "choices", "who", "about", "also", "home", "supps", "easy"];', text("app.js"))

    def test_supplements_are_offered_and_never_added(self):
        offered = {s["key"] for a in HEALTH.values() for s in a["supplements"]}
        self.assertEqual(offered, {"psyllium", "d3", "b12"})
        supps = set(re.findall(r"^  (\w+): \{ label", text("supps.js"), re.M))
        self.assertFalse(supps & {k for a in HEALTH.values() for f in a["foods"] for k in f["shop"]})
        self.assertEqual(text("check.js").count("addToBag("), 1)
        for a in HEALTH.values():
            for s in a["supplements"]:
                self.assertTrue(s["ask_first"] and s["source"])
                self.assertNotRegex(s["why"], r"\d+ ?(mg|mcg|IU|g)\b")

    def test_signs_that_matter_are_answered(self):
        code = text("check.js")
        for words in ("988", "116 123", "999", "911", "answers.mood1 > 0", "answers.breathing2 > 0"):
            self.assertIn(words, code)
        for name, a in HEALTH.items():
            self.assertTrue(a["see_doctor"]["when"] and a["see_doctor"]["source"].startswith("https://"), name)
        self.assertIn("carbon monoxide", " ".join(HEALTH["home"]["see_doctor"]["when"]))

    def test_dinners_exist_and_nothing_promises_a_cure(self):
        meals = set(re.findall(r'\{ id: "(\w+)", kind', text("shop.js")))
        for a in HEALTH.values():
            self.assertLessEqual(set(a["dinners"]), meals)
            self.assertNotRegex(json.dumps([a["habits"], a["foods"], a["supplements"]]), r"(?i)\b(cures?|treats?|heals?|fix(es)?|detox|lose weight|calories)\b")


class Ways(unittest.TestCase):
    """Ways of eating: based on what someone published, never their endorsement."""
    def test_every_way_is_sourced_honest_and_buildable(self):
        ways = json.loads((ROOT / "web/ways.json").read_text(encoding="utf-8"))["ways"]
        meals = {m[0]: m[1] for m in re.findall(r'\{ id: "(\w+)", kind: "(\w+)"', text("shop.js"))}
        oily, foods = {"salmon", "salmonquinoa", "salmonstew", "sardine", "sardinerice"}, {k for a in AISLES["food"]["cats"] for k in a[1]}
        self.assertEqual(len({w["id"] for w in ways}), len(ways))
        for w in ways:
            self.assertEqual(len(set(w["dinners"])), 7, w["id"])
            self.assertLessEqual(set(w["dinners"]), set(meals), w["id"])
            self.assertLessEqual(len(oily & set(w["dinners"])), 2, f"{w['id']}: two oily fish dinners a week at most")
            self.assertTrue(set(w["foods"]) <= foods and all(k.startswith("x_") for k in w["foods"]), w["id"])
            self.assertTrue(w["evidence"] and w["says"] and w["sources"] and all(s["url"].startswith("https://") for s in w["sources"]), w["id"])
            self.assertNotRegex(json.dumps(w), r"(?i)\b(endorse[sd]?|approved by|cures?|heals?|detox|calories|lose weight)\b")
        plants = next(w for w in ways if w["id"] == "daily-dozen")
        self.assertEqual({meals[d] for d in plants["dinners"]}, {"beans"})
        self.assertIn("B12", plants["ask_first"])

    def test_the_page_says_nobody_is_connected_and_warns_about_nuts(self):
        page = text("page.html")
        for words in ("Nobody named here is connected with this site or has endorsed it", "whole nuts to children under 5", "warfarin"):
            self.assertIn(words, page)
        self.assertIn("passes(r.c)", text("ways.js"))


class Journal(unittest.TestCase):
    def test_every_article_shows_its_sources_and_says_how_it_was_written(self):
        self.assertEqual(len(JOURNAL), 21)
        for a in JOURNAL:
            self.assertGreaterEqual(len(a["sources"]), 4, a["slug"])
            linked = set(re.findall(r'href="([^"]+)"', a["body"]))
            self.assertGreaterEqual(len(linked & {s["url"] for s in a["sources"]}), 4, a["slug"])
            page = (ROOT / f"docs/journal/{a['slug']}.html").read_text(encoding="utf-8")
            self.assertIn("Written with AI", page)
            self.assertNotRegex(page, r"<script|<iframe|\son\w+=|\sstyle=|\{\{")

    def test_true_stories_credit_their_pictures_and_claim_no_ties(self):
        told = [a for a in JOURNAL if a["topic"] == "True story"]
        photos = json.loads((ROOT / "web/photos.json").read_text(encoding="utf-8"))
        self.assertEqual(len(told), 7)
        for a in told:
            page, shot = (ROOT / f"docs/journal/{a['slug']}.html").read_text(encoding="utf-8"), photos[a["photo"]]
            self.assertTrue(shot["by"] and shot["source"] in page, a["slug"])
            if shot.get("licence", "").startswith("CC "):
                self.assertIn(f'">{shot["licence"]}</a>, cropped', page, a["slug"])
        makers = next(a for a in told if a["slug"] == "three-makers")
        self.assertIn("We aren’t connected with any of them", makers["body"])


if __name__ == "__main__":
    unittest.main()
