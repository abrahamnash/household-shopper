"""Every dinner has a recipe that uses all of its food, in the cart's amounts, and never names something the home keeps out."""
import itertools, json, random, re, shutil, subprocess, sys, unittest
from fractions import Fraction
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import shopper as L

RUN = """
const fs=require('fs'),d=JSON.parse(fs.readFileSync(0,'utf8')),dir=process.argv[1];
const S=new Function(['gate','marks','shop','supps','cook'].map(f=>fs.readFileSync(dir+'/'+f+'.js','utf8')).join('')+';return {makeGate,MEALS,FRESH,RECIPES,CUPBOARD,KITCHEN,SAFELY,recipeFor,askText,mealsFor}')();
const g=S.makeGate(d.a,d.l,d.p,d.w),H=(country,switches=[],allergies=[],more=[],x={})=>({country,switches,people:[{name:'You',age:30,allergies,life_stage:[],...x},...more]});
const text=r=>[...r.list,...r.cupboard].map(i=>i.name+' '+i.amount+' '+i.tip).concat(r.steps.flat(),r.swaps.map(s=>s[1]),[r.ahead]).join('\\n');
console.log(JSON.stringify((()=>{%s})()));
"""


def js(body):
    data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS)}
    r = subprocess.run(["node", "-e", RUN.replace("%s", body), str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[-2000:]
    return json.loads(r.stdout)


def untidy(text):
    """Signs that a food was taken out and left a hole in the sentence."""
    return re.search(r"[\[\]{}<>|]|undefined|NaN| ,| \.|,,|,\.|\(\)|\band (?:and|for)\b|\b(?:[Aa]dd|[Ww]ith|[Tt]oss|[Ss]tir in|the) (?:and|for|until)\b|\bIf it's,", text)


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class Cook(unittest.TestCase):
    def test_every_dinner_has_a_recipe_and_every_food_is_used_up(self):
        got = js("""return S.MEALS.map(m=>({id:m.id,steps:S.RECIPES[m.id]?.steps,spice:S.RECIPES[m.id]?.spice,keys:[...Object.keys(m.use),...m.fresh.map(f=>S.FRESH[f][0]),'oil'],r:S.recipeFor(m,H('CA'),2,g)}))""")
        self.assertEqual(len(got), 10)
        for m in got:
            self.assertTrue(m["steps"], m["id"])
            self.assertEqual({i["key"] for i in m["r"]["list"]} | {"oil"}, set(m["keys"]), m["id"])
            for gb in (False, True):  # the two sets of words, with everything in
                words = "\n".join(m["steps"])
                for _ in range(4):
                    words = re.sub(r"\[(!?)(\w+):([^\[\]]*)\]", lambda x: x[3] if (x[2] not in ("baby", "young") and (gb if x[2] == "gb" else True)) != bool(x[1]) else "", words)
                for k in m["keys"]:
                    used = sum(Fraction(x or "1") for x in re.findall(r"\{%s(?::(\d/\d))?\}" % k, words))
                    self.assertEqual(used, 1, f"{m['id']}: {k} (UK words: {gb})")
                for k in m["spice"]:
                    self.assertRegex(words, r"\{%s\}|<[^>]*\b%s\b" % (k, k), m["id"])
            self.assertLessEqual(m["r"]["hands"], m["r"]["total"])

    def test_amounts_are_the_ones_the_cart_uses(self):
        for c in ("CA", "US", "GB"):
            for n in (1, 2, 3, 4, 7, 10):
                for m in js(f"return S.MEALS.map(m=>({{use:{{...m.use,oil:15,...Object.fromEntries(m.fresh.map(f=>[S.FRESH[f][0],S.FRESH[f][4]]))}},r:S.recipeFor(m,H('{c}'),{n},g)}}))"):
                    for i in [*m["r"]["list"], m["r"]["cupboard"][0]]:
                        want, a = m["use"][i["key"]] * n, i["amount"]
                        if i["key"] == "eggs":
                            self.assertEqual(int(a), -(-want // 1)); continue
                        seen = [float(x) * (1000 if u in ("kg", "litres") else 1) for x, u in re.findall(r"([\d.]+) (kg|litres|g|ml)\b(?! can| tin)", a)]
                        self.assertAlmostEqual(seen[0], want, delta=max(3, want * .01), msg=f"{c} {n} {a}")

    def test_countries_get_their_own_measures_and_words(self):
        ca, us, gb = js("return ['CA','US','GB'].map(c=>S.MEALS.map(m=>{const r=S.recipeFor(m,H(c),2,g);return r.name+'\\n'+r.pans+'\\n'+text(r)}).join('\\n'))")
        self.assertIn("90 g (½ cup)", ca); self.assertIn("½ cup (90 g)", us)
        self.assertNotRegex(gb, r"\bcups?\b(?! of water)|\boz\b|\blb\b|inch|°F|\bcan of|canned|\bchili\b|yogurt")
        self.assertNotRegex(ca + us, r"\btins?\b|tinned|chilli|yoghurt|\bgas \d")
        for text in (ca, us, gb):
            self.assertIsNone(untidy(text), untidy(text))

    def test_nothing_kept_out_is_ever_named(self):
        """Checked twice: by the page's gate, and here by the Python word lists, for every one and two choices, and 250 bigger mixes."""
        # The gate reads "no pork" as all red meat, so it holds beef back too. The recipe follows the gate.
        names = [*L.SWITCHES, *L.CHOICES]
        names.remove("fragrance_free")
        mixes = [list(c) for n in (0, 1, 2) for c in itertools.combinations(names, n)]
        rng = random.Random(3)
        mixes += [rng.sample(names, rng.randint(3, len(names))) for _ in range(250)] + [names]
        got = js("const out={};for(const sw of %s)for(const m of S.mealsFor({switches:sw}))for(const c of sw.length>1?['CA']:['CA','US','GB']){const r=S.recipeFor(m,H(c,sw),2,g);if(r.stop){if(m.id==='chili'&&sw.includes('no_pork'))continue;throw new Error(m.id+' '+sw+' '+r.stop);}const t=text(r);(out[t]??=[new Set(),m.id]);sw.forEach(s=>out[t][0].add(s));}return Object.entries(out).map(([t,[s,id]])=>[t,[...s],id])" % json.dumps(mixes))
        want = {**L.SWITCHES, **L.CHOICES}
        for text, switches, meal in got:
            plain = L.norm(text)
            for s in switches:
                for entry in want[s]:
                    for key, name in L.resolve_allergy(entry)[0]:
                        if key:
                            terms, safe, _ = L.allergen_patterns(key)
                            self.assertIsNone(L.find(plain, terms, safe), f"{meal} with {s}: {name}")
                        else:
                            self.assertNotRegex(plain, rf"\b{re.escape(name)}\b", f"{meal} with {s}")

    def test_typed_allergies_come_out_too(self):
        foods = ["avocado", "onions", "garlic", "ginger", "kale", "cabbage", "lemon", "sweet potato", "carrots", "bell pepper", "pepper", "cumin", "paprika", "oregano", "turmeric", "chilli", "pumpkin seeds", "lettuce", "broccoli", "tomatoes", "salt", "olive"]
        for food, c, r in js("return %s.flatMap(f=>['CA','GB'].flatMap(c=>S.MEALS.map(m=>{const r=S.recipeFor(m,H(c,[],[f]),2,g);return [f,c,r.stop?{stop:r.stop}:{t:text(r),n:r.list.concat(r.cupboard).map(i=>i.name).join(' '),s:r.swaps.map(s=>s[1]).join(' ')}]})))" % json.dumps(foods)):
            if "stop" in r:
                continue
            self.assertIsNone(untidy(r["t"]), f"{food} {c}: {untidy(r['t'])}\n{r['t']}")
            self.assertNotIn(food.rstrip("s"), (r["n"] + " " + r["s"].replace("instead of the salt", "")).lower())
            if food not in ("olive", "lettuce", "pepper", "salt", "chilli"):  # words that also mean something else in a step
                self.assertNotIn(food.rstrip("s"), r["t"].lower(), c)
        stop = js("return [['fish','salmon'],['lentils','lentil'],['black beans','chili'],['coconut','curry'],['legumes','beans']].map(([f,id])=>S.recipeFor(S.MEALS.find(m=>m.id===id),H('CA',[],[f]),2,g).stop)")
        self.assertTrue(all(stop), stop)  # no recipe at all when the dinner is built on it

    def test_safety_lines_appear_when_they_matter(self):
        got = js("""const o={};for(const c of ['CA','US','GB'])for(const m of S.MEALS){const r=S.recipeFor(m,H(c,[],[],[{name:'B',age:.5}],{life_stage:['pregnant']}),2,g);o[c+m.id]=[r.steps.flat().join(' '),[...r.notes,...r.personal].map(n=>n[0]+n[1]+n[2][1]).join(' ')]}return o""")
        for c, temps in {"CA": ("74°C", "71°C", "70°C", "74°C"), "US": ("165°F", "160°F", "145°F", "160°F"), "GB": ("70°C",) * 4}.items():
            for meal, t in zip(("chicken", "chili", "salmon", "eggs"), temps):
                self.assertIn(t, got[c + meal][0], c + meal)
            for meal in ("salmon", "curry", "tofu"):
                self.assertIn("within an hour", got[c + meal][1])
            for meal in ("chili", "curry", "eggs", "sardine", "quinoa", "beans"):
                self.assertRegex(got[c + meal][1], r"at least 5 hours.*Boil hard in fresh water for 30 minutes.*slow cooker")
            self.assertIn("yolk are solid", got[c + "eggs"][1])
            for meal in ("salmon", "chicken", "lentil"):
                self.assertRegex(got[c + meal][1], r"before any salt.*Choking")
        self.assertIn("two portions of oily fish", got["GBsardine"][1])

    def test_the_ai_question_says_nothing_about_the_person_unless_ticked(self):
        quiet, same, told = js("""const m=S.MEALS.find(m=>m.id==='lentil'),h=H('CA',['coeliac','dairy_free'],['kiwi'],[{name:'B',age:.5},{name:'C',age:4}],{life_stage:['pregnant'],takes_medicine:true}),r=S.recipeFor(m,h,3,g);
          return [S.askText(r,3,h,false),S.askText(S.recipeFor(m,H('CA'),3,g),3,H('CA'),false),S.askText(r,3,h,true)]""")
        self.assertEqual(quiet, same)
        for word in ("gluten", "dairy", "kiwi", "pregnant", "baby", "medicine"):
            self.assertNotIn(word, quiet.lower()); self.assertIn(word, told.lower())
        code = (ROOT / "web/cook.js").read_text(encoding="utf-8")
        self.assertNotIn("checked = true", code)  # the box starts empty
        self.assertNotIn("fetch", code)


if __name__ == "__main__":
    unittest.main()
