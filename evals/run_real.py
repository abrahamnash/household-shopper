#!/usr/bin/env python3
"""Run the checker on real product pages saved in real_labels.json. Exits 1 on any wrong verdict."""
import datetime as dt, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import shopper as L

def main():
    products = json.loads((Path(__file__).parent / "real_labels.json").read_text(encoding="utf-8"))["products"]
    n = wrong = unsafe = 0
    for p in products:
        for allergy, want in p["want"].items():
            item = {k: p[k] for k in ("name", "ingredients", "page_text")} | {"label_source": p["url"], "label_checked": "2026-12-27"}
            r = L.check_item(item, {"people": [{"name": "A", "age": 30, "allergies": [allergy]}]}, dt.date(2026, 12, 27))
            n += 1
            if r.verdict != want:
                wrong += 1; unsafe += r.verdict == "OK"
                print("WRONG", p["name"], "|", allergy, "got", r.verdict, "want", want, [x["why"] for x in r.reasons])
    print(f"{n - wrong} of {n} right on {len(products)} real products. Unsafe passes: {unsafe}.")
    return 1 if wrong else 0

if __name__ == "__main__":
    sys.exit(main())
