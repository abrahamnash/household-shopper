// What you'll cook: each dinner opens to a recipe, using the same amounts as the cart. It never decides what is safe to buy; gate.js does that,
// and every food named here, extras and swaps included, is put through the gate first.
// g to a US cup, to one piece, to a handful or to a can.
const KITCHEN = {
  salmon: { oz: 1, say: "salmon", tip: "{canned} or as fillets" }, chicken: { oz: 1, say: "chicken" }, turkey: { oz: 1, say: "turkey" }, whitefish: { oz: 1, say: "fish", tip: "such as cod or haddock" }, beef: { oz: 1 }, tofu: { oz: 1, say: "tofu" },
  rice: { cup: 185, say: "rice", tip: "dry" }, quinoa: { cup: 170, tip: "dry" }, lentils: { cup: 190, say: "lentils", tip: "dry" }, peas: { cup: 135, say: "peas" }, spinach: { cup: 156, hand: 30, say: "spinach" }, broccoli: { cup: 90, each: [350, "head", "heads"], say: "broccoli" },
  blackbeans: { can: 1 }, whitebeans: { can: 1 }, chickpeas: { can: 1 }, tomatoes: { can: 1, say: "tomatoes" }, coconut: { can: 1, ml: 1 },
  sardines: { tin: 120, tip: "ready to eat from the {can}" }, eggs: { egg: 1 }, seeds: { spoon: 8, tip: "optional" }, oil: { spoon: 15, ml: 1, say: "olive oil" },
  v_onions: { each: [150, "medium", "medium"] }, v_carrots: { each: [80, "medium", "medium"] }, v_garlic: { each: [3, "clove", "cloves"], whole: 1, say: "garlic" }, v_peppers: { each: [170, "large", "large"], say: "peppers" }, v_lemons: { each: [110, "lemon", "lemons"], say: "lemon" },
  v_sweetpotatoes: { each: [300, "large", "large"], say: "sweet potato" }, v_avocados: { each: [170, "avocado", "avocados"], say: "avocado" }, v_ginger: { root: 1, say: "ginger" }, v_cabbage: { hand: 90, big: 1, say: "cabbage" }, v_kale: { hand: 30, say: "kale" }, v_salad: { hand: 20, say: "salad leaves" }, v_mushrooms: { each: [20, "mushroom", "mushrooms"], whole: 1 }, v_cauliflower: { each: [600, "head", "heads"] }, v_greenbeans: { hand: 80 }, v_leeks: { each: [200, "leek", "leeks"] }, v_parsley: { hand: 8 }, v_tomatoes: { each: [15, "cherry tomato", "cherry tomatoes"], whole: 1 } };
// From the person's own cupboard. tsp for one person. No stock cubes: many hold celery, wheat or milk.
const CUPBOARD = { salt: ["Fine salt", .25], pepper: ["Black pepper", .125], cumin: ["Ground cumin", .5], coriander: ["Ground coriander", .5], turmeric: ["Ground turmeric", .25], paprika: ["Paprika", .5, "bell capsicum chili chilli nightshade"], oregano: ["Dried oregano", .5], flakes: ["Chili flakes", .125, "chilli capsicum nightshade pepper"] };
const RICE = "Start the rice.|Rinse the rice {rice} in a sieve. Boil it in a large pan of water, with at least {deep} of water above it, for 25 to 30 minutes, or the time on the pack. You'll pour the water away, so you can't add too much. It's ready when a few grains taste soft with a little chew. Drain it well.";
// Lines that many recipes share.
const CUT = { onions: "[v_onions:Peel and chop the onions {v_onions}. ]", garlic: "[v_garlic:Peel and finely chop the garlic {v_garlic}. ]", ginger: "[v_ginger:Scrape the skin off the ginger {v_ginger} with a spoon and grate it. ]", carrots: "[v_carrots:Scrub the carrots {v_carrots} and cut them into thin coins. ]", peppers: "[v_peppers:Cut the peppers {v_peppers} into strips and throw away the seeds. ]", kale: "[v_kale:Wash the kale {v_kale}, pull the leaves off the tough stems and slice them. ]", mushrooms: "[v_mushrooms:Wipe the mushrooms {v_mushrooms} and slice them. ]", leeks: "[v_leeks:Slit the leeks {v_leeks} down their length, rinse out any grit, and slice them. ]", cauliflower: "[v_cauliflower:Cut the cauliflower {v_cauliflower} into small florets. ]", greenbeans: "[v_greenbeans:Snap the ends off the green beans {v_greenbeans} and cut them in half. ]", cabbage: "[v_cabbage:Cut out the hard core and slice the cabbage {v_cabbage} thinly. ]", parsley: "[v_parsley:Wash and chop the parsley {v_parsley}. ]" };
const cut = (...k) => k.map(x => CUT[x]).join("");
const soft = (a, b, min, oil = "the oil {oil}", pan = "large pan") => `Soften the vegetables.|Warm ${oil} in the ${pan} over medium heat. [v_${a}:Cook the ${a}[v_${b}: and ${b}] for ${min} minutes, until soft. ][!v_${a}:[v_${b}:Cook the ${b} for ${min} minutes, until soft. ]]`;
const WHOLE = " If the tomatoes are whole, crush them first.", RAW = " Wash your hands, and anything the raw meat touched, with hot soapy water.", HOT = "Add <salt,pepper[young:,flakes]>[young:, after you've taken out the children's share].", MILD_END = "Add <salt,pepper>[baby:, after you've taken out the baby's share].", ON_TOP = "Sprinkle over <salt,pepper>[baby:, but not on the baby's share].";
const QUINOA = "Cook the quinoa {quinoa}.|Rinse it well in a fine sieve, because the coating can taste bitter. Boil it in plenty of water for 15 minutes, until the grains look clear and a little white tail curls out. Drain it well, put it back in the warm pan and cover for 5 minutes, so it turns fluffy.";
const FISHDONE = "Check the fish.|{safe:fish} If it isn't there yet, give it 3 more minutes and check again.", BIRDDONE = "Check the chicken.|{safe:chicken} If it isn't there yet, give it 5 more minutes and check again.";
const THAWFISH = "If the fish is frozen, thaw it in the fridge the day before, on a plate that catches the drips.", THAWMEAT = "If the meat is frozen, thaw it in the fridge the day before, on a plate that catches the drips.";
const SWAP = { rice: ["Instead of rice", ["quinoa", "The same weight of quinoa, boiled for 15 minutes."]], quinoa: ["Instead of quinoa", ["rice", "The same weight of brown rice, boiled for 25 to 30 minutes."]], spinach: ["Instead of spinach", ["v_kale", "Kale, sliced thinly and cooked for 5 minutes longer."]], lemon: ["To sharpen it", ["v_lemons", "A good squeeze of lemon."]], yogurt: ["On top", ["Plain yogurt", "A spoonful of plain yogurt."], ["v_avocados", "Half a sliced avocado each."]], beansForFish: ["For someone who doesn't eat fish", ["chickpeas", "The same weight of {canned} chickpeas, warmed in some of the sauce."]], beansForMeat: ["For someone who doesn't eat meat", ["chickpeas", "The same weight of {canned} chickpeas, warmed in their own pan."], ["tofu", "Plain firm tofu, browned in its own pan."]], fillet: ["Instead of fresh fish", ["salmon", "{Canned} salmon, drained. Stir it in at the end, just to warm."]] };
// Steps: {key} is the amount, {key:1/2} a share of it, <a,-b> a list of whatever is in (- leaves the amount off), [key:words] only if that food is in, [!key:words] only if it isn't.
const RECIPES = {
  salmon: { hands: 15, total: 40, pans: "large pan, frying pan, big bowl", spice: ["salt", "pepper"], steps: [RICE,
    "[v_cabbage:Dress the cabbage.|Cut out the hard core, slice the cabbage {v_cabbage} as thinly as you can, and put it in a big bowl. Add [v_lemons:the juice of the lemon {v_lemons}, ]half the olive oil {oil:1/2} and the salt {salt}[baby:, but keep the baby's share plain]. Squeeze it with clean hands for a minute, until it softens and looks shiny.]",
    "Cook the peas.|Three minutes before the rice is done, tip the peas {peas} into the same pan. When they're bright green and hot, drain the lot together.",
    "Get the salmon ready {salmon}.|If it's {canned}, it's already cooked: drain it and break it into big flakes. The soft bones are fine for adults to eat. If it's raw, thaw it in the fridge first, then pat it dry. Warm the rest of the oil in a frying pan over medium heat and cook it skin side down for 4 to 5 minutes, until the sides turn pale most of the way up. Turn it over for 2 to 3 minutes more. {safe:fish}",
    "Build the bowls.|Share out the rice and peas, then [v_cabbage:the cabbage and ]the salmon. Spoon over the rest of the oil {oil:1/2} if you haven't used it[!v_cabbage:, with the salt {salt}]. Finish with [seeds:the pumpkin seeds {seeds} and ]black pepper {pepper}."],
    swaps: [["Instead of salmon", ["sardines", "Sardines, straight from the {can}."]], ["For someone who doesn't eat fish", ["chickpeas", "The same weight of {canned} chickpeas, warmed with the peas."], ["whitebeans", "The same weight of {canned} white beans."]], ["To serve", ["Plain yogurt", "A spoonful of plain yogurt."], ["v_avocados", "Half a mashed avocado each."]]] },
  chicken: { hands: 20, total: 70, pans: "large oven tray, second tray or dish", spice: ["salt", "pepper", "paprika", "oregano"], ahead: "If the chicken is frozen, thaw it in the fridge the day before, on a plate that catches the drips.", steps: [
    "Heat the oven to {oven:220}.|Wait until it's fully hot, or the chicken will steam instead of browning.",
    "[v_sweetpotatoes:Cut up the sweet potato.|Scrub it {v_sweetpotatoes} and cut it into {cm:2} chunks. No need to peel. Toss on the large tray with half the oil {oil:1/2}. Spread the pieces out so they don't touch.]",
    "Season the chicken {chicken}.|Pat it dry with kitchen paper, because wet skin won't crisp. Rub with [!v_sweetpotatoes:half the oil {oil:1/2} and ]<paprika,oregano,salt,pepper>[baby:, leaving the salt off the baby's piece]. Put it skin side up on the tray[v_garlic: and tuck in the garlic {v_garlic}, still in its skin]. Wash your hands, the board and the knife with hot soapy water.",
    "Roast.|Slide the tray into the oven. Thighs with a bone take 35 to 45 minutes, and 25 to 30 without. About 15 minutes before the end, spread the broccoli {broccoli}[gb:, cut into small florets,] on the second tray and slide it in too. Browned edges are a good sign, but only the next step tells you the chicken is done.",
    "Check the chicken.|{safe:chicken} If it isn't there yet, give it 5 more minutes and check again.",
    "Serve.|Rest the chicken for 5 minutes. [v_garlic:Squeeze the soft garlic out of its skin and mash it into the rest of the oil {oil:1/2}. Spoon it over everything.][!v_garlic:Spoon the rest of the oil {oil:1/2} over everything.][v_salad: Serve with the salad leaves {v_salad}, washed and dried.]"],
    swaps: [["Instead of sweet potato", ["v_carrots", "Carrots in thick sticks. They take the same time."]], ["For someone who doesn't eat meat", ["chickpeas", "{Canned} chickpeas, dried well and roasted on their own tray for 25 minutes, until crisp."], ["whitebeans", "{Canned} white beans, warmed in a small pan with a little oil."]]] },
  lentil: { hands: 20, total: 60, pans: "large pan with a lid", spice: ["salt", "pepper", "cumin", "turmeric"], steps: [
    "Chop.|[v_onions:Peel and chop the onions {v_onions}. ][v_carrots:Scrub the carrots {v_carrots} and cut them into thin coins, so they soften in time. ][v_garlic:Peel and finely chop the garlic {v_garlic}.]",
    "Soften the vegetables.|Warm the oil {oil} in the large pan over medium heat. Add <-v_onions,-v_carrots> and stir now and then for 8 to 10 minutes, until soft but not brown. Stir in <-v_garlic,cumin,turmeric> for 1 minute, until you can smell them.",
    "Simmer the lentils.|Rinse the lentils {lentils} in a sieve until the water runs clearer. Add them with {water:400} water. Bring to a boil, then turn down to a gentle bubble with the lid half on. Cook for 15 minutes, stirring the bottom so nothing sticks, until they collapse when you press one.",
    "Add the tomatoes {tomatoes}.|They go in now because their acid can keep lentils hard. If they're whole, crush them first. Bubble for 10 minutes.",
    "Finish.|Stir in the spinach {spinach}[gb:, washed, a few handfuls at a time,] and cook until it's hot and dark green, about [gb:2][!gb:5] minutes. Add <salt,pepper>[baby:, after you've taken out the baby's share]. If it's too thick, add a splash of hot water. If it's thin, bubble it a little longer. Taste it, because a pot this size often needs more salt."],
    swaps: [["To sharpen it", ["v_lemons", "A good squeeze of lemon."]], ["On top", ["Plain yogurt", "A spoonful of plain yogurt."], ["coconut", "A spoonful of coconut milk."]], ["Instead of spinach", ["v_kale", "Kale, sliced thinly and cooked for 5 minutes longer."]]] },
  chili: { hands: 20, total: 60, pans: "large pan with a lid", spice: ["salt", "pepper", "cumin", "paprika", "oregano", "flakes"], ahead: "If the beef is frozen, thaw it in the fridge the day before, on a plate that catches the drips.", steps: [
    "Chop.|[v_onions:Peel and chop the onions {v_onions}. ][v_peppers:Cut the peppers {v_peppers} into small squares and throw away the seeds. ]Drain and rinse the black beans {blackbeans}.",
    "Brown the beef {beef}.|Warm half the oil {oil:1/2} in the large pan over high heat. Add the beef and leave it alone for 3 minutes, so it browns instead of going grey. Break it up, then cook for 5 minutes more, until there's no pink and the edges look crisp. Lift it onto a clean plate.",
    "Soften the vegetables.|Turn the heat to medium and add the rest of the oil {oil:1/2}. [v_onions:Cook the onions[v_peppers: and peppers] for 8 minutes, until soft. ][!v_onions:[v_peppers:Cook the peppers for 8 minutes, until soft. ]]Stir in <cumin,paprika,oregano[!young:,flakes]> for 1 minute.",
    "Simmer.|Put the beef back with the tomatoes {tomatoes}, the beans and {water:75} water. Bubble gently with the lid half on for 20 to 25 minutes, until thick enough that a spoon leaves a trail. {safe:beef}",
    "Serve.|Stir in <salt,pepper[young:,flakes]>[young:, after you've taken out the children's share]. [v_avocados:Top with slices of the avocado {v_avocados}. It's ripe when it gives a little as you press near the stem.]"],
    swaps: [["Instead of beef", ["whitebeans", "The same weight of {canned} white beans. Skip the browning step."]], ["On top", ["Plain yogurt", "A spoonful of plain yogurt."], ["v_lemons", "A squeeze of lemon."]], ["Instead of peppers", ["v_carrots", "Carrots, cut small."]]] },
  curry: { hands: 20, total: 45, pans: "large pan, second large pan or deep frying pan", spice: ["salt", "pepper", "cumin", "coriander", "turmeric", "flakes"], steps: [RICE,
    "Chop.|[v_onions:Peel and slice the onions {v_onions}. ][v_ginger:Scrape the skin off the ginger {v_ginger} with a spoon and grate it. ][v_garlic:Peel and finely chop the garlic {v_garlic}. ]Drain and rinse the chickpeas {chickpeas}.",
    "Build the base.|Warm the oil {oil} in the second pan over medium heat. [v_onions:Cook the onions for 10 minutes, until soft and golden at the edges. Don't rush this, as it's where the flavour comes from. ]Add <-v_ginger,-v_garlic,cumin,coriander,turmeric[!young:,flakes]>. Stir for 1 minute. If it catches, add a spoonful of water.",
    "Simmer.|Shake the coconut milk {coconut}, because the thick part sits on top. Stir it in with the chickpeas and {water:50} water. Bubble gently for 10 minutes, until it coats the back of a spoon.",
    "Add the spinach {spinach}.|[gb:Wash it and add a few handfuls at a time. ]Cook until it's hot all through, about [gb:2][!gb:5] minutes. Add <salt,pepper[young:,flakes]>[young:, after you've taken out the children's share]. Serve over the rice while both are hot."],
    swaps: [["On top", ["Roasted cashews", "A few roasted cashews for crunch. Not whole for children under 5."], ["seeds", "A spoonful of pumpkin seeds. Not whole for young children."]], ["Instead of rice", ["quinoa", "The same weight of quinoa, boiled for 15 minutes."]], ["Instead of spinach", ["v_kale", "Kale, sliced thinly and cooked for 5 minutes longer."]]] },
  eggs: { hands: 30, total: 50, pans: "non-stick frying pan, second pan with a lid", spice: ["salt", "pepper", "oregano"], steps: [
    "Chop.|[v_onions:Peel and thinly slice the onions {v_onions}. ][v_peppers:Cut the peppers {v_peppers} into thin strips and throw away the seeds. ][v_kale:Wash the kale {v_kale}, pull the leaves off the tough stems and slice them. ][gb:Cut the broccoli {broccoli} into small florets. ][!gb:Measure out the frozen broccoli {broccoli}. No need to thaw it. ]Drain and rinse the white beans {whitebeans}.",
    "Cook the filling.|Warm a third of the oil {oil:1/3} in the frying pan over medium heat. Add <-v_onions,-v_peppers,-broccoli,oregano>. Stir now and then for 10 minutes, until soft and any water has gone. Wet vegetables make a soggy omelette. Tip onto a plate and wipe the pan.",
    "Warm the beans[v_kale: and greens].|In the second pan, warm another third of the oil {oil:1/3}. Add the beans[v_kale:, the kale] and {water:30} water. Cover for 5 minutes, until [v_kale:the kale is soft and ]the beans are hot.",
    "Beat the eggs {eggs}.|Crack them into a jug and beat with <salt,pepper> until one even yellow.[baby: Beat the baby's share without salt.]",
    "Make one omelette at a time.|Put a little of the last of the oil {oil:1/3} in the frying pan over medium heat. When a drop of egg sizzles, pour in one person's share. Pull the set edges into the middle and tip the pan so the runny egg fills the gaps, for about 2 minutes. Spread a small handful of filling on one half, fold, and cook for 1 to 2 minutes more.",
    "Check it's set.|{safe:eggs} Serve each one as it's ready, with the beans[v_kale: and kale] and the rest of the filling beside it. Allow about 5 minutes for each omelette."],
    swaps: [["For someone who doesn't eat eggs", ["tofu", "Crumble plain firm tofu, about 120 g each, and fry it with the filling until the edges brown."], ["chickpeas", "Mash {canned} chickpeas, about half a {can} each, and fry them with the filling until the edges brown."]], ["Inside", ["Cheddar cheese", "A little grated cheddar."], ["v_tomatoes", "A few chopped tomatoes."]], ["Instead of kale", ["v_cabbage", "Cabbage, sliced thinly."]]] },
  tofu: { hands: 25, total: 45, pans: "large pan, large non-stick frying pan", spice: ["salt", "pepper", "coriander", "flakes"], steps: [RICE,
    "Dry the tofu {tofu}.|Drain it, wrap it in a clean cloth and rest something heavy on it for 10 minutes. Dry tofu browns and wet tofu sticks. Cut it into {cm:2} cubes.",
    "Chop.|[v_ginger:Scrape the skin off the ginger {v_ginger} with a spoon and grate it. ][v_garlic:Peel and finely chop the garlic {v_garlic}. ][v_cabbage:Cut out the hard core and slice the cabbage {v_cabbage} thinly. ][gb:Cut the broccoli into small florets.]",
    "Brown the tofu.|Warm half the oil {oil:1/2} in the frying pan over medium-high heat. Add the tofu in one layer and don't move it for 3 minutes. When it lifts off easily and is golden underneath, turn it. Allow 8 to 10 minutes in all. Lift it onto a plate.",
    "Cook the vegetables.|Add the rest of the oil {oil:1/2}, then the broccoli {broccoli}[v_cabbage: and the cabbage]. Stir for 5 minutes, adding a splash of water if the pan is dry, until the broccoli is hot and the edges start to brown.",
    "Finish.|[v_ginger:Add the ginger[v_garlic: and garlic] and stir for 1 minute, until you can smell it. ][!v_ginger:[v_garlic:Add the garlic and stir for 1 minute. ]]Put the tofu back with <coriander,salt,pepper,flakes>[young:, after you've taken out the children's share]. Toss, taste and serve over the rice."],
    swaps: [["At the end", ["Soy sauce", "A splash of soy sauce instead of the salt."], ["v_lemons", "A good squeeze of lemon."]], ["On top", ["Toasted sesame oil", "A few drops of toasted sesame oil."], ["seeds", "A spoonful of pumpkin seeds. Not whole for young children."]], ["Instead of rice", ["quinoa", "The same weight of quinoa, boiled for 15 minutes."]]] },
  sardine: { hands: 15, total: 15, pans: "big bowl, nothing to cook", spice: ["salt", "pepper", "oregano"], steps: [
    "[v_lemons:Make the dressing.|Squeeze the lemon {v_lemons} into a big bowl. Add the oil {oil} with <oregano,salt,pepper>, and beat with a fork until it looks cloudy.][!v_lemons:Make the dressing.|Mix the oil {oil} with <oregano,salt,pepper> in a big bowl.][baby: Keep the baby's share of beans and fish plain.]",
    "Soak up the flavour.|Drain and rinse the white beans {whitebeans} and shake them dry. Stir them into the dressing and leave for 5 minutes. Beans taste of very little until you do this.",
    "Add the rest.|[v_tomatoes:Wash and halve the tomatoes {v_tomatoes}. ][v_salad:Wash the salad leaves {v_salad} and dry them well, or the dressing slides off. ]Toss gently with the beans.",
    "Top with the sardines {sardines}.|They're already cooked. Lift them out of the {can}, break them into big pieces and lay them on top. The small bones are soft and fine for adults to eat. Serve straight away, before the leaves wilt."],
    swaps: [["Instead of sardines", ["salmon", "{Canned} salmon, drained and flaked."]], ["For someone who doesn't eat fish", ["v_avocados", "Half a sliced avocado each."], ["chickpeas", "The same weight of {canned} chickpeas."]], ["To sharpen the dressing", ["Dijon mustard", "Half a teaspoon of Dijon mustard."], ["v_garlic", "A little finely grated garlic."]]] },
  quinoa: { hands: 20, total: 45, pans: "oven tray, medium pan, big bowl", spice: ["salt", "pepper", "cumin", "paprika"], steps: [
    "Heat the oven to {oven:200}.|[v_sweetpotatoes:Scrub the sweet potato {v_sweetpotatoes} and cut it into {cm:2} chunks. No need to peel. ][!v_sweetpotatoes:Use it to warm and crisp the beans.]",
    "Roast.|Toss [v_sweetpotatoes:the sweet potato][!v_sweetpotatoes:the drained beans] on the tray with half the oil {oil:1/2} and <cumin,paprika>. Spread it out, so it browns instead of steaming. Roast for [v_sweetpotatoes:30 to 35 minutes, turning once, until a knife slides in and the edges brown][!v_sweetpotatoes:10 minutes, until the edges crisp].",
    "Cook the quinoa {quinoa}.|Rinse it well in a fine sieve, because the coating can taste bitter. Boil in plenty of water for 15 minutes, until the grains look clear and a little white tail curls out. Drain well, put it back in the warm pan and cover for 5 minutes, so it turns fluffy.",
    "[v_kale:Soften the kale.|Wash the kale {v_kale}, pull the leaves off the tough stems and slice them. In a big bowl, rub them with the rest of the oil {oil:1/2} and the salt {salt} for 2 minutes, until they turn dark and silky.[baby: Cook the baby's share until soft, with no salt.]]",
    "Warm the black beans {blackbeans}.|[v_sweetpotatoes:Drain and rinse them, then put them on the tray for the last 5 minutes.][!v_sweetpotatoes:They come straight from the tray.]",
    "Build the bowls.|Share out <-quinoa,-blackbeans,-v_sweetpotatoes,-v_kale>. [v_avocados:Add slices of the avocado {v_avocados}. ][!v_kale:Spoon over the rest of the oil {oil:1/2} and the salt {salt}. ]Top with [seeds:the pumpkin seeds {seeds} and ]black pepper {pepper}."],
    swaps: [["To drizzle", ["Tahini", "A spoonful of tahini, thinned with warm water."], ["Plain yogurt", "A spoonful of plain yogurt."], ["v_lemons", "A squeeze of lemon."]], ["Instead of quinoa", ["rice", "The same weight of brown rice, boiled for 25 to 30 minutes."]], ["Instead of avocado", ["v_tomatoes", "A handful of chopped tomatoes."]]] },
  beans: { hands: 20, total: 60, pans: "large pan with a lid", spice: ["salt", "pepper", "cumin", "paprika", "oregano", "flakes"], steps: [
    "Chop.|[v_onions:Peel and chop the onions {v_onions}. ][v_peppers:Cut the peppers {v_peppers} into small squares and throw away the seeds. ][v_kale:Wash the kale {v_kale}, pull the leaves off the tough stems and slice them. ]Drain and rinse the black beans {blackbeans} and white beans {whitebeans}.",
    "Soften the vegetables.|Warm the oil {oil} in the large pan over medium heat. [v_onions:Cook the onions[v_peppers: and peppers] for 10 minutes, until soft and starting to brown. ][!v_onions:[v_peppers:Cook the peppers for 10 minutes, until soft. ]]Stir in <cumin,paprika,oregano[!young:,flakes]> for 1 minute, until you can smell them.",
    "Simmer.|Add the tomatoes {tomatoes}, all the beans and {water:100} water. If the tomatoes are whole, crush them first. Bubble gently with the lid half on for 20 minutes.",
    "Thicken it.|Mash a few spoonfuls of beans against the side of the pan and stir them in. That makes the sauce thick without adding anything.",
    "Finish.|[v_kale:Stir in the kale and cook for 5 minutes, until soft. ]Add <salt,pepper[young:,flakes]>[young:, after you've taken out the children's share]. Taste, and serve hot."],
    swaps: [["On top", ["Plain yogurt", "A spoonful of plain yogurt."], ["v_avocados", "Half a mashed avocado each."]], ["Instead of kale", ["spinach", "Spinach, for the last 2 minutes."]], ["For more bite", ["lentils", "A handful of red lentils, added with the tomatoes and an extra cup of water."]]] },
  coconutchicken: { hands: 25, total: 75, pans: "large deep pan with a lid, second large pan", spice: ["salt", "pepper", "cumin", "coriander", "turmeric", "flakes"], ahead: "If the chicken is frozen, thaw it in the fridge the day before, on a plate that catches the drips.", steps: [
    "Get ready.|[v_onions:Peel and slice the onions {v_onions}. ][v_ginger:Scrape the skin off the ginger {v_ginger} with a spoon and grate it. ][v_garlic:Peel and finely chop the garlic {v_garlic}. ]Pat the chicken {chicken} dry with kitchen paper.",
    "Brown the chicken.|Warm half the oil {oil:1/2} in the deep pan over medium-high heat. Cook the chicken skin side down for 6 to 8 minutes, until golden. It isn't cooked through yet. Lift it onto a plate. Wash your hands, and anything the raw chicken touched, with hot soapy water.",
    "Build the base.|Turn the heat to medium and add the rest of the oil {oil:1/2}. [v_onions:Cook the onions for 8 minutes, until soft. ]Add <-v_ginger,-v_garlic,cumin,coriander,turmeric[!young:,flakes]>. Stir for 1 minute.",
    "Simmer.|Shake the coconut milk {coconut}, because the thick part sits on top. Stir it in with {water:50} water. Put the chicken back with its juices. Cover and bubble gently for 30 to 35 minutes, or 20 to 25 if it has no bones.", RICE,
    "Check the chicken.|{safe:chicken} If it isn't there yet, give it 5 more minutes and check again.",
    "Add the spinach {spinach}.|[gb:Wash it and add a few handfuls at a time. ]Cook until it's hot all through, about [gb:2][!gb:5] minutes. Add <salt,pepper[young:,flakes]>[young:, after you've taken out the children's share]. Serve over the rice while both are hot."],
    swaps: [["For someone who doesn't eat meat", ["chickpeas", "{Canned} chickpeas, warmed in their own pan with some of the sauce before the chicken goes in."], ["tofu", "Plain firm tofu, browned in its own pan."]], ["Instead of rice", ["quinoa", "The same weight of quinoa, boiled for 15 minutes."]], ["Instead of spinach", ["v_kale", "Kale, sliced thinly and cooked for 5 minutes longer."]]] },
  chickensoup: { hands: 25, total: 70, pans: "large pan with a lid", spice: ["salt", "pepper", "oregano"], ahead: "If the chicken is frozen, thaw it in the fridge the day before, on a plate that catches the drips.", steps: [
    "Chop.|[v_onions:Peel and chop the onions {v_onions}. ][v_carrots:Scrub the carrots {v_carrots} and cut them into thin coins. ][v_garlic:Peel and finely chop the garlic {v_garlic}. ][v_kale:Wash the kale {v_kale}, pull the leaves off the tough stems and slice them. ]Drain and rinse the white beans {whitebeans}.",
    "Soften the vegetables.|Warm the oil {oil} in the large pan over medium heat. [v_onions:Cook the onions[v_carrots: and carrots] for 8 minutes, until soft. ][!v_onions:[v_carrots:Cook the carrots for 8 minutes, until soft. ]]Stir in <-v_garlic,oregano> for 1 minute.",
    "Simmer the chicken {chicken}.|Add it to the pan with {water:400} water. Bring to a boil, then turn down to a gentle bubble. Cover and cook for 30 to 35 minutes, or 20 to 25 if it has no bones. Wash your hands, and anything the raw chicken touched, with hot soapy water.",
    "Check the chicken.|{safe:chicken} If it isn't there yet, give it 5 more minutes and check again.",
    "Pull it apart.|Lift the chicken onto a clean plate. Throw away the skin and every bone, then pull the meat into pieces with two forks.",
    "Finish.|Add the beans[v_kale: and the kale] to the pan and cook for 5 minutes, until [v_kale:the kale is soft and ]the beans are hot. Put the chicken back. Add <salt,pepper>[baby:, after you've taken out the baby's share]. Taste it, because a pot this size often needs more salt."],
    swaps: [["To sharpen it", ["v_lemons", "A good squeeze of lemon."]], ["Instead of kale", ["spinach", "Spinach, for the last 2 minutes."], ["v_cabbage", "Cabbage, sliced thinly."]], ["To make it go further", ["lentils", "A handful of red lentils, added with the water."]]] },
  paneggs: { hands: 20, total: 45, pans: "large frying pan with a lid", spice: ["salt", "pepper", "cumin", "paprika", "flakes"], steps: [
    "Chop.|[v_onions:Peel and thinly slice the onions {v_onions}. ][v_peppers:Cut the peppers {v_peppers} into thin strips and throw away the seeds. ][v_garlic:Peel and finely chop the garlic {v_garlic}. ]Drain and rinse the chickpeas {chickpeas}.",
    "Soften the vegetables.|Warm the oil {oil} in the frying pan over medium heat. [v_onions:Cook the onions[v_peppers: and peppers] for 10 minutes, until soft. ][!v_onions:[v_peppers:Cook the peppers for 10 minutes, until soft. ]]Stir in <-v_garlic,cumin,paprika[!young:,flakes]> for 1 minute, until you can smell them.",
    "Make the sauce.|Add the tomatoes {tomatoes} and the chickpeas. If the tomatoes are whole, crush them first. Bubble for 10 minutes, until thick enough that a spoon leaves a trail.",
    "Add the eggs {eggs}.|Make a dip in the sauce for each egg and crack one into each. Turn the heat to low, cover, and cook for 10 to 12 minutes.",
    "Check they're set.|{safe:eggs} If they aren't there yet, cover and give them 2 more minutes.",
    "Serve.|Sprinkle over <salt,pepper[young:,flakes]>[young:, on the grown-ups' plates only]. Serve straight from the pan."],
    swaps: [["Instead of chickpeas", ["whitebeans", "The same weight of {canned} white beans."]], ["For someone who doesn't eat eggs", ["tofu", "Cubes of plain firm tofu, warmed in the sauce for 5 minutes."], ["v_avocados", "Half a sliced avocado each."]], ["On top", ["Plain yogurt", "A spoonful of plain yogurt."], ["spinach", "A handful of spinach, stirred in until it's dark green and hot."]]] },
  bakedfish: { hands: 15, total: 50, pans: "frying pan, ovenproof dish", spice: ["salt", "pepper", "oregano"], ahead: THAWFISH, steps: [
    "Heat the oven to {oven:200}.|Give it 15 minutes to get fully hot.",
    `Chop.|${cut("onions", "garlic", "parsley")}Drain and rinse the white beans {whitebeans}.`,
    `${soft("onions", "garlic", 8, "half the oil {oil:1/2}", "frying pan")}[oregano:Stir in the oregano {oregano}.]`,
    `Make the sauce.|Add the tomatoes {tomatoes} and the beans.${WHOLE} Bubble for 5 minutes, then tip it all into the dish.`,
    "Bake.|Pat the fish {whitefish} dry and lay it on the sauce. Spoon over the rest of the oil {oil:1/2}. Bake for 15 to 20 minutes.",
    FISHDONE,
    `Serve.|[v_parsley:Scatter over the parsley. ]${ON_TOP}`],
    swaps: [SWAP.beansForFish, ["To sharpen it", ["v_lemons", "A good squeeze of lemon."]], ["On the side", ["v_salad", "A big handful of salad leaves."], ["broccoli", "Broccoli, boiled for 5 minutes."]]] },
  fishcurry: { hands: 20, total: 45, pans: "large pan with a lid, second large pan", spice: ["salt", "pepper", "coriander", "turmeric", "flakes"], ahead: THAWFISH, steps: [
    RICE,
    `Chop.|${cut("onions", "ginger", "garlic", "greenbeans")}Cut the fish {whitefish} into big pieces.`,
    `${soft("onions", "ginger", 8, "the oil {oil}", "pan with a lid")}Stir in <-v_garlic,coriander,turmeric[!young:,flakes]> for 1 minute.`,
    "Simmer.|Shake the coconut milk {coconut}, because the thick part sits on top. Stir it in with {water:50} water.[v_greenbeans: Add the green beans and bubble for 6 minutes.]",
    "Add the fish.|Tuck the pieces into the sauce. Cover and bubble gently for 5 to 8 minutes. Don't stir, or it breaks up.",
    FISHDONE,
    `Finish.|${HOT} Serve over the rice while both are hot.`],
    swaps: [SWAP.fillet, SWAP.rice, SWAP.beansForFish] },
  salmonquinoa: { hands: 15, total: 35, pans: "medium pan, frying pan, big bowl", spice: ["salt", "pepper"], steps: [
    "Cook the quinoa {quinoa}.|Rinse it well in a fine sieve, because the coating can taste bitter. Boil it in plenty of water for 15 minutes. Add the peas {peas} for the last 3 minutes. Drain it all well and spread it on a plate to cool for 5 minutes.",
    "Get the salmon ready {salmon}.|If it's {canned}, it's already cooked: drain it and break it into big flakes. The soft bones are fine for adults to eat. If it's raw, thaw it in the fridge first, then pat it dry. Warm half the oil {oil:1/2} in the frying pan over medium heat and cook it skin side down for 5 minutes, then turn it over for 2 to 3 minutes more. {safe:fish}",
    "[v_lemons:Make the dressing.|Squeeze the lemon {v_lemons} into the big bowl and beat in the rest of the oil {oil:1/2} with <salt,pepper>.][!v_lemons:Make the dressing.|Mix the rest of the oil {oil:1/2} with <salt,pepper> in the big bowl.][baby: Keep the baby's share plain.]",
    "Put it together.|Toss the quinoa and peas in the dressing.[v_parsley: Chop the parsley {v_parsley} and stir it in.][v_salad: Add the salad leaves {v_salad}, washed and dried.] Lay the salmon on top."],
    swaps: [SWAP.quinoa, ["Instead of salmon", ["sardines", "Sardines, straight from the {can}."]], SWAP.beansForFish] },
  salmonstew: { hands: 20, total: 40, pans: "large pan with a lid", spice: ["salt", "pepper", "oregano"], steps: [
    `Chop.|${cut("leeks", "garlic")}Drain and rinse the white beans {whitebeans}.`,
    `${soft("leeks", "garlic", 10)}[oregano:Stir in the oregano {oregano}.]`,
    "Simmer.|Add the beans and {water:150} water. Bubble for 5 minutes. Mash a few spoonfuls of beans against the side of the pan, which makes the broth thick.",
    "Add the spinach {spinach}.|[gb:Wash it and add a few handfuls at a time. ]Cook until it's hot all through, about [gb:2][!gb:5] minutes.",
    "Add the salmon {salmon}.|If it's {canned}, drain it, break it into big flakes and warm it for 3 minutes. If it's raw, thaw it in the fridge first, lay it on top, cover, and cook gently for 8 to 10 minutes. {safe:fish}",
    `Finish.|[v_lemons:Squeeze in the lemon {v_lemons}. ]${MILD_END}`],
    swaps: [SWAP.spinach, ["Instead of salmon", ["sardines", "Sardines, straight from the {can}."]], SWAP.beansForFish] },
  sardinerice: { hands: 15, total: 45, pans: "large pan, second large pan", spice: ["salt", "pepper", "paprika", "flakes"], steps: [
    RICE,
    `Chop.|${cut("onions", "garlic")}Lift the sardines {sardines} out of the {can}. They're already cooked.`,
    `${soft("onions", "garlic", 8, "the oil {oil}", "second pan")}Stir in <paprika[!young:,flakes]> for 1 minute.`,
    `Make the sauce.|Add the tomatoes {tomatoes}.${WHOLE} Bubble for 10 minutes.`,
    "Add the spinach {spinach}.|[gb:Wash it and add a few handfuls at a time. ]Cook until it's hot all through, about [gb:2][!gb:5] minutes.",
    `Put it together.|Stir in the cooked rice, lay the sardines on top and warm for 2 minutes. ${HOT}`],
    swaps: [SWAP.lemon, SWAP.spinach, ["Instead of sardines", ["salmon", "{Canned} salmon, drained and flaked."]]] },
  turkeyrice: { hands: 20, total: 45, pans: "large frying pan, large pan", spice: ["salt", "pepper", "cumin", "paprika", "flakes"], ahead: THAWMEAT, steps: [
    RICE,
    `Chop.|${cut("onions", "peppers")}Drain and rinse the black beans {blackbeans}.`,
    `Brown the turkey {turkey}.|Warm half the oil {oil:1/2} in the frying pan over high heat. Add the turkey and leave it alone for 3 minutes. Break it up and cook for 5 minutes more. Lift it onto a clean plate.${RAW}`,
    `${soft("onions", "peppers", 8, "the rest of the oil {oil:1/2}", "same pan")}Stir in <cumin,paprika[!young:,flakes]> for 1 minute.`,
    "Put it together.|Add the beans, the turkey and {water:50} water. Bubble for 5 minutes. {safe:turkey}",
    `Serve.|${HOT} Serve over the rice.[v_avocados: Top with slices of the avocado {v_avocados}.]`],
    swaps: [SWAP.rice, SWAP.lemon, SWAP.beansForMeat] },
  turkeycabbage: { hands: 20, total: 40, pans: "large frying pan, large pan", spice: ["salt", "pepper", "coriander", "flakes"], ahead: THAWMEAT, steps: [
    RICE,
    `Chop.|${cut("cabbage", "carrots", "ginger", "garlic")}`,
    `Brown the turkey {turkey}.|Warm half the oil {oil:1/2} in the frying pan over high heat. Add the turkey and leave it alone for 3 minutes. Break it up and cook for 5 minutes more, until there's no pink. {safe:turkey} Lift it onto a clean plate.${RAW}`,
    `${soft("carrots", "cabbage", 6, "the rest of the oil {oil:1/2}", "same pan")}Keep them a little crisp.`,
    "Finish.|Add <-v_ginger,-v_garlic,coriander[!young:,flakes]> and stir for 1 minute. Put the turkey back. Add <salt,pepper[young:,flakes]>[young:, after you've taken out the children's share]. Serve over the rice."],
    swaps: [["At the end", ["Soy sauce", "A splash of soy sauce instead of the salt."], ["v_lemons", "A good squeeze of lemon."]], SWAP.rice, SWAP.beansForMeat] },
  turkeyballs: { hands: 30, total: 55, pans: "large pan with a lid, medium pan", spice: ["salt", "pepper", "oregano"], ahead: THAWMEAT, steps: [
    `Chop.|${cut("onions", "garlic", "greenbeans")}`,
    `Shape the meatballs.|[oregano:Mix the oregano {oregano} into the turkey. ]With wet hands, roll the turkey {turkey} into balls the size of a ping-pong ball, and squeeze each one so it holds.${RAW}`,
    "Brown them.|Warm half the oil {oil:1/2} in the large pan over medium-high heat. Cook the meatballs for 6 minutes, turning them gently. They aren't cooked through yet. Lift them onto a plate.",
    `${soft("onions", "garlic", 8, "the rest of the oil {oil:1/2}", "same pan")}`,
    `Simmer.|Add the tomatoes {tomatoes}.${WHOLE} Put the meatballs back.[v_greenbeans: Add the green beans.] Cover and bubble gently for 15 minutes.`,
    QUINOA,
    "Check the meatballs.|Cut the biggest one in half. {safe:turkey}",
    `Serve.|${MILD_END} Spoon over the quinoa.`],
    swaps: [SWAP.quinoa, ["On top", ["Parmesan cheese", "A little grated parmesan."]], SWAP.beansForMeat] },
  chickenmushroom: { hands: 25, total: 70, pans: "large deep pan with a lid", spice: ["salt", "pepper", "oregano"], ahead: THAWMEAT, steps: [
    `Chop.|${cut("mushrooms", "leeks", "garlic")}Drain and rinse the white beans {whitebeans}.`,
    `Brown the chicken {chicken}.|Pat it dry with kitchen paper. Warm half the oil {oil:1/2} in the pan over medium-high heat. Cook it skin side down for 6 to 8 minutes, until golden. It isn't cooked through yet. Lift it onto a plate.${RAW}`,
    `${soft("leeks", "mushrooms", 10, "the rest of the oil {oil:1/2}", "same pan")}Stir in <-v_garlic,oregano> for 1 minute.`,
    "Simmer.|Add {water:150} water and put the chicken back with its juices. Cover and bubble gently for 30 to 35 minutes, or 20 to 25 if it has no bones.",
    BIRDDONE,
    `Finish.|Stir in the beans and warm them for 5 minutes. ${MILD_END}`],
    swaps: [SWAP.lemon, ["To add greens", ["spinach", "A big handful of spinach, stirred in at the end."], ["v_kale", "Sliced kale, for the last 5 minutes."]], SWAP.beansForMeat] },
  chickencauli: { hands: 15, total: 65, pans: "large oven tray", spice: ["salt", "pepper", "paprika", "cumin"], ahead: THAWMEAT, steps: [
    "Heat the oven to {oven:220}.|Wait until it's fully hot, or the chicken will steam instead of browning.",
    `Get ready.|${cut("cauliflower")}Drain the chickpeas {chickpeas} and dry them well, so they crisp.`,
    "Fill the tray.|Toss the chickpeas[v_cauliflower: and cauliflower] with half the oil {oil:1/2}[cumin: and the cumin {cumin}]. Spread them out.",
    `Season the chicken {chicken}.|Pat it dry with kitchen paper. Rub it with the rest of the oil {oil:1/2} and <paprika,salt,pepper>[baby:, leaving the salt off the baby's piece]. Put it on top, skin side up.${RAW}`,
    "Roast.|Thighs with a bone take 35 to 45 minutes, and 25 to 30 without. Shake the tray once.",
    BIRDDONE,
    "Serve.|[v_lemons:Squeeze over the lemon {v_lemons}. ][v_parsley:Chop the parsley {v_parsley} and scatter it on top. ]Rest the chicken for 5 minutes before you serve it."],
    swaps: [SWAP.yogurt, ["Instead of cauliflower", ["broccoli", "Broccoli, added for the last 15 minutes."]], ["For someone who doesn't eat meat", ["tofu", "Plain firm tofu, roasted on its own tray for 25 minutes."]]] },
  beeflentil: { hands: 25, total: 70, pans: "oven tray, large pan with a lid", spice: ["salt", "pepper", "cumin", "oregano"], ahead: THAWMEAT, steps: [
    "Heat the oven to {oven:200}.|[v_sweetpotatoes:Scrub the sweet potatoes {v_sweetpotatoes}, cut them in half lengthwise and put them cut side down on the tray. Bake for 35 to 45 minutes, until a knife slides in.][!v_sweetpotatoes:Use it to warm the bowls.]",
    `Chop.|${cut("onions", "carrots", "garlic")}`,
    `Brown the beef {beef}.|Warm half the oil {oil:1/2} in the large pan over high heat. Add the beef and leave it alone for 3 minutes. Break it up and cook for 5 minutes more, until there's no pink. Lift it onto a clean plate.${RAW}`,
    `${soft("onions", "carrots", 8, "the rest of the oil {oil:1/2}", "same pan")}Stir in <-v_garlic,cumin,oregano> for 1 minute.`,
    `Simmer.|Rinse the lentils {lentils} and add them with {water:200} water. Cook for 15 minutes with the lid half on. Add the tomatoes {tomatoes} and put the beef back.${WHOLE} Bubble for 10 minutes. {safe:beef}`,
    `Serve.|${MILD_END} [v_sweetpotatoes:Turn the sweet potatoes over, press them open with a fork and spoon the sauce on top.][!v_sweetpotatoes:Serve in bowls.]`],
    swaps: [SWAP.yogurt, ["Instead of beef", ["v_mushrooms", "Chopped mushrooms, browned for 10 minutes."]], ["On the side", ["v_salad", "A big handful of salad leaves."]]] },
  eggrice: { hands: 20, total: 50, pans: "large pan, large frying pan", spice: ["salt", "pepper", "coriander"], steps: [
    RICE,
    "Cool it a little.|Spread the rice on a plate for 5 minutes, so it dries out and fries better. Don't leave it out longer than that.",
    `Chop.|${cut("cabbage", "carrots", "ginger", "garlic")}`,
    "Cook the eggs {eggs}.|Beat them in a jug. Warm a third of the oil {oil:1/3} in the frying pan over medium heat and stir the eggs until they're firm all through. {safe:eggs} Lift them onto a plate.",
    `${soft("carrots", "cabbage", 6, "the rest of the oil {oil:2/3}", "same pan")}Stir in <-v_ginger,-v_garlic,coriander> for 1 minute.`,
    `Fry it all.|Add the peas {peas} and the rice. Stir for 5 minutes, until steaming hot. Put the eggs back. ${MILD_END}`],
    swaps: [["At the end", ["Soy sauce", "A splash of soy sauce instead of the salt."], ["v_lemons", "A good squeeze of lemon."]], ["For someone who doesn't eat eggs", ["tofu", "Plain firm tofu, crumbled and browned."]], ["On top", ["seeds", "A spoonful of pumpkin seeds. Not whole for young children."]]] },
  frittata: { hands: 20, total: 45, pans: "large non-stick frying pan with a lid", spice: ["salt", "pepper", "oregano"], steps: [
    `Chop.|${cut("mushrooms", "leeks")}Drain and rinse the white beans {whitebeans}.`,
    `${soft("leeks", "mushrooms", 10, "the oil {oil}", "frying pan")}Let any water cook away.`,
    "Add the spinach {spinach}.|[gb:Wash it and add a few handfuls at a time. ][!gb:Thaw it first and squeeze out the water. ]Stir in the beans[oregano: and the oregano {oregano}]. Cook for 3 minutes.",
    "Add the eggs {eggs}.|Beat them with <salt,pepper> and pour them over.[baby: Cook the baby's share on its own, without salt.] Turn the heat to low, cover, and cook for 12 to 15 minutes.",
    "Check it's set.|{safe:eggs} If it isn't there yet, cover and give it 3 more minutes.",
    "Serve.|Rest it for 5 minutes, then cut it into wedges.[v_salad: Serve with the salad leaves {v_salad}, washed and dried.]"],
    swaps: [["Inside", ["Cheddar cheese", "A little grated cheddar."], ["v_peppers", "Sliced peppers, cooked with the other vegetables."]], SWAP.spinach, ["For someone who doesn't eat eggs", ["chickpeas", "Mash {canned} chickpeas and fry them with the vegetables until the edges brown."]]] },
  tofucurry: { hands: 20, total: 45, pans: "large pan with a lid, second large pan", spice: ["salt", "pepper", "cumin", "coriander", "turmeric", "flakes"], steps: [
    RICE,
    `Chop.|${cut("onions", "ginger", "garlic", "cauliflower")}Drain the tofu {tofu}, pat it dry and cut it into {cm:2} cubes.`,
    `${soft("onions", "ginger", 8, "the oil {oil}", "pan with a lid")}Stir in <-v_garlic,cumin,coriander,turmeric[!young:,flakes]> for 1 minute.`,
    "Simmer.|Shake the coconut milk {coconut}, because the thick part sits on top. Stir it in with {water:75} water.[v_cauliflower: Add the cauliflower.] Cover and bubble gently for 12 minutes.",
    "Add the tofu and peas.|Stir in the tofu and the peas {peas}. Cook for 5 minutes, until hot all through.",
    `Finish.|${HOT} Serve over the rice while both are hot.`],
    swaps: [["Instead of tofu", ["chickpeas", "The same weight of {canned} chickpeas."]], SWAP.rice, SWAP.lemon] },
  tofutray: { hands: 20, total: 45, pans: "large oven tray, medium pan", spice: ["salt", "pepper", "paprika", "oregano"], steps: [
    "Heat the oven to {oven:200}.|Give it 15 minutes to get fully hot.",
    `Get ready.|${cut("peppers", "garlic")}Drain the tofu {tofu}, pat it dry and cut it into {cm:2} cubes.`,
    "Roast.|Toss the tofu[v_peppers: and peppers] on the tray with half the oil {oil:1/2} and <paprika,oregano>. Spread it out and roast for 15 minutes. Add [v_garlic:the garlic and ]the broccoli {broccoli}[gb:, cut into small florets]. Roast for 15 minutes more, until the edges brown.",
    QUINOA,
    "Serve.|[v_lemons:Squeeze the lemon {v_lemons} over the tray. ]Spoon over the rest of the oil {oil:1/2} with <salt,pepper>[baby:, but not on the baby's share]. Serve on the quinoa."],
    swaps: [SWAP.quinoa, ["Instead of tofu", ["chickpeas", "{Canned} chickpeas, dried well so they crisp."]], ["To drizzle", ["Tahini", "A spoonful of tahini, thinned with warm water."], ["Plain yogurt", "A spoonful of plain yogurt."]]] },
  dal: { hands: 20, total: 50, pans: "large pan with a lid, second large pan", spice: ["salt", "pepper", "cumin", "coriander", "turmeric", "flakes"], steps: [
    `Chop.|${cut("onions", "ginger", "garlic", "cauliflower")}`,
    `${soft("onions", "ginger", 8, "the oil {oil}", "pan with a lid")}Stir in <-v_garlic,cumin,coriander,turmeric[!young:,flakes]> for 1 minute, until you can smell them.`,
    "Simmer.|Rinse the lentils {lentils} in a sieve. Add them with {water:400} water.[v_cauliflower: Add the cauliflower.] Bubble gently with the lid half on for 20 minutes. Stir the bottom so nothing sticks.",
    RICE,
    "Add the spinach {spinach}.|[gb:Wash it and add a few handfuls at a time. ]Cook until it's hot all through, about [gb:2][!gb:5] minutes.",
    `Finish.|${HOT} Serve over the rice while both are hot.`],
    swaps: [SWAP.lemon, SWAP.yogurt, SWAP.spinach] },
  beansoup: { hands: 25, total: 50, pans: "large pan with a lid", spice: ["salt", "pepper", "oregano"], steps: [
    `Chop.|${cut("onions", "carrots", "garlic", "greenbeans", "kale")}Drain and rinse the white beans {whitebeans}.`,
    `${soft("onions", "carrots", 10)}Stir in <-v_garlic,oregano> for 1 minute.`,
    `Simmer.|Add the tomatoes {tomatoes}, the white beans and {water:300} water.${WHOLE} Bubble with the lid half on for 15 minutes.`,
    "Add the greens.|[v_greenbeans:Add the green beans and cook for 5 minutes. ][v_kale:Add the kale and cook for 5 minutes more. ]Everything should be soft.",
    `Finish.|${MILD_END} Taste it, because a pot this size often needs more salt.`],
    swaps: [SWAP.lemon, ["On top", ["Parmesan cheese", "A little grated parmesan."], ["v_parsley", "Chopped parsley."]], ["To make it go further", ["quinoa", "A handful of quinoa, added with the tomatoes."]]] },
  ragu: { hands: 25, total: 55, pans: "large pan with a lid, medium pan", spice: ["salt", "pepper", "oregano", "paprika"], steps: [
    `Chop.|${cut("mushrooms", "onions", "carrots", "garlic")}`,
    "[v_mushrooms:Brown the mushrooms.][!v_mushrooms:Heat the pan.]|Warm half the oil {oil:1/2} in the large pan over high heat. [v_mushrooms:Cook the mushrooms for 8 minutes, until their water has gone and they turn brown.][!v_mushrooms:Turn it down to medium once it's hot.]",
    "Soften the rest.|Add the rest of the oil {oil:1/2}. [v_onions:Cook the onions[v_carrots: and carrots] for 8 minutes. ][!v_onions:[v_carrots:Cook the carrots for 8 minutes. ]]Stir in <-v_garlic,oregano,paprika> for 1 minute.",
    `Simmer.|Rinse the lentils {lentils} and add them with {water:250} water. Cook for 15 minutes with the lid half on. Add the tomatoes {tomatoes}.${WHOLE} Bubble for 10 minutes.`,
    QUINOA,
    `Serve.|${MILD_END} Spoon over the quinoa.`],
    swaps: [SWAP.quinoa, ["On top", ["Parmesan cheese", "A little grated parmesan."], ["v_parsley", "Chopped parsley."]], ["On the side", ["v_salad", "A big handful of salad leaves."]]] },
  chickpeatray: { hands: 20, total: 55, pans: "large oven tray, big bowl", spice: ["salt", "pepper", "cumin", "paprika"], steps: [
    "Heat the oven to {oven:220}.|Give it 15 minutes to get fully hot.",
    `Get ready.|${cut("cauliflower")}[v_sweetpotatoes:Scrub the sweet potato {v_sweetpotatoes} and cut it into {cm:2} chunks. ]Drain the chickpeas {chickpeas} and dry them well, so they crisp.`,
    "Roast.|Toss everything on the tray with half the oil {oil:1/2} and <cumin,paprika>. Spread it out. Roast for 30 to 35 minutes, turning once, until the edges brown.",
    "Make the dressing.|Mix the rest of the oil {oil:1/2} with[v_lemons: the juice of the lemon {v_lemons} and] <salt,pepper> in the big bowl.[baby: Keep the baby's share plain.]",
    "Serve.|[v_salad:Toss the salad leaves {v_salad}, washed and dried, in the dressing. ][!v_salad:Spoon the dressing over the tray. ]Pile the roasted vegetables on top.[seeds: Scatter over the pumpkin seeds {seeds}.]"],
    swaps: [["To drizzle", ["Tahini", "A spoonful of tahini, thinned with warm water."], ["Plain yogurt", "A spoonful of plain yogurt."]], ["Instead of cauliflower", ["broccoli", "Broccoli, added for the last 15 minutes."]], ["To make it go further", ["quinoa", "A bowl of cooked quinoa."]]] },
  greenstew: { hands: 20, total: 45, pans: "large pan with a lid, second large pan", spice: ["salt", "pepper", "cumin", "paprika"], steps: [
    RICE,
    `Chop.|${cut("onions", "garlic", "greenbeans", "parsley")}Drain and rinse the chickpeas {chickpeas}.`,
    `${soft("onions", "garlic", 8, "the oil {oil}", "pan with a lid")}Stir in <cumin,paprika> for 1 minute.`,
    `Simmer.|Add the tomatoes {tomatoes} and the chickpeas.${WHOLE}[v_greenbeans: Add the green beans.] Cover and bubble gently for 20 minutes, until everything is soft.`,
    `Finish.|[v_parsley:Stir in the parsley. ]${MILD_END} Serve over the rice.`],
    swaps: [SWAP.lemon, SWAP.rice, SWAP.yogurt] },
  blackbeansoup: { hands: 20, total: 45, pans: "large pan with a lid", spice: ["salt", "pepper", "cumin", "paprika", "flakes"], steps: [
    `Chop.|${cut("onions", "peppers", "garlic")}Drain and rinse the black beans {blackbeans}.`,
    `${soft("onions", "peppers", 10)}Stir in <-v_garlic,cumin,paprika[!young:,flakes]> for 1 minute.`,
    `Simmer.|Add the tomatoes {tomatoes}, the beans and {water:250} water.${WHOLE} Bubble with the lid half on for 20 minutes.`,
    "Thicken it.|Mash about half the beans in the pan with a potato masher or a fork. That makes it thick and smooth.",
    `Serve.|${HOT}[v_avocados: Top with slices of the avocado {v_avocados}.]`],
    swaps: [SWAP.lemon, ["On top", ["Plain yogurt", "A spoonful of plain yogurt."], ["seeds", "A spoonful of pumpkin seeds. Not whole for young children."]], ["To make it go further", ["rice", "A bowl of brown rice, boiled for 25 to 30 minutes."]]] } };

const UK70 = "70°C and stay there for 2 minutes";
const SAFELY = { // each one read on the official page it links to
  temps: { CA: ["Health Canada", "https://www.canada.ca/en/health-canada/services/general-food-safety-tips/safe-internal-cooking-temperatures.html", { chicken: "74°C (165°F)", beef: "71°C (160°F)", fish: "70°C (158°F)", eggs: "74°C (165°F)" }],
    US: ["FoodSafety.gov", "https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures", { chicken: "165°F (74°C)", beef: "160°F (71°C)", fish: "145°F (63°C)", eggs: "160°F (71°C)" }],
    GB: ["GOV.UK", "https://www.gov.uk/government/publications/cooking-your-food/cooking-your-food", { chicken: UK70, beef: UK70, fish: UK70, eggs: UK70 }] },
  look: { turkey: "The middle should reach {t}, steaming hot with no pink left.", chicken: "Push a thermometer into the thickest part, away from the bone. It should reach {t}. Cut in and look too: steaming hot, no pink, and clear juices.", beef: "The middle should reach {t}, steaming hot with no pink left.", fish: "It's done when the flesh is no longer see-through and comes apart easily with a fork. The thickest part should reach {t}.", eggs: "The middle should reach {t}, with the white and yolk firm and nothing runny." },
  rice: ["Food Standards Scotland", "https://www.foodstandards.gov.scot/consumers/food-safety/at-home/rice"], beans: ["Health Canada", "https://www.canada.ca/en/health-canada/services/food-nutrition/food-safety/chemical-contaminants/natural-toxins/lectins-legumes.html"],
  baby: ["NHS", "https://www.nhs.uk/conditions/baby/weaning-and-feeding/foods-to-avoid-giving-babies-and-young-children/"], choke: ["CDC", "https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/choking-hazards.html"], left: ["GOV.UK", "https://www.gov.uk/government/publications/cooking-your-food/cooking-your-food"],
  pregnant: { CA: ["Health Canada", "https://www.canada.ca/en/health-canada/services/publications/food-nutrition/safe-food-handling-pregnant-people.html"], GB: ["NHS", "https://www.nhs.uk/pregnancy/keeping-well/foods-to-avoid/"] } };
SAFELY.pregnant.US = SAFELY.pregnant.CA;
const KEEPS_OUT = { coeliac: "gluten (coeliac disease)", wheat_free: "wheat", dairy_free: "dairy", nut_free: "nuts and peanuts", egg_free: "eggs", soy_free: "soy", fish_free: "fish", shellfish_free: "shellfish", sesame_free: "sesame", mustard_free: "mustard", sulphite_free: "sulphites", corn_free: "corn", vegetarian: "meat and fish", vegan: "anything from animals", no_pork: "pork" };

// Kitchen measures. 0.48 becomes ½.
function part(x, steps = [0, .25, 1 / 3, .5, 2 / 3, .75, 1]) {
  const whole = Math.floor(x), near = steps.reduce((a, b) => Math.abs(b - (x - whole)) < Math.abs(a - (x - whole)) ? b : a), n = whole + Math.floor(near), f = { .125: "⅛", .25: "¼", .5: "½", .75: "¾" }[near] || (near === 1 / 3 ? "⅓" : near === 2 / 3 ? "⅔" : "");
  return n || f ? `${n || ""}${f}` : "¼";
}
const HALVES = [0, .5, 1], QUARTERS = [0, .25, .5, .75, 1], more = (x, t = part(x)) => t === "1" || !/\d/.test(t) ? "" : "s";
const spoons = tsp => tsp >= 3 ? `${part(tsp / 3, HALVES)} tbsp` : `${tsp < .2 ? "⅛" : part(tsp, QUARTERS)} tsp`;
const grams = (g, u = "g") => g >= 1000 ? `${+(g / 1000).toFixed(2)} ${u === "g" ? "kg" : "litres"}` : `${g < 20 ? Math.round(g) : Math.round(g / 5) * 5} ${u}`;
const cupsOf = (x) => x < .22 ? `${part(x * 16, HALVES)} tbsp` : `${part(x)} cup${more(x)}`;
// [for the ingredient list, for the steps]
function measure(key, g, country) {
  const k = KITCHEN[key], gb = country === "GB", us = country === "US", w = grams(g, k.ml ? "ml" : "g"), pair = (own, short = own) => gb ? [`${w} (${own})`, short] : us ? [`${own} (${w})`, short] : [`${w} (${own})`, short];
  if (k.egg) { const n = Math.ceil(g); return [String(n), String(n)]; }
  if (k.spoon) return pair(spoons(g / k.spoon * 3));
  if (k.can) { const size = key === "coconut" ? 400 : us ? (key === "tomatoes" ? 411 : 425) : 400, say = key === "coconut" ? (us ? "13.5 oz" : "400 ml") : gb ? "400 g" : us ? (key === "tomatoes" ? "14.5 oz" : "15 oz") : "398 ml", n = part(Math.max(.5, g / size), HALVES), c = gb ? "tin" : "can";
    return [`${/\d/.test(n) ? `${n} × ${say} ${c}${more(0, n)}` : `${n} of a ${say} ${c}`} (${w}${NEEDS[key].bean ? " with the liquid" : ""})`, `${n} ${c}${more(0, n)}`]; }
  if (k.tin) return pair(`about ${part(g / k.tin, HALVES)} small ${gb ? "tin" : "can"}${more(0, part(g / k.tin, HALVES))}`, w);
  if (k.root) return pair(us ? `${part(g / 8, QUARTERS)} inch piece` : `${Math.round(g / 3)} cm piece`);
  if (k.each && (!k.cup || gb)) { const n = k.whole ? String(Math.round(g / k.each[0])) : part(Math.max(.5, g / k.each[0]), HALVES); return pair(`${n} ${k.each[more(0, n) ? 2 : 1]}`); }
  if (k.hand && (!k.cup || gb)) { const n = Math.max(1, Math.round(g / k.hand)); return pair(`${n} ${k.big ? "big " : ""}handful${n > 1 ? "s" : ""}`); }
  if (gb) return [w, w];
  if (k.oz) { const oz = g / 28.35, own = oz >= 16 ? `${part(oz / 16, QUARTERS)} lb` : `${Math.round(oz)} oz`; return pair(own, us ? own : w); }
  return pair(cupsOf(g / k.cup), us ? cupsOf(g / k.cup) : w);
}

// Everything one dinner needs for this home. h: who's eating. Returns { stop } if the dinner is built on something they keep out.
function recipeFor(m, h, people, gate) {
  const r = RECIPES[m.id], c = h.country, gb = c === "GB", word = t => (gb ? t.replace(/\bchili\b/gi, x => x[0] + "hilli").replace(/yogurt/g, "yoghurt").replace("to a boil", "to the boil") : c === "US" ? t.replace(/flavour/g, "flavor").replace(/kitchen paper/g, "paper towel").replace(/grey/g, "gray") : t.replace(/kitchen paper/g, "paper towel"))
    .replace(/\{can\}/g, gb ? "tin" : "can").replace(/\{canned\}/g, gb ? "tinned" : "canned").replace(/\{Canned\}/g, gb ? "Tinned" : "Canned");
  const avoids = name => keepsOut(gate, h, name);
  const named = k => CUPBOARD[k] ? word(CUPBOARD[k][0]) : needFor(k, c).label, test = k => `${named(k)} ${(CUPBOARD[k] ? CUPBOARD[k][2] : AKA[k]) || ""}`.trim(), say = k => KITCHEN[k]?.say ? word(KITCHEN[k].say) : named(k).toLowerCase();
  const all = { ...m.use, oil: 15, ...Object.fromEntries(m.fresh.map(f => [FRESH[f][0], FRESH[f][4]])) }, gone = Object.keys(all).filter(k => avoids(test(k))), core = gone.filter(k => m.use[k] && k !== "seeds" || k === "oil");
  if (core.length) return { stop: core.map(say) };
  const spice = r.spice.filter(k => !avoids(test(k))), lost = [...gone, ...r.spice.filter(k => !spice.includes(k))].map(say), has = new Set([...Object.keys(all).filter(k => !gone.includes(k)), ...spice]);
  const ages = h.people.map(p => p.age), who = { baby: ages.some(a => a < 1), young: ages.some(a => a < 5), pregnant: h.people.some(p => (p.life_stage || []).includes("pregnant")) };
  const temps = SAFELY.temps[c], safe = k => SAFELY.look[k].replace("{t}", temps[2][k === "turkey" ? "chicken" : k]), dose = (k, f = 1) => CUPBOARD[k] ? spoons(CUPBOARD[k][1] * people * f) : measure(k, all[k] * people * f, c)[1];
  const write = (text, w) => {
    const yes = k => k === "gb" ? gb : k in w ? w[k] : has.has(k);
    for (let was; was !== text;) { was = text; text = text.replace(/\[(!?)(\w+):([^[\]]*)\]/g, (_, no, k, t) => yes(k) !== !!no ? t : ""); }
    return word(text).replace(/<([\w,-]+)>/g, (_, ks) => { const no = k => k[0] === "-", on = ks.split(",").filter(k => has.has(k.replace("-", ""))).map(k => no(k) ? `the ${say(k.slice(1))}` : `${dose(k)} ${say(k).replace("fine ", "")}`); return on.length > 1 ? `${on.slice(0, -1).join(", ")} and ${on.at(-1)}` : on[0] || "a little more oil"; })
      .replace(/\{safe:(\w+)\}/g, (_, k) => safe(k)).replace(/\{oven:(\d+)\}/g, (_, t) => gb ? `${t}°C (fan ${t - 20}°C, gas ${t > 210 ? 7 : 6})` : c === "US" ? `${t > 210 ? 425 : 400}°F (${t}°C)` : `${t}°C (${t > 210 ? 425 : 400}°F)`)
      .replace(/\{deep\}/g, c === "US" ? "2 inches" : "5 cm").replace(/\{cm:2\}/g, c === "US" ? "¾ inch" : gb ? "2 cm" : "2 cm (¾ inch)").replace(/\{water:(\d+)\}/g, (_, n) => gb ? grams(n * people, "ml") : c === "US" ? cupsOf(n * people / 240) : `${grams(n * people, "ml")} (${cupsOf(n * people / 250)})`)
      .replace(/ ?\{(\w+)(?::(\d)\/(\d))?\}/g, (_, k, a, b) => has.has(k) ? ` (${dose(k, a ? a / b : 1)})` : "").replace(/,? and ([.,])/g, "$1").replace(/ +/g, " ").trim();
  };
  const stepsFor = w => r.steps.map(s => write(s, w)).filter(Boolean).map(s => s.split("|")), notes = [], beans = Object.keys(m.use).filter(k => NEEDS[k].bean), kinds = ["chicken", "turkey", "beef", "eggs", "salmon", "whitefish"].filter(k => m.use[k]);
  if (kinds.length) notes.push(["Use a food thermometer if you have one.", "The temperature in the steps is the official one:", temps]);
  if (m.use.rice) notes.push(["Leftover rice.", "Don't leave it sitting warm. Get it into the fridge within an hour, eat it within a day, and reheat it only once, until steaming hot.", SAFELY.rice]);
  if (beans.length) notes.push([`Use ${gb ? "tinned" : "canned"} beans.`, "These steps are for cooked beans. Dried ones can make you very ill unless they're soaked and boiled hard first, and never start them in a slow cooker.", SAFELY.beans]);
  const left = [m.use.rice ? "Other leftovers." : "Leftovers.", "Get them into the fridge within two hours. Eat them within two days, and reheat once, until steaming hot all the way through." + (Object.keys(m.use).some(k => KITCHEN[k].can) ? word(" What's left in a {can} goes in a covered tub in the fridge, ready for another dinner.") : ""), SAFELY.left];
  const personal = [];
  if (who.baby) personal.push(["For your baby.", "Take their share out before any salt goes in, and don't use stock cubes. " + (m.use.eggs ? "Cook their egg until the white and yolk are solid." : "From around 6 months, mash it or cut it to suit them."), SAFELY.baby]);
  if (who.young) personal.push(["For small children.", ["Choking is the main risk, so mash or cut up their share.", (beans.length || m.use.peas) && "Squash whole beans and peas.", (m.use.salmon || m.use.sardines || m.use.whitefish || m.use.chicken) && "Take out every bone.", has.has("seeds") && "Leave the whole seeds off.", has.has("v_tomatoes") && "Cut up the cherry tomatoes."].filter(Boolean).join(" "), SAFELY.choke]);
  if (who.pregnant) personal.push(["While you're pregnant.", [kinds.length && "Follow the cooking check above every time, with nothing pink or runny.", "Wash the vegetables and salad well.", (m.use.salmon || m.use.sardines) && gb && "The NHS says no more than two portions of oily fish a week, and this is one.", "Eat leftovers only if they've been chilled quickly and reheated until steaming."].filter(Boolean).join(" "), SAFELY.pregnant[c]]);
  const swaps = r.swaps.map(([why, ...from]) => { const pick = from.find(([x]) => !avoids(KITCHEN[x] ? test(x) : x)); return pick && [why, word(pick[1])]; }).filter(Boolean);
  const list = Object.keys(all).filter(k => has.has(k)).map(k => ({ key: k, name: named(k), amount: measure(k, all[k] * people, c)[0], tip: word(KITCHEN[k].tip || "") }));
  return { id: m.id, name: word(m.name), hands: r.hands, total: r.total, pans: word(r.pans), ahead: r.ahead || "", lost, swaps, notes, left, personal, list,
    cupboard: spice.map(k => ({ key: k, name: named(k), amount: dose(k), tip: "" })), steps: stepsFor(who), plain: stepsFor({ baby: false, young: false }) };
}
// The question to paste into an AI app. It never mentions allergies, pregnancy or anything else about the person.
function askText(r, people) {
  return ["Please help me cook this. I'm new to cooking, so take me through it one step at a time and wait for me before the next one. Don't add any ingredient without asking me first. Keep the cooking temperatures as written.", "", `${r.name}, for ${people}`, `About ${r.total} minutes. Pans: ${r.pans}.`, "", "Ingredients", ...[...r.list, ...r.cupboard].map(i => `- ${i.name}: ${i.amount}`), "", "Steps", ...r.plain.map(([a, b], i) => `${i + 1}. ${a} ${b || ""}`.trim())].join("\n");
}

// Pictures for the cards: the first food, then the ones in the dinner's name, then the rest.
const ART = { salmon: "fish", whitefish: "fish", sardines: "sardines", chicken: "chicken", turkey: "mince", beef: "mince", eggs: "egg", tofu: "tofu", lentils: "lentils", blackbeans: "beans", whitebeans: "beans", chickpeas: "chickpeas", tomatoes: "tomato", coconut: "coconut", rice: "rice", quinoa: "quinoa", spinach: "leaf", broccoli: "broccoli", peas: "peas",
  oil: "oil", berries: "blueberry", v_onions: "onion", v_carrots: "carrot", v_garlic: "garlic", v_peppers: "pepper", v_lemons: "lemon", v_sweetpotatoes: "sweetpotato", v_avocados: "avocado", v_cabbage: "cabbage", v_kale: "kale", v_salad: "leaf", v_tomatoes: "tomato", v_mushrooms: "mushroom", v_cauliflower: "cauliflower", v_greenbeans: "greenbeans", v_leeks: "leek" };
const SVG = "http://www.w3.org/2000/svg";
function artFor(m, avoids = () => false) {
  const keys = [...Object.keys(m.use), ...m.fresh.map(f => FRESH[f][0])].filter(k => ART[k] && !avoids(k)), word = k => (KITCHEN[k]?.say || needFor(k, "CA").label).toLowerCase().replace(/^(red|brown|green) /, "").replace(/(es|s)$/, ""), at = k => { const i = m.name.toLowerCase().indexOf(word(k)); return i < 0 ? 999 : i; };
  return [...new Set([keys[0], ...keys.slice(1).sort((a, b) => at(a) - at(b))].map(k => ART[k]))].slice(0, 3);
}
function picture(a) { const s = document.createElementNS(SVG, "svg"), u = document.createElementNS(SVG, "use"); s.setAttribute("aria-hidden", "true"); u.setAttribute("href", "#a-" + a); s.append(u); return s; }
function tileFor(m, tag, avoids) {
  const tile = el(tag, null, "tile"); tile.append(...artFor(m, avoids).map(picture)); return tile;
}
const nameIn = (m, c) => c === "GB" ? m.name.replace("chili", "chilli") : m.name;
// One dinner as a card. The picture and the name open the recipe. With choose, it also has the button that puts it in the week.
function card(m, h, n, open, choose) {
  const li = el("li", null, `card ${m.kind}${n % 2 ? " turn" : ""}`), name = nameIn(m, h.country), tile = tileFor(m, "button", k => avoidsFood(G, h, k)), head = el("h3"), link = el("button", name), note = el("p", `${RECIPES[m.id].total} minutes. ${m.good}.`);
  tile.type = link.type = "button"; tile.tabIndex = -1; tile.setAttribute("aria-hidden", "true"); tile.onclick = link.onclick = () => open(m.id); head.append(link); li.append(tile, head, note);
  if (!choose) return li;
  const add = el("label", null, "add"), box = el("input"); box.type = "checkbox"; box.id = "dish-" + m.id; box.value = m.id; box.setAttribute("aria-label", `${name}, in my week`); note.id = "good-" + m.id; box.setAttribute("aria-describedby", note.id);
  box.addEventListener("change", () => choose(m.id, box.checked)); add.append(box, el("span", "Add to my week", "no"), el("span", "In my week ✓", "yes")); li.append(add); return li;
}
// Everything a search looks through for one dinner.
const wordsOf = m => [m.name, m.good, KINDS[m.kind], ...Object.keys(m.use).map(k => needFor(k, "CA").label), ...m.fresh, ...Object.keys(m.use).filter(k => ["salmon", "whitefish", "sardines"].includes(k)).map(() => "fish seafood"), ...Object.keys(m.use).filter(k => NEEDS[k].bean).map(() => "beans pulses"), m.out.includes("vegan") ? "" : "vegan", m.out.includes("vegetarian") ? "" : "vegetarian meatless"].join(" ").toLowerCase();
const matches = (m, q) => q.toLowerCase().split(/[^\p{L}]+/u).filter(w => w.length > 1).every(w => wordsOf(m).includes(w.replace(/(oes|ies)$/, x => x === "oes" ? "o" : "").replace(/s$/, "")));
function drawRecipe(m, h, people) {
  const box = el("div", null, `dish ${m.kind}`), art = el("div", null, "art"), head = el("h2", nameIn(m, h.country)); head.id = "dishhead"; head.tabIndex = -1; art.append(tileFor(m, "div", k => avoidsFood(G, h, k))); const r = recipeFor(m, h, people, G);
  box.append(art, head, ...r.stop ? [el("p", `This dinner is built on ${r.stop.join(" and ")}, which the checker keeps out for your home. So there's no recipe here, and you can skip it.`, "ahead")] : recipeBody(r, h, people)); return box;
}
function recipeBody(r, h, people) {
  const cols = el("div", null, "cols"), left = el("div"), right = el("div"), steps = el("ol", null, "steps"), safely = el("div", null, "safely"), extra = el("details", null, "extras"), acts = el("div", null, "dishacts");
  const list = items => { const ul = el("ul", null, "needs"); ul.append(...items.map(i => { const x = el("li"); x.append(el("b", i.amount), " ", el("span", i.name + (i.tip ? ` (${i.tip})` : ""))); return x; })); return ul; };
  const line = ([a, b, src]) => { const p = el("p"); p.append(el("b", a), ` ${b} `); if (src) p.append(out(src[0], src[1])); return p; };
  left.append(el("h3", "Ingredients"), list(r.list), el("h3", "From your cupboard"), list(r.cupboard));
  steps.append(...r.steps.map(([a, b]) => { const x = el("li"); x.append(el("b", a)); if (b) x.append(" " + b); return x; }));
  const first = [r.ahead, people > 4 && "For more than four, use two pans or trays. A crowded pan steams food instead of browning it."].filter(Boolean).join(" ");
  right.append(el("h3", "Steps")); if (first) right.append(el("p", first, "ahead")); right.append(steps); cols.append(left, right);
  const home = [...(h.switches || []).map(s => KEEPS_OUT[s]).filter(Boolean), ...h.people.flatMap(p => p.allergies || [])];
  safely.append(el("h3", "Keep it safe"));
  if (home.length) safely.append(line(["What you keep out.", `${r.lost.length ? `Left out of this recipe: ${r.lost.join(", ")}. ` : ""}The foods here were checked by name for ${home.join(", ")}. Still read every pack, spices too, and use clean pans and boards.${(h.switches || []).includes("coeliac") ? " Look for a gluten-free label on grains, lentils, seeds and spices." : ""}`]));
  safely.append(...[...r.personal, ...r.notes].map(line));
  extra.append(el("summary", "Swaps and leftovers"), ...r.swaps.map(([why, t]) => line([why + ".", t])), line(r.left));
  const print = el("button", "Print", "swap"), copy = el("button", "Copy as a question for your AI app", "swap"), said = el("p"); print.type = copy.type = "button"; said.setAttribute("role", "status");
  print.onclick = () => { document.body.classList.add("printone"); addEventListener("afterprint", () => { document.body.classList.remove("printone"); }, { once: true }); window.print(); };
  copy.onclick = async () => { try { await navigator.clipboard.writeText(askText(r, people)); said.textContent = "Copied. Paste it into your AI app. It doesn't know about any allergies, so tell it or check what it suggests."; } catch (e) { said.textContent = "Couldn't copy. Your browser blocked it."; } };
  acts.append(print, copy, said);
  return [el("p", `For ${people}. About ${r.hands} minutes of work, ${people > 4 ? "and longer for this many" : `${r.total} in all`}. You need: ${r.pans}.`, "facts"), cols, ...(safely.childElementCount > 1 ? [safely] : []), extra, acts];
}
