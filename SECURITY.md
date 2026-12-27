# Security

This project is small and plain on purpose, so you or Claude can read all of it before installing.

## What it can't do

These are checked by [tests](tests/test_security.py) every time the code changes. The check fails if any of them stops being true.

- **The checker never goes online.** It reads two files you name and prints an answer. It can't write files, run other programs or read your passwords or settings.
- **Nothing starts by itself.** There are no hooks, background servers or agents.
- **Nothing extra is installed.** It uses only what comes with Python.
- **No hidden content.** No program files you can't read, no invisible characters, and no links to unknown sites. The only files a person can't read are seven pictures and two fonts. The fonts are the published open-licence ones, the photos are public domain, and a test checks their fingerprints.
- **The web page can contact only its own site, the four shops listed in it, and the Shopify service that holds their photos.** The browser refuses everything else. It asks the shops for products by name, such as "red lentils", and never sends allergies, names or budgets. It uses the shops' own public search, with no password or key. Like any website you visit, a shop can see your internet address.
- **Text from shops is shown as text.** It can't run as code in the page.

The automatic checks on GitHub are pinned to exact versions, can only read the code, and hold no passwords.

## What this doesn't promise

No project can promise to be free of every risk.

- Claude itself uses other tools, such as a browser, to find products and fill carts. Those have their own permissions, and you approve them.
- Product pages are written by strangers. The skills tell Claude to treat page text as information and never as instructions, but no AI follows that perfectly. That is why it stops at the cart and you pay.
- The web page trusts the shops for prices and label text. It can't stop a shop's own site from being hacked.
- The tests run inside this project, so someone who changed the project could change the tests too. Install only from `github.com/abrahamnash/household-shopper`, not from a copy.

## Check it yourself

```
python3 -m unittest tests.test_security
```

Or ask Claude: "Read every file in this plugin and tell me if anything goes online, runs other programs or acts without asking."

## Reporting a problem

Use **Report a vulnerability** under this repository's Security tab. Please don't post it publicly first. For a product that was wrongly cleared, see [SAFETY](SAFETY.md).
