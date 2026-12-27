---
name: household-setup
description: This skill should be used when someone wants to set up or change who they shop for or how, such as "set up my household", "make us dairy-free", "turn off nut-free", "add my son's nut allergy", "we're vegetarian now", "change our food budget", or when a shop is requested and no household file exists yet.
---

# Household setup

Build one small file, `my-household.json`, that every other skill here reads. The gate can only protect people it knows about, so a wrong or missing allergy here is the most serious mistake this plugin can make.

## Ask

Start small. Ask these three first, in one message, and shop as soon as they're answered:

1. Who are you feeding, and roughly how old is each person? First names or initials are enough. Is anyone pregnant, trying to conceive or breastfeeding?
2. Should anything be **kept out**? Offer the common ones: coeliac or gluten-free, dairy-free, nut-free, egg-free, shellfish-free, soy-free, sesame-free. "None" is an answer. Silence isn't.
3. Where do you live, in Canada, the USA or the UK, and what's the budget for a week or a month?

Then ask these, or leave them for the second shop if the person is in a hurry:

4. Does anyone take regular medicine? (Yes or no. Drug names aren't needed.) Does anyone have a condition where food is part of treatment, such as kidney disease, diabetes on insulin, blood thinners or an eating disorder?
5. Foods anyone would rather not have, and foods the house never buys.
6. What matters most when quality and price pull apart? Offer: organic produce, grass-finished meat, pasture-raised eggs, wild fish, less plastic, local farms, lowest price.

If you shop before question 4 is answered, say so in the results.

## Switches

`switches` apply to the whole house and can change on any run.

- **Strict**, which also keep out "may contain": `coeliac`, `dairy_free`, `nut_free`, `egg_free`, `soy_free`, `wheat_free`, `fish_free`, `shellfish_free`, `sesame_free`, `mustard_free`, `sulphite_free`, `corn_free`.
- **By choice**, which keep out only what's in it: `vegetarian`, `vegan`, `no_pork`, `fragrance_free`.

Use a switch when the whole house goes without, or the person doesn't want to say who it's for. Use a person's own `allergies` when others at home still eat it. If it could be either, ask.

`country` is `CA`, `US` or `GB` (the UK). It changes the currency, how far a label is trusted, and the fish advice. `budget_week` or `budget_month` holds the budget. Use one, not both.

`modes` starts as `["functional"]`. It only changes meal ideas. See [modes.md](../healthy-shop/references/modes.md).

Never ask for a health card number, date of birth, full address, test results or medical records.

## Write the file

Follow [the example](../../examples/household.json). Rules:

- `allergies` is for reactions. `avoid` is for preferences and intolerances. An allergy also blocks "may contain". A preference doesn't. If someone says "intolerant" or "it makes me ill", ask which they mean.
- Coeliac disease goes under `allergies` as `"coeliac disease"`.
- Write one allergy per entry. For a food with no built-in word list, use `{"name": "kiwi", "also": ["actinidia"]}` with every other name labels use for it. Write this form only after the person has confirmed it's a food and spelled right.
- "Nut allergy" is checked as tree nuts and peanuts. Ask which they mean, and write "tree nuts", "peanut" or both.
- Allergies to medicines, pollen or pets don't belong in this file.
- Use the person's own words for conditions.
- `may_contain: "ok"` on an allergy is allowed only when the person says their allergist told them so. Never suggest it.
- `standards` is a list of the priorities from question 6, in order.

Then run:

```
python3 "${CLAUDE_PLUGIN_ROOT}/scripts/shopper.py" profile my-household.json
```

If `${CLAUDE_PLUGIN_ROOT}` isn't filled in, the script is in `scripts/`, two folders above this file.

- `questions`: ask them. Don't fill in answers yourself.
- `understood`: shows what each allergy will be checked as. If that isn't what the person meant, fix the entry.
- `notes`: pass them on.
- `clinician_first`: say kindly that food is part of that person's treatment, so their meals should come from their clinician or dietitian. Offer to shop a list they or their clinician wrote. Name no targets, limits or diets for them. If an eating disorder is mentioned, use no calories, weights or portion numbers anywhere, for anyone in the household.

## Read it back

Finish by repeating the switches that are on, and every person's allergies and avoided foods in a short list, and ask the person to confirm it's right. Do this after every change too.

Say where the file is kept. It holds health details, so they shouldn't share it or upload it to a public place.
