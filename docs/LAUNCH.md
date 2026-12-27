# Sharing it, and charging for it later

## Why it's free to run

The page runs in each visitor's own browser. It has no server, no AI calls and no paid services, so another visitor adds no cost. GitHub hosts it free, with a soft limit of 100 GB a month ([limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)). A first visit is about half a megabyte, so that's roughly 200,000 visits. The Claude plugin runs on each person's own Claude plan.

## Step 1: free, for feedback

Nothing to do. The feedback link is `feedback` in `web/launch.json`.

## Step 2: an optional payment button

1. Make a payment link in Stripe.
2. Paste it into `pay` in `web/launch.json`. Only `buy.stripe.com` and `donate.stripe.com` links are accepted.
3. Run `python3 tools/build_web.py` and publish. The button appears under the results. While `pay` is empty, no button is shown.

People pay on Stripe's page. This page never sees a card.

GitHub's free hosting isn't for online businesses, so move the page to a host that allows commercial use before charging becomes its main purpose.

## Step 3: credits or a subscription

A page that runs in the browser can't enforce credits, because anyone can read and change its code. Real credits need:

- a sign-in, and a small server that keeps each person's balance
- Stripe telling that server when someone has paid
- the shop search moved behind the server, which spends one credit each time carts are filled
- a privacy policy, terms and refunds, and a check on insurance and health claims rules

The search has one entry point, `ask()` in `web/app.js`, so that's the only place that would change.
