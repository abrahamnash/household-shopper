# How it was tested

First written for version 0.7.3, on 27 December 2026, and added to for 0.9. A score is from the day it was measured, so run the tests again before you rely on one. The tests cover the checker, which is the code that decides what may go in a cart.

| Test | What it checks | Result |
| --- | --- | --- |
| Independent word exam | Ingredient names tagged with allergens by Open Food Facts, in English and French | 2,251 of 2,273 main names caught (99.0%), and 1,376 of 1,398 other names (98.4%) |
| Tricky labels | Hand-written traps, such as "almond milk chocolate" and lists that are cut off | 89 of 89 |
| Real products | Nine products copied from a Canadian shop's pages | 33 of 33 |
| Labels from Open Food Facts | 121 real labels from Canada, the USA and the UK, with the answers written first | Before fixes, 2 labels had a wrong "OK". None after |
| How people describe allergies | "milk and eggs", "penuts", "not sure" | 44 of 44 |
| Random labels | An allergen hidden at random in made-up labels, plus typos | No misses in the last 90,000 |
| Web page's copy of the checker | 6,000 random products and households, compared with the main checker | Identical every time |
| Web page's planner | 400 random households, budgets, switches and lengths of shop, using real shop listings | Nothing in a cart that the main checker keeps out |
| Supplements | Every listing against the adult daily limits, allergies and children's products | Nothing too strong or unsuitable in a cart |
| UK and wider supplements | Fresh vegetables, British names, country limits, pregnancy holds, typed-in words | All pass |
| Safety to install | No network, hidden text, extra programs or unknown links | All 10 checks pass |
| Unit tests | Life-stage rules, switches, budgets, carts, bad files | All pass |

## Read these scores with care

The checker was improved using these same tests, so they show what has been fixed, not how it will do on something new. The fairest numbers are the first tries:

- **87.5%** of main ingredient names, before any fixes.
- **89.5%** of the other names, before any of those had been looked at.
- **4 of 16** ways of describing an allergy.

Of the main names it still misses, some aren't allergens under Canadian rules, such as kola nut, horseradish and teff. Others are real gaps, such as a few rare fish and French words with two meanings.

## Checked by hand

On 27 December 2026 the web page's searches ran against all the shops, and a cart link was opened at each of the four in Canada and the USA. The UK carts weren't opened at first, and one of them failed: Whole Food Earth keeps its basket on another address. After the fix, the carts for Whole Food Earth, Planet Organic and Eversfield Organic opened with the right items and prices. Nothing was ordered.

## Mistakes found along the way

- "Milk and eggs" typed as one allergy protected against neither. An allergy the checker doesn't recognise now stops the shop.
- A chocolate bar's "may contain" line was in the page description, not the ingredients box. The checker now holds a product if only the box was read.
- "Almond milk chocolate" was read as almond milk.
- An invisible character inside "milk" hid it.
- One set of tests couldn't notice a broken comma rule. Breaking the code on purpose showed that, and the tests now catch it.

- Plain lentils, quinoa and flax with no gluten-free claim passed for coeliac disease. They are now held.
- The planner put sardines in olive oil in the cart as the olive oil.
- In round 1, an attack on the checker and the page found a dozen more kinds of mistake. Words stuck together ("soylecithin"), footnotes ("milk¹"), leftovers of web pages ("bl&eacute;"), "fruits à coque" (French for tree nuts), "not made in a nut-free facility" read as nut-free, a "Contains" line after the nutrition facts, and only the last list of a multipack being read. All are in `tests/test_real_labels.py`.
- Typing "oats" let gluten-free oats through. They're still oats.
- Typing "carrot" left carrots on the list to buy nearby, because loose food never went through the checker. It does now.
- An allergy the page didn't know was only mentioned in small text. It now stops the shop until the person fixes the spelling or confirms it.
- Ticking an allergy while the shops were still answering showed carts that hadn't been checked for it.
- A month's shop held one box of eggs and one pack of chicken, because the shop didn't state the size clearly. A usual size is now assumed, and the page says so.

## Not tested yet

- **A cart filled by the 0.9 page from the real shops.** The fill was only tested with saved listings. On 1 January 2027 a sample cart link opened at all nine shops, but nobody had run the new page from start to finish.
- The 34 recipes. Nobody has cooked them, and no dietitian has read them.
- The new foods at real shops: ground turkey, white fish, mushrooms, cauliflower, leeks, green beans and parsley have no saved listings yet.
- Whether a label's dose is more than one pill. The strength check reads one pill, so follow the label.
- A whole real order from the web page, delivered and eaten.

- Whether Claude follows the skills well from start to finish: copying labels exactly, asking the right questions, and stopping at the cart. This needs runs by real people.
- Real households with allergies.
- Labels in languages other than English and French, beyond the main allergen words in Spanish, Italian, German, Dutch and Portuguese.
- Words run together in lower case, such as "saltegg".
- Review by an allergist or dietitian.

## Run them yourself

```
python3 -m unittest discover -s tests
python3 evals/fuzz.py 20000
python3 evals/exam.py path/to/ingredients.txt
python3 tools/look.py pictures-folder
```

The last one opens the page in a real browser and needs Playwright.

The exam file isn't included because it has its own licence. It's `taxonomies/food/ingredients.txt` in the [Open Food Facts server project](https://github.com/openfoodfacts/openfoodfacts-server).
