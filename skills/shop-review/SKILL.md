---
name: shop-review
description: This skill should be used when someone wants to look back at their food spending or repeat a shop, such as "how did we do this month", "repeat last month's order", "are we over budget", "make our shop cheaper", or "refresh the prices".
---

# Shop review

1. Read `my-household.json` and the last `my-basket.json`. Ask what was wasted, what ran out early and what nobody liked.
2. **Repeating a shop:** check today's price and read each label again. Update `label_checked` only for labels you really read today. Clear old `household_ok` notes: they were about that day's basket.
3. Run `check`, then `budget`, with the script at `${CLAUDE_PLUGIN_ROOT}/scripts/shopper.py`. If that path isn't filled in, it's in `scripts/`, two folders above this file.
   To try another budget without changing the file, add `--budget 140 --per week`. If they want to keep it, change `budget_week` or `budget_month` in the household file.
4. Report in a few lines: spent this month against the budget, the yearly pace, the three prices that moved most, and what changed on any label.
5. Suggest at most three changes, each with its saving a month. Start with waste, because food thrown away is the easiest money to save. Never suggest dropping something a clinician asked for.
6. Keep a dated copy of each basket, so next month has something to compare with.

If nothing needs changing, say so and stop.
