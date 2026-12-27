#!/usr/bin/env python3
"""Random tests. Each one is a promise the gate must keep whatever the label looks like."""
import datetime as dt, random, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import shopper as L
TODAY = dt.date(2026, 12, 27)
HARMLESS = ["water", "sea salt", "cane sugar", "sunflower oil", "tomato", "onion powder", "rice", "vinegar", "citric acid",
            "black pepper", "apple juice", "potato", "carrot", "eau", "sel", "sucre", "huile de tournesol", "tomate"]

def verdict(allergy, ingredients, name="Product", **kw):
    item = {"name": name, "ingredients": ingredients, "label_market": "CA", "label_source": "t", "label_from": "pack", "label_checked": "2026-12-20", **kw}
    return L.check_item(item, {"people": [{"name": "S", "age": 30, "allergies": [allergy]}]}, TODAY).verdict

def dress(rng, w):
    how = rng.randrange(6)
    return [w, w.upper(), w.title(), f"organic {w}", f"{w} 12%", f"*{w}*"][how]

def main(n=20000, seed=1):
    rng, fails = random.Random(seed), []
    keys = list(L.ALLERGENS)
    for _ in range(n):
        k = rng.choice(keys); d = L.ALLERGENS[k]
        term = rng.choice(d["terms"])
        base = rng.sample(HARMLESS, rng.randint(1, 6))
        test = rng.randrange(6)
        if test == 0:      # a listed allergen is always kept out, wherever it sits
            parts = base + [dress(rng, term)]; rng.shuffle(parts)
            t = rng.choice([", ", "; ", " , ", "\n"]).join(parts); want = {"BLOCK"}
        elif test == 1:    # a harmless phrase next to it never hides it
            if not d["safe"]: continue
            parts = [rng.choice(d["safe"]), term] if rng.random() < .5 else [term, rng.choice(d["safe"])]
            t = ", ".join(base[:2] + parts); want = {"BLOCK"}
        elif test == 2:    # 'may contain' is kept out too
            t = ", ".join(base) + f". May contain {term}."; want = {"BLOCK"}
        elif test == 3:    # nested in brackets
            t = f"{base[0]}, filling ({', '.join(base[1:] + [term])}), sea salt"; want = {"BLOCK"}
        elif test == 4:    # a harmless phrase cut by a comma isn't harmless: "almond, milk"
            split = [x for x in d["safe"] if " " in x and L.find(L.norm(x.split()[-1]), *L.allergen_patterns(k)[:2])]
            if not split: continue
            t = ", ".join(base + rng.choice(split).rsplit(" ", 1)); want = {"BLOCK"}
        else:              # one letter wrong in a main word is never waved through
            stems = [w for w in d.get("stems", []) if len(w) >= 6 and w.isalpha()]
            if not stems: continue
            w = rng.choice(stems); i = rng.randrange(len(w))
            w2 = w[:i] + rng.choice("abcdefghijklmnopqrstuvwxyz") + w[i+1:]
            t = ", ".join(base + [w2]); want = {"BLOCK", "ASK"}
        v = verdict(d["label"].split(" (")[0].split(" or ")[0], t)
        if v not in want: fails.append((test, k, term, t, v))
    seen = {}
    for f in fails: seen.setdefault((f[0], f[1], f[2]), f)
    for f in list(seen.values())[:40]: print("FAIL", f)
    print(f"{n} random labels. Broken promises: {len(fails)}.")
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(main(int(sys.argv[1]) if len(sys.argv) > 1 else 20000, int(sys.argv[2]) if len(sys.argv) > 2 else 1))
