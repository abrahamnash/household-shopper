# Safety

## What the checker promises

1. A product with an allergen named on its label is kept out of the cart, and so is one that "may contain" it.
2. A product with a missing, cut-off, unreadable, foreign-language or out-of-date label is held.
3. An allergy it doesn't recognise stops the whole shop until someone confirms what it is.
4. If the checker hits an error, nothing is cleared.
5. No one can override "keep out". A person can settle some "ask first" holds, but not a missing label when someone has an allergy.

## What it can't know

- Whether the label is right. Undeclared allergens cause recalls. Check the recall list for [Canada](https://recalls-rappels.canada.ca/en) the [USA](https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts) or the [UK](https://www.food.gov.uk/news-alerts/search/alerts).
- Whether Claude copied the label correctly. It is told to copy word for word and give the source, so check the source when it matters.
- Trace amounts that nobody declared. "May contain" wording is voluntary in many places, so its absence proves nothing.
- Which individual foods a person's allergist has cleared.
- Rare names for an allergen that are in neither its lists nor the label's "contains" line.
- Monthly totals. It checks one basket at a time.

Some allergens must be named in plain words by law, so for those a vague word such as "spices" is accepted. The list depends on the country. Canada's includes mustard, molluscs and gluten sources. The [USA's nine](https://www.fda.gov/food/food-labeling-nutrition/food-allergies) don't. The [UK's fourteen](https://www.food.gov.uk/business-guidance/allergen-guidance-for-food-businesses) add celery and lupin. Everywhere else, vague words are held.

## If something goes wrong

If someone has swelling, trouble breathing, repeated vomiting or faintness after eating, use their epinephrine (adrenaline) auto-injector if they have one and call 911, 999 in the UK, or your local emergency number. Don't wait to check a label.

## Reporting a miss

If the checker cleared something it should have kept out, open an issue titled "Unsafe pass" with the product, the exact label text and the allergy. Leave out names and health details.
