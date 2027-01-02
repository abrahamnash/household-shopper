"""The web page's planner: whatever is asked for, nothing goes in a cart unless the Python checker also passes it."""
import datetime as dt, json, random, shutil, subprocess, sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import shopper as L

RUN = """
const fs=require('fs'),d=JSON.parse(fs.readFileSync(0,'utf8')),dir=process.argv[1];
const S=new Function(fs.readFileSync(dir+'/gate.js','utf8')+fs.readFileSync(dir+'/marks.js','utf8')+fs.readFileSync(dir+'/shop.js','utf8')+';return {makeGate,consider,plan,searches,carts,cartLink,searchQuery,SHOPS,labelFrom,sizeOf,pageText}')();
const g=S.makeGate(d.a,d.l,d.p,d.w);
console.log(JSON.stringify(d.cases.map(([h,o,noise])=>{const keys=S.searches(h,o),f={};
 for(const k of keys)f[k]=d.items.filter(x=>S.SHOPS[x.shop].country===h.country&&(x.key===k||noise)).map(x=>S.consider(g,h,k,x.shop,x.node,'2026-12-27')).filter(Boolean);
 const p=S.plan(f,h,o,{},g);
 return {keys,near:p.nearby,local:p.local,much:p.much,total:p.total,limit:p.limit,over:p.over,meals:p.meals.map(m=>m.id),lines:p.lines.map(l=>({key:l.key,n:l.n,later:l.later,id:l.c.id,shop:l.c.shop,price:l.c.price,note:l.c.note})),links:Object.entries(S.carts(p.lines)).map(([s,l])=>S.cartLink(s,l)),query:S.searchQuery(keys)}})));
"""
EVERYTHING = json.loads((ROOT / "evals/shop_listings.json").read_text(encoding="utf-8"))["items"]
LISTINGS = [x for x in EVERYTHING if not x["node"]["handle"].startswith("supp")]
PILLS = [x for x in EVERYTHING if x["node"]["handle"].startswith("supp")]
BY_ID = {x["node"]["variants"]["nodes"][0]["id"].split("/")[-1]: x for x in EVERYTHING}


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class Planner(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        rng = random.Random(3)
        cls.cases = []
        for _ in range(400):
            sw = rng.sample([*L.SWITCHES, *L.CHOICES], rng.randint(0, 4))
            h = {"country": rng.choice(["CA", "US"]), "switches": sw,
                 "people": [{"name": "You", "age": 30, "allergies": rng.choice([[], [], ["kiwi"], ["celery"]]), "life_stage": rng.choice([[], ["pregnant"]])}]}
            o = {"people": rng.randint(1, 5), "weeks": rng.choice([1, 2, 30 / 7]), "dinners": rng.randint(1, 30), "budget": rng.choice([40, 120, 200, 400, 1200]), "care": rng.randint(0, 2),
                 "breakfast": rng.random() < .7, "lunch": rng.random() < .7, "home": rng.sample(["dish", "laundry", "tp"], rng.randint(0, 3))}
            cls.cases.append((h, o, rng.random() < .3))
        data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), "cases": cls.cases, "items": LISTINGS}
        r = subprocess.run(["node", "-e", RUN, str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True)
        assert r.returncode == 0, r.stderr[-2000:]
        cls.out = json.loads(r.stdout)

    def test_everything_in_a_cart_passes_the_python_checker(self):
        seen = 0
        for (h, o, _), p in zip(self.cases, self.out):
            for line in p["lines"]:
                n = BY_ID[line["id"]]["node"]
                v = n["variants"]["nodes"][0]["title"]
                name = n["title"] + ("" if v == "Default Title" else ", " + v)
                got = L.check_item({"name": name, "ingredients": "", "kind": "household" if line["key"] in ("dish", "laundry", "tp") else "plain_food",
                                    "page_text": n["description"], "label_source": "x", "label_checked": "2026-12-27",
                                    "label_market": h["country"]}, h, dt.date(2026, 12, 27))
                # The whole description is read here with no ingredient list, so only a definite "keep out" is a contradiction.
                self.assertNotEqual(got.verdict, "BLOCK", (name, h["switches"], got.reasons))
                seen += 1
        self.assertGreater(seen, 2000)

    def test_carts_hold_the_right_things_from_the_right_country(self):
        for (h, o, _), p in zip(self.cases, self.out):
            for line in p["lines"]:
                self.assertEqual(BY_ID[line["id"]]["key"], line["key"])
                self.assertEqual(h["country"] == "US", line["shop"] in ("www.vitacost.com", "grasslandbeef.com"))
                self.assertGreaterEqual(line["n"], 1)
            for link in p["links"]:
                self.assertRegex(link, r"^https://[\w.]+/cart/\d+:\d+(,\d+:\d+)*\?storefront=true$")

    def test_only_food_that_spoils_is_topped_up_and_only_in_a_month(self):
        eggs = {"shop": "lamoisson.com", "key": "eggs", "node": {"title": "Pasture Raised Eggs, 12 Count", "vendor": "V", "handle": "x", "description": "Eggs.", "variants": {"nodes": [{"id": "a/9", "title": "Default Title", "availableForSale": True, "price": {"amount": "6"}}]}}}
        cases = [({"country": "CA", "switches": [], "people": [{"name": "You", "age": 30}]}, {"people": 2, "weeks": w, "dinners": round(7 * w), "budget": 2000, "care": 1, "breakfast": True, "lunch": True, "home": ["tp"]}, False) for w in (1, 2, 30 / 7)]
        data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), "cases": cases, "items": [x for x in LISTINGS if x["key"] != "eggs"] + [eggs]}
        out = json.loads(subprocess.run(["node", "-e", RUN, str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True).stdout)
        later = {(x["key"], round(o["weeks"])) for (h, o, _), p in zip(cases + self.cases, out + self.out) for x in p["lines"] if x["later"]}
        self.assertLessEqual({k for k, _ in later}, {"eggs", "yogurt", "tofu"})
        self.assertIn("eggs", {k for k, _ in later})
        self.assertEqual({w for _, w in later}, {4})

    def test_a_longer_shop_buys_more(self):
        def cost(weeks, dinners):
            h = {"country": "CA", "switches": [], "people": [{"name": "You", "age": 30}]}
            o = {"people": 2, "weeks": weeks, "dinners": dinners, "budget": 5000, "care": 1, "breakfast": True, "lunch": True, "home": ["tp"]}
            data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), "cases": [(h, o, False)], "items": LISTINGS}
            return json.loads(subprocess.run(["node", "-e", RUN, str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True).stdout)[0]["total"]
        week, two, month = cost(1, 7), cost(2, 14), cost(30 / 7, 30)
        self.assertLess(week * 1.2, two)
        self.assertLess(two * 1.5, month)
        self.assertLess(month, week * 4.3)

    def test_enough_is_bought_even_when_a_shop_hides_the_size(self):
        node = {"title": "Valley - Organic Chicken Legs, Back Attached", "vendor": "Valley", "handle": "x", "description": "Organic.",
                "variants": {"nodes": [{"id": "a/9", "title": "Default Title", "availableForSale": True, "price": {"amount": "16.51"}}]}}
        h = {"country": "CA", "switches": [], "people": [{"name": "You", "age": 30}]}
        o = {"people": 4, "weeks": 30 / 7, "dinners": 30, "budget": 5000, "care": 1, "breakfast": True, "lunch": True, "home": []}
        items = [x for x in LISTINGS if x["key"] != "chicken"] + [{"shop": "lamoisson.com", "key": "chicken", "node": node}]
        data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), "cases": [(h, o, False)], "items": items}
        got = json.loads(subprocess.run(["node", "-e", RUN, str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True).stdout)[0]
        line = next(x for x in got["lines"] if x["key"] == "chicken")
        self.assertEqual(line["n"], 9)  # 9 chicken dinners for 4 people is 6.6 kg, and a usual pack is 800 g
        self.assertIn("Pack size not shown", line["note"])

    def test_food_a_shop_only_sells_in_its_stores_never_goes_in_a_cart(self):
        """Seen live on 1 January 2027: three shops' carts took chilled food that they don't deliver, without a word."""
        for (h, o, _), p in zip(self.cases, self.out):
            for x in p["lines"]:
                if x["shop"] == "goodnessme.ca":
                    self.assertNotIn(x["key"], ("eggs", "beef", "chicken", "tofu", "yogurt", "berries", "spinach", "broccoli", "peas"))
        def one(shop, **extra):
            node = {"title": "Brown Rice, 1 kg", "vendor": "V", "handle": "x", "description": "Brown rice.", "variants": {"nodes": [{"id": "a/1", "title": "Default Title", "availableForSale": True, "price": {"amount": "5"}}]}, **extra}
            country = "GB" if shop.endswith("organic.com") else "CA"
            case = ({"country": country, "switches": [], "people": [{"name": "You", "age": 30}]}, {"people": 2, "weeks": 1, "dinners": 7, "budget": 400, "care": 1, "breakfast": False, "lunch": False, "home": []}, False)
            need = [{"shop": shop, "key": k, "node": {**node, "title": t, "description": t, "tags": []}} for k, t in (("quinoa", "Quinoa, 500 g"), ("blackbeans", "Black Beans, 540 mL can"), ("chickpeas", "Chickpeas, 540 mL can"), ("coconut", "Coconut Milk, 400 mL can"))]
            data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), "cases": [case], "items": need + [{"shop": shop, "key": "rice", "node": node}]}
            return json.loads(subprocess.run(["node", "-e", RUN, str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True).stdout)[0]
        self.assertIn("rice", {x["key"] for x in one("lamoisson.com")["lines"]})
        for shop, extra in (("lamoisson.com", {"tags": ["magasin-seulement"]}), ("www.planetorganic.com", {"tags": ["CATEGORY:in-store-only"]}), ("goodnessme.ca", {"tags": ["in-store"]}), ("lamoisson.com", {"description": "In-Store Only. Brown rice."})):
            self.assertNotIn("rice", {x["key"] for x in one(shop, **extra)["lines"]}, (shop, extra))

    def test_chilled_food_no_cart_can_bring_is_listed_with_an_amount(self):
        case = ({"country": "CA", "switches": [], "people": [{"name": "You", "age": 30}]}, {"people": 2, "weeks": 1, "dinners": 7, "budget": 400, "care": 1, "breakfast": True, "lunch": True, "home": []}, False)
        egg_free = ({**case[0], "switches": ["egg_free"]}, case[1], False)
        data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), "cases": [case, egg_free], "items": LISTINGS}
        got, without = json.loads(subprocess.run(["node", "-e", RUN, str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True).stdout)
        self.assertIn("eggs", got["local"]); self.assertRegex(got["much"]["eggs"], r"^\d+$"); self.assertEqual(set(got["much"]), set(got["local"]))  # every food to buy nearby says how much
        self.assertNotIn("eggs", without["local"])

    def test_marks_are_read_strictly(self):
        """Phrases seen in real shops. A mark counts only when the shop says the product itself has it."""
        cases = [("home", "It is EWG verified, Ecocert, and vegan.", ["ewg", "ecocert"]), ("home", "Its EWG VERIFIED™, vegan and cruelty-free formula", ["ewg"]),
                 ("home", "Free of potential endocrine disruptors according to the EWG.", []), ("home", "This is not EWG Verified", []), ("home", "made with EWG Verified ingredients", []), ("home", "EWG rated A", []), ("home", "EWG verified. Ingredients: Water", ["ewg"]), ("home", "Vegan EWG Verified™ Ingredients: Water", ["ewg"]),
                 ("home", "Safer Choice - Meets U.S. EPA Safer Product Standards", ["safer"]), ("home", "a safer choice for your family", []), ("home", "made safe for kids", []), ("home", "MADE SAFE® certified", ["madesafe"]),
                 ("home", "ECOLOGO® certified: biodegradable", ["ecologo"]), ("home", "Made with Regenerative Organic Certified® Oils", []), ("home", "certified organic plant extracts", []),
                 ("food", "USDA Organic Non GMO Project Verified", ["organic", "nongmo"]), ("food", "formulated with certified organic plant extracts", []), ("food", "raised in a natural and truly regenerative way", []), ("food", "Regenerative Organic Certified", ["roc"]),
                 ("food", "Every batch is third-party tested for purity and heavy metals.", ["metals"]), ("food", "Heavy metal tested matcha", ["metals"]), ("food", "Not tested for heavy metals", []), ("food", "Free of heavy metals", []), ("food", "Lab tested for mycotoxins and mold", ["mould"]), ("supp", "Tested for microplastics", ["plastics"]), ("food", "Tested for taste. Our tea has heavy metals data", []),
                 ("food", "Clean Label Project Certified", ["cleanlabel"]), ("food", "we love a clean label project", []), ("food", "OU Kosher certified", ["kosher"]), ("food", "Kosher salt", []), ("food", "Halal certified", ["halal"]), ("home", "OEKO-TEX® Standard 100 cotton", ["oekotex"]), ("home", "Leaping Bunny, plastic-free packaging", ["bunny", "packaging"]), ("home", "Zero Plastic Inside", ["zero"]),
                 ("food", "Organic Kosher BPA free lining", ["bpa"]), ("food", "The lowest mercury limit of any salmon brand", ["mercury"]), ("food", "NSF Certified Gluten Free", ["gf"]), ("food", "Certified DE-ÖKO-006", ["organic"]), ("food", "Organic. IE-ORG-02 EU Agriculture", ["organic"]), ("food", "Ocean Wise recommended", ["oceanwise"]), ("food", "part of an ocean wise lifestyle", []), ("home", "EU Ecolabel", ["euflower"]), ("home", "COSMOS Natural certified", ["cosmos"]), ("home", "pink cosmos flowers", []), ("home", "It has the Allergy UK Seal of Approval", ["allergyuk"]), ("home", "for allergy sufferers in the UK", []), ("home", "certified by the Nordic Swan", ["nordic"]),
                 ("supp", "NSF Certified Gluten Free", ["gf"]), ("supp", "THR 02231/0004", ["thr"]), ("supp", "Lots of THROAT care", []), ("supp", "NSF Certified for Sport", ["tested"]), ("supp", "NSF® Certified Sport", ["tested"]), ("supp", "IFOS-certified. Third-party tested", ["tested"]), ("supp", "Third Party Tested", ["says-tested"]), ("supp", "Nice bottle", [])]
        run = "const fs=require('fs');const f=new Function(fs.readFileSync(process.argv[1],'utf8')+';return marksOn')();console.log(JSON.stringify(JSON.parse(fs.readFileSync(0,'utf8')).map(([a,t])=>f(t,a).map(m=>m.id))))"
        got = json.loads(subprocess.run(["node", "-e", run, str(ROOT / "web/marks.js")], input=json.dumps([c[:2] for c in cases]), capture_output=True, text=True).stdout)
        for c, g in zip(cases, got):
            self.assertEqual(g, c[2], c[1])

    def test_verified_cleaners_win_but_never_beat_the_checker(self):
        def item(i, title, price, text):
            return {"shop": "goodnessme.ca", "key": "dish", "node": {"title": title, "vendor": "V", "handle": str(i), "description": text, "variants": {"nodes": [{"id": f"a/{i}", "title": "Default Title", "availableForSale": True, "price": {"amount": price}}]}}}
        items = [item(1, "Plain Dish Soap Unscented, 700 mL", "7.00", "Ingredients: Water, Salt"), item(2, "Aspen Dish Soap Unscented, 700 mL", "9.00", "It is EWG verified. Ingredients: Water, Salt"),
                 item(3, "Almond Dish Soap Unscented, 700 mL", "5.00", "EWG Verified. Ingredients: Water, Prunus Amygdalus Dulcis (Sweet Almond) Oil")]
        def pick(care, switches):
            h = {"country": "CA", "switches": switches, "people": [{"name": "You", "age": 30}]}
            o = {"people": 2, "weeks": 1, "dinners": 1, "budget": 500, "care": care, "breakfast": False, "lunch": False, "home": ["dish"]}
            data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), "cases": [(h, o, False)], "items": items}
            r = subprocess.run(["node", "-e", RUN, str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True)
            return next(x["id"] for x in json.loads(r.stdout)[0]["lines"] if x["key"] == "dish")
        self.assertEqual(pick(1, ["nut_free"]), "2")  # the almond one is verified and cheaper, but this house avoids nuts
        self.assertEqual(pick(0, ["nut_free"]), "1")  # lowest cost means lowest cost

    def test_praise_only_where_it_makes_sense(self):
        """Seen live: coconut milk called wild, and a cleaner called glass because it cleans glass."""
        run = "const fs=require('fs'),d=JSON.parse(fs.readFileSync(0,'utf8'));const S=new Function(['gate','marks','shop'].map(f=>fs.readFileSync(process.argv[1]+'/'+f+'.js','utf8')).join('')+';return {makeGate,consider}')();const g=S.makeGate(d.a,d.l,d.p,d.w);console.log(JSON.stringify(d.c.map(([k,t,x])=>S.consider(g,{country:'CA',people:[]},k,'goodnessme.ca',{title:t,vendor:'V',handle:'h',description:x,variants:{nodes:[{id:'a/1',title:'Default Title',price:{amount:'5'}}]}},'2026-12-27').good)))"
        cases = [["coconut", "Coconut Milk, 400 mL", "From wild gardens."], ["salmon", "Wild Pink Salmon, 160 g", "Wild."], ["cleaner", "All Purpose Cleaner Unscented, 800 mL", "Shines glass."]]
        data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), "c": cases}
        r = subprocess.run(["node", "-e", run, str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True)
        self.assertEqual(json.loads(r.stdout), [[], ["wild"], ["fragrance-free"]])

    def test_best_from_every_shop_uses_more_shops_when_it_pays(self):
        def item(i, shop, key, title, price):
            return {"shop": shop, "key": key, "node": {"title": title, "vendor": "V", "handle": str(i), "description": "Ingredients: Water, Salt", "variants": {"nodes": [{"id": f"a/{i}", "title": "Default Title", "availableForSale": True, "price": {"amount": price}}]}}}
        items = [item(1, "goodnessme.ca", "dish", "Dish Soap Unscented, 700 mL", "9.00"), item(2, "lamoisson.com", "dish", "Dish Soap Unscented, 700 mL", "6.00"), item(3, "goodnessme.ca", "hand", "Hand Soap Unscented, 500 mL", "6.00"), item(4, "lamoisson.com", "hand", "Hand Soap Unscented, 500 mL", "9.00")]
        base = {"people": 1, "weeks": 1, "dinners": 1, "budget": 500, "care": 1, "breakfast": False, "lunch": False, "home": ["dish", "hand"]}
        h = {"country": "CA", "people": [{"name": "You", "age": 30}]}
        data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), "cases": [(h, base, False), (h, {**base, "mix": True}, False)], "items": items}
        one, both = json.loads(subprocess.run(["node", "-e", RUN, str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True).stdout)
        self.assertEqual((len(one["links"]), len(both["links"])), (1, 2))
        self.assertEqual({x["id"] for x in both["lines"]}, {"2", "3"})

    def test_reads_pack_sizes(self):
        code = "const fs=require('fs');const S=new Function(fs.readFileSync(process.argv[1],'utf8')+';return sizeOf')();console.log(JSON.stringify(JSON.parse(process.argv[2]).map(x=>S(...x))))"
        asked = [["Hens, 6 Extra Large Eggs", "count"], ["Eggs, 12 one", "count"], ["Large Eggs, 12", "count"], ["Tissue, 12 Double Rolls", "count"], ["Oats, 32 oz (907 g)"], ["Beef - 1 lb."], ["Beans, 540ml"]]
        r = subprocess.run(["node", "-e", code, str(ROOT / "web/shop.js"), json.dumps(asked)], capture_output=True, text=True)
        self.assertEqual(json.loads(r.stdout), [6, 12, 12, 12, 907, 454, 540], r.stderr)

    def test_budget_is_kept_or_flagged(self):
        for (h, o, _), p in zip(self.cases, self.out):
            self.assertAlmostEqual(p["total"], sum(x["price"] * (x["n"] + x["later"]) for x in p["lines"]), places=2)
            self.assertEqual(p["over"], p["total"] > o["budget"] * .8)

    def test_shops_are_never_told_about_allergies(self):
        for (h, o, _), p in zip(self.cases, self.out):
            for word in ("kiwi", "celery", "allerg", "pregnan", "coeliac", "free of", "nut", "dairy", "egg_free"):
                self.assertNotIn(word, p["query"].replace("coconut", ""))


RUN_PILLS = """
const fs=require('fs'),d=JSON.parse(fs.readFileSync(0,'utf8')),dir=process.argv[1];
const S=new Function(['gate','marks','shop','supps'].map(f=>fs.readFileSync(dir+'/'+f+'.js','utf8')).join('')+';return {makeGate,considerSupp,planSupps,suppKeys,SUPPS,SHOPS,strength,pills}')();
const g=S.makeGate(d.a,d.l,d.p,d.w),out=[];
for(const [h,o] of d.cases){const f={};for(const k of S.suppKeys(h,Object.keys(S.SUPPS)))f[k]=d.items.filter(x=>S.SHOPS[x.shop].country===h.country).map(x=>S.considerSupp(g,h,k,x.shop,x.node,'2026-12-27')).filter(Boolean);
 const p=S.planSupps(f,h,o);out.push({keys:Object.keys(f),over:p.over,total:p.total,lines:p.lines.map(l=>({key:l.key,name:l.c.name,id:l.c.id}))})}
console.log(JSON.stringify({out,s:[S.strength('125 mcg (5,000 IU)','iu'),S.strength('Vitamin D3 1000IU','iu'),S.strength('100 mcg','iu'),S.strength('Zinc - 25 mg Pure','mg'),S.strength('Zinc','mg')],n:[S.pills('240 Capsules'),S.pills('120SG'),S.pills('60 V-Caps'),S.pills('500 + 50 Capsule')]}));
"""


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class Supplements(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        rng = random.Random(8)
        cls.cases = [({"country": rng.choice(["CA", "US"]), "switches": rng.sample([*L.SWITCHES, *L.CHOICES], rng.randint(0, 3)), "people": [{"name": "You", "age": 30}]},
                      {"budget": rng.choice([30, 100, 300]), "care": rng.randint(0, 2)}) for _ in range(200)]
        data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), "cases": cls.cases, "items": PILLS}
        r = subprocess.run(["node", "-e", RUN_PILLS, str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True)
        assert r.returncode == 0, r.stderr[-2000:]
        cls.res = json.loads(r.stdout)

    def test_reads_strength_and_count(self):
        self.assertEqual(self.res["s"], [5000, 1000, 4000, 25, None])
        self.assertEqual(self.res["n"], [240, 120, 60, 500])

    def test_nothing_too_strong_or_for_children(self):
        names = {x["name"] for p in self.res["out"] for x in p["lines"]}
        self.assertGreater(len(names), 8)
        for n in names:
            self.assertNotRegex(n, r"5,000 IU|50 mg|(?i:gumm|melatonin|kids)")

    def test_allergies_and_choices_still_hold(self):
        for (h, _), p in zip(self.cases, self.res["out"]):
            on = set(h["switches"])
            if on & {"fish_free", "vegan", "vegetarian"}:
                self.assertNotIn("omega", p["keys"])
            for x in p["lines"]:
                n = BY_ID[x["id"]]["node"]
                got = L.check_item({"name": x["name"], "ingredients": n["description"].replace("NPN", ""), "label_from": "pack", "label_source": "x",
                                    "label_checked": "2026-12-27", "label_market": h["country"]}, h, dt.date(2026, 12, 27))
                self.assertNotEqual(got.verdict, "BLOCK", (x, on, got.reasons))


if __name__ == "__main__":
    unittest.main()
