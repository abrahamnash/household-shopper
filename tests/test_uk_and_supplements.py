"""The UK shops, fresh vegetables in the cart, and the wider list of supplements."""
import json, shutil, subprocess, sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import shopper as L

RUN = """
const fs=require('fs'),d=JSON.parse(fs.readFileSync(0,'utf8')),dir=process.argv[1];
const S=new Function(['gate','marks','shop','supps'].map(f=>fs.readFileSync(dir+'/'+f+'.js','utf8')).join('')+';return {makeGate,consider,plan,considerSupp,planSupps,carts,cartLink,pageLink,SHOPS,searches,searchQuery,SUPPS,NEEDS,addTyped,strength,freshFor}')();
const g=S.makeGate(d.a,d.l,d.p,d.w);let id=100;
const node=(title,price,description='')=>({title,handle:'x',vendor:'Shop',description,requiresSellingPlan:false,variants:{nodes:[{id:'gid://x/'+(++id),title:'Default Title',availableForSale:true,price:{amount:String(price)}}]}});
const look=(h,k,shop,t,p,x)=>S.consider(g,h,k,shop,node(t,p||2,x),'2026-12-27'), pill=(h,k,shop,t,p,x)=>S.considerSupp(g,h,k,shop,node(t,p||9,x),'2026-12-27');
const H=(country,x={},about=[])=>({country,about,switches:[],people:[{name:'You',age:30,allergies:[],life_stage:[],...x}]}), O=(weeks)=>({people:2,weeks,dinners:Math.round(7*weeks),budget:900,care:1,breakfast:true,lunch:true,home:[]});
console.log(JSON.stringify((()=>{%s})()));
"""


def js(body):
    data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS)}
    r = subprocess.run(["node", "-e", RUN.replace("%s", body), str(ROOT / "web")], input=json.dumps(data), capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[-2000:]
    return json.loads(r.stdout)


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class UnitedKingdom(unittest.TestCase):
    def test_only_the_plain_vegetable_counts_as_fresh(self):
        yes, no = js("""const h=H('GB'),w='wholefoodearth.com';return [
          [['v_cabbage','Savoy Cabbage'],['v_carrots','Chantenay Carrots (500g)'],['v_garlic','Garlic'],['v_kale','Curly Kale (250g)'],['v_avocados','Avocados, Ripe']].map(([k,t])=>look(h,k,w,t)?.verdict),
          [['v_cabbage','Pickled Red Cabbage 350g'],['v_carrots','Carrot Cake (500g)'],['v_garlic','Garlic Powder'],['v_ginger','Ground Ginger, 100g'],['v_kale','Kale Crisps']].map(([k,t])=>look(h,k,w,t)).concat([look(h,'v_garlic','www.planetorganic.com','Garlic')])]""")
        self.assertEqual(yes, ["OK"] * 5)
        self.assertEqual(no, [None] * 6)

    def test_a_month_buys_one_week_of_fresh_food_and_lists_the_rest(self):
        week, month = js("""return [1,30/7].map(w=>{const h=H('GB'),f={v_carrots:[look(h,'v_carrots','wholefoodearth.com','Carrots (500g)')],oil:[look(h,'oil','wholefoodearth.com','Extra Virgin Olive Oil 500ml',9,'Ingredients: Organic extra virgin olive oil.')]};const p=S.plan(f,h,O(w),{},g);return {n:p.lines.find(l=>l.key==='v_carrots').n,local:p.local.includes('carrots')}})""")
        self.assertEqual(week["n"], month["n"])
        self.assertFalse(week["local"])
        self.assertTrue(month["local"])

    def test_fresh_food_is_only_searched_where_a_shop_sells_it(self):
        got = js("return ['CA','US','GB'].map(c=>S.searches(H(c),O(1)).some(k=>k.startsWith('v_')))")
        self.assertEqual(got, [False, False, True])

    def test_links_go_to_the_address_that_holds_the_basket(self):
        got = js("""const l=[{c:{id:'7'},n:2}];return [S.cartLink('wholefoodearth.com',l),S.pageLink('wholefoodearth.com','kale'),S.cartLink('goodnessme.ca',l),S.pageLink('goodnessme.ca','kale'),look(H('GB'),'v_kale','wholefoodearth.com','Curly Kale (250g)').url]""")
        self.assertEqual(got, ["https://checkout.wholefoodearth.com/cart/7:2", "https://wholefoodearth.com/p/kale", "https://goodnessme.ca/cart/7:2?storefront=true",
                               "https://goodnessme.ca/products/kale", "https://wholefoodearth.com/p/x"])

    def test_no_cart_is_too_small_for_the_shop_to_take(self):
        week, month, roomy = js("""return [[1,160],[30/7,900],[1,900]].map(([w,b])=>{const h=H('GB'),s='www.eversfieldorganic.co.uk',f={};
          for(const k of S.searches(h,O(w)))f[k]=[look(h,k,'www.planetorganic.com','none')].filter(Boolean);
          f.beef=[look(h,'beef',s,'Organic Beef Mince, 400g',7.99)];f.chicken=[look(h,'chicken',s,'Organic Chicken Thighs, 600g',9.44)];f.rice=[look(h,'rice','www.planetorganic.com','Brown Rice 500g',2.35)];f.blackbeans=[look(h,'blackbeans','www.planetorganic.com','Black Beans 400g',1.5)];f.tomatoes=[look(h,'tomatoes','www.planetorganic.com','Chopped Tomatoes 400g',1.5)];
          const p=S.plan(f,h,{...O(w),...(b===160?{people:1,dinners:2,budget:30}:{budget:b})},{},g);return {meat:p.lines.filter(l=>l.c.shop===s).reduce((t,l)=>t+l.c.price*l.n,0),near:p.nearby,local:p.local,why:p.missing.map(m=>m.why).join(' ')}})""")
        self.assertEqual(week["meat"], 0)
        self.assertLessEqual({"beef mince", "chicken thighs"}, set(week["near"]))
        self.assertIn("chicken thighs", week["local"])
        self.assertIn("£35 minimum", week["why"])
        self.assertGreaterEqual(month["meat"], 35)
        self.assertFalse({"beef mince", "chicken thighs"} & set(month["near"]))
        self.assertTrue(roomy["meat"] == 0 or roomy["meat"] >= 35)

    def test_a_big_shop_never_drops_the_dear_things_without_saying(self):
        got = js("""return [2,8].map(n=>{const h=H('GB'),s='www.eversfieldorganic.co.uk',o='www.planetorganic.com',f={};for(const k of S.searches(h,O(30/7)))f[k]=[];
          f.beef=[look(h,'beef',s,'Organic Beef Mince, 400g',7.99)];f.chicken=[look(h,'chicken',s,'Organic Chicken Thighs, 600g',9.44)];f.rice=[look(h,'rice',o,'Brown Rice 500g',2.35)];f.blackbeans=[look(h,'blackbeans',o,'Black Beans 400g',1.5)];f.tomatoes=[look(h,'tomatoes',o,'Chopped Tomatoes 400g',1.5)];
          return S.plan(f,h,{...O(30/7),people:n,budget:5000},{},g).lines.map(l=>l.key).sort()})""")
        for keys in got:
            self.assertLessEqual({"beef", "blackbeans", "chicken", "tomatoes"}, set(keys))

    def test_british_names_are_searched_in_britain_only(self):
        ca, gb = js("return ['CA','GB'].map(c=>S.searchQuery(['beef','dish','tp'],c))")
        for w in ("beef mince", "washing up", "toilet roll"):
            self.assertIn(w, gb)
            self.assertNotIn(w, ca)


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class Supplements(unittest.TestCase):
    def test_limits_follow_the_country(self):
        got = js("""return [['CA','goodnessme.ca'],['GB','igennus.com']].map(([c,s])=>[pill(H(c),'c',s,'Vitamin C 2000mg 60 capsules').below.length,pill(H(c),'zinc',s,'Zinc 30mg 60 capsules').below.length,pill(H(c),'folate',s,'Folic Acid 5 mg 60 tablets').below.length])""")
        self.assertEqual(got, [[0, 0, 1], [1, 1, 1]])

    def test_held_back_in_pregnancy_and_when_trying(self):
        got = js("""return ['pregnant','trying_to_conceive','breastfeeding',null].map(s=>[['multi','Daily Multivitamin 60 tablets'],['coq10','CoQ10 100mg 60 capsules'],['curcumin','Turmeric Curcumin 60 capsules'],['prenatal','Prenatal Multivitamin 60 capsules'],['d3','Vitamin D3 1000 IU 60 capsules']].map(([k,t])=>pill(H('CA',{life_stage:s?[s]:[]}),k,'goodnessme.ca',t).verdict))""")
        for row in got[:3]:
            self.assertEqual(row, ["ASK", "ASK", "ASK", "OK", "OK"])
        self.assertEqual(got[3], ["OK"] * 5)

    def test_a_multivitamin_suits_the_person(self):
        got = js("""return [[],['man'],['woman'],['woman','older']].map(a=>{const h=H('US',{},a),f={multi:['Women Multivitamin 60 tablets','Men Multivitamin 60 tablets','Daily Multivitamin 60 tablets','Women 50+ Multivitamin 60 tablets'].map(t=>pill(h,'multi','www.vitacost.com',t)).filter(Boolean)};return S.planSupps(f,h,{budget:200,care:1}).lines[0].c.name})""")
        self.assertEqual([x.replace(" Multivitamin 60 tablets", "") for x in got], ["Daily", "Men", "Women", "Women 50+"])

    def test_a_tight_budget_doesnt_swap_in_the_wrong_one(self):
        got = js("""const h=H('US'),f={multi:[pill(h,'multi','www.vitacost.com','Daily Multivitamin 60 tablets',30),pill(h,'multi','www.vitacost.com','Men Multivitamin 60 tablets',12)]};return S.planSupps(f,h,{budget:20,care:1}).lines[0].c.name""")
        self.assertEqual(got, "Daily Multivitamin 60 tablets")

    def test_the_wrong_thing_is_not_offered(self):
        got = js("""const h=H('GB'),i='igennus.com';return [['zinc','Multivitamin with Zinc 60 tablets'],['curcumin','Turmeric Organic, 67g'],['algae','Vegan Vitamin D3 1000iu, Algae Extract, 365 Tablets'],['bcomplex','High Six Vitamin B6 with B Complex 30 Caps'],['omega','Cod Liver Oil Omega 3 60 capsules'],['iron','Iron Drops for Children'],['d3','Vitamin D3 Kids 60 tablets']].map(([k,t])=>pill(h,k,i,t))""")
        self.assertEqual(got, [None] * 7)
        self.assertIsNone(js("return pill(H('GB'),'selenium','www.metabolics.com','US Selenium 100mcg 60 capsules')"))

    def test_typed_words_are_searched_only_when_reasonable(self):
        a = js("const r=S.addTyped('quercetin, Zinc, kava, st johns wort, glycine',false);return {k:r.keys,no:r.refused.map(x=>x[0]),q:S.searchQuery(r.keys,'CA')}")
        self.assertEqual(a["k"], ["typed0", "zinc"])
        self.assertEqual(a["no"], ["kava", "st johns wort"])  # and only the first four are read
        self.assertIn("quercetin", a["q"])
        for w in ("melatonin", "kelp", "DHEA", "CBD oil", "yohimbine", "vitamin A", "red yeast rice", "weight loss", "potassium", "ab"):
            self.assertEqual(js(f"return S.addTyped({json.dumps(w)},false).keys"), [], w)
        self.assertEqual(js("return S.addTyped('quercetin',true)")["keys"], [])
        q = js("""const r=S.addTyped('x"}) {shop{name}} glycine',false);return S.searchQuery(r.keys,'CA')""")
        self.assertNotIn("{shop", q)

    def test_strength_in_every_unit(self):
        self.assertEqual(js("return [S.strength('1000 UI','iu'),S.strength('400 mcg','mcg'),S.strength('1 mg','mcg'),S.strength('200µg','mcg')]"), [1000, 400, 1000, 200])


if __name__ == "__main__":
    unittest.main()
