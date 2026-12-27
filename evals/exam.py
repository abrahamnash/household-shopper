#!/usr/bin/env python3
"""Independent exam: Open Food Facts' ingredient list, which tags ingredients with their allergens.

Usage: exam.py path/to/ingredients.txt [--show 40]
Get the file from https://github.com/openfoodfacts/openfoodfacts-server (taxonomies/food/ingredients.txt).
It isn't copied here: it has its own licence (ODbL). Child ingredients inherit their parents' allergens.
"""
import re, sys
from collections import defaultdict
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import shopper as L

MAP = {"en:milk": "milk", "en:eggs": "egg", "en:soybeans": "soy", "en:gluten": "gluten", "en:fish": "fish",
       "en:peanuts": "peanut", "en:nuts": "tree_nut", "en:crustaceans": "crustacean", "en:molluscs": "mollusc",
       "en:sesame-seeds": "sesame", "en:mustard": "mustard", "en:celery": "celery", "en:lupin": "lupin"}

def entries(path):
    block = []
    for line in Path(path).read_text(encoding="utf-8").splitlines() + [""]:
        if line.strip():
            block.append(line)
        elif block:
            yield block
            block = []

def parse(path):
    names, parents, tags = {}, defaultdict(list), defaultdict(set)
    index = {}
    for b in entries(path):
        en = next((l for l in b if re.match(r"en: ", l)), None)
        fr = next((l for l in b if re.match(r"fr: ", l)), None)
        if not (en or fr):
            continue
        e = [x.strip() for x in en[4:].split(",")] if en else []
        f = [x.strip() for x in fr[4:].split(",")] if fr else []
        key = L.norm((e or f)[0]) + ("" if e else "#fr")
        names[key] = (e, f)
        for x in e: index.setdefault("en:" + L.norm(x), key)
        for x in f: index.setdefault("fr:" + L.norm(x), key)
        for l in b:
            m = re.match(r"<\s*(\w\w):\s*(.+)", l)
            if m: parents[key].append(f"{m[1]}:{L.norm(m[2])}")
            m = re.match(r"allergens:en:\s*(.+)", l)
            if m: tags[key] |= {t.strip() for t in m[1].split(",")}
    def inherited(k, seen=()):
        out = set(tags[k])
        for p in parents[k]:
            q = index.get(p)
            if q and q not in seen and q != k:
                out |= inherited(q, (*seen, k))
        return out
    return {k: (names[k], inherited(k)) for k in names}

def run(path, show=0, names="first"):
    data = parse(path)
    tot, miss = defaultdict(int), defaultdict(list)
    clean_n, false = 0, defaultdict(list)
    for (en, fr), tags in data.values():
        keys = {MAP[t] for t in tags if t in MAP}
        pick = slice(0, 1) if names == "first" else slice(1, None)
        for lang, ws in (("en", en[pick]), ("fr", fr[pick])):
            for w in ws:
                t = L.norm(w)
                for k in keys:
                    terms, safe, vague = L.allergen_patterns(k)
                    tot[k, lang] += 1
                    if not L.find(t, terms, safe):
                        miss[k, lang].append(w + (" [held]" if L.find(t, vague, safe) else ""))
                clean_n += 1
                for k in MAP.values():
                    if k not in keys:
                        terms, safe, _ = L.allergen_patterns(k)
                        h = L.find(t, terms, safe)
                        if h: false[k, lang].append(f"{w} <{h}>")
    n = sum(tot.values()); m = sum(map(len, miss.values()))
    print(f"{len(data)} ingredients. Allergen names tested: {n}. Caught: {n-m} ({100*(n-m)/n:.1f}%). "
          f"Not caught by name: {m}. Extra flags: {sum(map(len,false.values()))} on {clean_n} names.")
    for k in sorted(tot):
        print(f"  {k[0]:<11}{k[1]}  {tot[k]-len(miss[k])}/{tot[k]}   extra {len(false[k])}")
    if show:
        for k in sorted(miss):
            if miss[k]: print("MISS", *k, "|", "; ".join(miss[k][:show]))
        for k in sorted(false):
            if false[k]: print("EXTRA", *k, "|", "; ".join(false[k][:show]))
    return n, m, miss

if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("path"); ap.add_argument("--show", type=int, default=0)
    ap.add_argument("--names", choices=["first", "other"], default="first",
                    help="'first' is each ingredient's main name; 'other' is its alternative names")
    a = ap.parse_args()
    run(a.path, a.show, a.names)
