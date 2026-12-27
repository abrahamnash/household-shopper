#!/usr/bin/env python3
"""Check that real-world descriptions of allergies protect people. Exits 1 on any miss."""
import datetime as dt, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import shopper as L

def outcome(said, label):
    house = {"people": [{"name": "A", "age": 30, "allergies": [], "takes_medicine": False, **said}]}
    item = {"name": "Item", "ingredients": label, "label_market": "CA", "label_source": "x", "label_from": "pack", "label_checked": "2026-12-20"}
    try:
        r = L.check_basket(house, {"items": [item]}, dt.date(2026, 12, 27))
    except L.InputError:
        return "stopped"
    return "clear" if r["clear"] else "stopped" if r["blockers"] else "held"

def main():
    cases = json.loads((Path(__file__).parent / "allergy_phrases.json").read_text(encoding="utf-8"))["cases"]
    wrong = [(c, o) for c in cases if ((o := outcome(c["said"], c["label"])) == "clear") != bool(c.get("clear"))]
    for c, o in wrong:
        print("WRONG", c["said"], "|", c["label"], "->", o)
    print(f"{len(cases) - len(wrong)} of {len(cases)} right. Unsafe passes: {sum(o == 'clear' for _, o in wrong)}.")
    return 1 if wrong else 0

if __name__ == "__main__":
    sys.exit(main())
