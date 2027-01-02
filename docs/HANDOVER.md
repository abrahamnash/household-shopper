# Handover

Everything needed to carry on from another computer or another Claude account. Last updated on 2 January 2027, at version 0.15.0.

## What this is

**LivLyfe** is the whole website. **Household Shopper** is the part that fills a cart. Abraham Nash owns it and decides what goes live.

Live page: https://abrahamnash.github.io/household-shopper/

## Get set up

You need Git, Python 3.11 or newer, and Node.js. Nothing else is installed.

1. Get access to **both** repos on GitHub. You need permission to push to publish.
2. Put them side by side:

```
git clone https://github.com/abrahamnash/household-shopper
git clone https://github.com/abrahamnash/abrahamnash.github.io
cd household-shopper
python3 -m unittest discover -s tests
```

If all the tests pass, you're ready. Without Node.js some tests are skipped, so don't rely on that run.

To see the site on your own computer: `python3 -m http.server -d docs`, then type `localhost:8000` into your browser.

## Two repos, one site

| Repo | What it's for |
| --- | --- |
| `household-shopper` | The code. All work happens here, on `main`. |
| `abrahamnash.github.io` | Serves the live page, from its `household-shopper` folder. That folder is a copy, so never edit it by hand. The rest of that repo is Abraham's blog. |

Pushing to the first repo changes nothing for visitors. This caught us out on 1 January.

## Make a change

1. Edit the files in `web/`.
2. Run `python3 tools/build_web.py`. It writes the finished pages into `docs/`.
3. Run `python3 -m unittest discover -s tests`. It takes about four minutes.
4. If people can see the change, run `python3 tools/look.py FOLDER` and look at the pictures. This one needs Playwright, a tool that drives a real browser.
5. Commit to `main`.
6. To go live, run `python3 tools/publish.py "what changed"`. It repeats the checks, sends the code, and copies the pages to the second repo. Add `--dry-run` to check without sending.
7. Wait two minutes, open the live page, and check it.

To undo a bad release, run `git revert` on the commit, then publish again. Don't force-push.

## Where things are

| File | What's in it |
| --- | --- |
| `web/page.html` | The main page and all its views: home, weekly shop, recipes, supplements, aisles, health check and basket |
| `web/aisles.json` | The aisles and their shelves. The menus are built from it |
| `web/store.js`, `store.css` | The aisles and the one basket. Product searches for the aisles are at the top of `store.js` |
| `web/check.js`, `check.json`, `health.json` | The health check: how it works, its questions, and what it suggests, with sources |
| `web/tested.json` | The Tested page and the notes on shelves: findings, named results, the FDA cinnamon list and open data. Recheck the FDA list often |
| `web/ways.json`, `ways.js` | Ways of eating: what each person has published, the evidence, what we leave out and our matching dinners. Never use a person's photo or say they endorse us |
| `web/shelves.json` | More products to look for, and better search words. `tests/shelf_names.json` holds names that should and shouldn't get in. `never` in `shelves.json` keeps out wrong things seen on a live shelf |
| `web/kids.js`, `kids.json` | Children's vitamins, with official limits by age. Each limit has its source. Never loosen one |
| `web/family.js`, `activities.json`, `discover.json`, `cases.json` | Healthy kids, Discover and the case stories. Discover goes out of date: recheck it every month or so |
| `web/map/` | The map for eating out, built into `docs/map.html`. It's the only page that talks to map services. Labels are in `rules.json`. Leaflet is someone else's library: don't edit it |
| `web/clinics.json`, `web/research.json`, `clinic.js` | Find a practitioner and the research library. Open each clinic's page again every few months, and check papers for retractions |
| `web/makers.json` | Makers we looked up, with the page where each mark was seen |
| `web/journal/` | The articles. Their order is `ORDER` in `tools/build_web.py`. Ones with the topic `True story` get a picture credit and sit in their own part. Use only facts with a source, and say plainly that we aren't connected with anyone named |
| `web/photos.json` | Who took each photo, and its fingerprint. Update it when a photo changes |
| `web/start.js` | Runs last: moving between views, menus and search |
| `web/parts/` | The header, the footer and the icons. Every page shares them |
| `web/base.css`, `site.css`, `home.css`, `cook.css`, `basics.css` | The look of each part |
| `web/app.js` | The weekly form, choosing dinners and showing what was filled |
| `web/shop.js` | The shops, foods, dinners, and the planner that fills a cart |
| `web/cook.js` | The recipes and cooking temperatures |
| `web/supps.js`, `basics.js` | Supplements and their daily limits |
| `web/gate.js` | The page's copy of the allergy checker |
| `web/guides/` | The food guide, supplement guide, About, Questions, How we choose, Makers, Credits and Clinic |
| `web/pickup.js`, `pickup.css` | Empty for now. A place for "pick it up in person" |
| `scripts/shopper.py` | The main allergy checker, also used by the Claude plugin in `skills/` |
| `evals/` | Real and made-up labels, and saved shop listings for testing |
| `tools/build_web.py` | Builds the pages. The site's name is `BRAND` near the top |
| `web/launch.json` | The feedback link and an optional payment link |

### Add a dinner

1. Add a line to `MEALS` in `web/shop.js`.
2. Add a recipe with the same id to `RECIPES` in `web/cook.js`.
3. Add a photo called `docs/photos/dish-ID.webp` and its line in `web/photos.json`.
4. Update the count in `tests/test_cook.py`, and "34 dinners" in `web/guides/eating-well.html`.

The tests check that every ingredient is used, and that no recipe names a food the home keeps out.

## Rules that don't bend

- **Allergies.** When in doubt, hold the product back. Never loosen the checker to get a test through. Nobody with allergy training has reviewed it yet, and the site says so.
- **Medical claims.** No diagnosis, no dose, no promise to treat anything. Use official or published sources, and say when the evidence is weak.
- **Honesty.** No made-up reviews, star ratings or badges. No commission. No claim that an institute, shop or brand endorses us. A supplement brand "passes" only after someone has opened its proof.
- **Privacy.** Answers stay on the visitor's device. No accounts, tracking or servers.
- **Nothing is bought.** The page fills a cart. The person pays at the shop.
- **Links.** Before adding or changing a shop, open a full cart link and a product link. Whole Food Earth keeps its basket on a different address, and Eversfield Organic has a £35 minimum.
- **Design.** Learn from the best sites, such as Riverford, Daylesford Organic and Aesop, but don't copy them.

## What's been decided

- The site is called LivLyfe, with Household Shopper as one part of it. Abraham hasn't confirmed the spelling "LivLyfe" over "LiveLyfe", and no trademark check has been done.
- We work from Abraham's requests, one at a time. The old repeating "loop" has stopped. Don't book more rounds.
- Instacart is out, because it needs a developer account, a secret key and a server.
- The health check is on the site, at Abraham's request on 2 January 2027. No clinician has signed off what it suggests. The list for a doctor to check is in the private pack.
- No logo for now: the name on its own, with one plain line under it. Abraham was happy either way.
- Practitioners are listed from pages we opened. We leave out clinics that push drips, peptides or "detox" cures. Nobody pays to be listed. Every clinic has a medical doctor, and naturopathic doctors are never listed (Abraham, 2 January 2027).
- Map labels go by the kind of place, never by a visit, and always say why. No invented ratings or reviews; the Reviews link opens Google Maps.
- Discover and the map stay small extras, never main features (Abraham, 2 January 2027).
- Halal and kosher homes get no meat, as a shop page can't prove it.
- Honey stays out of the carts, as we leave out added sugar. Venison stays out too, as wild game can hold lead from shot.
- The basket lives in the browser tab. The tick on the notice is never remembered.
- Supplements are never added by the health check, only offered.
- Supplements can't be typed in freely, because those had no strength limits.

## What to do next

1. **Have a doctor check the health check**: the "when to get help" lists, which answers show them, and the three supplements it may mention. Also the children's vitamin limits, the kids' articles, the case stories and "Science to watch" on Discover.
2. **Fill a cart from the real shops, on a phone**, in Canada, the USA and the UK. Nobody has done this on the new page yet. Open each cart and check the food. Order nothing.
3. **Set up a private feedback form.** The current link opens a public GitHub page.
4. **Get five families to try it**, including one with an allergy. First ask a pharmacist, dietitian or allergy specialist to look at it.
5. **Match the recipes to Abraham's functional medicine kit.** The files are on his computer. They belong to the institute, so use them for ideas and don't copy them.
6. Then the list in [LATER.md](LATER.md).

What has and hasn't been tested is in [TESTING.md](TESTING.md).

## Branches

Work on `main`. `round-1` is now the same as older `main`. `preview` and `uk-preview` are old previews. None of them is needed, and Abraham can delete them.

## Ask Abraham for

- Access to the two repos.
- The private pack: the health check draft, his earlier plan and the brand research. Keep it out of this repo.
- His yes before anything goes live.
