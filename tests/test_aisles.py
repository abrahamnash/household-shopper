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
const S=new Function('on','place','others','today','AISLES','ALERTS','TESTED','SHELVES','KIDS','ALLERGENS','LIFE','PLAIN','LABEL_WORDS',['gate.js','marks.js','shop.js','supps.js','kids.js'].map(r).join('')+'const G=makeGate(ALLERGENS,LIFE,PLAIN,LABEL_WORDS);'+r('store.js').split('// Asks each shop')[0]+';return {NEEDS,MORE,SUPPS,CATS,judge,passes,homeFor,setKid:a=>{kidAge=a}}')(on,place,others,today,d.aisles,d.alerts,{},d.shelves,d.kids,d.a,d.l,d.p,d.w);
const shop={CA:'goodnessme.ca',US:'www.vitacost.com',GB:'www.planetorganic.com'};
const node=(title,description)=>({title,vendor:'Maker',handle:'x',tags:[],description,requiresSellingPlan:false,variants:{nodes:[{id:'gid://shopify/ProductVariant/1',title:'Default Title',availableForSale:true,price:{amount:'9.99'}}]}});
const ask=(key,title,description,f={})=>{form={place:'CA',switches:[],choices:[],who:[],about:[],other:[],stop:false,...f};const c=S.judge(key,shop[form.place],node(title,description));return c?(S.passes(c)?'yes':'held'):'not this'};
console.log(JSON.stringify(new Function('S','ask','form',d.code)(S,ask,form)));
"""


def js(code):
    data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), "aisles": AISLES, "shelves": load("shelves.json"), "kids": load("kids.json"), "alerts": load("tested.json")["alerts"], "code": code}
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
        self.assertEqual({k for _, keys in AISLES["supplements"]["cats"] for k in keys}, set(supps) | set(load("kids.json")["items"]))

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

    def test_wrong_things_seen_on_live_shelves_stay_off(self):
        """Real names found on the wrong shelf in January 2027, and good ones from the same shelf."""
        names = json.loads((ROOT / "tests/shelf_wrong.json").read_text(encoding="utf-8")); rows = [[*k.partition("@")[::2], n, want] for k, v in names.items() for want, ns in (("yes", v["pass"]), ("no", v["refuse"])) for n in ns]
        got = js("return %s.map(([k,c,n])=>!!(S.NEEDS[k][c]?.never||S.NEEDS[k].never).test(n))" % json.dumps(rows))
        for (k, c, n, want), out in zip(rows, got): self.assertEqual(out, want == "no", (k, c, n))
        self.assertEqual(js("return [ask('x_tahini','Organic Cashew Tahini, 250 g','Ingredients: cashews.'),ask('x_kimchi','KimChi Chic Beauty Powder, 5 g',''),ask('oats','Oat Digestives, 200 g','',{place:'GB'})]"), ["not this"] * 3)

    def test_discover_is_honest_and_up_to_date(self):
        d = load("discover.json"); words = json.dumps(d, ensure_ascii=False)
        self.assertNotRegex(words, r"(?i)\bdetox\b|miracle|superfood|\bcures?\b|proven to|guarantee|\d\s?(mg|mcg|IU)\b")
        for group in ("things", "reads", "places", "science", "community"):
            rows = d[group]; self.assertTrue(rows); self.assertEqual(len({x["id"] for x in rows}), len(rows))
            for x in rows:
                if group in ("things", "reads", "places"): self.assertTrue(x["honest"], x["name"])
                if group == "science": self.assertTrue(x["not_yet"] and x["papers"] and all(p["url"].startswith("https://") for p in x["papers"]), x["name"]); self.assertTrue(x["latest"].startswith("https://pubmed.ncbi.nlm.nih.gov/"))
                else: self.assertTrue(x["url"].startswith("https://"), x["name"])
        for x in d["things"]:
            if "closes" in (x.get("stage") or ""): self.assertRegex(x["closes"], r"^2027-\d\d-\d\d$")  # the page hides it after this day
        self.assertIn("x.closes <", text("family.js")); self.assertIn("no doctor has checked", text("family.js"))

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

    def test_childrens_vitamins_are_held_back_unless_everything_is_clear(self):
        D, N = "Ingredients: sunflower oil, vitamin D3. ", " NPN 80001234"
        got = js("""const kid=(age,key,t,d,f)=>{S.setKid(age);return ask(key,t,d,f)},D=%s,N=%s;
          return {good:[kid('a1','k_vitd','Kids Vitamin D3 Drops 400 IU',D+'One drop a day gives 400 IU (10 mcg).'+N),kid('a4','k_vitd','Kids Vitamin D3 Drops 400 IU',D+'One drop a day.'+N),kid('a1','k_acd','Baby and Child Vitamins A, C and D Drops','Ingredients: water, glycerin. From 6 months to 5 years. Each dose: vitamin A 233 mcg, vitamin C 20 mg, vitamin D 10 mcg.',{place:'GB'}),
            kid('a4','k_multi','Kids Multivitamin Chewable Ages 4-8','Ingredients: xylitol, vitamins. Per tablet: vitamin A 300 mcg, vitamin D 400 IU, vitamin C 60 mg, zinc 3 mg.'+N)],
           bad:{noage:kid('','k_vitd','Kids Vitamin D3 Drops 400 IU',D+N),baby:kid('baby','k_vitd','Baby Vitamin D Drops 400 IU',D+N),strong:kid('a1','k_vitd','Kids Vitamin D3 Drops 1000 IU',D+N),perml:kid('a1','k_vitd','Kids Vitamin D3 Drops','400 IU per ml. '+D+N),two:kid('a1','k_vitd','Kids Vitamin D3 Drops 400 IU',D+'Each bottle 2000 IU.'+N),
            weak:kid('a1','k_vitd','Kids Vitamin D3 Drops 100 IU',D+N),nolist:kid('a1','k_vitd','Kids Vitamin D3 Drops 400 IU','Lovely drops.'+N),nonpn:kid('a1','k_vitd','Kids Vitamin D3 Drops 400 IU',D),gummy:kid('a1','k_vitd','Kids Vitamin D3 Gummies 400 IU',D+N),iron:kid('a4','k_multi','Kids Multivitamin Ages 4-8','Ingredients: vitamins, ferrous fumarate. vitamin A 300 mcg, vitamin D 400 IU'+N),
            older:kid('a1','k_vitd','Kids Vitamin D3 Spray 400 IU Ages 4-12',D+N),missing:kid('a4','k_multi','Kids Multivitamin Ages 4-8','Ingredients: vitamins. vitamin A 300 mcg, vitamin D 400 IU, zinc.'+N),zinc:kid('a4','k_multi','Kids Multivitamin Ages 4-8','Ingredients: vitamins. vitamin A 300 mcg, vitamin D 400 IU, zinc 15 mg.'+N),
            soy:kid('a1','k_vitd','Kids Vitamin D3 Drops 400 IU','Ingredients: soybean oil, vitamin D3.'+N,{switches:['soy_free']}),retinol:kid('a1','k_acd','Baby and Child Vitamins A, C and D Drops','Ingredients: water. From 6 months to 5 years. Vitamin A 400 mcg, vitamin C 20 mg, vitamin D 10 mcg.',{place:'GB'})},
           never:[kid('a4','k_vitd','Vitamin D3 4000 IU Softgels',D),kid('a4','k_multi','Kids Immune Multivitamin with Elderberry',D),kid('a4','k_vitd',"Children's Sleep Drops with Vitamin D and Melatonin",D),kid('a4','d3','Kids Vitamin D3 400 IU',D)]}""" % (json.dumps(D), json.dumps(N)))
        self.assertEqual(got["good"], ["yes"] * 4); self.assertEqual(set(got["bad"].values()), {"held"}, got["bad"]); self.assertEqual(set(got["never"]), {"not this"})

    def test_childrens_advice_is_official_and_says_ask_first(self):
        k = load("kids.json"); self.assertIn("Ask a pharmacist, doctor or health visitor first", k["warning"])
        for a in k["advice"]:
            self.assertTrue(a["ask_first"] and a["most_children"])
            for c in ("CA", "US", "GB"): self.assertRegex(a[c]["source"], r"^https:/" r"/(www\.)?(nhs\.uk|canada\.ca|caringforkids\.cps\.ca|healthychildren\.org|gov\.uk|uhsussex\.nhs\.uk)/")
        self.assertLessEqual({"poison_CA", "poison_US", "poison_GB", "lock", "iron"}, {s["id"] for s in k["safety"]})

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
            self.assertTrue(any(re.search(r"(?i)medical doctor|osteopathic doctor|\bGP\b|MBBS", w["role"]) for w in x["who"]), x["name"])  # Abraham's rule: a medical doctor in every clinic (a GP is one)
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

    def test_case_stories_are_kind_balanced_and_never_proof(self):
        cases = load("cases.json")["list"]; self.assertGreaterEqual(sum(c["kind"] != "went well" for c in cases), 4)
        for c in cases:
            self.assertRegex(c["paper"]["url"], r"^https:/" r"/doi\.org/10\."); self.assertTrue(c["catch"] and c["lesson"], c["title"])
            self.assertNotRegex(json.dumps(c), r"(?i)miracle|\bcured\b|\d+ ?(mg|mcg|IU)\b")
        self.assertIn("One person’s story isn’t proof.", text("page.html"))

    def test_things_to_do_with_children_say_the_safety_point(self):
        for a in load("activities.json")["activities"]:
            self.assertTrue(a["safe"] and a["do"] and a["why"], a["name"]); self.assertIn(a["sure"], ("good", "some", "early", "just for fun"))
            if a["sure"] != "just for fun": self.assertTrue(a["source"].startswith("https://"), a["name"])
            if a["where"] == "farm": self.assertRegex(a["safe"].lower(), r"wash|soap", a["name"])

    def test_the_whole_check_comes_first(self):
        page = text("page.html"); self.assertLess(page.index('id="checkwhole"'), page.index('id="areas"')); self.assertIn("works best taken whole", page)


class EatingOut(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "needs Node.js")
    def test_labels_are_fair_and_say_why(self):
        rules, code = json.loads(text("map/rules.json")), text("map/map.js")
        run = "const d=JSON.parse(require('fs').readFileSync(0,'utf8'));const rate=new Function('RULES',d.code+';return rate')(d.rules);console.log(JSON.stringify(d.t.map(rate)))"
        places = [{"amenity": "cafe", "name": "Boba Tea House"}, {"amenity": "cafe", "name": "Joe"}, {"amenity": "restaurant", "cuisine": "greek"}, {"amenity": "restaurant", "cuisine": "greek;burger"}, {"shop": "greengrocer"}, {"amenity": "fast_food"}, {"amenity": "restaurant", "cuisine": "unheard_of"}, {"amenity": "bank"}]
        got = json.loads(subprocess.run(["node", "-e", run], input=json.dumps({"code": code[code.index("const LEVELS"):code.index("const far")], "rules": rules, "t": places}), capture_output=True, text=True).stdout)
        self.assertEqual([g and g["level"] for g in got], ["treat", "care", "easy", "treat", "easy", "treat", "care", None])
        self.assertIn("mug", got[0]["cup"]); self.assertIn("Americano", got[0]["tips"][0])
        for r in [*rules["cuisines"].values(), *rules["kinds"].values()]:
            self.assertIn(r[0], ("easy", "care", "treat")); self.assertTrue(r[1] and r[2])
        self.assertNotRegex(json.dumps(rules), r"(?i)toxic|detox|\bcures?\b|guilt|clean eating|bad food|junk")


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
        self.assertEqual(len(JOURNAL), 28)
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
