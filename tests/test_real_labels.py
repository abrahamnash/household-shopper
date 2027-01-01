"""Real labels the checker once cleared by mistake, and the traps found by attacking it. Each one goes through both copies and through the page's own reading of a shop listing."""
import datetime as dt, json, random, shutil, subprocess, sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import shopper as L

DAY = "2026-12-27"
SHOP = {"CA": "goodnessme.ca", "US": "www.vitacost.com", "GB": "www.planetorganic.com"}
RUN = """const fs=require('fs'),d=JSON.parse(fs.readFileSync(0,'utf8')),dir=process.argv[1];
const S=new Function(['gate','marks','shop','supps','cook'].map(f=>fs.readFileSync(dir+'/'+f+'.js','utf8')).join('')+';return {makeGate,consider,considerSupp,NEEDS,SUPPS,SHOPS,FRESH,DAILY,plan,searches,recipeFor,labelFrom,dinnersFor}')();
S.NEEDS.any={label:'Any',q:'x',must:/./,any:true};S.NEEDS.anysupp=S.SUPPS.anysupp={label:'Any',q:'x',must:/./,not:/$^/,care:'',more:''};
const g=S.makeGate(d.a,d.l,d.p,d.w);"""


def js(body, **data):
    data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), **data}
    r = subprocess.run(["node", "-e", RUN + f"console.log(JSON.stringify((()=>{{{body}}})()));", str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[-2000:]
    return json.loads(r.stdout)


def home(switch=None, typed=(), country="CA"):
    return {"country": country, "switches": [switch] if switch else [], "people": [{"name": "You", "age": 30, "allergies": list(typed)}]}


def listings(rows, supp=False):
    """rows: (switch, title, description, country, typed allergies). Returns the page's verdict on each."""
    jobs = [{"h": home(s, typed, c), "shop": SHOP[c], "node": {"title": t, "vendor": "V", "handle": "h", "description": x, "variants": {"nodes": [{"id": "a/1", "title": "Default Title", "price": {"amount": "5"}}]}}} for s, t, x, c, typed in rows]
    return js(f"return d.jobs.map(j=>S.{'considerSupp' if supp else 'consider'}(g,j.h,'{'anysupp' if supp else 'any'}',j.shop,j.node,'{DAY}').verdict)", jobs=jobs)


# Copied exactly from Open Food Facts (openfoodfacts.org, Open Database License), with the barcode.
REAL = [("0049022802490", "US", "soy_free", "Ingredients: sugar, hydrogenated palm kernel oil, cocoa processed with alkali reduced mineral whey, soylecithin (an emulsifier), enriched wheat flour (wheat flour, niacin reduced iron, thiamine mononitrate, riboflavin, folic acid), salt, milk, nonfat dry"),
        ("0073490152771", "US", "wheat_free", "Cake meal, sugar, tapioca starch."), ("0073490152771", "US", "coeliac", "Cake meal, sugar, tapioca starch."),
        ("3592860010147", "CA", "corn_free", "Eau, sucre, mangue (18 %), épices (contient de la _moutarde_), sel, amidon modifié (E1422), stabilisants (gomme de xanthane, pectine), régulateur d'acidité (acide citrique), antioxydant (extrait de thé)."),
        ("20114626", "CA", "nut_free", "sucre, noisettes entières 27%, beurre de cacao, crème en poudre, pâte de cacao, poudre de lait entier, matière grasse butyrique, émulsifiant(lécithine de soja), extrait de vanille. Cacao: 30% minimum. Peut contenir des traces d'arachides, d'autres fruits à coque, de gluten et d'œuf.")]
TRAPS = {  # what slipped through, then the switch and the words it was hidden in
    "words glued together": [("soy_free", "soyprotein"), ("egg_free", "wholeegg"), ("fish_free", "fishsauce"), ("coeliac", "oatcakes"), ("coeliac", "maltextract"), ("wheat_free", "shortbread"), ("dairy_free", "buttercream"), ("corn_free", "cornsyrup"), ("shellfish_free", "clamjuice"), ("nut_free", "mixednuts"), ("sulphite_free", "sulphurdioxide")],
    "lines run together by the shop": [("egg_free", "Sea SaltEggs"), ("coeliac", "SugarOats"), ("fish_free", "SaltCod"), ("dairy_free", "SaltButter"), ("egg_free", "SALTEggs")],
    "footnote numbers": [("dairy_free", "milk¹"), ("coeliac", "oats1"), ("wheat_free", "spelt³"), ("egg_free", "12eggs"), ("coeliac", "flocons d'avoine¹")],
    "a word over two lines": [("nut_free", "al-\nmonds"), ("sesame_free", "se-\nsame"), ("dairy_free", "but-\nter")],
    "hidden or look-alike letters": [("dairy_free", "mi\ufefflk"), ("dairy_free", "mі" + "lk"), ("egg_free", "еggs"), ("dairy_free", "mılk"), ("dairy_free", "ᴍɪʟᴋ"), ("dairy_free", "mi&#8203;lk")],
    "web page leftovers": [("wheat_free", "bl&eacute;"), ("dairy_free", "cr&egrave;me"), ("egg_free", "&oelig;ufs"), ("wheat_free", "bl&#233;"), ("wheat_free", "bl&amp;eacute;"), ("wheat_free", "bl&#xE9;")],
    "words in other languages": [("nut_free", "fruits à coques"), ("nut_free", "fruits à écales"), ("nut_free", "haselnüsse"), ("nut_free", "almendras"), ("dairy_free", "Milchpulver"), ("dairy_free", "melk"), ("egg_free", "huevos"), ("egg_free", "uova"), ("coeliac", "Weizenmehl"), ("coeliac", "trigo"), ("fish_free", "pescado"), ("shellfish_free", "camarones"), ("mustard_free", "senape"), ("soy_free", "sojalecithine"), ("corn_free", "amidon modifié")],
    "names used in Canada, the USA or the UK": [("nut_free", "pinenuts"), ("nut_free", "cobnuts"), ("nut_free", "monkey nuts"), ("wheat_free", "graham crumbs"), ("sulphite_free", "INS 223"), ("sulphite_free", "sulfured molasses"), ("coeliac", "Marmite"), ("dairy_free", "half & half"), ("fish_free", "marine collagen")],
    "free from something else": [("egg_free", "Pasteurised egg free range"), ("dairy_free", "milk free from added hormones")]}
NOT_FREE = [("nut_free", "We cannot guarantee that any of our products are completely nut free."), ("nut_free", "Not made in a nut-free facility."), ("dairy_free", "This product is NOT dairy-free."), ("egg_free", "Egg Free: No"), ("dairy_free", "Dairy Free: No Nut Free: Yes"), ("sesame_free", "This isn’t sesame free."), ("nut_free", "Almost nut free.")]
NO_CLAIM = ["This product is not certified gluten free.", "Gluten Free: No", "Try our gluten free range too.", "Not suitable for a gluten free diet.", "Serve with gluten free bread.", "Looking for gluten free? See our other oats."]


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class RealLabels(unittest.TestCase):
    def kept_out(self, rows, **kw):
        for row, got in zip(rows, listings(rows, **kw)):
            self.assertNotEqual(got, "OK", row)

    def test_labels_that_once_slipped_through(self):
        self.kept_out([(s, "Product 300 g", "Tasty and good. Ingredients: " + text, c, ()) for _, c, s, text in REAL])
        for code, c, s, text in REAL:
            i = {"name": "Product", "ingredients": text, "page_text": text, "label_market": c, "label_source": "x", "label_checked": DAY}
            self.assertNotEqual(L.check_item(i, home(s, country=c), dt.date.fromisoformat(DAY)).verdict, "OK", (code, s))

    def test_traps(self):
        self.kept_out([(s, "Product 300 g", f"Tasty. Ingredients: Rice, {w}, salt", "CA", ()) for rows in TRAPS.values() for s, w in rows])

    def test_a_denied_free_from_is_not_a_promise(self):
        self.kept_out([(s, "Product 300 g", "Ingredients: Rice, salt. " + t, "CA", ()) for s, t in NOT_FREE])
        self.kept_out([("coeliac", "Rolled Oats 500 g", "Ingredients: Rolled oats. " + t, "CA", ()) for t in NO_CLAIM])
        self.kept_out([("coeliac", "Product", "Ingredients: Gluten free oats, lentil flour, salt", "CA", ()), ("coeliac", "Product", "Ingredients: Gluten free cornflakes, oats, salt", "CA", ())])

    def test_the_whole_label_is_read(self):
        long = "Ingredients: " + ", ".join(["rice", "salt"] * 420) + ", "
        self.kept_out([("dairy_free", "Product", "Ingredients: Rice, salt Nutrition Facts Calories 100 Contains: Milk.", "CA", ()), ("nut_free", "Product", "Ingredients: Rice, salt Nutrition Facts Calories 100 Packaged in a facility that handles peanuts", "CA", ()),
                       ("dairy_free", "Product", "Ingredients: Rice Nutrition Facts Calories 100 Peut contenir du lait", "CA", ()), ("mustard_free", "Product", "Ingredients: Beef, Prepared Horseradish, spices, salt", "US", ()),
                       ("mustard_free", "Product", "Ingredients: Chicken, spices, salt. Ingredients: Milk, sugar.", "US", ()), ("mustard_free", "Product", "Ingredients: Rice, spices. Ingredients We love them.", "US", ()),
                       ("coeliac", "Product", "A Ingredients: Lentil flour, salt. B Ingredients: Rice, salt.", "CA", ()), ("vegan", "Product", "A Ingredients: Chicken, salt. B Ingredients: Rice.", "CA", ()),
                       ("vegan", "Product", "A Ingredients: Rice. May contain nuts. B Ingredients: chicken.", "CA", ()), ("vegan", "Product", "Ingredients: Rice Storage Keep cool. Contains: Milk.", "CA", ()),
                       ("mustard_free", "Product", long + "spices", "US", ()), ("sesame_free", "Product", long + "sesame", "CA", ())])

    def test_supplements_name_their_source(self):
        """Canada doesn't require allergens on supplement labels until June 2028, so a vague word is held."""
        kinds = [("fish_free", "gelatin"), ("fish_free", "fish gelatin"), ("dairy_free", "lactose"), ("shellfish_free", "glucosamine sulfate"), ("shellfish_free", "chitosan"), ("soy_free", "lecithin"), ("soy_free", "soy lecithin"), ("wheat_free", "wheat starch"), ("coeliac", "starch")]
        rows = [(s, "Vitamin D3 60 capsules", f"Medicinal Ingredients: Vitamin D3. Non-medicinal ingredients: {w}, cellulose.", c, ()) for s, w in kinds for c in SHOP]
        self.kept_out(rows + [("shellfish_free", "Joint 60 capsules", "Medicinal Ingredients: Glucosamine sulfate 500 mg. Non-medicinal ingredients: cellulose.", "CA", ())], supp=True)

    def test_ordinary_food_still_passes(self):
        rows = [(s, "Rice Crisps 100 g", "Tasty. Ingredients: Rice, sunflower oil, sea salt. Gluten free.", "CA", ()) for s in L.SWITCHES]
        rows += [("dairy_free", "Coconut Milk", "Ingredients: Coconut milk, water, guar gum", "CA", ()), ("coeliac", "Gluten Free Rolled Oats", "Ingredients: Gluten free rolled oats", "CA", ()), ("coeliac", "Rolled Oats", "Certified gluten free. Ingredients: Rolled oats.", "CA", ()),
                 ("coeliac", "Oats", "Do not freeze. Suitable for a gluten free diet. Ingredients: Rolled oats.", "CA", ()), ("nut_free", "Rice", "Made in a nut-free facility. Ingredients: Rice, nutmeg, coconut", "CA", ()), ("egg_free", "Dip", "Packed with veggies. Ingredients: Eggplant, salt", "CA", ()),
                 ("corn_free", "Rub", "Ingredients: Peppercorns, Cornish sea salt", "CA", ()), ("soy_free", "Riz", "Soyez en forme. Ingredients: Rice, salt", "CA", ()), ("dairy_free", "Eggs", "Ingredients: Cage free eggs, salt", "CA", ())]
        for row, got in zip(rows, listings(rows)):
            self.assertEqual(got, "OK", row)

    def test_typed_allergies(self):
        self.kept_out([(None, "Product", f"Ingredients: Rice, {label}, salt", "CA", [typed]) for typed, label in [("nut free", "cashews"), ("dairy-free", "milk"), ("no eggs", "egg"), ("kiwi fruit", "kiwi"), ("kiwi", "kiwifruit"), ("kiwi ingredients", "natural flavour"), ("shell fish", "crab"), ("sea food", "squid"), ("CMPA", "whey"), ("tomatoes", "tomato paste")]])
        oats = [(None, "Gluten Free Rolled Oats", "Certified gluten free. Ingredients: Gluten free rolled oats.", "CA", [t]) for t in ("oats", "oat allergy", "avoine")]
        self.kept_out(oats)  # gluten-free oats are fine for coeliac disease, but they are still oats
        self.assertEqual(listings([("coeliac", *oats[0][1:4], ())]), ["OK"])
        near = {"cashoo": "cashew", "pecaan": "pecan", "wallnut": "walnut", "sesamy": "sesame", "shrimps": None, "almund": "almond"}
        self.assertEqual(js("return d.n.map(w=>g.resolve(w)[0].filter(x=>!x[0]).map(x=>g.suggest(x[1]))[0]??null)", n=list(near)), list(near.values()))
        slips = ["cashoo", "sesamy", "carot", "avacado", "tomatoe", "garlick", "pepers", "egs", "eg", "pistacio", "kiwy", "glutin", "lentel"]
        fine = ["beets", "pears", "peaches", "lime", "dates", "sago", "cinnamon", "courgette", "latex", "citrus", "lychee", "rice", "olives", "broad beans", "MSG", "tea"]
        self.assertEqual(js("return [d.s,d.f].map(l=>l.filter(w=>{const u=g.resolve(w)[0].filter(x=>!x[0]);return u.some(x=>g.suggest(x[1]))}))", s=slips, f=fine), [slips, []])
        for w in slips + fine:
            unknown = [n for k, n in L.resolve_allergy(w)[0] if k is None]
            self.assertEqual(any(L.suggest(n) for n in unknown), w in slips, w)

    def test_both_copies_read_odd_text_the_same_way(self):
        rng = random.Random(11); bits = [w for rows in TRAPS.values() for _, w in rows] + [t for _, t in NOT_FREE] + NO_CLAIM + [". ", ", ", "May contain ", "Contains: ", " Ingredients: ", "Free from ", "gluten free ", "Milk", "SaltEggs", "&nbsp;", "²", "(", ")", "…", "fløde", "μg"]
        jobs = [{"h": home(rng.choice([*L.SWITCHES, *L.CHOICES]), rng.choice([(), ("kiwi",), ("carrot",)]), rng.choice(list(SHOP))), "i": {"name": "Product" + rng.choice(["", " gluten free", " Eggs"]), "ingredients": " ".join(rng.choices(bits, k=rng.randint(1, 6))), "contains": rng.choice(["", "Milk"]),
                 "page_text": " ".join(rng.choices(bits, k=rng.randint(1, 8))), "label_market": rng.choice(["CA", "US", "GB", ""]), "label_source": "x", "label_checked": DAY, "kind": rng.choice([None, "household", "plain_food"])}} for _ in range(1500)]
        for j, got in zip(jobs, js(f"return d.jobs.map(j=>{{const r=g.checkItem(j.i,j.h,'{DAY}');return [r.verdict,r.reasons.map(x=>x.why)]}})", jobs=jobs)):
            r = L.check_item(j["i"], j["h"], dt.date.fromisoformat(DAY))
            self.assertEqual([r.verdict, [x["why"] for x in r.reasons]], got, j)


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class UnknownAllergy(unittest.TestCase):
    def test_it_stops_the_shop_until_someone_confirms_it(self):
        app = (ROOT / "web/app.js").read_text(encoding="utf-8")
        code = app[app.index("const sure = new Set();"):app.index("function household()")]
        got = js("""const box={other:{value:''}},T=new Function('$','G',d.code+';return {others,sure}')(k=>box[k],g);
            const ask=w=>{box.other.value=w;const o=T.others();return [o.stop,o.fix.map(f=>f[1]||null)]};
            const out=['cashoo','kiwi','kiwi, milk','milk, nuts','zorbleberry'].map(ask);T.sure.add('kiwi');return [...out,ask('Kiwi'),ask('kiwi, cashoo')]""", code=code)
        self.assertEqual(got, [[True, ["cashew"]], [True, [None]], [True, [None]], [False, []], [True, [None]], [False, []], [True, ["cashew"]]])


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class FreshFood(unittest.TestCase):
    """Loose food never had a label to read, so it used to skip the gate: "carrot" was typed, and carrots stayed on the list."""
    items = [x for x in json.loads((ROOT / "evals/shop_listings.json").read_text(encoding="utf-8"))["items"] if not x["node"]["handle"].startswith("supp")]

    def plan(self, *typed, country="CA", **o):
        o = {"people": 2, "weeks": 1, "dinners": 7, "budget": 400, "care": 1, "breakfast": True, "lunch": True, "home": [], **o}
        return js(f"""const f={{}};for(const k of S.searches(d.h,d.o))f[k]=d.items.filter(x=>S.SHOPS[x.shop].country===d.h.country&&x.key===k).map(x=>S.consider(g,d.h,k,x.shop,x.node,'{DAY}')).filter(Boolean);
            const p=S.plan(f,d.h,d.o,{{}},g);return {{local:p.local,meals:[...new Set(p.meals.map(m=>m.name))],fresh:[...new Set(p.meals.flatMap(m=>m.fresh))],lines:p.lines.map(l=>l.c.name),why:p.missing.filter(m=>m.key==='without').map(m=>m.label+'. '+m.why).join(''),
            cook:p.meals.map(m=>S.recipeFor(m,d.h,2,g)).map(r=>r.stop?'STOP':r.list.map(x=>x.name).join(' ')).join(' '),n:p.meals.length}}""", h=home(typed=typed, country=country), o=o, items=self.items)

    def test_a_kept_out_fresh_food_is_never_on_the_list(self):
        for typed, food in [(("carrot",), "carrot"), (("carrots",), "carrot"), (("tomato",), "tomato"), (("avocado",), "avocado"), (("garlic",), "garlic"), (("peppers",), "pepper"), (("capsicum",), "pepper"), (("avocado", "banana", "kiwi"), "avocado"), (("spinach",), "spinach"), (("citrus",), "lemon"), (("lettuce",), "salad")]:
            for country, o in (("CA", {}), ("US", {"budget": 60}), ("GB", {"weeks": 30 / 7, "dinners": 30})):
                p = self.plan(*typed, country=country, **o)
                self.assertNotIn(food, " ".join([*p["local"], *p["lines"], p["cook"]]).lower(), (typed, country))
                self.assertNotIn("STOP", p["cook"], (typed, country))

    def test_the_person_is_told(self):
        self.assertIn("Carrots. You avoid this", self.plan("carrot")["why"])
        self.assertIn("Avocados", self.plan("avocado, banana, kiwi".split(", ")[0], "banana", "kiwi")["why"])
        self.assertEqual(self.plan("kiwi")["why"], "")  # nothing here holds kiwi
        p = self.plan("kiwi")
        self.assertLessEqual(set(p["fresh"]), set(p["local"]))  # so no vegetable is taken off the list

    def test_dinners_named_after_it_are_swapped(self):
        for typed, word in (("sweet potato", "sweet potato"), ("peppers", "peppers"), ("cabbage", "cabbage")):
            p = self.plan(typed)
            self.assertNotIn(word, " ".join(p["meals"]).lower())
            self.assertEqual(p["n"], 7)
        first = js("return S.dinnersFor(g,d.h).slice(0,4).flatMap(m=>m.fresh)", h=home(typed=["garlic"]))
        self.assertNotIn("garlic", first)  # dinners without it come first
        only = js("return S.dinnersFor(g,d.h,m=>m.id==='salmon').map(m=>m.id)", h=home(typed=["cabbage"]))
        self.assertEqual(only, ["salmon"])  # nothing else to cook, so it stays, and is cooked without the cabbage

    def test_coeliac_homes_keep_their_gluten_free_oats(self):
        self.assertFalse(js("return S.NEEDS.oats&&!S.dinnersFor(g,d.h).length", h=home("coeliac")))
        p = js(f"""const f={{oats:d.items.filter(x=>x.key==='oats'&&x.shop==='goodnessme.ca').map(x=>S.consider(g,d.h,'oats',x.shop,x.node,'{DAY}')).filter(Boolean)}};
            return S.plan(f,d.h,d.o,{{}},g).lines.map(l=>l.key)""", h=home("coeliac"), items=self.items, o={"people": 2, "weeks": 1, "dinners": 1, "budget": 400, "care": 1, "breakfast": True, "lunch": False, "home": []})
        self.assertIn("oats", p)

    def test_no_gate_means_no_food(self):
        self.assertEqual(js("return S.dinnersFor(undefined,d.h).length", h=home()), 0)


if __name__ == "__main__":
    unittest.main()
