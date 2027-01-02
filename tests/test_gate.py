import copy, datetime as dt, io, json, sys, tempfile, unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "scripts"), str(ROOT / "evals")]
import shopper as L
import fuzz, run_phrases, run_real, run_tricky

DAY = dt.date(2026, 12, 27)


def item(name="Crackers", ingredients="Rice flour, water, salt", **kw):
    return {"name": name, "ingredients": ingredients, "label_market": "CA", "label_source": "x", "label_from": "pack",
            "label_checked": "2026-12-20", "price": 2, "quantity": 1, "shop": "S", **kw}


def home(**person):
    return {"people": [{"name": "Sam", "age": 30, "allergies": [], **person}]}


def verdict(i, h):
    return L.check_item(i, h, DAY).verdict


class Labels(unittest.TestCase):
    def test_tricky_labels(self):
        with redirect_stdout(io.StringIO()) as out:
            self.assertEqual(run_tricky.main(), 0, out.getvalue())

    def test_real_products(self):
        with redirect_stdout(io.StringIO()) as out:
            self.assertEqual(run_real.main(), 0, out.getvalue())

    def test_whole_page_is_read(self):
        h = home(allergies=["milk"])
        page = {"label_from": None}
        self.assertEqual(verdict(item(**page), h), "ASK")
        self.assertEqual(verdict(item(**page, page_text="Tasty. May contain milk."), h), "BLOCK")
        self.assertEqual(verdict(item(**page, page_text="Made with real cheddar."), h), "ASK")
        self.assertEqual(verdict(item(**page, page_text="Dairy-free and tasty."), h), "OK")

    def test_random_labels(self):
        with redirect_stdout(io.StringIO()) as out:
            self.assertEqual(fuzz.main(4000, 7), 0, out.getvalue())

    def test_every_word_in_the_lists_is_caught(self):
        for key, data in L.ALLERGENS.items():
            terms, safe, _ = L.allergen_patterns(key)
            for t in data["terms"]:
                self.assertTrue(L.find(L.norm(t), terms, safe), f"{key}: {t} is hidden by a safe phrase")

    def test_may_contain_blocks_allergy_not_preference(self):
        i = item(ingredients="Rice, salt. May contain milk.")
        self.assertEqual(verdict(i, home(allergies=["milk"])), "BLOCK")
        self.assertEqual(verdict(i, home(avoid=["milk"])), "OK")

    def test_never_buy(self):
        h = home(); h["never_buy"] = ["palm oil"]
        self.assertEqual(verdict(item(ingredients="Oats, palm oil, salt"), h), "BLOCK")
        self.assertEqual(verdict(item(name="Palm oil free spread", ingredients="Olive oil, salt"), h), "OK")

    def test_supplements_stay_out(self):
        self.assertEqual(verdict(item(kind="supplement"), home()), "BLOCK")


class LifeStages(unittest.TestCase):
    def person(self, rule):
        if "stage" in rule:
            return home(life_stage=[rule["stage"]])
        if rule.get("takes_medicine"):
            return home(takes_medicine=True)
        return home(age=max(rule.get("min_age", 0), rule["max_age"] - 0.5))

    def test_every_rule_fires_and_has_a_source(self):
        for rule in L.LIFE["rules"]:
            self.assertTrue(L.LIFE["sources"][rule["source"]].startswith("https://"))
            for term in L.LIFE["groups"][rule["group"]]["terms"]:
                got = verdict(item(name=term, ingredients="water, salt"), {**self.person(rule), "country": rule.get("country", "CA")})
                want = L.RANK[rule["verdict"].upper()]
                self.assertGreaterEqual(L.RANK[got], want, f"{rule} {term}")

    def test_safe_phrases_pass(self):
        for name, stage in [("Honeydew melon", None), ("Brussels sprouts", "pregnant"), ("Red wine vinegar", "pregnant"),
                            ("Canned light tuna", "pregnant"), ("Sushi rice", "pregnant")]:
            h = home(life_stage=[stage]) if stage else home(age=0.7)
            self.assertEqual(verdict(item(name=name, ingredients="water, salt"), h), "OK", name)

    def test_rules_only_touch_the_right_person(self):
        self.assertEqual(verdict(item(name="Honey", ingredients="Honey"), home()), "OK")
        self.assertEqual(verdict(item(name="Honey", ingredients="Honey"), home(age=1)), "OK")
        self.assertEqual(verdict(item(name="Honey", ingredients="Honey"), home(age=0.9)), "BLOCK")


class People(unittest.TestCase):
    def test_silence_about_allergies_is_not_none(self):
        h = home(); del h["people"][0]["allergies"]
        self.assertFalse(L.check_profile(h)["ready"])
        self.assertTrue(L.check_basket(h, {"items": [item()]}, DAY)["blockers"])

    def test_clinician_first_stops_the_cart_unless_the_list_is_theirs(self):
        for words in ("Stage 3 kidney disease", "on warfarin", "eating disorder, recovering", "type 1 diabetes"):
            h = home(conditions=[words])
            r = L.check_basket(h, {"items": [item()]}, DAY)
            with self.assertRaises(L.InputError):
                L.cart_links(r)
            r = L.check_basket(h, {"items": [item()], "written_by": "household_or_clinician"}, DAY)
            self.assertTrue(r["clear"])

    def test_how_people_describe_allergies(self):
        with redirect_stdout(io.StringIO()) as out:
            self.assertEqual(run_phrases.main(), 0, out.getvalue())

    def test_unknown_allergy_stops_until_confirmed(self):
        self.assertFalse(L.check_profile(home(allergies=["dragonfruit"]))["ready"])
        h = home(allergies=[{"name": "dragonfruit", "also": ["pitaya"]}])
        self.assertTrue(L.check_profile(h)["ready"])
        self.assertEqual(verdict(item(ingredients="Water, pitaya puree, salt"), h), "BLOCK")
        self.assertEqual(verdict(item(ingredients="Water, natural flavour, salt"), h), "ASK")

    def test_spelling_is_suggested(self):
        self.assertIn("peanut", L.check_profile(home(allergies=["penut"]))["questions"][0])

    def test_modes_cannot_stand_in_for_a_need(self):
        for mode in ("pregnancy", "little_ones"):
            self.assertFalse(L.check_profile({**home(), "modes": [mode]})["ready"], mode)
        self.assertTrue(L.check_profile({**home(life_stage=["pregnant"]), "modes": ["basics", "pregnancy"]})["ready"])
        with self.assertRaises(L.InputError):
            L.check_profile({**home(), "modes": ["renal"]})

    def test_every_mode_is_explained(self):
        text = (ROOT / "skills/healthy-shop/references/modes.md").read_text(encoding="utf-8")
        for m in L.MODES:
            self.assertIn(f"`{m}`", text)

    def test_bad_input_is_refused(self):
        for bad in ({}, {"people": []}, {"people": ["Sam"]}, home(age="thirty"), home(age=-1), home(life_stage=["teen"]),
                    home(allergies="milk"), home(allergies=[""])):
            with self.assertRaises(L.InputError):
                L.check_profile(bad)


class HouseholdDecision(unittest.TestCase):
    say = {"by": "Sam", "on": "2026-12-27", "why": "Will be cooked"}

    def test_can_settle_a_choice(self):
        i = item(name="Alfalfa", ingredients="Alfalfa", household_ok=self.say)
        self.assertEqual(verdict(i, home(life_stage=["pregnant"])), "OK")

    def test_can_never_settle_a_block(self):
        i = item(ingredients="Milk, salt", household_ok=self.say)
        self.assertEqual(verdict(i, home(allergies=["milk"])), "BLOCK")

    def test_can_never_settle_a_missing_label_for_an_allergy(self):
        i = item(ingredients=None, household_ok=self.say)
        self.assertEqual(verdict(i, home(allergies=["milk"])), "ASK")

    def test_needs_who_when_and_why(self):
        i = item(name="Alfalfa", ingredients="Alfalfa", household_ok={"by": "Sam"})
        self.assertEqual(verdict(i, home(life_stage=["pregnant"])), "ASK")


class Switches(unittest.TestCase):
    def test_switches_protect_the_whole_house(self):
        for switch, label in [("coeliac", "Barley, water, salt"), ("dairy_free", "Whey, water, salt"), ("nut_free", "Peanuts, salt, sugar"),
                              ("nut_free", "Cashews, salt, sugar"), ("shellfish_free", "Squid, salt, water"), ("vegan", "Honey, water, salt")]:
            h = {**home(), "switches": [switch]}
            self.assertEqual(verdict(item(ingredients=label), h), "BLOCK", switch)
            self.assertEqual(verdict(item(ingredients="Rice, water, salt", page_text="Gluten free."), h), "OK", switch)
        with self.assertRaises(L.InputError):
            L.check_profile({**home(), "switches": ["keto"]})

    def test_every_switch_does_something(self):
        real = {"coeliac disease": "wheat", "tree nuts": "almonds", "shellfish": "shrimp", "red meat": "beef", "pork only": "pork", "beef only": "beef", "scaleless fish": "catfish", "sulphites": "sulphites"}
        for s, foods in {**L.SWITCHES, **L.CHOICES}.items():
            for f in foods:
                self.assertEqual(verdict(item(ingredients=f"Water, {real.get(f, f)}, salt"),
                                         {**home(), "switches": [s]}), "BLOCK", (s, f))

    def test_ways_of_eating(self):
        cases = {"no_pork": ("bacon", "pepperoni", "gelatin", "sausage"), "no_beef": ("veal", "beef tallow", "bone broth", "gelatin"),
                 "halal": ("beef", "chicken", "gelatin", "white wine", "bacon"), "kosher": ("beef", "chicken", "shrimp", "squid", "catfish", "carmine"),
                 "pescatarian": ("beef", "turkey", "gelatin"), "no_red_meat": ("lamb", "beef"), "no_poultry": ("chicken fat", "duck")}
        for s, foods in cases.items():
            for f in foods:
                self.assertEqual(verdict(item(ingredients=f"Water, {f}, salt"), {**home(), "switches": [s]}), "BLOCK", (s, f))
        for s, f in (("no_pork", "beef"), ("no_pork", "turkey bacon"), ("no_beef", "pork"), ("pescatarian", "salmon"), ("halal", "salmon"), ("kosher", "salmon"), ("no_poultry", "beef"), ("no_red_meat", "chicken")):
            self.assertEqual(verdict(item(ingredients=f"Water, {f}, salt"), {**home(), "switches": [s]}), "OK", (s, f))
        for typed in ("pork", "beef", "gelatin", "ham"):  # a typed allergy stays as strict as it was: all red meat
            self.assertIn("red_meat", [k for k, _ in L.resolve_allergy(typed)[0]], typed)

    def test_us_labels_need_not_name_mustard_or_gluten(self):
        i = item(ingredients="Water, spices, salt", label_market="US")
        self.assertEqual(verdict(i, home(allergies=["mustard"])), "ASK")
        self.assertEqual(verdict(i, home(allergies=["sesame"])), "OK")
        self.assertEqual(verdict({**i, "label_market": "CA"}, home(allergies=["mustard"])), "OK")

    def test_country_changes_fish_advice(self):
        fish = item(name="King mackerel", ingredients="King mackerel, salt, water")
        self.assertEqual(verdict(fish, {**home(life_stage=["pregnant"]), "country": "US"}), "BLOCK")
        self.assertEqual(verdict(fish, home(life_stage=["pregnant"])), "ASK")
        sword = item(name="Swordfish", ingredients="Swordfish, salt")
        for c in ("GB", "UK"):
            self.assertEqual(verdict(sword, {**home(life_stage=["pregnant"]), "country": c}), "BLOCK")
            self.assertEqual(verdict(sword, {**home(age=12), "country": c}), "BLOCK")
            self.assertEqual(verdict(sword, {**home(), "country": c}), "OK")
        with self.assertRaises(L.InputError):
            L.check_profile({**home(), "country": "FR"})

    def test_uk_labels_name_all_fourteen_allergens(self):
        i = item(ingredients="Water, spices, salt", label_market="GB")
        for a in ("mustard", "celery", "lupin", "mollusc", "sesame"):
            self.assertEqual(verdict(i, home(allergies=[a])), "OK", a)
        self.assertEqual(verdict({**i, "label_market": "US"}, home(allergies=["mustard"])), "ASK")
        for a, food in (("wheat", "wholemeal flour"), ("fish", "Worcester sauce"), ("crustacean", "prawns"), ("peanut", "monkey nuts"), ("mollusc", "whelks")):
            self.assertEqual(verdict(item(ingredients=f"Water, {food}", label_market="GB"), home(allergies=[a])), "BLOCK", food)


class HouseholdItems(unittest.TestCase):
    def test_soaps_are_checked_too(self):
        self.assertEqual(verdict(item(name="Hand soap", ingredients="Water, prunus amygdalus dulcis oil, glycerin", **{"kind": "household"}), home(allergies=["tree nuts"])), "BLOCK")
        self.assertEqual(verdict(item(name="Hand soap", ingredients="Water, glycerin, parfum", kind="household"), {**home(), "switches": ["fragrance_free"]}), "BLOCK")
        self.assertEqual(verdict(item(name="Hand soap", ingredients=None, kind="household"), home(allergies=["milk"])), "ASK")

    def test_gluten_in_soap_is_the_persons_choice(self):
        got = L.check_item(item(name="Hand soap", ingredients="Water, avena sativa extract", kind="household"), home(allergies=["celiac"]), DAY)
        self.assertEqual((got.verdict, got.reasons[-1]["person_can_settle"]), ("ASK", True))

    def test_things_without_ingredients_pass(self):
        for n in ("Toilet paper, 9 rolls", "Glass jars, 6", "Cast iron skillet"):
            self.assertEqual(verdict(item(name=n, ingredients=None, kind="household"), home(allergies=["milk"])), "OK", n)


class MoneyAndCarts(unittest.TestCase):
    def test_weekly_budget_and_trying_another(self):
        self.assertEqual(L.monthly_budget({"budget_week": 120}), 520.0)
        with self.assertRaises(L.InputError):
            L.monthly_budget({"budget_week": 1, "budget_month": 2})
        args = ["budget", str(ROOT / "examples/household.json"), str(ROOT / "examples/basket.json"), "--today", "2026-12-27"]
        for extra, over in ([], False), (["--budget", "10", "--per", "week"], True):
            with redirect_stdout(io.StringIO()) as out:
                L.main(args + extra)
            self.assertEqual(json.loads(out.getvalue())["over_budget"], over)

    def test_budget_sums(self):
        h = home(); h["budget_month"] = 100
        b = {"shops": {"S": {"delivery": 5, "tax": 1, "orders_a_month": 2}},
             "items": [item(price=10, quantity=2, lasts_months=4), item(price=3, quantity=1),
                       item(price=50, ingredients="...")]}
        m = L.budget(h, b, L.check_basket(h, b, DAY))
        self.assertEqual(m["to_pay_now"], 29.0)          # 20 + 3 + 5 + 1, held item left out
        self.assertEqual(m["a_month"], 20.0)             # 20/4 + 3 + 6*2
        self.assertEqual(m["left_this_month"], 80.0)
        self.assertEqual(m["counted_as_one_month"], ["Crackers"])

    def test_missing_and_bad_prices(self):
        h = home()
        b = {"items": [item(price=None)]}
        self.assertEqual(L.budget(h, b, L.check_basket(h, b, DAY))["no_price"], ["Crackers"])
        for bad in (-1, "5", True):
            b = {"items": [item(price=bad)]}
            with self.assertRaises(L.InputError):
                L.budget(h, b, L.check_basket(h, b, DAY))

    def test_cart_holds_only_what_passed(self):
        h = home(allergies=["milk"])
        shop = "https://shop.example.com/products/x"
        b = {"items": [item(name="Good", url=shop, shopify_variant="11", quantity=2),
                       item(name="Bad", ingredients="Milk", url=shop, shopify_variant="22"),
                       item(name="Held", ingredients=None, url=shop, shopify_variant="33"),
                       item(name="No link")]}
        c = L.cart_links(L.check_basket(h, b, DAY))[0]
        self.assertEqual(c["links"][0]["items"], ["Good"])
        self.assertNotIn("22", c["links"][0]["link"]); self.assertNotIn("33", c["links"][0]["link"])
        self.assertEqual([x["name"] for x in c["add_by_hand"]], ["No link"])


class Files(unittest.TestCase):
    def test_examples_run(self):
        h = json.loads((ROOT / "examples/household.json").read_text()); b = json.loads((ROOT / "examples/basket.json").read_text())
        r = L.check_basket(h, b, DAY)
        self.assertEqual([i["verdict"] for i in r["items"]], ["OK", "OK", "OK", "BLOCK", "BLOCK", "ASK", "ASK", "OK", "OK"])

    def test_command_line_never_crashes_quietly(self):
        with tempfile.TemporaryDirectory() as d:
            for text in ("", "[]", "{", '{"people": 3}', '{"people":[{"age":3,"allergies":[5]}]}'):
                p = Path(d) / "h.json"; p.write_text(text)
                with redirect_stderr(io.StringIO()), redirect_stdout(io.StringIO()):
                    self.assertIn(L.main(["check", str(p), str(ROOT / "examples/basket.json")]), (1, 2))

    def test_no_personal_files_in_the_repo(self):
        for name in ("my-household.json", "my-basket.json"):
            self.assertFalse(list(ROOT.rglob(name)))


if __name__ == "__main__":
    unittest.main()
