# LivLyfe

Real food and simpler basics for your home, checked for your allergies. **Household Shopper** is the part that fills the cart.

**A week, two weeks or a month of functional medicine groceries, checked for your allergies and budget, already in the cart.**

Say who's at home, what must be kept out and what you can spend. It plans the meals, finds real products, reads every label and fills the carts. You choose delivery and pay. For Canada, the USA and the UK.

> Early version, 0.14.0. It reads labels, and labels can be wrong or out of date. Always read the pack before anyone with an allergy eats it. It isn't medical advice, and no allergist or dietitian has reviewed it yet.

**[Open LivLyfe](https://abrahamnash.github.io/household-shopper/)**

[![The home page, with a basket of vegetables and the main choices](docs/preview.png)](https://abrahamnash.github.io/household-shopper/)

> **Experimental.** You're responsible for the final choice of every food, supplement and household item. This tool and the AI behind the plugin can make mistakes, and shop labels can be wrong. It isn't medical advice, so see a doctor, pharmacist, dietitian or other qualified practitioner before changing your diet or taking a supplement. You place and pay for every order yourself. As far as the law allows, its makers accept no responsibility for any loss, reaction or harm.

## Two ways to use it

**In your browser, with no account.** [Open the page](https://abrahamnash.github.io/household-shopper/). Plan a weekly shop, browse the aisles, or take the health check. Everything goes into one basket, and from there you open each shop's cart and pay. It works with Goodness Me! and La Moisson in Canada, Vitacost and US Wellness Meats in the USA, and Whole Food Earth, Planet Organic and Eversfield Organic in the UK, with Igennus and Metabolics for supplements. In the UK the first week of fresh vegetables goes in the cart too.

**With Claude.** The plugin can use any shop, plan around what's in your cupboard, and look for local farms. In Claude Code:

```
/plugin marketplace add abrahamnash/household-shopper
/plugin install household-shopper@household-shopper
```

Then say:

- "Do our weekly shop for $160, dairy-free and nut-free"
- "Turn on coeliac and plan five dinners"
- "Can my daughter eat this?" with a photo of the label
- "Find fragrance-free laundry powder and dish soap"
- "What would it look like on $120 a week?"

You need Python 3.9 or newer. Nothing else is installed.

## Switches

Turn these on or off each time you shop.

| Keep out completely, "may contain" too | Leave out by choice |
| --- | --- |
| Coeliac or gluten-free, dairy, nuts, egg, shellfish, fish, soy, sesame, mustard, wheat, sulphites, corn | Vegetarian, vegan, no pork, fragrance-free |

You can also add allergies for one person, and any other food by name. 

## What goes in the cart

Vegetables first, protein at every meal, beans, seeds and olive oil. Fish is wild and low in mercury, and meat and eggs are grass-fed or pasture-raised where possible. No added sugar, artificial additives or refined seed oils. Household items are fragrance-free. Part of the budget is kept back for fresh vegetables, which are better bought nearby. A month's shop puts eggs, yogurt and tofu in a second, smaller cart for two weeks later, because they won't keep.

This is a way of choosing food, not a treatment. The case for vegetables, beans, fish and olive oil is strong. The case for avoiding seed oils and always buying organic is weaker.

## Supplements

The web page can also find supplements you already take, or that your clinician suggested. The health check may say that one of three is worth asking a pharmacist or doctor about, and it never adds one for you. It leaves out children's products, gummies, anything stronger in one pill than the adult daily limit, and anything that clashes with your allergies. If you say you're pregnant, breastfeeding, trying to conceive or on medicine, it shows a clear warning to check the list with a professional, and holds back a few products such as general multivitamins. You pick from a list of 21, each with its own strength limit.

## How it works

| Step | Who does it |
| --- | --- |
| Plan meals, find products, compare prices | The web page, or Claude |
| Decide what may go in a cart | Plain code, the same way every time |
| Settle choices, sign in, pay | You |

The checker gives each product one of three answers:

- **OK:** nothing on the label matches anyone's needs.
- **Ask first:** something is missing or unclear, such as a cut-off label or lentils with no gluten-free claim.
- **Keep out:** it contains, or may contain, something that must be kept out. Nobody can override this, including Claude.

Cart links are built only from products marked OK.

## What it covers

- Labels in English and French, from Canada, the USA and the UK. US labels don't have to name mustard, molluscs, barley or rye, so it is stricter with them.
- Food-safety rules for pregnancy, trying to conceive, breastfeeding, babies and young children, each with a link to its public source.
- Household items: cleaning, laundry, soap, paper, pans and filters. It knows common allergens by the Latin names used on soaps.
- A weekly or monthly budget, with what you pay now and what it costs a month once a big bag is spread over the time it lasts.

## What it won't do

- Pay, sign in, or open accounts for you.
- Tell you what supplements to take, diagnose anything, or claim that a food or product treats a condition.
- Plan meals for someone whose food is part of treatment, such as kidney disease or insulin. It can shop a list their clinician wrote.

## Is it safe to install?

The checker can't go online, change files or run other programs, and nothing starts by itself. The web page can contact only the shops it lists. Tests fail if that ever changes. See [SECURITY](SECURITY.md) for what is and isn't promised.

## Is it any good?

See [how it was tested](docs/TESTING.md) for the scores, the mistakes it made and what is still untested.

## What's in this repository

| Folder | What it holds |
| --- | --- |
| `docs/` | The finished web page, and how everything was tested |
| `web/` | The parts the page is built from: checker, planner, marks it looks for, supplements, fonts |
| `skills/` | What Claude follows when you use the plugin |
| `scripts/` | The checker the plugin runs, and its lists of allergens and food rules |
| `tests/`, `evals/` | Safety tests, tricky labels and real shop listings |
| `examples/` | A made-up household and basket |
| `tools/` | Builds `docs/index.html` from `web/` |

## Your privacy

Your household file stays where Claude saves it, on your computer or in your chat. This project collects nothing. Claude does read the file to do the shop, so your AI provider's privacy terms apply. Don't put the file in a public folder.

## Licence

Free for personal and other non-commercial use under the [PolyForm Noncommercial licence](LICENSE). For business use, open an issue to ask.

## Found a product it got wrong?

That's the most useful thing you can send. See [CONTRIBUTING](CONTRIBUTING.md).
