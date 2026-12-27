#!/usr/bin/env python3
"""Run the hand-written traps in tricky_labels.json. Exits 1 on any wrong verdict."""
import datetime as dt, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import shopper as L
TODAY = dt.date(2026, 12, 27)

def main():
    cases = json.loads((Path(__file__).parent / "tricky_labels.json").read_text(encoding="utf-8"))["cases"]
    bad = unsafe = 0
    for c in cases:
        a = c["allergy"] if isinstance(c["allergy"], list) else [c["allergy"]]
        house = {"people": [{"name": "Sam", "age": 30, "allergies": a}]}
        item = {"name": c["name"], "ingredients": c["ingredients"], "may_contain": c.get("may_contain"), "kind": c.get("kind"),
                "label_market": c.get("market", "CA"), "label_source": "test", "label_from": "pack", "label_checked": c.get("label_checked", "2026-12-20")}
        r = L.check_item(item, house, TODAY)
        want = c["want"] if isinstance(c["want"], list) else [c["want"]]
        if r.verdict not in want:
            bad += 1
            unsafe += r.verdict == "OK"
            print(f"WRONG {c['n']}: got {r.verdict}, want {'/'.join(want)} {[x['why'] for x in r.reasons]}")
    print(f"{len(cases)-bad} of {len(cases)} right. Unsafe passes: {unsafe}.")
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main())
