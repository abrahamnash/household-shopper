// What you'll cook: each dinner opens to a recipe, using the same amounts as the cart. It never decides what is safe to buy; gate.js does that,
// and every food named here, extras and swaps included, is put through the gate first.
// g to a US cup, to one piece, to a handful or to a can. aka: other words someone might type for the same food.
const KITCHEN = {
  salmon: { oz: 1, say: "salmon", tip: "{canned} or as fillets" }, chicken: { oz: 1, say: "chicken" }, beef: { oz: 1 }, tofu: { oz: 1, say: "tofu", aka: "soy bean legume" },
  rice: { cup: 185, say: "rice", tip: "dry" }, quinoa: { cup: 170, tip: "dry" }, lentils: { cup: 190, say: "lentils", tip: "dry", aka: "legume pulse" }, peas: { cup: 135, say: "peas", aka: "legume" }, spinach: { cup: 156, hand: 30, say: "spinach" }, broccoli: { cup: 90, each: [350, "head", "heads"], say: "broccoli" },
  blackbeans: { can: 1, aka: "turtle beans legume pulse" }, whitebeans: { can: 1, aka: "cannellini kidney beans legume pulse" }, chickpeas: { can: 1, aka: "garbanzo legume pulse" }, tomatoes: { can: 1, say: "tomatoes", aka: "nightshade" }, coconut: { can: 1, ml: 1 },
  sardines: { tin: 120, tip: "ready to eat from the {can}" }, eggs: { egg: 1 }, seeds: { spoon: 8, tip: "nice, but not needed", aka: "squash" }, oil: { spoon: 15, ml: 1, say: "olive oil" },
  v_onions: { each: [150, "medium", "medium"] }, v_carrots: { each: [80, "medium", "medium"] }, v_garlic: { each: [3, "clove", "cloves"], whole: 1, say: "garlic" }, v_peppers: { each: [170, "large", "large"], say: "peppers", aka: "bell capsicum nightshade" }, v_lemons: { each: [110, "lemon", "lemons"], say: "lemon" },
  v_sweetpotatoes: { each: [300, "large", "large"], say: "sweet potato" }, v_avocados: { each: [170, "avocado", "avocados"], say: "avocado" }, v_ginger: { root: 1, say: "ginger" }, v_cabbage: { hand: 90, big: 1, say: "cabbage" }, v_kale: { hand: 30, say: "kale", aka: "cabbage family" }, v_salad: { hand: 20, say: "salad leaves", aka: "lettuce" }, v_tomatoes: { each: [15, "cherry tomato", "cherry tomatoes"], whole: 1, aka: "nightshade" } };
// From the person's own cupboard. tsp for one person. No stock cubes: many hold celery, wheat or milk.
const CUPBOARD = { salt: ["Fine salt", .25], pepper: ["Black pepper", .125], cumin: ["Ground cumin", .5], coriander: ["Ground coriander", .5], turmeric: ["Ground turmeric", .25], paprika: ["Paprika", .5, "bell capsicum chili chilli nightshade"], oregano: ["Dried oregano", .5], flakes: ["Chili flakes", .125, "chilli capsicum nightshade pepper"] };
const RICE = "Start the rice.|Rinse the rice {rice} in a sieve. Boil it in a large pan of water, with at least {deep} of water above it, for 25 to 30 minutes, or the time on the pack. You'll pour the water away, so you can't add too much. It's ready when a few grains taste soft with a little chew. Drain it well.";
// Steps: {key} is the amount, {key:1/2} a share of it, <a,-b> a list of whatever is in (- leaves the amount off), [key:words] only if that food is in, [!key:words] only if it isn't.
const RECIPES = {
  salmon: { hands: 15, total: 40, pans: "large pan, frying pan, big bowl", spice: ["salt", "pepper"], steps: [RICE,
    "[v_cabbage:Dress the cabbage.|Cut out the hard core, slice the cabbage {v_cabbage} as thinly as you can, and put it in a big bowl. Add [v_lemons:the juice of the lemon {v_lemons}, ]half the olive oil {oil:1/2} and the salt {salt}[baby:, but keep the baby's share plain]. Squeeze it with clean hands for a minute, until it softens and looks shiny.]",
    "Cook the peas.|Three minutes before the rice is done, tip the peas {peas} into the same pan. When they're bright green and hot, drain the lot together.",
    "Get the salmon ready {salmon}.|If it's {canned}, it's already cooked: drain it and break it into big flakes. The soft bones are fine for adults to eat. If it's raw, thaw it in the fridge first, then pat it dry. Warm the rest of the oil in a frying pan over medium heat and cook it skin side down for 4 to 5 minutes, until the sides turn pale most of the way up. Turn it over for 2 to 3 minutes more. {safe:fish}",
    "Build the bowls.|Share out the rice and peas, then [v_cabbage:the cabbage and ]the salmon. Spoon over the rest of the oil {oil:1/2} if you haven't used it[!v_cabbage:, with the salt {salt}]. Finish with [seeds:the pumpkin seeds {seeds} and ]black pepper {pepper}."],
    swaps: [["Instead of salmon", ["sardines", "Sardines, straight from the {can}."]], ["For someone who doesn't eat fish", ["chickpeas", "The same weight of {canned} chickpeas, warmed with the peas."], ["whitebeans", "The same weight of {canned} white beans."]], ["To serve", ["Plain yogurt", "A spoonful of plain yogurt."], ["v_avocados", "Half a mashed avocado each."]]] },
  chicken: { hands: 15, total: 60, pans: "large oven tray, second tray or dish", spice: ["salt", "pepper", "paprika", "oregano"], ahead: "If the chicken is frozen, thaw it in the fridge the day before, on a plate that catches the drips.", steps: [
    "Heat the oven to {oven:220}.|Wait until it's fully hot, or the chicken will steam instead of browning.",
    "[v_sweetpotatoes:Cut up the sweet potato.|Scrub it {v_sweetpotatoes} and cut it into {cm:2} chunks. No need to peel. Toss on the large tray with half the oil {oil:1/2}. Spread the pieces out so they don't touch.]",
    "Season the chicken {chicken}.|Pat it dry with kitchen paper, because wet skin won't crisp. Rub with [!v_sweetpotatoes:half the oil {oil:1/2} and ]<paprika,oregano,salt,pepper>[baby:, leaving the salt off the baby's piece]. Put it skin side up on the tray[v_garlic: and tuck in the garlic {v_garlic}, still in its skin]. Wash your hands, the board and the knife with hot soapy water.",
    "Roast.|Slide the tray into the oven. Thighs with a bone take 35 to 45 minutes, and 25 to 30 without. About 15 minutes before the end, spread the broccoli {broccoli}[gb:, cut into small florets,] on the second tray and slide it in too. Everything is ready when the edges brown.",
    "Check the chicken.|{safe:chicken} If it isn't there yet, give it 5 more minutes and check again.",
    "Serve.|Rest the chicken for 5 minutes. [v_garlic:Squeeze the soft garlic out of its skin and mash it into the rest of the oil {oil:1/2}. Spoon it over everything.][!v_garlic:Spoon the rest of the oil {oil:1/2} over everything.][v_salad: Serve with the salad leaves {v_salad}, washed and dried.]"],
    swaps: [["Instead of sweet potato", ["v_carrots", "Carrots in thick sticks. They take the same time."]], ["For someone who doesn't eat meat", ["chickpeas", "{Canned} chickpeas, dried well and roasted on their own tray for 25 minutes, until crisp."], ["whitebeans", "{Canned} white beans, warmed in a small pan with a little oil."]]] },
  lentil: { hands: 15, total: 45, pans: "large pan with a lid", spice: ["salt", "pepper", "cumin", "turmeric"], steps: [
    "Chop.|[v_onions:Peel and chop the onions {v_onions}. ][v_carrots:Scrub the carrots {v_carrots} and cut them into thin coins, so they soften in time. ][v_garlic:Peel and finely chop the garlic {v_garlic}.]",
    "Soften the vegetables.|Warm the oil {oil} in the large pan over medium heat. Add <-v_onions,-v_carrots> and stir now and then for 8 to 10 minutes, until soft but not brown. Stir in <-v_garlic,cumin,turmeric> for 1 minute, until you can smell them.",
    "Simmer the lentils.|Rinse the lentils {lentils} in a sieve until the water runs clearer. Add them with {water:400} water. Bring to a boil, then turn down to a gentle bubble with the lid half on. Cook for 15 minutes, stirring the bottom so nothing sticks, until they collapse when you press one.",
    "Add the tomatoes {tomatoes}.|They go in now because their acid can keep lentils hard. If they're whole, crush them first. Bubble for 10 minutes.",
    "Finish.|Stir in the spinach {spinach}[gb:, washed, a few handfuls at a time,] and cook until it's hot and dark green, about [gb:2][!gb:5] minutes. Add <salt,pepper>[baby:, after you've taken out the baby's share]. If it's too thick, add a splash of hot water. If it's thin, bubble it a little longer."],
    swaps: [["On top", ["Plain yogurt", "A spoonful of plain yogurt."], ["coconut", "A spoonful of coconut milk."]], ["Instead of spinach", ["v_kale", "Kale, sliced thinly and cooked for 5 minutes longer."]]] },
  chili: { hands: 20, total: 50, pans: "large pan with a lid", spice: ["salt", "pepper", "cumin", "paprika", "oregano", "flakes"], ahead: "If the beef is frozen, thaw it in the fridge the day before, on a plate that catches the drips.", steps: [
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
  eggs: { hands: 25, total: 35, pans: "non-stick frying pan, second pan with a lid", spice: ["salt", "pepper", "oregano"], steps: [
    "Chop.|[v_onions:Peel and thinly slice the onions {v_onions}. ][v_peppers:Cut the peppers {v_peppers} into thin strips and throw away the seeds. ][v_kale:Wash the kale {v_kale}, pull the leaves off the tough stems and slice them. ][gb:Cut the broccoli {broccoli} into small florets. ][!gb:Measure out the frozen broccoli {broccoli}. No need to thaw it. ]Drain and rinse the white beans {whitebeans}.",
    "Cook the filling.|Warm a third of the oil {oil:1/3} in the frying pan over medium heat. Add <-v_onions,-v_peppers,-broccoli,oregano>. Stir now and then for 10 minutes, until soft and any water has gone. Wet vegetables make a soggy omelette. Tip onto a plate and wipe the pan.",
    "Warm the beans[v_kale: and greens].|In the second pan, warm another third of the oil {oil:1/3}. Add the beans[v_kale:, the kale] and {water:30} water. Cover for 5 minutes, until [v_kale:the kale is soft and ]the beans are hot.",
    "Beat the eggs {eggs}.|Crack them into a jug and beat with <salt,pepper> until one even yellow.[baby: Beat the baby's share without salt.]",
    "Make one omelette at a time.|Put a little of the last of the oil {oil:1/3} in the frying pan over medium heat. When a drop of egg sizzles, pour in one person's share. Pull the set edges into the middle and tip the pan so the runny egg fills the gaps, for about 2 minutes. Spread some filling on one half, fold, and cook for 1 to 2 minutes more.",
    "Check it's set.|{safe:eggs} Serve each one as it's ready, with the beans[v_kale: and kale]."],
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
  beans: { hands: 20, total: 50, pans: "large pan with a lid", spice: ["salt", "pepper", "cumin", "paprika", "oregano", "flakes"], steps: [
    "Chop.|[v_onions:Peel and chop the onions {v_onions}. ][v_peppers:Cut the peppers {v_peppers} into small squares and throw away the seeds. ][v_kale:Wash the kale {v_kale}, pull the leaves off the tough stems and slice them. ]Drain and rinse the black beans {blackbeans} and white beans {whitebeans}.",
    "Soften the vegetables.|Warm the oil {oil} in the large pan over medium heat. [v_onions:Cook the onions[v_peppers: and peppers] for 10 minutes, until soft and starting to brown. ][!v_onions:[v_peppers:Cook the peppers for 10 minutes, until soft. ]]Stir in <cumin,paprika,oregano[!young:,flakes]> for 1 minute, until you can smell them.",
    "Simmer.|Add the tomatoes {tomatoes}, all the beans and {water:100} water. If the tomatoes are whole, crush them first. Bubble gently with the lid half on for 20 minutes.",
    "Thicken it.|Mash a few spoonfuls of beans against the side of the pan and stir them in. That makes the sauce thick without adding anything.",
    "Finish.|[v_kale:Stir in the kale and cook for 5 minutes, until soft. ]Add <salt,pepper[young:,flakes]>[young:, after you've taken out the children's share]. Taste, and serve hot."],
    swaps: [["On top", ["Plain yogurt", "A spoonful of plain yogurt."], ["v_avocados", "Half a mashed avocado each."]], ["Instead of kale", ["spinach", "Spinach, for the last 2 minutes."]], ["For more bite", ["lentils", "A handful of red lentils, added with the tomatoes and an extra cup of water."]]] } };

const UK70 = "70°C and stay there for 2 minutes";
const SAFELY = { // each one read on the official page it links to
  temps: { CA: ["Health Canada", "https://www.canada.ca/en/health-canada/services/general-food-safety-tips/safe-internal-cooking-temperatures.html", { chicken: "74°C (165°F)", beef: "71°C (160°F)", fish: "70°C (158°F)", eggs: "74°C (165°F)" }],
    US: ["FoodSafety.gov", "https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures", { chicken: "165°F (74°C)", beef: "160°F (71°C)", fish: "145°F (63°C)", eggs: "160°F (71°C)" }],
    GB: ["GOV.UK", "https://www.gov.uk/government/publications/cooking-your-food/cooking-your-food", { chicken: UK70, beef: UK70, fish: UK70, eggs: UK70 }] },
  look: { chicken: "Push a thermometer into the thickest part, away from the bone. It should reach {t}. Cut in and look too: steaming hot, no pink, and clear juices.", beef: "The middle should reach {t}, steaming hot with no pink left.", fish: "It's done when the flesh is no longer see-through and comes apart easily with a fork. The thickest part should reach {t}.", eggs: "The middle should reach {t}, with the white and yolk firm and nothing runny." },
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
  if (k.can) { const size = key === "coconut" ? 400 : us ? (key === "tomatoes" ? 411 : 425) : 400, say = key === "coconut" ? (us ? "13.5 oz" : "400 ml") : gb ? "400 g" : us ? (key === "tomatoes" ? "14.5 oz" : "15 oz") : "398 ml", n = part(g / size), c = gb ? "tin" : "can";
    return [`${/\d/.test(n) ? `${n} × ${say} ${c}${more(0, n)}` : `${n} of a ${say} ${c}`} (${w}${NEEDS[key].bean ? " with the liquid" : ""})`, `${n} ${c}${more(0, n)}`]; }
  if (k.tin) return pair(`about ${part(g / k.tin, HALVES)} small ${gb ? "tin" : "can"}${more(0, part(g / k.tin, HALVES))}`, w);
  if (k.root) return pair(us ? `${part(g / 8, QUARTERS)} inch piece` : `${Math.round(g / 3)} cm piece`);
  if (k.each && (!k.cup || gb)) { const n = k.whole ? String(Math.round(g / k.each[0])) : part(g / k.each[0], QUARTERS); return pair(`${n} ${k.each[more(0, n) ? 2 : 1]}`); }
  if (k.hand && (!k.cup || gb)) { const n = Math.max(1, Math.round(g / k.hand)); return pair(`${n} ${k.big ? "big " : ""}handful${n > 1 ? "s" : ""}`); }
  if (gb) return [w, w];
  if (k.oz) { const oz = g / 28.35, own = oz >= 16 ? `${part(oz / 16, QUARTERS)} lb` : `${Math.round(oz)} oz`; return pair(own, us ? own : w); }
  return pair(cupsOf(g / k.cup), us ? cupsOf(g / k.cup) : w);
}

const kept = new Map(); // what the gate said about each food, so ten recipes don't ask it the same thing
// Everything one dinner needs for this home. h: who's eating. Returns { stop } if the dinner is built on something they keep out.
function recipeFor(m, h, people, gate) {
  const r = RECIPES[m.id], c = h.country, gb = c === "GB", word = t => (gb ? t.replace(/\bchili\b/gi, x => x[0] + "hilli").replace(/yogurt/g, "yoghurt").replace("to a boil", "to the boil") : c === "US" ? t.replace(/flavour/g, "flavor").replace(/kitchen paper/g, "paper towel").replace(/grey/g, "gray") : t.replace(/kitchen paper/g, "paper towel"))
    .replace(/\{can\}/g, gb ? "tin" : "can").replace(/\{canned\}/g, gb ? "tinned" : "canned").replace(/\{Canned\}/g, gb ? "Tinned" : "Canned");
  const avoids = name => { // the gate decides, and anything it can't read counts as kept out
    const home = JSON.stringify([h, name]); if (!kept.has(home)) { let bad = true; try { bad = gate.checkItem({ name, ingredients: null, kind: "plain_food" }, h, "2000-01-01").verdict === "BLOCK"; } catch (e) { /* stays kept out */ } kept.set(home, bad); }
    return kept.get(home);
  };
  const named = k => CUPBOARD[k] ? word(CUPBOARD[k][0]) : needFor(k, c).label, test = k => `${named(k)} ${(CUPBOARD[k] ? CUPBOARD[k][2] : KITCHEN[k].aka) || ""}`.trim(), say = k => KITCHEN[k]?.say ? word(KITCHEN[k].say) : named(k).toLowerCase();
  const all = { ...m.use, oil: 15, ...Object.fromEntries(m.fresh.map(f => [FRESH[f][0], FRESH[f][4]])) }, gone = Object.keys(all).filter(k => avoids(test(k))), core = gone.filter(k => m.use[k] && k !== "seeds" || k === "oil");
  if (core.length) return { stop: core.map(say) };
  const spice = r.spice.filter(k => !avoids(test(k))), lost = [...gone, ...r.spice.filter(k => !spice.includes(k))].map(say), has = new Set([...Object.keys(all).filter(k => !gone.includes(k)), ...spice]);
  const ages = h.people.map(p => p.age), who = { baby: ages.some(a => a < 1), young: ages.some(a => a < 5), pregnant: h.people.some(p => (p.life_stage || []).includes("pregnant")) };
  const temps = SAFELY.temps[c], safe = k => SAFELY.look[k].replace("{t}", temps[2][k]), dose = (k, f = 1) => CUPBOARD[k] ? spoons(CUPBOARD[k][1] * people * f) : measure(k, all[k] * people * f, c)[1];
  const write = (text, w) => {
    const yes = k => k === "gb" ? gb : k in w ? w[k] : has.has(k);
    for (let was; was !== text;) { was = text; text = text.replace(/\[(!?)(\w+):([^[\]]*)\]/g, (_, no, k, t) => yes(k) !== !!no ? t : ""); }
    return word(text).replace(/<([\w,-]+)>/g, (_, ks) => { const no = k => k[0] === "-", on = ks.split(",").filter(k => has.has(k.replace("-", ""))).map(k => no(k) ? `the ${say(k.slice(1))}` : `${dose(k)} ${say(k).replace("fine ", "")}`); return on.length > 1 ? `${on.slice(0, -1).join(", ")} and ${on.at(-1)}` : on[0] || "a little more oil"; })
      .replace(/\{safe:(\w+)\}/g, (_, k) => safe(k)).replace(/\{oven:(\d+)\}/g, (_, t) => gb ? `${t}°C (fan ${t - 20}°C, gas ${t > 210 ? 7 : 6})` : c === "US" ? `${t > 210 ? 425 : 400}°F (${t}°C)` : `${t}°C (${t > 210 ? 425 : 400}°F)`)
      .replace(/\{deep\}/g, c === "US" ? "2 inches" : "5 cm").replace(/\{cm:2\}/g, c === "US" ? "¾ inch" : gb ? "2 cm" : "2 cm (¾ inch)").replace(/\{water:(\d+)\}/g, (_, n) => gb ? grams(n * people, "ml") : c === "US" ? cupsOf(n * people / 240) : `${grams(n * people, "ml")} (${cupsOf(n * people / 250)})`)
      .replace(/ ?\{(\w+)(?::(\d)\/(\d))?\}/g, (_, k, a, b) => has.has(k) ? ` (${dose(k, a ? a / b : 1)})` : "").replace(/,? and ([.,])/g, "$1").replace(/ +/g, " ").trim();
  };
  const stepsFor = w => r.steps.map(s => write(s, w)).filter(Boolean).map(s => s.split("|")), notes = [], beans = Object.keys(m.use).filter(k => NEEDS[k].bean), kinds = ["chicken", "beef", "eggs", "salmon"].filter(k => m.use[k]);
  if (kinds.length) notes.push(["A food thermometer is the surest way to know.", `These temperatures come from ${temps[0]}.`, temps]);
  if (m.use.rice) notes.push(["Leftover rice.", "Don't leave it sitting in the warm pan. Get it out of the pan and into the fridge within an hour, eat it within a day, and reheat it only once, until steaming hot. Germs in rice can survive cooking.", SAFELY.rice]);
  if (beans.length) notes.push(["If your beans are dried, start the night before.", `Use about ${beans.map(k => `${grams(all[k] * people / 2.4)} of ${say(k)}`).join(" and ")}. Soak them in three times as much water for at least 5 hours, then pour that water away. Boil hard in fresh water for 30 minutes, then simmer until one squashes easily, often an hour or more. Never put them in a slow cooker raw: undercooked kidney beans, white ones included, can make you very ill. ${gb ? "Tinned" : "Canned"} beans are already cooked.`, SAFELY.beans]);
  notes.push([m.use.rice ? "Other leftovers." : "Leftovers.", "Get them into the fridge within two hours. Eat them within two days, and reheat once, until steaming hot all the way through." + (Object.keys(m.use).some(k => KITCHEN[k].can) ? word(" What's left in a {can} goes in a covered tub in the fridge, ready for another dinner.") : ""), SAFELY.left]);
  const personal = [];
  if (who.baby) personal.push(["For your baby.", "Take their share out before any salt goes in, and don't use stock cubes. " + (m.use.eggs ? "Cook their egg until the white and yolk are solid." : "From around 6 months, mash it or cut it to suit them."), SAFELY.baby]);
  if (who.young) personal.push(["For small children.", ["Choking is the main risk, so mash or cut up their share.", (beans.length || m.use.peas) && "Squash whole beans and peas.", (m.use.salmon || m.use.sardines || m.use.chicken) && "Take out every bone.", has.has("seeds") && "Leave the whole seeds off.", has.has("v_tomatoes") && "Cut up the cherry tomatoes."].filter(Boolean).join(" "), SAFELY.choke]);
  if (who.pregnant) personal.push(["While you're pregnant.", [kinds.length && "Follow the cooking check above every time, with nothing pink or runny.", "Wash the vegetables and salad well.", (m.use.salmon || m.use.sardines) && gb && "The NHS says no more than two portions of oily fish a week, and this is one.", "Eat leftovers only if they've been chilled quickly and reheated until steaming."].filter(Boolean).join(" "), SAFELY.pregnant[c]]);
  const swaps = r.swaps.map(([why, ...from]) => { const pick = from.find(([x]) => !avoids(KITCHEN[x] ? test(x) : x)); return pick && [why, word(pick[1])]; }).filter(Boolean);
  const list = Object.keys(all).filter(k => has.has(k) && k !== "oil").map(k => ({ key: k, name: named(k), amount: measure(k, all[k] * people, c)[0], tip: word(KITCHEN[k].tip || "") }));
  return { id: m.id, name: word(m.name), hands: r.hands, total: r.total, pans: word(r.pans), ahead: r.ahead || "", lost, swaps, notes, personal, list,
    cupboard: [{ key: "oil", name: named("oil"), amount: measure("oil", 15 * people, c)[0], tip: "from your cart" }, ...spice.map(k => ({ key: k, name: named(k), amount: dose(k), tip: "" }))], steps: stepsFor(who), plain: stepsFor({ baby: false, young: false }) };
}
// The question to paste into an AI app. It says nothing about the person unless they tick the box.
function askText(r, people, h, tell) {
  const rows = [`Please help me cook this. I'm new to cooking, so take me through it one step at a time and wait for me before the next one. Don't add any ingredient without asking me first. Keep the cooking temperatures as written.`, "", `${r.name}, for ${people}`, `About ${r.total} minutes. Pans: ${r.pans}.`, "", "Ingredients", ...[...r.list, ...r.cupboard].map(i => `- ${i.name}: ${i.amount}`), "", "Steps", ...r.plain.map(([a, b], i) => `${i + 1}. ${a} ${b || ""}`.trim())];
  if (tell) { const facts = aboutHome(h); if (facts.length) rows.push("", "About my home", ...facts.map(f => `- ${f}`), "Check every ingredient and suggestion against this list."); }
  return rows.join("\n");
}
function aboutHome(h) {
  const on = (h.switches || []).map(s => KEEPS_OUT[s] || s), typed = h.people.flatMap(p => p.allergies || []), stage = h.people.flatMap(p => p.life_stage || []), ages = h.people.map(p => p.age);
  return [on.length && `We keep out: ${on.join(", ")}`, typed.length && `Other allergies: ${typed.join(", ")}`, stage.length && `Someone is ${stage.map(s => s.replaceAll("_", " ").replace("trying to conceive", "trying for a baby")).join(" and ")}`, ages.some(a => a < 1) && "There's a baby under 1", ages.some(a => a >= 1 && a < 5) && "There's a child aged 1 to 4", h.people.some(p => p.takes_medicine) && "Someone takes regular medicine"].filter(Boolean);
}

let drawn = "";
function drawRecipes(meals, h, o) {
  const now = JSON.stringify([meals.map(m => m.id), h, o.people]); if (now === drawn) return; // moving the budget slider shouldn't close what someone is reading
  const open = new Set([...document.querySelectorAll("#menu details[open]")].map(d => d.dataset.id)); drawn = now;
  $("menu").replaceChildren(...meals.map(m => {
    const li = el("li"), box = el("details", null, "dish"), top = el("summary"); box.dataset.id = m.id; li.append(box);
    top.append(el("span", h.country === "GB" ? m.name.replace("chili", "chilli") : m.name, "dishname"), el("span", `${RECIPES[m.id].total} min`, "mins")); box.append(top);
    const write = () => { // written when it's opened, so typing an allergy stays quick
      if (box.childElementCount > 1) return;
      const r = recipeFor(m, h, o.people, G);
      box.append(...r.stop ? [el("p", `This dinner is built on ${r.stop.join(" and ")}, which the checker keeps out for your home. So there's no recipe here, and you can skip it.`, "ahead")] : recipeBody(r, h, o.people, li));
    };
    box.addEventListener("toggle", write); if (open.has(m.id)) { box.open = true; write(); } return li;
  }));
}
function recipeBody(r, h, people, li) {
  const facts = el("dl", null, "facts"), cols = el("div", null, "cols"), left = el("div"), right = el("div"), steps = el("ol", null, "steps"), more = el("div", null, "safely"), acts = el("div", null, "dishacts");
  for (const [k, v] of [["For", `${people} ${people === 1 ? "person" : "people"}`], ["Hands-on", `${r.hands} minutes`], ["Start to finish", `${r.total} minutes${people > 4 ? ", and up to 20 more for this many" : ""}`], ["Pans", r.pans]]) { const d = el("div"); d.append(el("dt", k), el("dd", v)); facts.append(d); }
  const list = items => { const ul = el("ul", null, "needs"); ul.append(...items.map(i => { const x = el("li"); x.append(el("b", i.amount), ` ${i.name}${i.tip ? `, ${i.tip}` : ""}`); return x; })); return ul; };
  left.append(el("h3", "From your shop"), list(r.list), el("h3", "From your cupboard"), list(r.cupboard), el("p", "Use single spices. Mixes and stock cubes can hide celery, wheat, milk or mustard, so they're left out here. Read each jar if anyone has an allergy.", "fine"));
  steps.append(...r.steps.map(([a, b]) => { const x = el("li"); x.append(el("b", a)); if (b) x.append(" " + b); return x; }));
  right.append(el("h3", "Steps")); if (r.ahead) right.append(el("p", r.ahead, "ahead")); if (people > 4) right.append(el("p", "For more than four, use two pans or trays, or cook in turns. A crowded pan steams food instead of browning it.", "ahead")); right.append(steps); cols.append(left, right);
  const line = ([a, b, src]) => { const p = el("p"); p.append(el("b", a), ` ${b} `, out(src[0], src[1])); return p; };
  const home = (h.switches || []).map(s => KEEPS_OUT[s]).filter(Boolean), typed = h.people.flatMap(p => p.allergies || []);
  if (home.length || typed.length || r.lost.length) { const p = el("p"); p.append(el("b", "What you keep out. "), `${r.lost.length ? `Left out of this recipe for you: ${r.lost.join(", ")}. ` : ""}${home.length || typed.length ? `The ingredients and swaps here were checked by name for ${[...home, ...typed].join(", ")}. Still read every pack, spices too, and use clean pans and boards.${(h.switches || []).includes("coeliac") ? " Look for a gluten-free label on grains, lentils, seeds and spices." : ""}` : ""}`); more.append(p); }
  more.append(...[...r.personal, ...r.notes].map(line));
  if (r.swaps.length) { const ul = el("ul", null, "swaps"); ul.append(...r.swaps.map(([why, t]) => { const x = el("li"); x.append(el("b", why + ". "), t); return x; })); more.prepend(el("h3", "Swaps and extras"), ul, el("h3", "Keep it safe")); } else more.prepend(el("h3", "Keep it safe"));
  const print = el("button", "Print this recipe", "swap"), copy = el("button", "Copy as a question for your AI app", "swap"), tell = el("label", null, "tick"), box = el("input"), said = el("p", "", "fine"); print.type = copy.type = "button"; box.type = "checkbox"; said.setAttribute("role", "status");
  print.onclick = () => { li.classList.add("printme"); document.body.classList.add("printone"); addEventListener("afterprint", () => { li.classList.remove("printme"); document.body.classList.remove("printone"); }, { once: true }); window.print(); };
  const known = aboutHome(h).length > 0;
  copy.onclick = async () => { try { await navigator.clipboard.writeText(askText(r, people, h, box.checked)); said.textContent = "Copied. Paste it into the AI app you use. AI can be wrong, so trust the packs and the temperatures here over its answer." + (known && !box.checked ? " It doesn't know what you keep out, so tell it or check what it suggests." : ""); } catch (e) { said.textContent = "Couldn't copy. Your browser blocked it."; } };
  acts.append(print, copy); if (known) { tell.append(box, el("span", "Also tell the AI app what I keep out and who I'm cooking for")); acts.append(tell); } acts.append(said);
  return [facts, cols, more, acts];
}
