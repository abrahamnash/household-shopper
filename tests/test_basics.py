"""Start with the basics, magnesium citrate, and the first guide."""
import re, shutil, unittest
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


class Guide(unittest.TestCase):
    def test_the_study_numbers_match_the_paper(self):
        """Crawford 2022, doi 10.1001/jamanetworkopen.2022.26040: 17 of 30 inaccurate, 13 missing something, 9 with extras, 5 both."""
        self.assertEqual((GUIDE.count('class="full"'), GUIDE.count('class="off"')), (13, 17))
        self.assertEqual(13 + 9 - 5, 17)
        for words in ("bought 30 supplements from Amazon", "13 listed something", "9 held something", "5 had both", "16 had other badges", "10.1001/jamanetworkopen.2022.26040"):
            self.assertIn(words, GUIDE)

    def test_it_claims_no_brand_has_passed_and_shows_its_date(self):
        self.assertIn("No brand has passed yet", GUIDE)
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


if __name__ == "__main__":
    unittest.main()
