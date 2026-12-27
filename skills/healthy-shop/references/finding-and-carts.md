# Finding products and filling carts

## Which shops

Use what the household already uses. Otherwise start from [shops.md](shops.md), and for the area, look for one of each: a weekly delivery or market for produce, a local farm for meat and eggs, a big shop for fish, dairy and staples, and an online grocer for beans and grains. Fewer shops is better: each adds a delivery fee and effort. Check the delivery area, minimum order and fee on the shop's own page.

## Tools, in this order

1. **A grocery connector** the person has connected, such as Instacart. Availability varies by country, so check that it serves them.
2. **A browser tool**, as a guest. Decline optional cookies.
3. **A cart link.** Many small shops run on Shopify. `https://SHOP/products/NAME.js` lists the `variants`, each with an `id` and a `price` in cents. Put the id in `shopify_variant`, and `cart` builds a link that fills the cart on the person's own phone.
4. **A plain list** with links to each product.

## Rules

- Guest carts only. Don't create accounts, sign in, accept terms or enter an address.
- If a shop refuses an item, blocks the browser or shows a human check, stop there. Don't look for a way round. Give that shop as a list with links.
- Don't copy a shop's whole catalogue. Look up what this basket needs.
- After filling, read the cart back. Compare every line, quantity and the total with the basket. If they differ, fix it or say so.
- Say when a cart lives only in your browser, so the person knows they can't see it on their phone.
- If you earn anything from a link, say so beside it, and never let it change what you pick.
