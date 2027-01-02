// Plans the week, picks products and fills carts. It decides nothing about safety: every product must pass gate.js first.
const SHOPS = {
  "goodnessme.ca": { name: "Goodness Me!", country: "CA", supps: true, dry: true, about: "Free delivery from $59 to the provinces when checked in January 2027. They don't seem to post chilled food, so that's on your “Buy nearby” list." },
  "lamoisson.com": { name: "La Moisson", country: "CA", supps: true, about: "Delivery $9.95, or free from $95 in Quebec and Ontario, when checked in January 2027. Elsewhere, check the price in their basket." },
  "www.vitacost.com": { name: "Vitacost", country: "US", supps: true, about: "Free US shipping from $25 when checked in December 2026." },
  "grasslandbeef.com": { name: "US Wellness Meats", country: "US", min: { grams: 3175, say: "US Wellness Meats warns that orders under 7 lb may thaw on the way" }, about: "Free delivery from 15 lb when checked in December 2026." },
  "wholefoodearth.com": { name: "Whole Food Earth", country: "GB", fresh: true, basket: "checkout.wholefoodearth.com", page: "/p/", about: "Free standard delivery from £35 on the UK mainland when checked in December 2026. Northern Ireland and remote areas are priced at checkout. This link opens their payment page, so check the list there before you pay." },
  "www.planetorganic.com": { name: "Planet Organic", country: "GB", supps: true, about: "Delivery £5, or free from £75, when checked in January 2027. The Highlands cost more, and they don't deliver to Northern Ireland or some islands." },
  "www.eversfieldorganic.co.uk": { name: "Eversfield Organic", country: "GB", min: { cost: 35, say: "Eversfield Organic has a £35 minimum order" }, about: "£35 minimum. Delivery about £6 to £9, or free from £90, when checked in January 2027. They don't deliver to Northern Ireland or some islands. Choose a delivery date in their basket." },
  "www.metabolics.com": { name: "Metabolics", country: "GB", supps: true, only: "supps", skip: /^(US|AU) /, about: "Free delivery from £50 when checked in December 2026." },
  "igennus.com": { name: "Igennus", country: "GB", supps: true, only: "supps", about: "UK delivery £2.99, or free from £20, when checked in January 2027." } };

// g: grams or millilitres for one person, once. size: what one pack is counted in. fresh: usually bought locally.
const NEEDS = {
  lentils: { label: "Red lentils", q: "red lentils", must: /lentil/i, not: /pasta|penne|fusilli|spaghetti|soup|topper|french/i },
  blackbeans: { label: "Black beans", q: "black beans canned", must: /black (turtle )?beans?/i, not: /soy bean|refried|soup|pasta|cuban|seasoned|fusilli|penne|spaghetti|rigatoni|macaroni|noodle|ready meal|tagine|curry|stew|burger|falafel|hummus|houmous|salad|dip\b/i, bean: true },
  whitebeans: { label: "White beans", q: "cannellini beans", must: /cannellini|white (kidney )?beans?|navy beans|great northern/i, not: /soup|pasta|fusilli|penne|spaghetti|rigatoni|macaroni|noodle|ready meal|tagine|curry|stew|burger|falafel|hummus|houmous|salad|dip\b/i, bean: true },
  chickpeas: { label: "Chickpeas", q: "chickpeas canned", must: /chick ?peas?|garbanzo/i, not: /pasta|shells|elbows|spirals|snack|roasted|soup|fusilli|penne|spaghetti|rigatoni|macaroni|noodle|ready meal|tagine|curry|stew|burger|falafel|hummus|houmous|salad|dip\b/i, bean: true },
  tomatoes: { label: "Tomatoes", q: "canned diced tomatoes", must: /tomatoe?s/i, not: /soup|sauce|paste|sun.?dried|ketchup|basil/i },
  coconut: { label: "Coconut milk", q: "coconut milk canned", must: /coconut milk/i, not: /condensed|evaporated|oat|yogurt|original|vanilla|beverage/i },
  rice: { label: "Brown rice", q: "brown rice", must: /brown.*\brice\b|\brice\b.*brown/i, not: /pasta|cakes?|cream|protein|cracker|noodle|syrup|quinoa/i },
  quinoa: { label: "Quinoa", q: "quinoa", must: /quinoa/i, not: /flakes|puffs|pasta|macaroni|spaghetti|crispbread|soup|cookies|brown rice/i },
  oats: { label: "Rolled oats", q: "gluten free rolled oats", must: /\boats?\b/i, not: /oat ?milk|cookie|apple|maple|creamy|superfood|coconut|steel/i },
  eggs: { label: "Eggs", q: "pasture raised eggs", must: /\beggs?\b/i, not: /pasta|nest|substitute|replacer|nog|30 (count|large)/i, unit: "count" },
  beef: { label: "Ground beef", q: "grass fed ground beef", must: /ground beef/i, not: /liver|vegetarian|plant|crumble|base/i },
  chicken: { label: "Chicken thighs", q: "chicken thighs", must: /chicken.*(thigh|leg)|thigh/i, not: /plant|vegetarian|10 packs|broth|nugget/i },
  turkey: { label: "Ground turkey", q: "ground turkey", must: /ground turkey|turkey.*ground/i, not: /sausage|jerky|bacon|deli|broth|season/i },
  whitefish: { label: "White fish", q: "frozen cod fillets", must: /\b(cod|haddock|pollock|hake)\b/i, not: /breaded|batter|oil|liver|smoked|salt(ed)? cod|cakes?|fingers?|sticks?|smoked|dog|cat\b/i },
  salmon: { label: "Wild salmon", q: "wild salmon no salt added", must: /salmon/i, not: /candied|smoked|jerky|king|whole|oil|dog|cat\b/i },
  sardines: { label: "Sardines", q: "sardines in olive oil", must: /sardine/i, not: /cat\b|dog/i },
  tofu: { label: "Tofu", q: "organic extra firm tofu", must: /tofu/i, not: /smoked|herb|silken|marinated|garlic|pesto|rotisserie|dessert/i },
  spinach: { label: "Frozen spinach", q: "frozen spinach", must: /spinach/i, not: /pizza|ravioli|penne|bowl|dip|baby spinach|noodle|pasta|sausage/i },
  broccoli: { label: "Frozen broccoli", q: "frozen broccoli organic", must: /broccoli/i, not: /soup|sprout|microgreen|gratin|bake|puree|floret.*45|brassica|broccoli seeds|activated/i },
  peas: { label: "Frozen green peas", q: "frozen green peas", must: /green peas/i, not: /split|pasta|snack|just peas/i },
  berries: { label: "Frozen blueberries", q: "frozen blueberries", must: /blueberr/i, not: /jam|snack|bar\b|pastr/i, notIn: /dried|sugar/i },
  yogurt: { label: "Plain yogurt", q: "organic plain yogurt", must: /yogh?o?urt/i, not: /coconut|vanilla|melt|covered|honey|soy|oat|starter|vegan|packets|lactose|\btot\b|yogis/i },
  seeds: { label: "Pumpkin seeds", q: "raw pumpkin seeds", must: /pumpkins? seeds?/i, not: /oil|salt(ed)?\b(?!.*unsalted)|chocolate|spic/i },
  flax: { label: "Ground flax", q: "ground flax seed", must: /ground.*flax|flax.*(meal|ground)/i, not: /oil|cereal|chia/i },
  oil: { label: "Extra virgin olive oil", q: "extra virgin olive oil", must: /extra virgin.*oil/i, not: /garlic|basil|chili|truffle|spray|blend|lemon|sardine|tuna|mackerel|anchov|oliv(es)\b|bean/i },
  dish: { label: "Dish soap", q: "dish soap fragrance free", q2: "EWG verified dish soap unscented", must: /dish/i, not: /dishwasher|cloth|brush|tablet|baby/i, home: true, mild: true, g: 180 },
  laundry: { label: "Laundry detergent", q: "laundry detergent fragrance free", q2: "EWG verified laundry detergent unscented", must: /laundry/i, not: /soften|stain|delicate|bag|ball|basket/i, home: true, mild: true, g: 250 },
  hand: { label: "Hand soap", q: "hand soap fragrance free", q2: "EWG verified hand soap unscented", must: /hand.*soap|soap.*hand/i, not: /sanitizer|bar\b/i, home: true, mild: true, g: 120 },
  cleaner: { label: "All-purpose cleaner", q: "all purpose cleaner unscented", q2: "EWG verified all purpose cleaner unscented", must: /all.?purpose/i, not: /flour|wipe|season/i, home: true, mild: true, g: 200 },
  dishwasher: { label: "Dishwasher detergent", q: "dishwasher detergent fragrance free", q2: "EWG verified dishwasher pods unscented", must: /dishwasher|auto(matic)? dish/i, not: /rinse|machine clean|hand dish|descal/i, home: true, mild: true, tabs: true, g: 40 },
  body: { label: "Body wash", q: "body wash fragrance free", q2: "EWG verified body wash unscented", must: /body wash|shower gel/i, not: /\bbab(y|ies)\b|kids?|\bmen'?s?\b|bubble/i, home: true, mild: true, g: 90 },
  shampoo: { label: "Shampoo", q: "shampoo fragrance free", q2: "EWG verified shampoo unscented", must: /shampoo/i, not: /\bdry\b|\bbab(y|ies)\b|kids?|\bbar\b|dandruff|body|2.in.1|\bset\b/i, home: true, mild: true, g: 50 },
  tp: { label: "Toilet paper", q: "bamboo toilet paper", must: /toilet paper|bath(room)? tissue|\bTP\b/i, not: /holder|spray/i, home: true, unit: "count", g: 1 },
  towels: { label: "Paper towels", q: "bamboo paper towels", must: /paper towel/i, not: /holder|reusable/i, home: true, unit: "count", g: .5 },
  storage: { label: "Glass food containers", q: "glass food storage container", must: /glass.*(container|jar|storage)|(container|storage).*glass/i, not: /candle|baby/i, home: true, unit: "count", g: .1 } };
// British shops use different names and sell some of these fresh.
const UK = {
  lentils: { q: "red split lentils" }, blackbeans: { q: "black beans tinned" }, tomatoes: { q: "chopped tomatoes", label: "Chopped tomatoes" }, whitebeans: { q: "cannellini beans" },
  coconut: { q: "coconut milk", not: /condensed|evaporated|oat|yogh?urt|original|vanilla|drink|calcium|powder|block|barista|cream\b/i },
  oats: { q: "gluten free oats", not: /oat ?milk|drink|cookie|biscuit|apple|maple|superfood|coconut|bar\b|cake|bran|flour|groats/i }, rice: { q: "brown rice" },
  eggs: { q: "eggs free range", not: /scotch|mayo|pasta|noodle|nest|substitute|replacer|quail|chocolate|easter/i },
  beef: { label: "Beef mince", q: "beef mince", must: /beef.*mince|mince.*beef/i, not: /soya|tvp|vegan|plant|liver|burger|pie/i }, chicken: { q: "chicken thighs", not: /plant|vegetarian|broth|nugget|box|stuffed/i },
  salmon: { q: "wild salmon", not: /smoked|jerky|whole side|oil|dog|cat\b|box|pie|pate|p\u00e2t\u00e9/i }, tofu: { q: "tofu firm", not: /smoked|herb|silken|marinated|garlic|pesto|rosso|almond|dessert|olive|basil/i },
  spinach: { label: "Spinach", q: "spinach", bare: [/^(baby )?spinach( \(.*\))?$/i, "spinach"], not: /powder|pasta|tagliatelle|lasagne|chips|pie|dip|soup|folate/i, any: true }, broccoli: { label: "Broccoli", q: "broccoli", bare: [/^broccoli( head)?( \(.*\))?$/i, "broccoli"], not: /soup|sprout|riced|crisps|pesto|powder|seeds|bake/i },
  peas: { label: "Green peas", q: "garden peas", must: /(garden|green|petits?) (peas|pois)/i, not: /split|snack|pasta|crisps|quinoa|protein|dried|naked/i },
  berries: { label: "Blueberries", q: "blueberries", bare: [/^blueberries( \(.*\))?$/i, "blueberries"], not: /jam|spread|\bbars?\b|granola|pastr|sweetened|powder|juice|puree|dried|yogh?urt|muffin/i },
  yogurt: { label: "Natural yoghurt", q: "greek natural yoghurt", not: /coconut|vanilla|coated|covered|honey|soya?|oat|starter|vegan|strawberry|blackcurrant|125g|rice cakes/i },
  seeds: { q: "pumpkin seeds", not: /oil|salted|chocolate|spic|bread|roll|butter|mix/i }, flax: { label: "Ground linseed", q: "ground linseed flaxseed", must: /(ground|milled|cracked).*(flax|linseed)|(flax|linseed).*(meal|ground|milled)/i, not: /oil|cereal|chia|mix|cocoa|berr/i },
  oil: { q: "extra virgin olive oil" }, sardines: { q: "sardines olive oil" }, chickpeas: { q: "chickpeas tin", not: /black|crisps|snack|flour|pasta|roasted|puffs|soup|fusilli|penne|spaghetti|rigatoni|macaroni|noodle|ready meal|tagine|curry|stew|burger|falafel|hummus|houmous|salad|dip\b/i }, quinoa: { q: "quinoa" },
  dish: { label: "Washing up liquid", q: "washing up liquid fragrance free", q2: "washing up liquid unscented", must: /washing.?up|dish/i }, laundry: { label: "Laundry liquid", q: "laundry liquid fragrance free", q2: "laundry liquid nonscents" },
  hand: { label: "Hand wash", q: "hand wash fragrance free", q2: "hand soap unscented", must: /hand ?(wash|soap)|soap.*hand/i }, cleaner: { label: "Cleaner", q: "multi surface cleaner fragrance free", q2: "all purpose cleaner unscented", must: /all.?purpose|multi.?(surface|purpose)/i },
  dishwasher: { label: "Dishwasher tablets", q: "dishwasher tablets fragrance free", q2: "dishwasher powder" }, body: { q: "body wash fragrance free", q2: "shower gel unscented" }, shampoo: { q: "shampoo fragrance free", q2: "shampoo unscented" },
  tp: { label: "Toilet roll", q: "toilet roll", must: /toilet (paper|roll|tissue)/i }, towels: { label: "Kitchen roll", q: "kitchen roll", must: /kitchen (roll|towel)|paper towel/i } };
for (const [k, v] of Object.entries(UK)) NEEDS[k].GB = v;
// Fresh vegetables and fruit, for shops that sell them loose. The name must be the plain food and nothing else, so nothing processed gets in.
// g: how much one person eats in one dinner, or in a week for breakfast and lunch.
const FRESH = {
  "cabbage": ["v_cabbage", "Cabbage", "savoy cabbage", /^(savoy|hispi|red|white|pointed|sweetheart)? ?cabbage( \(.*\))?$/i, 90], "lemons": ["v_lemons", "Lemons", "lemon", /^(unwaxed )?lemons?( \(.*\))?$/i, 30],
  "sweet potatoes": ["v_sweetpotatoes", "Sweet potatoes", "sweet potato", /^sweet potato(es)?( \(.*\))?$/i, 160], "garlic": ["v_garlic", "Garlic", "garlic bulb", /^garlic( bulbs?)?$/i, 6],
  "salad leaves": ["v_salad", "Salad leaves", "baby leaf lettuce", /^(baby leaf|mixed leaf|gem|cos|romaine|oakleaf) ?(lettuce|salad|leaves)?( \(.*\))?$/i, 40, 200], "onions": ["v_onions", "Onions", "onion", /^(large |brown |red |white )?onions?( \(.*\))?$/i, 70],
  "carrots": ["v_carrots", "Carrots", "carrots", /^(bunched |chantenay |british )?carrots \(\d+ ?k?g\)$/i, 60, 250], "bell peppers": ["v_peppers", "Peppers", "red pepper fresh", /^(red|yellow|orange|green|mixed) peppers?( \(.*\))?$/i, 85],
  "avocados": ["v_avocados", "Avocados", "avocado ripe", /^avocados?(, ripe)?( \(.*\))?$/i, 80], "ginger": ["v_ginger", "Fresh ginger", "fresh ginger", /^fresh ginger( \(.*\))?$/i, 6], "kale": ["v_kale", "Kale", "curly kale", /^(curly kale|cavolo nero|kale)( \(.*\))?$/i, 65],
  "mushrooms": ["v_mushrooms", "Mushrooms", "chestnut mushrooms", /^(chestnut|white|button|portobello|cremini|closed cup)? ?mushrooms?( \(.*\))?$/i, 80], "cauliflower": ["v_cauliflower", "Cauliflower", "cauliflower", /^cauliflowers?( \(.*\))?$/i, 130], "green beans": ["v_greenbeans", "Green beans", "green beans", /^(fine |french |green |round )*beans( \(.*\))?$/i, 80],
  "leeks": ["v_leeks", "Leeks", "leeks", /^leeks?( \(.*\))?$/i, 100], "parsley": ["v_parsley", "Parsley", "flat leaf parsley", /^(flat leaf |curly |fresh )*parsley( \(.*\))?$/i, 8],
  "tomatoes": ["v_tomatoes", "Tomatoes", "cherry tomatoes", /^(fresh )?(cherry|vine|plum|salad) tomatoes( \(.*\))?$/i, 100], "apples": ["v_apples", "Apples", "pink lady apples", /^(pink lady|gala|braeburn|cox|granny smith) apples?( \(.*\))?$/i, 0, 700], "cucumbers": ["v_cucumbers", "Cucumber", "cucumber", /^cucumbers?$/i, 0, 180] };
for (const [name, [k, label, q, must, g, weekly]] of Object.entries(FRESH)) NEEDS[k] = { label, q, must, veg: name, any: true, g, weekly: weekly || 0 };
const needFor = (k, country) => NEEDS[k][country] ? { ...NEEDS[k], ...NEEDS[k][country] } : NEEDS[k];
const sellsFresh = country => Object.values(SHOPS).some(s => s.country === country && s.fresh);

// When a shop doesn't give a size, a usual pack is assumed and the person is told. Assuming one pack is enough would leave a big shop short.
const USUAL = { eggs: 12, chicken: 800, beef: 450, salmon: 160, sardines: 120, tofu: 350, oil: 500, rice: 900, seeds: 250, berries: 400, yogurt: 750, spinach: 300, broccoli: 300, peas: 350, tp: 4, towels: 2, v_cabbage: 900, v_lemons: 110, v_sweetpotatoes: 300, v_garlic: 50, v_salad: 100, v_onions: 200, v_carrots: 500, v_peppers: 170, v_avocados: 180, v_ginger: 100, v_kale: 250, v_mushrooms: 250, v_cauliflower: 600, v_greenbeans: 250, v_leeks: 400, v_parsley: 30, turkey: 450, whitefish: 400, v_tomatoes: 250, v_apples: 170, v_cucumbers: 350, dish: 700, laundry: 1500, hand: 500, cleaner: 800, dishwasher: 450, body: 470, shampoo: 470 };
// Soaps and cleaners must say they have no fragrance.
const MILD = /fragrance.?free|non.?scents?|unscented|free (&|and) clear/i;
const NEVER = /\bseeds? packet|west coast seeds|capsules?|softgels?|tablets?|vegcaps|\bcaps\b|supplement|protein powder|\bpowder\b|\bdogs?\b|\bcats?\b|\bpets?\b|\bchips?\b|\bsoup\b|\bjuice\b|\bflou?r\b|essential oil|tincture|extract|\bcand(y|ied)\b|\bbaby\b|dehydrated|freeze.?dried|puree|muffin|granola|crackers?\b/i;

// The functional medicine base: vegetables at every meal, protein at every meal, small portions of whole grains, beans, seeds, olive oil.
// The first seven are what a week gets if nobody chooses: fish twice, beans often, and vegetables and protein every night.
const AUTO = 10; // a long shop takes turns with ten dinners unless the person picks more, so the cart stays a sensible size
const KINDS = { fish: "Fish", meat: "Chicken and beef", eggs: "Eggs and tofu", beans: "Beans and lentils" };
const MEALS = [
  { id: "salmon", kind: "fish", name: "Wild salmon bowls with peas and cabbage", good: "Omega-3 from oily fish", use: { salmon: 85, rice: 45, peas: 80, seeds: 10 }, fresh: ["cabbage", "lemons"], out: ["fish_free", "vegetarian", "vegan"] },
  { id: "chicken", kind: "meat", name: "Roast chicken thighs with sweet potato and broccoli", good: "Protein with three vegetables", use: { chicken: 200, broccoli: 120 }, fresh: ["sweet potatoes", "garlic", "salad leaves"], out: ["vegetarian", "vegan"] },
  { id: "lentil", kind: "beans", name: "Red lentil, tomato and spinach soup", good: "Fibre and plant protein", use: { lentils: 75, tomatoes: 200, spinach: 90 }, fresh: ["onions", "carrots", "garlic"], out: [] },
  { id: "chili", kind: "meat", name: "Grass-fed beef and black bean chili", good: "Beef stretched with beans, for fibre", use: { beef: 115, blackbeans: 130, tomatoes: 200 }, fresh: ["onions", "bell peppers", "avocados"], out: ["vegetarian", "vegan"] },
  { id: "curry", kind: "beans", name: "Chickpea, coconut and spinach curry", good: "Fibre, greens and spices", use: { chickpeas: 135, coconut: 130, spinach: 90, rice: 45 }, fresh: ["onions", "ginger", "garlic"], out: [] },
  { id: "eggs", kind: "eggs", name: "Vegetable omelettes with white beans and greens", good: "Four vegetables in one dinner", use: { eggs: 2.5, whitebeans: 130, broccoli: 100 }, fresh: ["kale", "bell peppers", "onions"], out: ["egg_free", "vegan"] },
  { id: "sardine", kind: "fish", name: "Sardine and white bean salad", good: "Omega-3, and nothing to cook", use: { sardines: 85, whitebeans: 130 }, fresh: ["salad leaves", "tomatoes", "lemons"], out: ["fish_free", "vegetarian", "vegan"] },
  { id: "tofu", kind: "eggs", name: "Tofu, broccoli and brown rice", good: "Plant protein with two greens", use: { tofu: 120, broccoli: 130, rice: 45 }, fresh: ["ginger", "garlic", "cabbage"], out: ["soy_free"] },
  { id: "quinoa", kind: "beans", name: "Quinoa, black bean and sweet potato bowls", good: "Whole grain, beans and greens", use: { quinoa: 50, blackbeans: 130, seeds: 10 }, fresh: ["sweet potatoes", "kale", "avocados"], out: [] },
  { id: "beans", kind: "beans", name: "Two-bean chili with peppers", good: "Two kinds of beans, for fibre", use: { blackbeans: 130, whitebeans: 130, tomatoes: 200 }, fresh: ["onions", "bell peppers", "kale"], out: [] },
  { id: "coconutchicken", kind: "meat", name: "Chicken, coconut and spinach curry", good: "Protein, greens and spices", use: { chicken: 200, coconut: 130, spinach: 90, rice: 45 }, fresh: ["onions", "ginger", "garlic"], out: ["vegetarian", "vegan"] },
  { id: "chickensoup", kind: "meat", name: "Chicken, white bean and kale soup", good: "Protein, beans and greens in one pot", use: { chicken: 150, whitebeans: 130 }, fresh: ["onions", "carrots", "garlic", "kale"], out: ["vegetarian", "vegan"] },
  { id: "paneggs", kind: "eggs", name: "Eggs in spiced tomatoes with chickpeas", good: "One pan, with beans for fibre", use: { eggs: 2, tomatoes: 200, chickpeas: 135 }, fresh: ["onions", "bell peppers", "garlic"], out: ["egg_free", "vegan"] },
  { id: "bakedfish", kind: "fish", name: "White fish baked with tomatoes and white beans", good: "Lean fish, with beans for fibre", use: { whitefish: 140, tomatoes: 200, whitebeans: 130 }, fresh: ["onions", "garlic", "parsley"], out: ["fish_free", "vegetarian", "vegan"] },
  { id: "fishcurry", kind: "fish", name: "Coconut fish curry with green beans", good: "Lean fish and warming spices", use: { whitefish: 140, coconut: 130, rice: 45 }, fresh: ["onions", "green beans", "ginger", "garlic"], out: ["fish_free", "vegetarian", "vegan"] },
  { id: "salmonquinoa", kind: "fish", name: "Salmon, pea and quinoa salad", good: "Omega-3 and a whole grain", use: { salmon: 85, quinoa: 50, peas: 80 }, fresh: ["lemons", "salad leaves", "parsley"], out: ["fish_free", "vegetarian", "vegan"] },
  { id: "salmonstew", kind: "fish", name: "Salmon, leek and white bean stew", good: "Omega-3, beans and greens in one pot", use: { salmon: 85, whitebeans: 130, spinach: 90 }, fresh: ["leeks", "garlic", "lemons"], out: ["fish_free", "vegetarian", "vegan"] },
  { id: "sardinerice", kind: "fish", name: "Sardine and tomato rice with spinach", good: "Omega-3 from the cupboard", use: { sardines: 85, tomatoes: 200, rice: 45, spinach: 90 }, fresh: ["onions", "garlic"], out: ["fish_free", "vegetarian", "vegan"] },
  { id: "turkeyrice", kind: "meat", name: "Turkey, pepper and black bean rice", good: "Lean protein, with beans for fibre", use: { turkey: 115, blackbeans: 130, rice: 45 }, fresh: ["onions", "bell peppers", "avocados"], out: ["vegetarian", "vegan"] },
  { id: "turkeycabbage", kind: "meat", name: "Ginger turkey and cabbage with rice", good: "Quick, with two vegetables", use: { turkey: 115, rice: 45 }, fresh: ["cabbage", "carrots", "ginger", "garlic"], out: ["vegetarian", "vegan"] },
  { id: "turkeyballs", kind: "meat", name: "Turkey meatballs in tomato sauce", good: "Lean protein and a whole grain", use: { turkey: 115, tomatoes: 200, quinoa: 50 }, fresh: ["onions", "green beans", "garlic"], out: ["vegetarian", "vegan"] },
  { id: "chickenmushroom", kind: "meat", name: "Chicken with mushrooms, leeks and white beans", good: "Protein, with beans for fibre", use: { chicken: 200, whitebeans: 130 }, fresh: ["mushrooms", "leeks", "garlic"], out: ["vegetarian", "vegan"] },
  { id: "chickencauli", kind: "meat", name: "Roast chicken with cauliflower and chickpeas", good: "One tray, with beans for fibre", use: { chicken: 200, chickpeas: 135 }, fresh: ["cauliflower", "lemons", "parsley"], out: ["vegetarian", "vegan"] },
  { id: "beeflentil", kind: "meat", name: "Baked sweet potatoes with beef and lentil sauce", good: "Less beef, more fibre", use: { beef: 90, lentils: 40, tomatoes: 200 }, fresh: ["sweet potatoes", "onions", "carrots", "garlic"], out: ["vegetarian", "vegan"] },
  { id: "eggrice", kind: "eggs", name: "Egg fried rice with peas and cabbage", good: "Three vegetables in one pan", use: { eggs: 2, rice: 60, peas: 80 }, fresh: ["cabbage", "carrots", "ginger", "garlic"], out: ["egg_free", "vegan"] },
  { id: "frittata", kind: "eggs", name: "Mushroom, leek and spinach frittata", good: "Three vegetables, with beans for fibre", use: { eggs: 2.5, spinach: 90, whitebeans: 130 }, fresh: ["mushrooms", "leeks", "salad leaves"], out: ["egg_free", "vegan"] },
  { id: "tofucurry", kind: "eggs", name: "Tofu, cauliflower and coconut curry", good: "Plant protein and spices", use: { tofu: 120, coconut: 130, peas: 80, rice: 45 }, fresh: ["cauliflower", "onions", "ginger", "garlic"], out: ["soy_free"] },
  { id: "tofutray", kind: "eggs", name: "Tray-baked tofu and peppers with quinoa", good: "Plant protein and a whole grain", use: { tofu: 120, quinoa: 50, broccoli: 120 }, fresh: ["bell peppers", "garlic", "lemons"], out: ["soy_free"] },
  { id: "dal", kind: "beans", name: "Lentil and cauliflower dal with rice", good: "Fibre, greens and spices", use: { lentils: 75, spinach: 90, rice: 45 }, fresh: ["cauliflower", "onions", "ginger", "garlic"], out: [] },
  { id: "beansoup", kind: "beans", name: "White bean and vegetable soup", good: "Five vegetables in one pot", use: { whitebeans: 130, tomatoes: 200 }, fresh: ["onions", "carrots", "green beans", "kale", "garlic"], out: [] },
  { id: "ragu", kind: "beans", name: "Mushroom and lentil sauce with quinoa", good: "Hearty, with no meat", use: { lentils: 60, tomatoes: 200, quinoa: 50 }, fresh: ["mushrooms", "onions", "carrots", "garlic"], out: [] },
  { id: "chickpeatray", kind: "beans", name: "Roasted chickpeas, cauliflower and sweet potato", good: "One tray, lots of fibre", use: { chickpeas: 135, seeds: 10 }, fresh: ["cauliflower", "sweet potatoes", "lemons", "salad leaves"], out: [] },
  { id: "greenstew", kind: "beans", name: "Chickpea, tomato and green bean stew", good: "Fibre and a whole grain", use: { chickpeas: 135, tomatoes: 200, rice: 45 }, fresh: ["green beans", "onions", "garlic", "parsley"], out: [] },
  { id: "blackbeansoup", kind: "beans", name: "Black bean and pepper soup with avocado", good: "Fibre and good fats", use: { blackbeans: 200, tomatoes: 100 }, fresh: ["onions", "bell peppers", "garlic", "avocados"], out: [] } ];
const DAILY = { breakfast: { use: { oats: 200, eggs: 4, yogurt: 400, berries: 250, seeds: 50, flax: 50 }, fresh: ["apples"] }, lunch: { use: { chickpeas: 200, lentils: 60, oil: 90 }, fresh: ["salad leaves", "carrots", "cucumbers"] } };
// These don't keep for a month, so a long shop buys two weeks now and tops up later.
const CHILLED = ["eggs", "yogurt", "tofu"], FREEZE = ["beef", "chicken", "turkey", "whitefish"], KEEPS = 2;
const OPTIONAL = ["flax", "berries", "seeds", "yogurt"];

// What functional medicine shoppers leave out. These are standards, not safety rules, so they never override the gate.
const STANDARDS = [
  ["added sugar", /\b((cane|brown|coconut|raw|organic|invert|date) )?sugars?\b(?! alcohol)|\bsyrup\b|dextrose|maltodextrin|fructose|\bhoney\b|molasses|juice concentrate/i],
  ["artificial sweetener", /sucralose|aspartame|acesulfame|saccharin|erythritol/i],
  ["artificial colour or flavour", /artificial (colou?r|flavou?r)|\b(red|yellow|blue) ?(no\.? ?)?\d+\b|tartrazine/i],
  ["preservative", /\bbht\b|\bbha\b|tbhq|sodium nitri?te|sodium nitrate|potassium sorbate|calcium propionate/i],
  ["hydrogenated or refined seed oil", /hydrogenated|(soybean|canola|(?<!cold.pressed )rapeseed|cottonseed|corn|sunflower|safflower|vegetable) oil/i] ];
const GOOD = [["organic", /\borganic\b/i, 1], ["grass-fed", /grass.?(fed|finished)/i, 1], ["pasture-raised", /pastured?.?raised|pastured/i, 1], ["wild", /\bwild\b/i, 1], ["fragrance-free", /fragrance.?free|unscented|free (&|and) clear/i, 1], ["no salt added", /no.?salt/i, .4], ["bamboo or recycled", /bamboo|recycled/i, .5], ["glass", /\bglass\b/i, .4]];
const HOME_GOOD = ["fragrance-free", "bamboo or recycled", "glass"], FOOD_GOOD = ["organic", "grass-fed", "pasture-raised", "wild", "no salt added"];

// "Go easy on metals": kinds that independent tests found lower. Sources are in web/tested.json.
const EASY = { rice: /basmati|jasmine|california/i, x_seaweed: /\bnori\b|dulse/i, sardines: /./, salmon: /./ };
const photoUrl = p => /^https:\/\/cdn\.shopify\.com\//.test(p.featuredImage?.url || "") ? p.featuredImage.url : "";
function sizeOf(text, unit) {
  const t = text.replace(/,(?=\d{3})/g, "");
  if (unit === "count") { const m = /(\d+)\s*(?:-|\s)?(?:(?:extra|double|mega|x|xl)[- ]?)*(?:count|ct|eggs?|rolls?|pk|pack|large|medium|pc|pieces|one|units?)\b/i.exec(t) || /\beggs?\W+(\d{1,2})\b/i.exec(t); return m ? +m[1] : null; }
  const multi = /(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(kg|g|ml|l)\b/i.exec(t), F = { kg: 1000, g: 1, ml: 1, l: 1000, lb: 454, lbs: 454, oz: 28.35 };
  if (multi) return multi[1] * multi[2] * F[multi[3].toLowerCase()];
  const m = /(\d+(?:\.\d+)?)\s*(kg|g|ml|l)\b/i.exec(t) || /(\d+(?:\.\d+)?)\s*(?:fl\.?\s*)?(lbs?|oz)\b/i.exec(t);
  return m ? m[1] * F[m[2].toLowerCase()] : null;
}
// A shop's text on one line, with invisible characters gone and words that were split over two lines joined again.
const flat = desc => String(desc || "").replace(/\p{Cf}/gu, "").replace(/(?<=\p{L})[-\u2010]\s*[\r\n]+\s*(?=\p{L})/gu, "").replace(/\s+/g, " ");
// Shops put the label inside the description. Take every real list, as a multipack has several, and not a phrase such as "Simple Ingredients".
function labelFrom(desc) {
  const text = flat(desc), hits = [...text.matchAll(/(^|[^A-Za-z]|[a-z)])(INGREDIENTS|Ingredients)\b\s*:?\s*(?=[A-Z0-9*[(a-z])/g)]
    .filter(m => !/(real|natural|simple|quality|few|short|finest|premium|with|of|clean|pure|our|the|these|derived|organic) ?$/i.test(text.slice(Math.max(0, m.index - 12), m.index + m[1].length)));
  const all = hits.map((m, i) => text.slice(m.index + m[0].length, hits[i + 1]?.index).split(/\b(?:Suggested Use|Directions|Nutrition Facts|Nutritional|Warnings?|Storage|Preparation|Prepared (?=in|by|for|with|from|according)|How to|Country of Origin|Product of|UPC|Manufacturer|Free Of|Serving Size)\b/)[0].trim()).filter(Boolean).join(" ; Ingredients: ");
  return all.length > 4000 ? all.slice(0, 4000) + " …" : all; // the checker holds a list that is cut off
}
// The label's own "Contains:" line, wherever the shop put it.
const containsLine = desc => [...flat(desc).matchAll(/\b(?:contains|contient|allerg[eè]nes?|allergens?)\s*:\s*([^.]*)/gi)].map(m => m[1]).filter(t => !/\b(no|none|free|without|sans|see|voir)\b/i.test(t)).join(" ; ");
const pageText = flat;

// Some shops list food that they only sell in their stores, and their carts accept it without a word. Checked at all nine shops on 1 January 2027.
const STORE_ONLY = /in.?store|magasin.?seulement/i, COLD = ["eggs", "beef", "turkey", "whitefish", "chicken", "tofu", "yogurt", "berries", "spinach", "broccoli", "peas"];
const mustCollect = (key, shop, p, name) => (p.tags || []).some(t => STORE_ONLY.test(t)) || /\bin.?store only\b/i.test(p.description || "") || !!SHOPS[shop].dry && (COLD.includes(key) || key === "salmon" && /frozen|fillet|portion|fresh/i.test(name));

// Everyday foods a switch rules out before any searching.
const RULED_OUT = { egg_free: ["eggs"], vegan: ["eggs", "yogurt"], dairy_free: ["yogurt"], soy_free: ["tofu"], fish_free: ["salmon", "sardines", "whitefish"] };
const ruledOut = h => new Set((h.switches || []).flatMap(s => RULED_OUT[s] || []));
// Food with no label to read, such as a loose carrot, goes through the gate by name. These are the other words someone might type for it.
const AKA = { turkey: "poultry bird meat", whitefish: "cod haddock pollock hake fish", v_mushrooms: "mushroom fungi", v_cauliflower: "brassica cruciferous cabbage family", v_greenbeans: "green bean legume", v_leeks: "leek allium onion family", v_parsley: "herb", oats: "gluten free", lentils: "legume pulse", chickpeas: "garbanzo legume pulse bean", blackbeans: "turtle legume pulse", whitebeans: "cannellini kidney legume pulse", tofu: "soy bean legume", peas: "legume pulse", tomatoes: "nightshade", seeds: "squash pepita", flax: "linseed",
  spinach: "leafy green", broccoli: "brassica cruciferous cabbage family", v_cabbage: "brassica cruciferous", v_kale: "brassica cruciferous cabbage family", v_onions: "allium", v_garlic: "allium", v_peppers: "bell capsicum nightshade", v_tomatoes: "nightshade", v_lemons: "citrus", v_salad: "lettuce", v_cucumbers: "cucurbit" };
const verdicts = new Map(); // what the gate said about each name, so moving the slider doesn't ask again
function keepsOut(gate, h, name) { // anything the gate can't read counts as kept out
  const id = JSON.stringify([h, name]); if (!verdicts.has(id)) { let bad = true; try { bad = gate.checkItem({ name, ingredients: null, kind: "plain_food" }, h, "2000-01-01").verdict === "BLOCK"; } catch (e) { /* stays kept out */ } verdicts.set(id, bad); }
  return verdicts.get(id);
}
const avoidsFood = (gate, h, k) => !NEEDS[k].home && keepsOut(gate, h, `${needFor(k, h.country).label} ${AKA[k] || ""}`.trim());
const avoidsFresh = (gate, h, f) => avoidsFood(gate, h, FRESH[f][0]);
// Dinners this home can eat. One that only has a kept-out vegetable on the side comes last, and is cooked without it. One named after that food is used only if there's nothing else.
function dinnersFor(gate, h, buyable = () => true) {
  const can = mealsFor(h).filter(m => buyable(m) && !Object.keys({ ...m.use, oil: 1 }).some(k => k !== "seeds" && avoidsFood(gate, h, k))), lost = m => m.fresh.filter(f => avoidsFresh(gate, h, f)), named = m => lost(m).some(f => m.name.toLowerCase().includes(f.replace(/^bell |e?s$/g, ""))) ? 2 : lost(m).length ? 1 : 0;
  const some = can.filter(m => named(m) < 2); return (some.length ? some : can).sort((a, b) => named(a) - named(b));
}
// What a set of dinners adds up to in a week: how many of each kind, and how many different plants, with breakfasts and lunches.
const PLANTS = { rice: 1, peas: 1, seeds: 1, broccoli: 1, lentils: 1, tomatoes: 1, spinach: 1, blackbeans: 1, whitebeans: 1, chickpeas: 1, coconut: 1, tofu: 1, quinoa: 1, oats: 1, berries: 1, flax: 1 };
function balance(gate, h, meals, o) {
  const week = meals.slice(0, Math.max(1, Math.round(o.dinners / o.weeks))), plants = new Set(), kinds = {}; for (const m of week) kinds[m.kind] = (kinds[m.kind] || 0) + 1;
  for (const d of [...week, o.breakfast && DAILY.breakfast, o.lunch && DAILY.lunch].filter(Boolean)) { for (const k of Object.keys(d.use)) if (PLANTS[k] && !avoidsFood(gate, h, k)) plants.add(k); for (const f of d.fresh) if (!avoidsFresh(gate, h, f)) plants.add(f); }
  return { kinds, plants: plants.size, oily: week.filter(m => m.use.salmon || m.use.sardines).length };
}
for (const m of MEALS) m.out.push(...m.kind === "meat" ? ["pescatarian", "halal", "kosher"] : [], ...m.use.beef ? ["no_red_meat", "no_beef"] : [], ...m.use.chicken || m.use.turkey ? ["no_poultry"] : []);
function mealsFor(h) { const s = new Set(h.switches || []); return MEALS.filter(m => !m.out.some(x => s.has(x))); }
// How much of each fresh food one week needs. Later weeks are bought when they come, because it won't keep.
function freshFor(h, o, meals = mealsFor(h)) {
  const week = meals.slice(0, Math.max(1, Math.round(o.dinners / o.weeks))), out = {};
  for (const m of week) for (const f of m.fresh) out[f] = (out[f] || 0) + FRESH[f][4] * o.people;
  for (const d of ["breakfast", "lunch"]) if (o[d]) for (const f of DAILY[d].fresh) out[f] = (out[f] || 0) + (FRESH[f][5] || 0) * o.people;
  return out;
}
function searches(h, o) {
  const keys = new Set();
  for (const m of mealsFor(h)) Object.keys(m.use).forEach(k => keys.add(k));
  for (const d of ["breakfast", "lunch"]) if (o[d]) Object.keys(DAILY[d].use).forEach(k => keys.add(k));
  keys.add("oil"); o.home.forEach(k => keys.add(k));
  if (sellsFresh(h.country)) { const daily = freshFor(h, o, []); for (const [name, f] of Object.entries(FRESH)) if (daily[name] || mealsFor(h).some(m => m.fresh.includes(name))) keys.add(f[0]); } // every dinner, so the person can change their mind without asking the shops again
  ruledOut(h).forEach(k => keys.delete(k));
  return [...keys];
}
const NO_LIST = /^(No ingredient list|The ingredient list|This isn't on the plain-food list)/; // the only hold a home with no allergies may pass
// One product from a shop, checked. Returns null if it isn't what was asked for.
function consider(gate, h, key, shop, p, today) {
  const n = needFor(key, SHOPS[shop].country), title = p.title.trim();
  if (n.veg && !SHOPS[shop].fresh) return null;
  const v = p.variants.nodes.find(x => x.availableForSale !== false && +x.price.amount > 0);
  if (!v || p.requiresSellingPlan) return null;
  const full = v.title && !/^(default|\d{4,}$)/i.test(v.title) && !title.replace(/\s/g, "").toLowerCase().includes(v.title.replace(/\s/g, "").toLowerCase()) ? `${title}, ${v.title}` : title;
  if (!n.must.test(title) || (n.not && n.not.test(full)) || (n.never && n.never.test(full)) || !n.tabs && !n.any && NEVER.test(title)) return null;
  // Loose fresh food from a shop that sells it is judged as itself, so a serving idea on its page doesn't hold it up.
  const whole = n.veg ? n.veg.replace(/^bell /, "") : SHOPS[shop].fresh && n.bare?.[0].test(title) ? n.bare[1] : "", ingredients = whole ? "" : labelFrom(p.description), item = { name: whole || full, ingredients, contains: whole ? "" : containsLine(p.description), page_text: whole ? title : pageText(p.description) || title, kind: n.home ? "household" : ingredients ? null : "plain_food",
    label_market: SHOPS[shop].country, label_source: pageLink(shop, p.handle), label_checked: today };
  if (n.notIn && n.notIn.test(ingredients) || n.mild && !(MILD.test(`${title} ${p.vendor}`) && !/parfum|\bfragrance\b(?!.?free)|essential oil/i.test(ingredients))) return null;
  if (n.nowhere && n.nowhere.test(`${full} ${p.description} ${ingredients}`)) return null;
  let r = gate.checkItem(item, h, today);
  if (n.home && ingredients && r.verdict === "OK" && h.people.some(x => (x.allergies || []).some(a => { try { return gate.resolve(a)[0].some(([k]) => !k); } catch (e) { return true; } }))) r = { verdict: "ASK", reasons: [{ verdict: "ASK", why: "Soaps often list plants by their Latin names, so we can’t match your typed allergy. Check the pack." }] };
  // With no allergy in the house, a missing ingredient list is shown to the person instead of stopping the item.
  let note = "";
  if (r.verdict === "ASK" && r.reasons.filter(x => x.verdict === "ASK").every(x => x.person_can_settle && NO_LIST.test(x.why))) { r = { ...r, verdict: "OK" }; note = "No ingredient list could be read here, so check the shop's page."; }
  const known = sizeOf(full, n.unit) || sizeOf(p.description.slice(0, 200), n.unit), size = known || (key === "storage" ? null : USUAL[key] || 400), dried = n.bean && !/\bml\b/i.test(full.replace(/\d+/g, "")) && !/water/i.test(ingredients) && !/\b(can(ned|s)?|tin(ned|s)?|jars?)\b|bold bean/i.test(full + p.description) && !(SHOPS[shop].country === "GB" && known > 330 && known < 430); // UK tins often give only the weight, and Bold Bean only sells cooked beans in jars
  if (dried) note = [note, "Dried, so soak them the night before."].filter(Boolean).join(" ");
  if (!known && size && !n.veg) note = [note, "Pack size not shown, so check the amount."].filter(Boolean).join(" ");
  const below = STANDARDS.filter(([, re]) => re.test(ingredients) && !n.home).map(([w]) => w), marks = marksOn(`${full} . ${p.description}`, n.home ? "home" : "food");
  let good = GOOD.filter(([w, re]) => (n.home ? HOME_GOOD : FOOD_GOOD).includes(w) && !(w === "wild" && !["salmon", "sardines", "berries"].includes(key)) && !(w === "glass" && key !== "storage") && re.test(full + " " + (n.home ? p.description : p.description.slice(0, 600)))).map(([w, , s]) => [w, s]);
  if (marks.some(m => m.id === "organic" || m.id === "roc")) good = good.filter(([w]) => w !== "organic");
  if (h.easy && EASY[key]?.test(`${full} ${p.description}`)) good.push(["a kind that tested lower", 1.5]);
  good = [...marks.map(m => [m.label, m.score]), ...good].sort((a, b) => b[1] - a[1]);
  return { key, shop, collect: mustCollect(key, shop, p, full), id: v.id.split("/").pop(), name: full, brand: p.vendor || "", price: +v.price.amount, img: photoUrl(p), size: size && dried ? size * 2.4 : size, dried: !!dried, known: !!known, url: item.label_source,
    verdict: r.verdict, why: r.reasons.filter(x => x.verdict === r.verdict && x.verdict !== "OK").map(x => x.why), note, below, marks: marks.map(m => m.id), good: good.map(g => g[0]), score: good.reduce((t, g) => t + g[1], 0) };
}

function amounts(meals, o, h) {
  const need = {}, fresh = new Set(), add = (use, times) => { for (const [k, g] of Object.entries(use)) { need[k] = (need[k] || 0) + g * o.people * times; } };
  for (const m of meals) { add(m.use, 1); m.fresh.forEach(f => fresh.add(f)); }
  add({ oil: 15 * meals.length }, 1);
  for (const d of ["breakfast", "lunch"]) if (o[d]) { add(DAILY[d].use, o.weeks); DAILY[d].fresh.forEach(f => fresh.add(f)); }
  ruledOut(h).forEach(k => delete need[k]);
  for (const k of o.home) need[k] = NEEDS[k].g * o.people * o.weeks;
  if (sellsFresh(h.country)) for (const [name, g] of Object.entries(freshFor(h, o, meals))) if (g) need[FRESH[name][0]] = g;
  return { need, fresh: [...fresh] };
}
const packs = (c, want) => c.size ? Math.min(40, Math.max(1, Math.ceil(want / c.size - .15))) : 1;
// How many to buy now, and how many to top up after two weeks.
function split(k, c, want, weeks) {
  if (!CHILLED.includes(k) || weeks <= KEEPS) return [packs(c, want), 0];
  const now = packs(c, want * KEEPS / weeks); return [now, Math.max(0, packs(c, want) - now)];
}
// care: 0 lowest cost, 1 balanced, 2 best quality
const worth = (c, want, care) => c.price * packs(c, want) * Math.max(.35, 1 - [0, .18, .34][care] * c.score) + (c.known ? 0 : 2);

// Vegetables are the biggest part of this way of eating and are mostly bought fresh, so part of the budget is kept back.
const FRESH_SHARE = .2;
// If the week costs too much, change the dearest dinners before giving up.
function plan(found, h, o, changes = {}, gate) {
  let best = planWith(found, h, o, changes, [], gate); const skip = [];
  for (const id of ["chicken", "salmon", "chili", "sardine", "tofu"]) {
    if (!best.over || o.picked) break; // dinners the person chose are never changed for them
    if (!best.meals.some(m => m.id === id)) continue;
    const next = planWith(found, h, o, changes, [...skip, id], gate);
    if (next.meals.length < best.meals.length) continue;
    if (next.total < best.total) { skip.push(id); next.trimmed.unshift("Changed to cheaper dinners"); best = next; }
  }
  return best;
}
function planWith(found, h, o, changes, skip, gate) {
  const ok = {}, held = {}, out = k => avoidsFood(gate, h, k);
  for (const [k, list] of Object.entries(found)) { ok[k] = out(k) ? [] : list.filter(c => c.verdict === "OK" && !c.below.length && !c.collect && !c.dried && !(changes.drop || []).includes(c.shop + c.id)); held[k] = list.filter(c => !ok[k].includes(c)); }
  const veg = ["spinach", "broccoli", "peas"], good = c => c.verdict === "OK" && !c.below.length;
  // Recipes here use canned beans. Dried ones need a night of soaking and a hard boil, so they never stand in for a can.
  // Plain chilled food that no cart can bring goes on the list to buy nearby. If a label check is what kept it out, it stays out.
  const near = k => (COLD.includes(k) || NEEDS[k].bean) && !out(k) && !ok[k]?.length && (!found[k]?.length || found[k].some(c => (c.collect || c.dried) && good(c))), online = m => Object.keys(m.use).every(k => ok[k]?.length || veg.includes(k) || k === "seeds"), can = m => Object.keys(m.use).every(k => ok[k]?.length || veg.includes(k) || k === "seeds" || near(k));
  const side = m => m.fresh.some(f => avoidsFresh(gate, h, f)), fits = dinnersFor(gate, h, can).sort((a, b) => side(a) - side(b) || online(b) - online(a)), keep = fits.filter(m => o.picked ? o.picked.includes(m.id) : !skip.includes(m.id)), meals = [];
  const pool = o.picked || keep.length >= Math.min(4, o.dinners) ? keep : [...keep, ...fits.filter(m => skip.includes(m.id))];
  while (meals.length < (o.picked ? o.dinners : Math.min(o.dinners, AUTO)) && pool.length) meals.push(pool.shift());
  for (let i = 0; meals.length && meals.length < o.dinners; i++) meals.push(meals[i]); // go round again once every dinner has been used
  const { need, fresh } = amounts(meals, o, h), local = new Set(fresh.filter(f => !avoidsFresh(gate, h, f))), missing = [], label = k => needFor(k, h.country).label, inCart = new Set(), named = k => (NEEDS[k].bean ? h.country === "GB" ? "tinned " : "canned " : "") + label(k).toLowerCase();
  // Food this home keeps out is never bought or put on the list to buy nearby. The person is told, so nothing disappears quietly.
  const without = [...new Set([...fresh.filter(f => !local.has(f)).map(f => FRESH[f][1]), ...Object.keys(need).filter(out).map(label)])]; for (const k of Object.keys(need)) if (out(k)) delete need[k];
  if (without.length) missing.push({ key: "without", label: without.join(", "), why: "You avoid this, so it isn't in your cart or on your list, and the recipes leave it out. Pick something else you can eat in its place." });
  for (const m of dinnersFor(gate, h)) if (o.picked?.includes(m.id) && !fits.includes(m)) missing.push({ key: m.id, label: m.name, why: `We couldn't find ${Object.keys(m.use).filter(k => !ok[k]?.length && !veg.includes(k) && k !== "seeds" && !near(k)).map(k => label(k).toLowerCase()).join(" or ")} that fits, so this dinner isn't counted. Pick another one.` });
  const shops = Object.keys(SHOPS).filter(s => SHOPS[s].country === h.country && !SHOPS[s].only && (!o.shops || o.shops.includes(s)));
  let best = null;
  for (let mask = 1; mask < 1 << shops.length; mask++) { // fewer shops means fewer delivery fees
    const use = shops.filter((_, i) => mask >> i & 1); let cost = use.length * (o.mix ? 1 : 12); const lines = [];
    for (const [k, want] of Object.entries(need)) {
      const c = (ok[k] || []).filter(x => use.includes(x.shop)).sort((a, b) => worth(a, want, o.care) - worth(b, want, o.care))[0];
      if (c) { const [n, later] = split(k, c, want, o.weeks); lines.push({ key: k, want, c, n, later }); cost += worth(c, want, o.care); } else if ((ok[k] || []).length) cost += 60 + 2 * Math.min(...ok[k].map(x => worth(x, want, o.care))); // leaving something out must never look like a saving
    }
    if (lines.length && (!best || cost < best.cost)) best = { cost, lines, use };
  }
  let lines = best ? best.lines : [];
  for (const l of lines) { // the person's own swaps and amounts win
    const w = changes.swap?.[l.key], c = w && ok[l.key].find(x => x.shop + x.id === w); if (c) { l.c = c; [l.n, l.later] = split(l.key, c, l.want, o.weeks); }
    if (changes.n?.[l.key] != null) { l.n = changes.n[l.key]; if (!l.n) l.later = 0; }
  }
  lines = lines.filter(l => l.n > 0);
  const buysVeg = lines.some(l => NEEDS[l.key].veg), limit = o.budget * (1 - (buysVeg ? .05 : FRESH_SHARE)), total = () => lines.reduce((t, l) => t + l.c.price * (l.n + l.later), 0), trimmed = [];
  while (o.budget > 0 && total() > limit) {
    let pick = null;
    for (const l of lines) { if (changes.swap?.[l.key] || changes.n?.[l.key] != null) continue;
      for (const c of ok[l.key]) if (best.use.includes(c.shop)) { const save = l.c.price * (l.n + l.later) - c.price * packs(c, l.want); if (save > .5 && (!pick || save > pick.save)) pick = { l, c, save }; } }
    if (pick) { trimmed.push(`Cheaper ${label(pick.l.key).toLowerCase()}`); pick.l.c = pick.c; [pick.l.n, pick.l.later] = split(pick.l.key, pick.c, pick.l.want, o.weeks); continue; }
    const extra = OPTIONAL.map(k => lines.find(l => l.key === k)).find(l => l && changes.n?.[l.key] == null) || lines.filter(l => NEEDS[l.key].veg && changes.n?.[l.key] == null).sort((a, b) => b.c.price * b.n - a.c.price * a.n)[0];
    if (!extra) break;
    trimmed.push(NEEDS[extra.key].veg ? `Left ${label(extra.key).toLowerCase()} for you to buy nearby` : `Left out ${label(extra.key).toLowerCase()}`); lines = lines.filter(l => l !== extra);
  }
  // A shop that won't take, or shouldn't send, a small order: buy more to freeze if the money allows, and otherwise leave it for the butcher.
  const nearby = [];
  for (const shop of new Set(lines.map(l => l.c.shop))) {
    const min = SHOPS[shop].min, here = () => lines.filter(l => l.c.shop === shop), size = () => here().reduce((t, l) => t + l.n * (min.cost ? l.c.price : l.c.size || 0), 0), goal = min?.cost || min?.grams;
    if (!min || size() >= goal) continue;
    const start = size(), extra = here().filter(l => FREEZE.includes(l.key) && changes.n?.[l.key] == null).sort((a, b) => a.c.price - b.c.price), before = extra.map(l => l.n);
    for (let i = 0; extra.length && size() < goal && goal <= start * 1.5; i++) { const l = extra[i % extra.length]; if (o.budget > 0 && total() + l.c.price > limit) break; l.n++; }
    if (size() >= goal) { trimmed.push(`A little extra meat to freeze, because ${min.say}`); continue; }
    extra.forEach((l, i) => { l.n = before[i]; });
    for (const l of here()) {
      const c = ok[l.key].filter(x => !SHOPS[x.shop].min).sort((a, b) => worth(a, l.want, o.care) - worth(b, l.want, o.care))[0];
      if (c) { l.c = c; [l.n, l.later] = split(l.key, c, l.want, o.weeks); } else { nearby.push(label(l.key).toLowerCase()); lines = lines.filter(x => x !== l); }
    }
    if (nearby.length) missing.push({ key: shop, label: nearby.join(" and ").replace(/^./, x => x.toUpperCase()), why: `${min.say}, and this shop is too small for that. Get them from a butcher or farm nearby, or shop for longer to reach it.` });
  }
  for (const k of Object.keys(need)) if (near(k) && !veg.includes(k)) nearby.push(named(k));
  nearby.forEach(f => local.add(f));
  for (const l of lines) if (NEEDS[l.key].veg) { inCart.add(NEEDS[l.key].veg); if (o.weeks <= 1) local.delete(NEEDS[l.key].veg); }
  for (const k of Object.keys(need)) if (!ok[k]?.length && !NEEDS[k].veg && !(near(k) && !veg.includes(k))) {
    const why = (held[k] || []).find(c => c.why.length || c.below.length);
    if (veg.includes(k)) local.add(k === "peas" ? "green peas" : k); else missing.push({ key: k, label: label(k), why: why ? (why.why[0] || `Only found with ${why.below.join(" and ")}.`) : "None of these shops had one that fits.", url: why?.url, name: why?.name });
  }
  const all = Object.values(found).flat(), much = {}, weekly = freshFor(h, o, meals); // how much of each to buy nearby, for one week, so nobody has to guess
  for (const f of local) {
    const k = Object.keys(need).find(x => named(x) === f || veg.includes(x) && (x === "peas" ? "green peas" : x) === f), g = k ? need[k] / (o.weeks > 1 ? o.weeks : 1) : weekly[f], each = { cabbage: 900, lemons: 110, "sweet potatoes": 300, onions: 150, "bell peppers": 170, avocados: 170, apples: 170, cucumbers: 350, cauliflower: 600, leeks: 200 }[f];
    if (!g) continue;
    much[f] = k === "eggs" ? `${Math.ceil(g)}` : f === "garlic" ? `${Math.ceil(g / 50)} ${g > 50 ? "bulbs" : "bulb"}` : f === "parsley" ? `${Math.ceil(g / 40)} small ${g > 40 ? "bunches" : "bunch"}` : k && NEEDS[k] && NEEDS[k].bean ? (n => `${n} ${h.country === "GB" ? "tin" : "can"}${n > 1 ? "s" : ""}`)(Math.max(1, Math.ceil(g / 400 - .15))) : each ? `${Math.ceil(g / each - .15) || 1}` : h.country === "US" ? g < 400 ? `about ${Math.ceil(g / 28.35)} oz` : `about ${Math.ceil(g / 227) / 2} lb` : g < 1000 ? `about ${Math.ceil(g / 50) * 50} g` : `about ${Math.ceil(g / 100) / 10} kg`;
  }
  return { much, meals, fits: fits.map(m => m.id), lines, options: ok, freshInCart: inCart.size, nearby, local: [...local], missing, total: total(), limit, over: o.budget > 0 && total() > limit, trimmed: [...new Set(trimmed)], checked: all.length, kept: all.filter(c => c.verdict !== "OK" || c.below.length).length };
}
function carts(lines) { const by = {}; for (const l of lines) (by[l.c.shop] ??= []).push(l); return by; }
// Some shops keep their basket on another address, which only accepts a link straight to its checkout page.
const cartLink = (shop, lines, count = "n") => `https://${SHOPS[shop].basket || shop}/cart/${lines.map(l => `${l.c.id}:${l[count]}`).join(",")}${SHOPS[shop].basket ? "" : "?storefront=true"}`;
const pageLink = (shop, handle) => `https://${shop}${SHOPS[shop].page || "/products/"}${handle}`;
const searchQuery = (keys, country, many = 8) => `{${keys.flatMap(k => { const n = needFor(k, country); return [[k, n.q], ...(n.q2 ? [[k + "2", n.q2]] : [])]; }).map(([k, q]) => `${k}:search(query:${JSON.stringify(q)},first:${many},types:PRODUCT,unavailableProducts:HIDE){nodes{... on Product{title vendor handle tags description requiresSellingPlan featuredImage{url(transform:{maxWidth:320,maxHeight:320})} variants(first:3){nodes{id title availableForSale price{amount}}}}}}`).join(" ")}}`;
