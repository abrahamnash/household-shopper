"""Start with the basics, magnesium citrate, and the first guide."""
import json, re, shutil, unittest
from pathlib import Path
from test_uk_and_supplements import js
ROOT = Path(__file__).resolve().parents[1]
GUIDE = (ROOT / "web/guides/not-all-supplements-are-equal.html").read_text(encoding="utf-8")

# A page just big enough to draw the box in: each element keeps its words, its children and its tick.
PAGE = """
const all=[],mk=()=>{const e={children:[],own:'',hidden:false,checked:false,disabled:false,on:{},setAttribute(){},addEventListener(n,f){e.on[n]=f},append(...x){e.children.push(...x)},replaceChildren(...x){e.children=x},get childElementCount(){return e.children.length},
  get textContent(){return e.own+e.children.map(c=>typeof c==='string'?c:c.textContent).join('')},set textContent(t){e.own=t;e.children=[]}};all.push(e);return e};
const el=(tag,text)=>{const e=mk();if(text!=null)e.textContent=text;return e},out=(t,href)=>{const e=el('a',t);e.href=href;return e},$=id=>all.find(e=>e.id===id);
mk().id='basics';for(const k of Object.keys(S.SUPPS))mk().id='supps-'+k;let home=H('CA');
const on=()=>Object.keys(S.SUPPS).filter(k=>$('supps-'+k).checked),household=()=>home;
const B=new Function('$','el','out','on','household',['marks','shop','supps','basics'].map(f=>fs.readFileSync(dir+'/'+f+'.js','utf8')).join('')+';return {BASICS,drawBasics,twice}')($,el,out,on,household);
const tick=(k,v=true)=>{$('basic-'+k).checked=v;$('basic-'+k).on.input();B.drawBasics()};B.drawBasics();
"""


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class Basics(unittest.TestCase):
    def test_it_starts_empty_and_ticks_the_same_choices(self):
        a = js(PAGE + "const before=on(),keys=B.BASICS.flatMap(b=>b.keys);tick('d3');tick('mag');tick('magcit');return {before,keys,after:on(),shown:keys.filter(k=>$('basic-'+k).checked)}")
        self.assertEqual(a["before"], [])
        self.assertEqual(a["keys"], ["multi", "omega", "d3", "mag", "magcit", "probiotic"])
        self.assertEqual(a["after"], ["d3", "magcit"])  # one kind of magnesium at a time
        self.assertEqual(a["shown"], ["d3", "magcit"])

    def test_pregnancy_holds_show_here_too(self):
        for stage in ("pregnant", "trying_to_conceive", "breastfeeding"):
            a = js(PAGE + f"home=H('CA',{{life_stage:['{stage}']}});B.drawBasics();return {{off:$('basic-multi').disabled,why:$('hold-multi').textContent,hidden:$('hold-multi').hidden,wait:$('basicswait').hidden}}")
            self.assertTrue(a["off"])
            self.assertIn("vitamin A", a["why"])
            self.assertFalse(a["hidden"] or a["wait"])
        b = js(PAGE + "tick('multi');home=H('CA',{life_stage:['pregnant']});B.drawBasics();return [$('basic-multi').disabled,$('hold-multi').textContent]")
        self.assertFalse(b[0])  # a tick made earlier can still be taken off
        self.assertIn("Left out", b[1])
        self.assertTrue(js(PAGE + "return $('hold-multi').hidden&&$('basicswait').hidden"))

    def test_it_warns_about_medicine_fish_and_adding_up(self):
        a = js(PAGE + "tick('multi');tick('d3');home={...H('CA',{takes_medicine:true}),switches:['fish_free']};B.drawBasics();return [$('basicsnote').textContent,$('hold-omega').textContent]")
        self.assertIn("4,000 IU", a[0])
        self.assertIn("pharmacist", a[0])
        self.assertIn("algae", a[1])
        self.assertIn("blood thinners", a[1])
        b = js(PAGE + "return ['Fish','salmon','shellfish'].map(f=>{home=H('CA',{allergies:[f]});B.drawBasics();return $('hold-omega').hidden})")
        self.assertEqual(b, [False, False, True])

    def test_who_should_ask_first_is_one_tap_away(self):
        a = js(PAGE + "const shut=B.BASICS.every(b=>$('more-'+b.keys[0]).hidden),b=all.filter(e=>e.type==='button');b[0].on.click();return {shut,n:b.length,open:!$('more-multi').hidden,says:$('more-multi').textContent}")
        self.assertTrue(a["shut"] and a["open"])
        self.assertEqual(a["n"], 5)
        self.assertIn("warfarin", a["says"])

    def test_two_of_the_same_nutrient_are_stopped_before_shopping(self):
        self.assertEqual(js(PAGE + "return [['mag','magcit'],['d3','d3k2'],['multi','prenatal']].map(k=>!!B.twice(k)).concat(!!B.twice(['multi','omega','d3','mag','probiotic']))"), [True, True, True, False])
        app = (ROOT / "web/app.js").read_text(encoding="utf-8")
        self.assertLess(app.index("const both = supps() && twice("), app.index("await Promise.all"))

    def test_citrate_follows_the_same_rules_as_glycinate(self):
        got = js("return ['max','unit','hold'].map(x=>JSON.stringify(S.SUPPS.mag[x])===JSON.stringify(S.SUPPS.magcit[x]))")
        self.assertEqual(got, [True] * 3)
        got = js("""const t=(c,s,x)=>{const r=pill(H(c),'magcit',s,x);return r&&[r.verdict,r.below.length]};return [t('CA','goodnessme.ca','Magnesium Citrate 150mg 90 Capsules'),t('US','www.vitacost.com','Magnesium Citrate 400 mg 90 Capsules'),t('GB','igennus.com','Magnesium Citrate 400 mg 90 Capsules'),
          ...['Magnesium Bis-Glycinate 200mg 120 Capsules','Magnesium Citrate Powder 300g','Magnesium Citrate Liquid 500ml','Kids Magnesium Citrate 60 tablets','Calcium Magnesium Citrate 90 tablets','Magnesium Citrate Laxative 60 tablets'].map(x=>t('CA','goodnessme.ca',x))]""")
        self.assertEqual(got, [["OK", 0], ["OK", 1], ["OK", 0]] + [None] * 6)
        self.assertIsNone(js("return pill(H('CA'),'mag','goodnessme.ca','Magnesium Citrate 150mg 90 Capsules')"))

    def test_vitamin_d_stays_within_the_limit(self):
        self.assertEqual(js("return ['d3','d3k2'].map(k=>S.SUPPS[k].max)"), [4000, 4000])
        self.assertEqual(js("return [4000,5000].map(n=>pill(H('CA'),'d3','goodnessme.ca',`Vitamin D3 ${n} IU 60 softgels`).below.length)"), [0, 1])


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class OldMistakes(unittest.TestCase):
    """Things that went wrong once, replayed so they can't come back. The numbers are from the worst moments list."""
    def test_6_a_baby_or_child_at_home_doesnt_stop_an_adults_supplements(self):
        app, store = ((ROOT / "web" / n).read_text(encoding="utf-8") for n in ("app.js", "store.js"))
        code = store[store.index("function homeFor("):store.index("const homeKey = ")] + next(x for x in app.splitlines() if x.startswith("function household()"))
        a = js("""const ticked={who:['baby','child'],about:[],switches:[],choices:[]};const household=new Function('on','supps','place','others',%s+';return household')(id=>ticked[id]||[],()=>true,()=>'CA',()=>({entries:[]}));
          const h=household();return [h.people.length,S.considerSupp(g,h,'d3','goodnessme.ca',node('Vitamin D3 1000 IU 60 softgels',9),'2026-12-27').verdict]""" % json.dumps(code))
        self.assertEqual(a, [1, "OK"])

    def test_7_a_tight_budget_never_picks_the_other_sexs_multivitamin(self):
        got = js("""return [['woman'],['man'],[]].map(a=>{const h=H('US',{},a),v='www.vitacost.com',f={multi:[['Men Multivitamin 60 tablets',5],['Women Multivitamin 60 tablets',6],['Daily Multivitamin 60 tablets',40]].map(([t,p])=>pill(h,'multi',v,t,p)).filter(Boolean)};return S.planSupps(f,h,{budget:30,care:0}).lines[0].c.name})""")
        self.assertEqual(got, ["Women Multivitamin 60 tablets", "Men Multivitamin 60 tablets", "Daily Multivitamin 60 tablets"])

    def test_8_a_spice_jar_a_multivitamin_and_a_d3_stay_what_they_are(self):
        got = js("""const t=['Organic Turmeric Powder 40g','Ground Turmeric Spice Jar, 35g','Multivitamin with Zinc & Turmeric 60 tablets','Vegan Vitamin D3 1000iu, Algae Extract, 365 Tablets','Vegan Vitamin D3 from Lichen 60 capsules'];
          return ['curcumin','zinc','algae'].map(k=>t.map(x=>S.considerSupp(g,H('GB'),k,'igennus.com',node(x,9),'2026-12-27')))""")
        self.assertEqual(got[1:], [[None] * 5] * 2)
        self.assertEqual(got[0], [None] * 5)

    def test_9_an_omega_6_blend_is_never_plain_omega_3(self):
        blends = [("Vegepa E-EPA 70 Omega 3 60 capsules", ""), ("Omega 3 & 6 Fish Oil 60 capsules", ""), ("Omega 3-6-9 Fish Oil 60 capsules", ""), ("Omega-3 with Evening Primrose 60 capsules", ""), ("Omega 3 Fish Oil with GLA 60 capsules", ""),
                  ("Omega-3 Fish Oil 60 capsules", "High EPA with organic evening primrose oil."), ("Omega-3 Fish Oil 60 capsules", "Ingredients: Fish oil, borage oil, gelatin."), ("Omega-3 Fish Oil 60 capsules", "Ingredients: fish oil, starflower seed oil"),
                  ("Omega-3 Fish Oil 60 capsules", "Each capsule gives EPA 280 mg, GLA 9 mg"), ("Omega-3 Fish Oil 60 capsules", "Gives omega-3 and omega-6 in one capsule."), ("Omega-3 Fish Oil 60 capsules", "No added sugar. Contains omega-6"), ("Omega-3 Fish Oil 60 capsules", "Ideal ratio, with gamma-linolenic acid.")]
        plain = ["", "Contains no omega-6.", "Free from omega-6 and omega-9.", "Omega-6 free.", "Without evening primrose or borage oil.", "Most diets hold too much omega-6.", "A better omega-6 to omega-3 ratio starts with fish.", "Omega 3 600 mg from England, in a glass jar."]
        for k, swap in (("omega", "{0}"), ("algae", "Vegan Algae {0}")):
            look = lambda rows: js(f"return {json.dumps(rows)}.map(([t,x])=>S.considerSupp(g,H('GB'),'{k}','igennus.com',node(t,9,x),'2026-12-27')?.verdict??null)")
            name = lambda t: swap.format(t).replace("Fish Oil", "Oil") if k == "algae" else t
            self.assertEqual(look([[name(t), x] for t, x in blends]), [None] * len(blends), k)
            self.assertEqual(look([[name("Omega-3 Fish Oil 60 capsules"), x] for x in plain]), ["OK"] * len(plain), k)
        typed = js("const k=S.addTyped('fish oil',false).keys[0];return ['Fish Oil 60 capsules','Fish Oil and Evening Primrose 60 capsules'].map(t=>S.considerSupp(g,H('GB'),k,'igennus.com',node(t,9),'2026-12-27')?.verdict??null)")
        self.assertEqual(typed, ["OK", None])

    def test_10_british_shoppers_see_british_and_european_marks_first(self):
        app = (ROOT / "web/app.js").read_text(encoding="utf-8")
        code = app[app.index("const near = "):app.index("/* Feedback, and")]
        for place, first in (("GB", {"GB", "EU"}), ("CA", {"CA"}), ("US", {"US"})):
            got = js("""const mk=(tag,t)=>({t:t||'',kids:[],append(...x){this.kids.push(...x)},replaceChildren(...x){this.kids=x}}),box=mk();const {guide,MARKS}=new Function('$','el','out','place',fs.readFileSync(dir+'/marks.js','utf8')+%s+';return {guide,MARKS}')(()=>box,mk,t=>mk('a',t),()=>'%s');guide();
              return box.kids.map(d=>d.kids.slice(1).map(q=>MARKS.find(m=>m.label.toLowerCase()===q.kids[0].t.toLowerCase()).from||null))""" % (json.dumps(code), place))
            self.assertEqual(len(got), 3)
            for group in got:
                near = [i for i, f in enumerate(group) if f in first]
                far = [i for i, f in enumerate(group) if f and f not in {"GB": {"GB", "EU"}, "CA": {"CA", "US"}, "US": {"US", "CA"}}[place]]
                self.assertTrue(near or place != "GB")
                self.assertTrue(not near or not far or max(near) < min(far), (place, group))


class Guide(unittest.TestCase):
    def test_the_study_numbers_match_the_paper(self):
        """Crawford 2022, doi 10.1001/jamanetworkopen.2022.26040: 17 of 30 inaccurate, 13 missing something, 9 with extras, 5 both."""
        self.assertEqual((GUIDE.count('class="full"'), GUIDE.count('class="off"')), (13, 17))
        self.assertEqual(13 + 9 - 5, 17)
        for words in ("bought 30 supplements from Amazon", "13 listed something", "9 held something", "5 had both", "16 had other badges", "10.1001/jamanetworkopen.2022.26040"):
            self.assertIn(words, GUIDE)

    def test_it_claims_no_brand_has_passed_and_shows_its_date(self):
        self.assertIn("No brand has passed yet", GUIDE)
        self.assertIn("A seal covers the product it’s on, not the whole brand", GUIDE)
        self.assertIn("checked on 1 January 2027", GUIDE)
        self.assertIn("aren’t connected with any seal, brand or shop", GUIDE)

    def test_it_answers_ten_questions_and_every_page_link_works(self):
        self.assertEqual([int(n) for n in re.findall(r"<h3>(\d+)\. [^<]+\?", GUIDE)], list(range(1, 11)))
        ids = set(re.findall(r'id="([^"]+)"', GUIDE))
        for a in re.findall(r'href="#([^"]+)"', GUIDE):
            self.assertIn(a, ids)

    def test_it_holds_no_script_and_fits_the_policy(self):
        page = (ROOT / "docs/guides/not-all-supplements-are-equal.html").read_text(encoding="utf-8")
        self.assertNotRegex(page, r"<script|<iframe|\son\w+=|\sstyle=|\{\{")
        self.assertIn("default-src 'none'", page)


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class AfterTheReview(unittest.TestCase):
    """Faults a pharmacist's-eye review found on 1 January 2027."""
    def test_nobody_can_type_their_way_past_a_limit(self):
        self.assertNotIn('id="typed"', (ROOT / "web/page.html").read_text(encoding="utf-8"))
        self.assertNotIn("addTyped", (ROOT / "web/app.js").read_text(encoding="utf-8"))

    def test_retinol_stays_out_in_pregnancy(self):
        got = js("""const t='Pregnancy Multivitamin, 60 tablets',x='Ingredients: Vitamin A (retinyl palmitate) 6000 mcg, Folic Acid.';return [['pregnant'],[]].map(s=>pill(H('GB',{life_stage:s}),'prenatal','www.planetorganic.com',t,9,x)?.verdict)""")
        self.assertEqual(got, ["ASK", "OK"])

    def test_d3_is_gentler_beside_a_multivitamin(self):
        got = js("""const h=H('GB'),s='www.planetorganic.com',d=[pill(h,'d3',s,'Vitamin D3 4000 IU, 60 tablets',5),pill(h,'d3',s,'Vitamin D3 1000 IU, 60 tablets',15)],m=[pill(h,'multi',s,'Daily Multivitamin, 60 tablets',9)],o={budget:200,care:1};
          return [{d3:d},{d3:d,multi:m}].map(f=>S.planSupps(f,h,o).lines.find(l=>l.key==='d3').c.name)""")
        self.assertIn("4000", got[0]); self.assertIn("1000", got[1])


if __name__ == "__main__":
    unittest.main()
