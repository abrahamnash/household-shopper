#!/usr/bin/env python3
"""Household Shopper basket gate: plain code that decides what may go in a cart.

The assistant plans and shops. This script decides. It needs only Python 3.9+
and uses no network. It fails safe: anything it cannot read is held, not passed.

  shopper.py profile household.json
  shopper.py check   household.json basket.json [--today YYYY-MM-DD] [--json]
  shopper.py cart    household.json basket.json [--today YYYY-MM-DD]
  shopper.py budget  household.json basket.json [--budget 160 --per week]

Exit codes: 0 all clear, 1 something needs a person, 2 bad input.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
import unicodedata
from functools import lru_cache
from pathlib import Path
from urllib.parse import quote, urlparse

DATA = Path(__file__).resolve().parent / "data"
OK, ASK, BLOCK = "OK", "ASK", "BLOCK"
RANK = {OK: 0, ASK: 1, BLOCK: 2}
LABEL_MAX_AGE_DAYS = 30

PRECAUTION = re.compile(
    r"\b(?:may (?:also )?contain|might contain|can contain|could contain|traces?(?: amounts?)? of|traces? (?:eventuelles? )?(?:de|d)|"
    r"peut (?:aussi )?contenir|peuvent contenir|pourrait contenir|"
    r"(?:made|produced|processed|packaged|packed|manufactured|prepared|roasted) (?:in|on|with)[a-z ]{0,40}?"
    r"(?:facility|plant|equipment|line|machinery|kitchen|factory|bakery)|"
    r"shared (?:facility|equipment|line)|same (?:facility|equipment|line)|"
    r"(?:fabrique|produit|emballe|transforme) dans)\b"
)
# "almond milk chocolate" is milk chocolate with almonds, not almond milk. "Milk free from hormones" and "egg free range" aren't free of anything.
NOT_BEFORE = r"(?! (?:chocolate|chocolat|toffee|caramel|cookie|cookies|biscuit|biscuits|cake|crunch|brittle|croissant|croissants|fudge|solids|powder solids))(?!(?<= free) (?:from|of|range|run|roam|roaming)\b)"
# Words that get glued to a food when a shop's page loses its spaces: "soylecithin", "wholeegg", "oatcakes".
BEFORE = "whole|dried|rolled|plain|flat|short|ginger|sour|sweet|salted|unsalted|mixed|skim|skimmed|modified|roasted|toasted|ice|organic|white|brown|raw|ground|fresh|hydrolysed|hydrolyzed"
AFTER = ("oil|flour|starch|powder|protein|isolate|lecithine?|syrup|sauce|paste|meal|meat|milk|cream|butter|bread|cake|stick|flake|white|yolk|juice|"
         "extract|bran|germ|seed|solid|fat|scotch|vinegar|gelatine?|stock|broth|finger|concentrate|malt|curd|cheese|roll|crumb|loaf")

LABEL_WORDS = set(
    "water salt sugar oil organic vinegar acid flour starch juice concentrate extract powder yeast rice corn "
    "potato tomato onion garlic pepper spice spices natural flavour flavor flavours flavors colour color contains "
    "ingredients and with from sea cane syrup vitamin calcium iron sodium citric beans bean peas pea lentil lentils "
    "chickpeas oats milk egg eggs wheat soy sunflower olive canola palm coconut cocoa fruit vegetable seed seeds "
    "cheese cream butter meat beef chicken pork fish almonds almond cashews peanuts honey lemon apple grape carrot "
    "quinoa millet culture cultures bacterial enzyme pectin gum lecithin salmon tuna broth "
    "eau sel sucre huile biologique vinaigre acide farine amidon jus concentre extrait poudre levure riz mais "
    "tomate oignon ail poivre epices arome aromes naturel naturels colorant contient et de avec lait oeuf oeufs ble "
    "soya soja tournesol noix cacao fruits legumes graines fromage creme beurre viande boeuf poulet porc poisson miel "
    "citron pomme raisin carotte avoine".split()
)


class InputError(ValueError):
    """The file is missing something the gate needs."""


def load(name: str) -> dict:
    return json.loads((DATA / name).read_text(encoding="utf-8"))


ALLERGENS = {k: v for k, v in load("allergens.json").items() if not k.startswith("_")}
LIFE = load("life_rules.json")
PLAIN = load("plain_foods.json")


# Letters from other alphabets that look the same as ours.
LOOKALIKE = str.maketrans("аеорсухіѕјԁӏοανιρκτυχεı", "aeopcyxisjdloavipktuxei")


def from_code(m: re.Match) -> str:
    n = int(m[1]) if m[1] else int(m[2], 16)
    return chr(n) if n < 0x110000 else " "


def norm(text: str) -> str:
    """Lower case, no accents, one space between words. Commas and brackets become ' | '."""
    text = re.sub(r"&amp;", "&", str(text), flags=re.I)  # leftovers of a web page: &eacute; &#233; &nbsp;
    text = re.sub(r"&([a-z])(?:acute|grave|circ|uml|cedil|tilde|ring|caron);|&(oe|ae)lig;", lambda m: m[1] or m[2], text, flags=re.I)
    text = re.sub(r"&[a-z]{2,8};", " ", re.sub(r"&#(?:([0-9]{1,7})|x([0-9a-f]{1,6}));", from_code, text, flags=re.I), flags=re.I)
    text = re.sub("[\u2070\u00b9\u00b2\u00b3\u2074-\u2079]", " ", text)  # footnote numbers
    text = "".join(c for c in text if unicodedata.category(c) != "Cf")  # invisible characters
    text = re.sub(r"(?<=[^\W\d_])[-\u2010\u00ad]\s*[\r\n]+\s*(?=[^\W\d_])", "", text)  # word split over two lines
    text = text.replace("œ", "oe").replace("Œ", "oe").replace("ß", "ss").replace("æ", "ae")
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c)).lower().translate(LOOKALIKE)
    text = re.sub(r"[,;:()\[\]{}•·\n\r\t/]|\.(?=\s|$)", " | ", text)
    text = re.sub(r"[^a-z0-9|]+", " ", text)
    text = re.sub(r"(?<=[a-z]{3})(?=[0-9])|(?<=[0-9])(?=[a-z]{3})", " ", text)  # "milk1", "12eggs"
    return re.sub(r"\s+", " ", text).strip()


UNFREE = re.compile(r"\b(?:(?<!do )not|do not (?:claim|guarantee|promise)|cannot|can t|isn t|aren t|doesn t|don t|won t|no longer|never|unable to|almost|nearly|virtually|mostly)(?: [a-z]+){0,12}? free\b")
FREE_NO = re.compile(r"\bfree(?: \|)? no\b(?= \||$| [a-z]+ free\b)")


def plainly(text: str) -> str:
    """Takes back a "free" that the label denies: "not made in a nut free facility", "Dairy Free: No"."""
    return FREE_NO.sub("no", UNFREE.sub(lambda m: m[0][:-5], text))


def readings(raw) -> list[str]:
    """The text, and the same text with words pulled apart where a shop's page ran two lines together: "SaltEggs"."""
    raw = str(raw or "")
    apart = re.sub(r"(?<=[a-zà-öø-ÿ])(?=[A-ZÀ-ÖØ-Þ])|(?<=[A-Z]{2})(?=[A-Z][a-z]{2})", " | ", raw)
    return [plainly(norm(t)) for t in dict.fromkeys([raw, apart])]


def pattern(terms) -> re.Pattern:
    parts = sorted({norm(t) for t in terms if norm(t)}, key=len, reverse=True)
    if not parts:
        return re.compile(r"(?!x)x")
    plural = [r"[ ]".join(re.escape(w) + r"(?:s|es|x)?" for w in p.split(" ")) for p in parts]
    plural += [re.escape(p[:-1]) + "ies" for p in parts if p.endswith("y") and " " not in p]
    return re.compile(r"(?<![a-z0-9])(?:" + "|".join(plural) + r")(?![a-z0-9])")


@lru_cache(maxsize=None)
def allergen_patterns(key: str, claimed: bool = False):
    """claimed: the product says it is gluten-free, which covers gluten-free oats and soy sauce made without wheat."""
    data = ALLERGENS[key]
    terms, safe, vague = list(data["terms"]), list(data["safe"]), list(data["vague"])
    if claimed:
        terms = [t for t in terms if t not in data.get("fine_with_claim", [])]
    for other in data.get("includes", []):
        terms += ALLERGENS[other]["terms"]
        safe += ALLERGENS[other]["safe"]
        vague += ALLERGENS[other]["vague"]
    if key == "gluten":  # grain flours that are fine for a wheat allergy but not for coeliac disease
        safe = [s for s in safe if not re.search(r"\b(oat|barley|rye|avoine|orge|seigle)\b", s) or "gluten" in s]
    stems = [w for k in (key, *data.get("includes", [])) for w in ALLERGENS[k].get("stems", [])
             if not (claimed and w in data.get("fine_with_claim", []))]
    abroad = [w for k in (key, *data.get("includes", [])) for w in ALLERGENS[k].get("abroad", [])]  # German and Dutch join words up
    short = sorted({w for w in map(norm, terms) if re.fullmatch(r"[a-z]{3,}", w)}, key=len, reverse=True)
    glued = pattern(terms).pattern + rf"|(?<![a-z0-9])(?:{BEFORE})*(?:{'|'.join(short)})(?:s|es)?(?:{AFTER})*s?(?![a-z0-9])"
    if stems:  # glued words: goatmilk, wheatflour, crabmeat
        glued += rf"|(?<![a-z0-9])[a-z]*(?:{'|'.join(map(re.escape, stems))})[a-z]*(?![a-z0-9])"
    if abroad:
        glued += rf"|(?<![a-z0-9])(?:{'|'.join(abroad)})[a-z]*(?![a-z0-9])"
    return re.compile(glued), re.compile(pattern(safe).pattern + NOT_BEFORE), pattern(vague)


def one_slip(a: str, b: str) -> bool:
    """True when a and b differ by one missing, extra, wrong or swapped letter."""
    if a == b or abs(len(a) - len(b)) > 1:
        return False
    if len(a) == len(b):
        d = [i for i in range(len(a)) if a[i] != b[i]]
        return len(d) == 1 or (len(d) == 2 and d[1] == d[0] + 1 and a[d[0]] == b[d[1]] and a[d[1]] == b[d[0]])
    if len(a) > len(b):
        a, b = b, a
    i = next((i for i in range(len(a)) if a[i] != b[i]), len(a))
    return a[i:] == b[i + 1:]


@lru_cache(maxsize=None)
def slip_words(key: str) -> tuple[str, ...]:
    keys = (key, *ALLERGENS[key].get("includes", []))
    return tuple({w for k in keys for w in ALLERGENS[k].get("stems", []) if len(w) >= 6} |
                 {w for k in keys for w in ALLERGENS[k]["aliases"] if len(w) >= 6 and w.isalpha()})


def near_miss(text: str, key: str, safe: re.Pattern) -> str | None:
    """A word one slip away from the allergen: a typo or a bad scan."""
    for w in sorted(set(re.findall(r"[a-z0-9]{5,}", safe.sub(" ~ ", text)))):
        if any(one_slip(w, s) or one_slip(w, s + "s") for s in slip_words(key)):
            return w
    return None


def find(text: str, terms: re.Pattern, safe: re.Pattern | None = None) -> str | None:
    """First matching word after harmless phrases are taken out."""
    if safe is not None:
        text = safe.sub(" ~ ", text)
    hit = terms.search(text)
    return hit.group(0) if hit else None


FILLER = re.compile(
    r"\b(?:allergy|allergies|allergic|allergen|free|no|avoid|avoids|without|sans|ingredients?|to|intolerance|intolerant|sensitivity|sensitive|severe|mild|serious|"
    r"anaphylaxis|anaphylactic|reaction|reactions|diagnosed|confirmed|has|have|a|an|the|all|any|every|most|types?|kinds?|"
    r"of|products?|protein|foods?|containing|based|cow s|cows|allergique|allergie|aux|au|les|le|la|des|de|du|tous|toutes)\b")
NONE_WORDS = {"none", "no", "nil", "n a", "na", "nothing", "aucune", "aucun", "no known", "none known", "nka", "nkda"}
SPLIT = re.compile(r"\s*(?:\||[/&+]|\band\b|\bor\b|\bplus\b|\bet\b|\bou\b|,|;)\s*")


def one_allergy(text: str) -> list[tuple[str | None, str]]:
    """Match one plain-language allergy to built-in lists. An unknown one comes back as (None, words)."""
    text = re.sub(r"\b(shell|sea) (fish|food)\b", r"\1\2", text.replace("|", " "))
    plain = re.sub(r"\s+", " ", FILLER.sub(" ", text)).strip()
    plain = re.sub(r"^(?!passion |dragon |star )(.+) fruits?$", r"\1", plain)  # "kiwi fruit" is "kiwi" on most labels
    if not plain:
        return []
    if plain in ("shellfish", "seafood", "fruits mer"):
        keys = ["crustacean", "mollusc"] + ([] if plain == "shellfish" else ["fish"])
        return [(k, ALLERGENS[k]["label"]) for k in keys]
    if plain in ("nut", "nuts", "noix", "fruits coque", "fruit coque"):  # people often mean peanuts too, so check both
        return [("tree_nut", ALLERGENS["tree_nut"]["label"]), ("peanut", ALLERGENS["peanut"]["label"])]
    names = {k: {norm(n) for n in (k.replace("_", " "), d["label"], *d["aliases"])} for k, d in ALLERGENS.items()}
    exact = [k for k, ns in names.items() if plain in ns or plain.rstrip("s") in ns]
    if exact:
        return [(exact[0], ALLERGENS[exact[0]]["label"])]
    # Otherwise use every family it mentions. One nut, fish or shellfish means the whole family,
    # because labels and factories group them.
    found = [k for k in ALLERGENS if find(plain, *allergen_patterns(k)[:2])]
    if "gluten" in found and "wheat" in found and "gluten" not in plain:
        found.remove("gluten")
    return [(k, ALLERGENS[k]["label"]) for k in found] or [(None, plain)]


def resolve_allergy(entry) -> tuple[list[tuple[str | None, str]], list[str]]:
    """Return ([(built-in list or None, label), ...], extra words) for one entry, which may name several allergies."""
    if isinstance(entry, dict):
        name, extra = entry.get("name", ""), [str(x) for x in entry.get("also", [])]
    else:
        name, extra = entry, []
    if not isinstance(name, str) or not re.search(r"[^\W\d_]", name):
        raise InputError(f"'{name}' isn't an allergy anyone could check. Ask what it means.")
    bare = norm(name).replace(" | ", " ")
    if bare in NONE_WORDS or re.sub(r" (allergy|allergies)$", "", bare) in NONE_WORDS:
        return [], extra
    out: list[tuple[str | None, str]] = []
    raw = SPLIT.split(re.sub(r"[()\[\]]", ",", name))
    for part in raw:
        for hit in one_allergy(norm(part)):
            if hit not in out:
                out.append(hit)
    known = [h for h in out if h[0]]
    if known and len(raw) > 1:  # leftovers such as "(CMPA)" beside a known allergy still get checked by name
        out = known + [h for h in out if h[0] is None]
    if not out and not extra:
        raise InputError(f"'{name}' doesn't name a food. Ask which food it means.")
    return out, extra


def singular(word: str) -> str:
    if word.endswith("ies") and len(word) > 4:
        return word[:-3] + "y"
    if word.endswith("oes"):
        return word[:-2]
    return word[:-1] if word.endswith("s") and not word.endswith("ss") else word


def far_slip(a: str, b: str) -> bool:
    """True when two letters are wrong, missing or extra, and the first letter is right: "cashoo" for cashew."""
    if a[0] != b[0] or abs(len(a) - len(b)) > 2:
        return False
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        new = [i]
        for j, y in enumerate(b, 1):
            new.append(min(new[-1] + 1, row[j] + 1, row[j - 1] + (x != y)))
        row = new
    return row[-1] <= 2


FILLERS = {"and", "or", "in", "on", "at", "my", "is", "raw", "red", "not", "so", "it", "i", "we", "tea", "fig", "broad"}


def suggest(words: str) -> str | None:
    """A likely spelling for an allergy that wasn't recognised."""
    known = ["shellfish", "seafood", *(norm(n) for d in ALLERGENS.values() for n in (*d["aliases"], *d.get("stems", [])))]
    terms = [norm(t) for d in ALLERGENS.values() for t in d["terms"]]
    foods = [*map(norm, PLAIN["words"]), *(n for n in [*map(norm, ALLERGENS["gluten"]["needs_claim"]), *terms] if len(n) > 4)]  # "carot" for carrot
    for w in re.findall(r"[a-z]{2,}", words):
        if {w, singular(w), w[:-2] if len(w) > 5 else w} & {*known, *foods, *terms, *FILLERS, "sago", "mace"}:
            continue
        for k in ["egg", "nut", "soy", "milk"] if len(w) < 4 else [*known, *foods]:
            if (len(k) >= 4 or len(w) < 4) and (one_slip(w, k) or one_slip(singular(w), k)):
                return k
        far = [k for k in known if len(w) >= 6 and len(k) >= 6 and far_slip(w, k)]
        if far:
            return far[0]
    return None


def clinician_matches(person: dict) -> list[str]:
    text = norm(" | ".join(map(str, [*person.get("conditions", []), *person.get("medicines", [])])))
    return [m for m in LIFE["clinician_first"]["matches"] if pattern([m]).search(text)]


# Switches anyone can turn on for the whole house. Strict: "may contain" is kept out too.
SWITCHES = {"coeliac": ["coeliac disease"], "wheat_free": ["wheat"], "dairy_free": ["milk"], "nut_free": ["tree nuts", "peanut"],
            "egg_free": ["egg"], "soy_free": ["soy"], "fish_free": ["fish"], "shellfish_free": ["shellfish"],
            "sesame_free": ["sesame"], "mustard_free": ["mustard"], "sulphite_free": ["sulphites"], "corn_free": ["corn"]}
# Choices, not allergies: only what the product contains counts.
# Halal and kosher meat can't be confirmed from a shop page, so for those homes all meat stays out.
CHOICES = {"vegetarian": ["red meat", "fish", "shellfish", "chicken", "turkey", "duck"],
           "vegan": ["red meat", "fish", "shellfish", "chicken", "turkey", "duck", "milk", "egg", "honey", "beeswax", "cera alba", "lanolin", "carmine", "shellac"],
           "pescatarian": ["red meat", "chicken", "turkey", "duck"],
           "halal": ["red meat", "chicken", "turkey", "duck", "wine", "beer", "rum", "brandy", "whisky", "whiskey", "bourbon", "liqueur", "sherry", "mirin", "sake", "marsala"],
           "kosher": ["red meat", "chicken", "turkey", "duck", "shellfish", "carmine", "scaleless fish"],
           "no_red_meat": ["red meat"],
           "no_pork": ["pork only"],
           "no_beef": ["beef only"],
           "no_poultry": ["chicken", "turkey", "duck"],
           "fragrance_free": ["fragrance"]}
COUNTRIES = {"CA": "CAD", "US": "USD", "GB": "GBP"}
MODES = {"basics", "pregnancy", "little_ones", "plant_based", "low_cost", "mediterranean",
         "functional", "less_plastic"}
STAGES = {"pregnant", "trying_to_conceive", "breastfeeding"}


def everyone_in(household: dict) -> list[dict]:
    """The people, plus one stand-in that carries the whole-house switches."""
    on = household.get("switches", [])
    if not isinstance(on, list) or not set(map(str, on)) <= set(SWITCHES) | set(CHOICES):
        raise InputError(f"'switches' can only hold: {', '.join(sorted({*SWITCHES, *CHOICES}))}.")
    allergies = [a for s in on for a in SWITCHES.get(s, [])]
    avoid = [a for s in on for a in CHOICES.get(s, [])]
    if not on:
        return household["people"]
    return [*household["people"], {"name": "Whole household", "allergies": allergies, "avoid": avoid}]


def country_of(household: dict) -> str:
    c = str(household.get("country", "CA")).upper()
    c = "GB" if c == "UK" else c
    if c not in COUNTRIES:
        raise InputError("'country' must be CA, US or GB (the UK).")
    return c


def check_profile(p: dict) -> dict:
    if not isinstance(p, dict) or not isinstance(p.get("people"), list) or not p["people"]:
        raise InputError("The household needs a list of people.")
    country_of(p)
    house = [x for x in everyone_in(p) if x["name"] == "Whole household"] if p.get("switches") else []
    problems, notes, list_only, understood = [], [], [], []
    for i, person in enumerate(p["people"], 1):
        if not isinstance(person, dict):
            raise InputError(f"Person {i} isn't filled in properly.")
        name = person.get("name") or f"Person {i}"
        person["name"] = name
        if "allergies" not in person:
            problems.append(f"{name}: allergies not answered. Ask, and write [] if there are none.")
        for field in ("allergies", "avoid", "conditions", "medicines", "life_stage"):
            if not isinstance(person.get(field, []), list):
                raise InputError(f"{name}: '{field}' must be a list.")
        for a in person.get("allergies", []):
            found, extra = resolve_allergy(a)
            words = ", ".join(label for k, label in found if k is None)
            confirmed = isinstance(a, dict) and isinstance(a.get("also"), list)
            if words and not confirmed:
                close = suggest(words)
                problems.append(f"{name}: I don't recognise '{words}' as an allergy" + (f" (did they mean {close}?)" if close else "")
                                + ". Check the spelling, that it's a food, and what else it's called on labels.")
            elif words:
                notes.append(f"{name}: '{words}' has no built-in word list, so only the names given are checked. "
                             "Vague ingredients will be held.")
            understood.append({"person": name, "said": a["name"] if isinstance(a, dict) else a,
                               "checked_as": [label for _, label in found]})
        for field in ("avoid", "conditions", "medicines"):
            for x in person.get(field, []):
                text = norm(x.get("name", "") if isinstance(x, dict) else x)
                if re.search(r"allerg|anaphyl|epipen|epinephrine|c(?:o)?eliac|auto injector", text):
                    problems.append(f"{name}: '{x}' is listed under {field}, but it reads like an allergy or coeliac disease. "
                                    "Ask, then put it under allergies.")
        if "takes_medicine" not in person and "medicines" not in person:
            notes.append(f"{name}: medicine not answered, so grapefruit won't be flagged.")
        for s in person.get("life_stage", []):
            if s not in STAGES:
                raise InputError(f"{name}: life stage '{s}' isn't one of {', '.join(sorted(STAGES))}.")
        age = person.get("age")
        if age is None:
            problems.append(f"{name}: age not answered. An age range such as 40 for 'in their forties' is fine.")
        elif not isinstance(age, (int, float)) or isinstance(age, bool) or not 0 <= age <= 120:
            raise InputError(f"{name}: age must be a number of years.")
        hits = clinician_matches(person)
        if hits:
            list_only.append({"person": name, "because": hits})
    modes = p.get("modes", ["functional"])
    if not isinstance(modes, list) or not set(map(str, modes)) <= MODES:
        raise InputError(f"'modes' can only hold: {', '.join(sorted(MODES))}.")
    for person in house:
        for a in person["allergies"]:
            understood.append({"person": person["name"], "said": a, "checked_as": [label for _, label in resolve_allergy(a)[0]]})
    stages = {s for person in p["people"] for s in person.get("life_stage", [])}
    ages = [person["age"] for person in p["people"] if isinstance(person.get("age"), (int, float))]
    # A mode only changes meal ideas. What protects people is written beside their name.
    if "pregnancy" in modes and not stages:
        problems.append("Pregnancy mode is on, but nobody has a life stage listed. Ask who it's for.")
    if "little_ones" in modes and not any(a < 5 for a in ages):
        problems.append("Little ones mode is on, but nobody under 5 is listed. Ask their age.")
    return {"ready": not problems, "questions": problems, "notes": notes, "understood": understood,
            "clinician_first": list_only}


class Result:
    def __init__(self, item):
        self.item, self.verdict, self.reasons = item, OK, []

    def add(self, verdict, who, why, source=None, can_ok=False):
        """can_ok: a person may settle this hold themselves. A BLOCK never can be."""
        entry = {"verdict": verdict, "for": who, "why": why}
        if verdict == ASK:
            entry["person_can_settle"] = can_ok
        if source:
            entry["source"] = source
        if entry not in self.reasons:
            self.reasons.append(entry)
        if RANK[verdict] > RANK[self.verdict]:
            self.verdict = verdict

    def settle(self):
        """Apply the household's own decision, given in chat, to holds that allow one."""
        ok = self.item.get("household_ok")
        if self.verdict != ASK or not isinstance(ok, dict):
            return
        if not all(str(ok.get(f, "")).strip() for f in ("by", "on", "why")):
            return
        if all(r["person_can_settle"] for r in self.reasons if r["verdict"] == ASK):
            self.verdict = OK
            self.reasons.append({"verdict": OK, "for": ok["by"], "why": f"Accepted on {ok['on']}: {ok['why']}"})

    def as_dict(self):
        i = self.item
        return {"id": i.get("id"), "name": i.get("name"), "shop": i.get("shop"),
                "verdict": self.verdict, "reasons": self.reasons}


def is_plain_food(name: str) -> bool:
    text = norm(name)
    if pattern(PLAIN["processed_words"]).search(text) or pattern(PLAIN["loose_words"]).search(text):
        return False
    return bool(pattern(PLAIN["words"]).search(text))


def label_problem(raw: str) -> str | None:
    """Why this label can't be trusted as complete, or None."""
    text = str(raw).strip()
    letters = [c for c in text if c.isalpha()]
    if len(letters) < 3:
        return "The ingredient list is empty or unreadable."
    if re.search(r"(\.\.\.|…)\s*$|\bsee (?:more|full|pack|package|label)|\bread more|\bvoir plus|\[?(?:illegible|unreadable)\]?|\?\?|�", text, re.I):
        return "The ingredient list looks cut off or partly unreadable."
    latin = [c for c in letters if "LATIN" in unicodedata.name(c, "")]
    if len(latin) < len(letters) or any(not norm(c) for c in set(latin)):
        return "Part of the label uses letters that aren't English or French."
    if text.count("(") != text.count(")"):
        return "The ingredient list looks incomplete: a bracket never closes."
    words = [w for w in norm(text).split() if w != "|" and len(w) > 2]
    if len(words) >= 6 and not any(w in LABEL_WORDS or w.rstrip("s") in LABEL_WORDS for w in words):
        return "The label doesn't look like English or French."
    return None


def item_texts(item: dict) -> tuple[str, str]:
    """(what it contains, what it may contain), as normalised text."""
    maybe = " | ".join(readings(item.get("may_contain")))
    # Each field is split on its own, so a warning in one can't swallow the next.
    contains = []
    for text in [t for f in ("name", "ingredients", "contains") for t in readings(item.get(f))]:
        m = PRECAUTION.search(text)
        if m:
            contains.append(text[: m.start()])
            maybe += " | " + text[m.end():]
            after = re.search(r"\| (?:contains|contient|ingredients) (?:\| )?(.*)", text[m.end():])
            if after:
                contains.append(after.group(1))
        else:
            contains.append(text)
    return " | ".join(contains), maybe


HIDES_ANYTHING = ["spice", "spices", "epice", "epices", "seasoning", "assaisonnement", "natural flavour", "natural flavor",
                  "arome", "arome naturel", "flavouring", "flavoring", "artificial flavour", "vegetable", "fruit",
                  "extract", "vegetable oil"]


NEGATED = re.compile(r"\b(?:without|no|never any|free of|free from|excluded|excludes|sans)(?: (?:the|any|added|of))? [a-z]+(?: free)?")


def read_page(item: dict) -> tuple[str, str]:
    """(warnings, everything else) from the rest of a product page. Shops often put 'may contain' in the description."""
    text = " | ".join(readings(item.get("page_text")))
    warnings = " | ".join(text[m.end(): m.end() + 200] for m in PRECAUTION.finditer(text))
    return warnings, NEGATED.sub(" ~ ", text)


GLUTEN_FREE = re.compile(r"(?<!not )(?<!non )(?<!pas )\b(?:gluten free(?! (?:range|version|option|alternative|recipe|variet|line|collection))|sans gluten)\b")
# Talk of other products: "try our gluten free oats".
ELSEWHERE = re.compile(r"\b(?:also (?:make|sell|offer|stock|have|do|come|available)|try our|see our|looking for|prefer)(?: [a-z]+){0,4} (?:gluten free|sans gluten)\b")
# A piece of the ingredient list that speaks for the whole product, not for one ingredient.
WHOLE = re.compile(r"^(?:.* )?gluten free(?: (?:and|vegan|certified|by|products?|non|dairy|nut|soy|kosher|organic|foods?)\b.*)?$|^(?:produit )?sans gluten$")


def claims_gluten_free(item: dict) -> bool:
    """The product itself claims it. One gluten-free ingredient in the list isn't a claim for the whole product."""
    page = plainly(norm(item.get("page_text") or ""))
    for piece in norm(item.get("ingredients") or "").split(" | "):
        if re.search(r"gluten free|sans gluten", piece) and not WHOLE.search(piece):
            page = page.replace(piece, " ~ ")
    return any(GLUTEN_FREE.search(ELSEWHERE.sub(" ~ ", t)) for t in (plainly(norm(item.get("name") or "")), page))


OATS = pattern(["oat", "oatmeal", "avoine", "gruau"])


def means_oats(entry) -> bool:
    """An oat allergy, not coeliac disease: gluten-free oats are still oats."""
    title = norm(entry.get("name") if isinstance(entry, dict) else entry)
    return bool(re.search(r"\b(?:oats?|oatmeal|avoine)\b", title)) and not re.search(r"gluten|celiac|coeliac", title)


def check_page(res, who, entry, page, claimed):
    """The page talks about an allergen that the ingredient list doesn't name."""
    if means_oats(entry):
        claimed = False
        if find(page, OATS) and not any(r["for"] == who and r["verdict"] == BLOCK for r in res.reasons):
            res.add(ASK, who, "The page mentions oats, but the ingredient list doesn't. Check which is right.")
    found, extra = resolve_allergy(entry)
    for k, name in found:
        hit = find(page, *allergen_patterns(k, claimed)[:2]) if k else find(page, pattern([name, singular(name), *extra]))
        if hit and not any(r["for"] == who and r["verdict"] == BLOCK for r in res.reasons):
            res.add(ASK, who, f"The page mentions {hit}, but the ingredient list doesn't. Check which is right.")


def check_allergy(res, who, entry, contains, maybe, plain, market, claimed=False, home=False):
    if means_oats(entry):
        claimed = False
        if find(contains + " | " + maybe, OATS):
            res.add(BLOCK, who, "Contains or may contain oats. Gluten-free oats are still oats.")
            return
    found, extra = resolve_allergy(entry)
    strict = not (isinstance(entry, dict) and entry.get("may_contain") == "ok")
    unknown = [label for key, label in found if key is None]
    title = str(entry.get("name") if isinstance(entry, dict) else entry)
    if unknown or extra:
        own = pattern([x for w in (*unknown, *extra) for x in (w, singular(w), singular(w) + "fruit")])
        hit = find(contains, own)
        if hit:
            res.add(BLOCK, who, f"Contains {hit} ({title} allergy).")
        elif find(maybe, own):
            res.add(BLOCK if strict else ASK, who, f"May contain {title}.")
    if unknown and not plain:
        hit = find(contains, pattern(HIDES_ANYTHING))
        if hit:
            res.add(ASK, who, f"'{hit}' could hide {title}, which shops don't have to spell out. Ask the maker.", can_ok=True)
    for k, name in found:
        if k is None:
            continue
        terms, safe, vague = allergen_patterns(k, claimed)
        if k == "gluten":
            name = "gluten"
        hit = find(contains, terms, safe)
        if hit and home and k == "gluten":
            res.add(ASK, who, f"Contains {hit} (gluten). Coeliac disease is about swallowing it, so this matters most for "
                              "lips, hands and dishes. Your choice.", can_ok=True)
            continue
        if hit:
            res.add(BLOCK, who, f"Contains {hit} ({name})." if k == "gluten" else f"Contains {hit} ({name} allergy).")
            continue
        if ALLERGENS[k].get("needs_claim") and not claimed and not home:
            risky = find(contains, pattern(ALLERGENS[k]["needs_claim"]), re.compile(r"\bgluten free(?: [a-z]+){1,3}"))
            if risky and not find(contains, pattern(ALLERGENS[k]["no_claim_needed"])):
                res.add(ASK, who, f"No gluten-free claim. Foods like {risky} often pick up gluten in fields and mills, "
                                  "so choose one labelled gluten-free.")
        hit = find(maybe, terms, safe)
        if hit:
            res.add(BLOCK if strict else ASK, who, f"May contain {hit} ({name} allergy).")
            continue
        slip = near_miss(contains + " | " + maybe, k, safe)
        if slip:
            res.add(ASK, who, f"'{slip}' looks like a misspelling of something with {name}. Read the label again.")
            continue
        # Law makes labels name these outright, so a vague word can't be hiding them.
        declared = ALLERGENS[k]["priority"] if market == "CA" else ALLERGENS[k].get(f"named_on_{market.lower()}_labels", False) if market in ("US", "GB") else False
        hit = None if plain or declared else find(contains, vague, safe)
        if hit:
            res.add(ASK, who, f"'{hit}' can hide {name}. Check with the maker.", can_ok=True)


def check_avoid(res, who, entry, contains):
    """Preferences and intolerances: what it contains, not 'may contain'."""
    found, extra = resolve_allergy(entry)
    title = str(entry.get("name") if isinstance(entry, dict) else entry)
    for k, _ in found:
        if k:
            hit = find(contains, *allergen_patterns(k)[:2])
            if hit:
                res.add(BLOCK, who, f"Contains {hit} (avoids {title}).")
    words = [label for k, label in found if k is None] + extra
    words += [singular(w) for w in words]
    if words:
        hit = find(contains, pattern(words), pattern([f"{w} free" for w in words] + [f"sans {w}" for w in words]))
        if hit:
            res.add(BLOCK, who, f"Contains {hit} (avoids {title}).")


def rule_applies(rule, person) -> bool:
    if "stage" in rule:
        return rule["stage"] in person.get("life_stage", [])
    if rule.get("takes_medicine"):
        return bool(person.get("takes_medicine") or person.get("medicines"))
    age = person.get("age")
    if age is None:
        return False
    return rule.get("min_age", 0) <= age < rule["max_age"]


def check_item(item: dict, household: dict, today: dt.date) -> Result:
    res = Result(item)
    if not isinstance(item, dict) or not str(item.get("name", "")).strip():
        raise InputError("A basket item has no name.")
    people, country = everyone_in(household), country_of(household)
    home = item.get("kind") == "household"
    allergic = [p for p in people if p.get("allergies")]
    claimed_plain = item.get("kind") == "plain_food"
    plain = not item.get("ingredients") and (claimed_plain and is_plain_food(item["name"])
                                             or home and bool(pattern(PLAIN["hard_goods"]).search(norm(item["name"]))))
    everyone = "Everyone"

    if not plain:
        if not item.get("ingredients"):
            why = ("This isn't on the plain-food list, so it needs an ingredient list."
                   if claimed_plain else "No ingredient list, so it can't be checked.")
            res.add(ASK, everyone, why, can_ok=not allergic)
        else:
            problem = label_problem(item["ingredients"])
            if problem:
                res.add(ASK, everyone, problem, can_ok=not allergic)
        if allergic and item.get("ingredients"):
            names = ", ".join(p["name"] for p in allergic)
            checked = item.get("label_checked")
            try:
                age = (today - dt.date.fromisoformat(str(checked))).days
            except ValueError:
                age = None
            if age is None:
                res.add(ASK, names, "No date for when this label was read. Recipes change.")
            elif age > LABEL_MAX_AGE_DAYS or age < 0:
                res.add(ASK, names, f"The label was last read on {checked}. Read it again.")
            if not item.get("label_source"):
                res.add(ASK, names, "No source for this label, so no one can check it.")
            elif item.get("label_from") != "pack":
                if not str(item.get("page_text") or "").strip():
                    res.add(ASK, names, "Only the ingredient box was read. Warnings are often elsewhere on the page.")
                elif not home and not PRECAUTION.search(norm(" ".join(str(item.get(f) or "") for f in ("ingredients", "may_contain", "page_text")))):
                    res.add(OK, names, "This page has no 'may contain' line. That doesn't prove there's no risk, so check the pack.")
    if allergic and pattern(PLAIN["loose_words"]).search(norm(item["name"])):
        res.add(ASK, ", ".join(p["name"] for p in allergic),
                "Sold loose, so it can pick up allergens from the bins next to it.")

    contains, maybe = item_texts(item)
    warnings, page = read_page(item)
    maybe += " | " + warnings
    claimed = claims_gluten_free(item)
    market = "" if home else str(item.get("label_market", "")).upper()
    for person in people:
        who = person["name"]
        for a in person.get("allergies", []):
            check_allergy(res, who, a, contains, maybe, plain, market, claimed, home)
            check_page(res, who, a, page, claimed)
        for a in person.get("avoid", []):
            check_avoid(res, who, a, contains)
        for rule in LIFE["rules"]:
            if not home and rule.get("country", country) == country and rule_applies(rule, person):
                group = LIFE["groups"][rule["group"]]
                if find(contains, pattern(group["terms"]), pattern(group["safe"])):
                    res.add(rule["verdict"].upper(), who, rule["why"], LIFE["sources"][rule.get("source_" + country.lower(), rule["source"])], can_ok=True)
    for a in household.get("never_buy", []):
        check_avoid(res, everyone, a, contains)
    if item.get("kind") == "supplement" or pattern(["dietary supplement", "natural health product", "npn"]).search(contains):
        res.add(BLOCK, everyone, "Supplements are outside this plugin. Ask a pharmacist.")
    res.settle()
    return res


def check_basket(household: dict, basket: dict, today: dt.date) -> dict:
    profile = check_profile(household)
    items = basket.get("items") if isinstance(basket, dict) else None
    if not isinstance(items, list) or not items:
        raise InputError("The basket has no items.")
    results = [check_item(i, household, today) for i in items]
    blockers = list(profile["questions"])
    if profile["clinician_first"] and basket.get("written_by") != "household_or_clinician":
        for c in profile["clinician_first"]:
            blockers.append(f"{c['person']}: {', '.join(c['because'])}. Food is part of treatment here, so shop only from "
                            "a list that they or their clinician wrote.")
    out = {"checked_on": today.isoformat(), "blockers": blockers, "notes": profile["notes"],
           "items": [r.as_dict() for r in results]}
    out["counts"] = {v: sum(r.verdict == v for r in results) for v in (OK, ASK, BLOCK)}
    out["clear"] = not blockers and out["counts"][OK] == len(results)
    out["_results"] = results
    return out


def money(x) -> float:
    if isinstance(x, bool) or not isinstance(x, (int, float)) or x < 0:
        raise InputError(f"'{x}' isn't a usable price or quantity.")
    return float(x)


def monthly_budget(household: dict) -> float | None:
    if household.get("budget_week") is not None and household.get("budget_month") is not None:
        raise InputError("Give one budget, a week or a month, not both.")
    if household.get("budget_week") is not None:
        return round(money(household["budget_week"]) * 52 / 12, 2)
    return None if household.get("budget_month") is None else money(household["budget_month"])


def budget(household: dict, basket: dict, report: dict) -> dict:
    """Cash cost of the items that passed, and what they cost a month once spread out."""
    fees = basket.get("shops", {})
    shops: dict[str, dict] = {}
    unpriced, unlisted, month = [], [], 0.0
    for r in report["_results"]:
        if r.verdict != OK:
            continue
        i = r.item
        if i.get("price") is None:
            unpriced.append(i["name"])
            continue
        cost = money(i["price"]) * money(i.get("quantity", 1))
        shop = i.get("shop") or "Unnamed shop"
        s = shops.setdefault(shop, {"items": 0.0, "delivery": 0.0, "tax": 0.0})
        s["items"] += cost
        lasts = i.get("lasts_months")
        if lasts is None:
            unlisted.append(i["name"])
            month += cost
        else:
            if money(lasts) == 0:
                raise InputError(f"{i['name']}: 'lasts_months' can't be 0.")
            month += cost / lasts
    for name, s in shops.items():
        f = fees.get(name, {})
        s["delivery"], s["tax"] = money(f.get("delivery", 0)), money(f.get("tax", 0))
        s["total"] = round(s["items"] + s["delivery"] + s["tax"], 2)
        s["items"] = round(s["items"], 2)
        s["fees_confirmed"] = name in fees
        month += (s["delivery"] + s["tax"]) * money(f.get("orders_a_month", 1))
    limit = monthly_budget(household)
    return {"currency": household.get("currency") or COUNTRIES[country_of(household)], "shops": shops,
            "to_pay_now": round(sum(s["total"] for s in shops.values()), 2),
            "a_month": round(month, 2), "a_year": round(month * 12, 2),
            "budget_month": limit, "budget_week": None if limit is None else round(limit * 12 / 52, 2),
            "over_budget": limit is not None and month > limit, "left_this_month": None if limit is None else round(money(limit) - month, 2),
            "no_price": unpriced, "counted_as_one_month": unlisted}


def cart_links(report: dict) -> list[dict]:
    """Shopify cart links, built only from items that passed."""
    if report["blockers"]:
        raise InputError("No cart yet: " + " ".join(report["blockers"]))
    carts: dict[str, list] = {}
    by_hand = []
    for r in report["_results"]:
        if r.verdict != OK:
            continue
        i, v = r.item, r.item.get("shopify_variant")
        host = urlparse(str(i.get("url", ""))).netloc
        if v and str(v).isdigit() and host and re.fullmatch(r"[a-z0-9.-]+", host):
            qty = money(i.get("quantity", 1))
            if qty != int(qty) or qty < 1:
                raise InputError(f"{i['name']}: a cart needs a whole quantity.")
            carts.setdefault(host, []).append((str(v), int(qty), i["name"]))
        else:
            by_hand.append({"name": i["name"], "shop": i.get("shop"), "url": i.get("url")})
    links = []
    for host, lines in carts.items():
        q = "&".join(f"{quote(f'items[{n}][id]', safe='')}={v}&{quote(f'items[{n}][quantity]', safe='')}={qty}"
                     for n, (v, qty, _) in enumerate(lines))
        links.append({"shop": host, "items": [n for _, _, n in lines],
                      "link": f"https://{host}/cart/add?{q}&return_to=/cart"})
    return [{"links": links, "add_by_hand": by_hand}]


def show(report: dict) -> str:
    lines = []
    for b in report["blockers"]:
        lines.append(f"STOP  {b}")
    for word, title in ((BLOCK, "Keep out"), (ASK, "Ask first"), (OK, "Fine to buy")):
        rows = [i for i in report["items"] if i["verdict"] == word]
        if rows:
            lines.append(f"\n{title} ({len(rows)})")
            for i in rows:
                lines.append(f"  - {i['name']}")
                for r in i["reasons"]:
                    lines.append(f"      {r['for']}: {r['why']}")
    for n in report["notes"]:
        lines.append(f"\nNote: {n}")
    return "\n".join(lines).strip()


def read(path: str) -> dict:
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise InputError(f"Can't find {path}.") from None
    except json.JSONDecodeError as e:
        raise InputError(f"{path} isn't valid JSON: {e}.") from None


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["profile", "check", "cart", "budget"])
    ap.add_argument("household")
    ap.add_argument("basket", nargs="?")
    ap.add_argument("--today")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--budget", type=float, help="try a different budget without changing the file")
    ap.add_argument("--per", choices=["week", "month"], default="month")
    ap.add_argument("--switch", action="append", default=[], help="turn on a switch for this run, such as coeliac")
    a = ap.parse_args(argv)
    try:
        today = dt.date.fromisoformat(a.today) if a.today else dt.date.today()
        household = read(a.household)
        if a.switch and isinstance(household, dict):
            household["switches"] = [*household.get("switches", []), *a.switch]
        if a.budget is not None and isinstance(household, dict):
            household.pop("budget_week", None), household.pop("budget_month", None)
            household[f"budget_{a.per}"] = a.budget
        if a.command == "profile":
            out = check_profile(household)
            print(json.dumps(out, indent=2, ensure_ascii=False))
            return 0 if out["ready"] and not out["clinician_first"] else 1
        if not a.basket:
            raise InputError(f"'{a.command}' needs a basket file.")
        basket = read(a.basket)
        report = check_basket(household, basket, today)
        if a.command == "cart":
            print(json.dumps(cart_links(report)[0], indent=2, ensure_ascii=False))
        elif a.command == "budget":
            print(json.dumps(budget(household, basket, report), indent=2, ensure_ascii=False))
        elif a.json:
            print(json.dumps({k: v for k, v in report.items() if k != "_results"}, indent=2, ensure_ascii=False))
        else:
            print(show(report))
        return 0 if report["clear"] else 1
    except InputError as e:
        print(f"Can't check this: {e}", file=sys.stderr)
        return 2
    except Exception as e:  # anything unexpected must stop the shop, never pass it
        print(f"Can't check this, so treat every item as not cleared: {type(e).__name__}: {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
