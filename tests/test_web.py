"""The web page has its own copy of the gate. This proves both copies give identical answers."""
import datetime as dt, json, random, shutil, subprocess, sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import shopper as L

RUN = """
const fs=require('fs'),d=JSON.parse(fs.readFileSync(0,'utf8'));
const makeGate=new Function(fs.readFileSync(process.argv[1],'utf8')+';return makeGate')();
const g=makeGate(d.a,d.l,d.p,d.w);
console.log(JSON.stringify(d.cases.map(([i,h])=>{try{return g.checkItem(i,h,'2026-12-27')}catch(e){return {error:true}}})));
"""


def cases(n=6000, seed=5):
    rng, out = random.Random(seed), []
    words = ["water", "sea salt", "oats", "natural flavour", "spices", "rice flour", "almond milk", "chocolate", "coconut", "lentils"]
    alls = [d["label"].split(" (")[0].split(" or ")[0] for d in L.ALLERGENS.values()]
    phrases = [c["said"] for c in json.loads((ROOT / "evals/allergy_phrases.json").read_text(encoding="utf-8"))["cases"]]
    foods = [t for g in L.LIFE["groups"].values() for t in g["terms"] + g["safe"]]
    traps = json.loads((ROOT / "evals/tricky_labels.json").read_text(encoding="utf-8"))["cases"]
    for _ in range(n):
        d = L.ALLERGENS[rng.choice(list(L.ALLERGENS))]
        bits = rng.sample(words, rng.randint(1, 4)) + [rng.choice(rng.choice([d["terms"], d["safe"] or ["x"], d["vague"] or ["x"], foods]))]
        rng.shuffle(bits)
        text = rng.choice([", ", " ", "; ", "\n"]).join(bits) + rng.choice(["", "...", " May contain " + rng.choice(alls) + ".", " (", "."])
        p = {"name": "A", "age": rng.choice([0.5, 2, 7, 30]), "allergies": rng.sample(alls, rng.randint(0, 2)),
             "life_stage": rng.choice([[], ["pregnant"], ["trying_to_conceive"], ["breastfeeding"]]), "takes_medicine": rng.random() < .3}
        if rng.random() < .3: p = {**p, **rng.choice(phrases)}
        if rng.random() < .3: p["avoid"] = [rng.choice(["pork", "milk", "kiwis", "palm oil"])]
        i = {"name": rng.choice(["Carrots", "Snack", "Bulk rice", "Gluten-free bar", "Pea soup", rng.choice(foods)]),
             "ingredients": rng.choice([text, text, text, None, ""]), "kind": rng.choice([None, None, "plain_food", "supplement"]) if rng.random() < .4 else None,
             "label_market": rng.choice(["CA", ""]), "label_source": rng.choice(["x", "x", None]), "label_from": rng.choice(["pack", None]),
             "page_text": rng.choice(["", "Tasty. Without the dairy.", "Gluten free. " + rng.choice(words), "Made in a facility with nuts."]),
             "label_checked": rng.choice(["2026-12-20", "2026-12-20", "2025-01-01", "soon", None])}
        if rng.random() < .15:
            t = rng.choice(traps); i["name"], i["ingredients"] = t["name"], t["ingredients"]
        if rng.random() < .1: i["kind"] = "household"; i["name"] = bits and rng.choice(["Glass jar", "Hand soap", "Toilet paper", "Laundry powder"])
        if rng.random() < .3: i["label_market"] = rng.choice(["US", "GB"])
        h = {"people": [p], "never_buy": ["palm oil"], "country": rng.choice(["CA", "US", "GB", "UK"])}
        if rng.random() < .4: h["switches"] = rng.sample([*L.SWITCHES, *L.CHOICES], rng.randint(1, 3))
        out.append((i, h))
    return out


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class Web(unittest.TestCase):
    def test_both_copies_agree(self):
        data = {"a": L.ALLERGENS, "l": L.LIFE, "p": L.PLAIN, "w": sorted(L.LABEL_WORDS), "cases": cases()}
        r = subprocess.run(["node", "-e", RUN, str(ROOT / "web/gate.js")], input=json.dumps(data), capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr[-2000:])
        for (i, h), js in zip(data["cases"], json.loads(r.stdout)):
            try:
                x = L.check_item(i, h, dt.date(2026, 12, 27)); py = {"verdict": x.verdict, "reasons": x.reasons}
            except L.InputError:
                py = {"error": True}
            self.assertEqual(py, js, f"\n{json.dumps(i, ensure_ascii=False)}\n{json.dumps(h)}")


if __name__ == "__main__":
    unittest.main()
