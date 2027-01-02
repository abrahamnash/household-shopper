// Supplements: finds products the person has already chosen. It never suggests one, and it holds back anything too strong.
const NIH = p => `https://ods.od.nih.gov/factsheets/${p}-Consumer/`, NO_LIQUID = "liquid|drops?|spray|powder|\\bml\\b|\\d+ml";
const re = (s, extra) => new RegExp(s + (extra ? "|" + extra : ""), "i");
// max: the most one pill may hold, for each country's own advice. hold: why it stays out in pregnancy, when trying, or while breastfeeding.
const WAIT = "Its safety in pregnancy and breastfeeding isn't well studied, so ask your midwife or doctor first.", NHS = "https://www.nhs.uk/conditions/vitamins-and-minerals/";
// Plain omega-3 holds no omega-6 oil, by name or in the shop's description. Phrases such as "no omega-6", and talk about diets in general, don't count.
const SIX = "omega\\W{0,3}6s?|omega\\W{0,3}3\\W{1,3}(?:and\\W|omega\\W?)?6|evening primrose|primrose oil|borage|starflower|blackcurrant seed|gla|gamma\\W?linolenic|vegepa", HAS_SIX = re(`\\b(?:${SIX})\\b`), NO_SIX = re(`\\b(?:no|not|non|without|zero|free (?:of|from)|(?:doesn't|does not) contain)\\W+(?:any\\W+|added\\W+)?(?:${SIX})\\b(?:\\W+(?:or|and|nor)\\W+(?:${SIX})\\b)*|\\b(?:${SIX})\\W{0,2}free\\b`);
const blended = text => text.split(/[\n;]|[.!?](?=\s|$)/).some(s => { const t = s.replace(new RegExp(NO_SIX, "gi"), " "), m = HAS_SIX.exec(t); return m && !(/^omega\W{0,3}6/i.test(m[0]) && /\b(diets?|ratio|too much|excess)\b/i.test(t)); });
const SUPPS = {
  d3: { label: "Vitamin D3", q: "vitamin d3", must: /vitamins? d-?3?\b|\bd3\b/i, not: re("k2|calcium|magnesium|turmeric|bundle", NO_LIQUID), unit: "iu", max: 4000, care: "Most adults shouldn't pass 4,000 IU (100 micrograms) a day, counting your multivitamin. Ask first if you take a water pill (thiazide), a statin or steroids.", more: NIH("VitaminD"), nhs: true },
  d3k2: { label: "Vitamin D3 with K2", q: "vitamin d3 k2", must: /d-?3.*k-?2|k-?2.*d-?3/i, not: re("calcium|magnesium|omega|bundle", NO_LIQUID), unit: "iu", max: 4000, care: "Vitamin K can stop warfarin working properly. Keep D3 to 4,000 IU a day, counting your multivitamin.", more: NIH("VitaminK"), nhs: true },
  mag: { label: "Magnesium glycinate", q: "magnesium glycinate", must: /magnesium.*glycinate|glycinate.*magnesium/i, not: re("melatonin|relax|night|sleep|blueberry|triple|citrate|bundle", NO_LIQUID), unit: "mg", max: { CA: 350, US: 350, GB: 400 }, care: "Keep supplements to 350 mg a day (400 mg in UK advice). It can block some antibiotics and bone medicines. Don't take it with kidney disease unless your doctor agrees.", more: NIH("Magnesium"), nhs: true },
  magcit: { label: "Magnesium citrate", q: "magnesium citrate", must: /magnesium.*citrate|citrate.*magnesium/i, not: re("glycinate|melatonin|relax|night|sleep|calm|laxative|triple|calcium|potassium|zinc|malate|bundle", NO_LIQUID), unit: "mg", max: { CA: 350, US: 350, GB: 400 }, care: "It can loosen your stools. Take one kind of magnesium, not two, and keep to 350 mg a day (400 mg in UK advice). It can block some antibiotics and bone medicines. Don't take it with kidney disease unless your doctor agrees.", more: NIH("Magnesium"), nhs: true },
  omega: { label: "Omega-3 fish oil", plain: true, q: "omega 3 fish oil", must: /omega|fish oil/i, not: re("alga|seaweed|plant|vegan|3.?6.?9|krill|women|flax|cod|liver|bundle|child", NO_LIQUID), care: "High doses can cause bleeding with warfarin and other blood thinners, so ask first if you take one.", more: NIH("Omega3FattyAcids") },
  algae: { label: "Omega-3 from algae", plain: true, q: "algae omega 3", must: /(alga|seaweed|plant|vegan).*(omega|dha|epa|oil)|(omega|dha|epa).*(alga|seaweed|vegan|plant)/i, not: re("3.?6.?9|spirulina|chlorella|calcium|iodine|bundle|vitamin d|d3", NO_LIQUID), care: "High doses can cause bleeding with warfarin and other blood thinners, so ask first if you take one.", more: NIH("Omega3FattyAcids") },
  multi: { label: "Multivitamin", q: "multivitamin adult", q2: "daily multi vitamin mineral", must: /multi/i, not: re("pre.?natal|pregnan|new mother|chew|probiotic|biotic|strain|purpose|collagen|bundle|trio|duo|immune", NO_LIQUID), hold: "General multivitamins can contain vitamin A (retinol), which can harm a baby. Choose a pregnancy one instead.", care: "Many contain vitamin K, which matters if you take warfarin. If you smoke or used to, avoid ones high in vitamin A or beta-carotene. Count what's in it before adding single vitamins.", more: NIH("MVMS"), nhs: true },
  prenatal: { label: "Prenatal vitamin", q: "prenatal multivitamin", q2: "pregnancy multivitamin", must: /pr[eé].?natal|ante.?natal|pregnan|preconception/i, not: re("probiotic|biotic|dha only|postnatal|omega|duo|trio|bundle|support|test|balm|cream|\\boil\\b|tea\\b", NO_LIQUID), care: "Choose this with your doctor or midwife. They'll want folic acid, iron and iodine in the right amounts.", more: "https://ods.od.nih.gov/factsheets/Pregnancy-Consumer/", nhs: true },
  folate: { label: "Folate (folic acid)", q: "folic acid folate", must: /fol(ic|ate)/i, not: re("b-?12|b-?6|iron|multi|dha|complex|bundle", NO_LIQUID), unit: "mcg", max: 1000, care: "Keep to 1,000 micrograms a day unless a doctor says otherwise. Some people need a higher dose in pregnancy, which a doctor prescribes.", more: NIH("Folate"), nhs: true },
  b12: { label: "Vitamin B12", q: "vitamin b12 methylcobalamin", must: /b-?12/i, not: re("folate|b6|bundle|test", NO_LIQUID), care: "Tiredness has many causes, so ask for a blood test before treating it with B12.", more: NIH("VitaminB12"), nhs: true },
  bcomplex: { label: "B complex", q: "vitamin b complex", must: /b.?(vitamin)?.?complex|vitamin b\b.*complex/i, not: re("b-?\\d+\\b|effervescent|stress|bundle|iron", NO_LIQUID), care: "Too much B6 for a long time can damage nerves. UK advice is 10 mg of B6 a day at most, so check the label.", more: NIH("VitaminB6"), nhs: true },
  c: { label: "Vitamin C", q: "vitamin c capsules", must: /vitamin c\b|ester-?c/i, not: re("zinc|chew|crystals|serum|cream|collagen|d3|iron|bundle", NO_LIQUID), unit: "mg", max: { CA: 2000, US: 2000, GB: 1000 }, care: "Keep to 2,000 mg a day (1,000 mg in UK advice). Ask first if you've had kidney stones or store too much iron.", more: NIH("VitaminC"), nhs: true },
  zinc: { label: "Zinc", q: "zinc bisglycinate", q2: "zinc capsules", must: /\bzinc\b/i, not: re("multi|selenium|carnosine|lozenge|magnesium|vitamin c|cream|sunscreen|soap|quercetin|bundle|balm", NO_LIQUID), unit: "mg", max: { CA: 40, US: 40, GB: 25 }, care: "Keep to 40 mg a day (25 mg in UK advice). Too much for months can lower your copper. It can block some antibiotics.", more: NIH("Zinc"), nhs: true },
  iron: { label: "Iron", q: "iron bisglycinate", must: /\biron\b/i, not: re("iron.?free|multi|magnesium|zinc|bundle|child|test", NO_LIQUID), unit: "mg", max: { CA: 45, US: 45, GB: 20 }, care: "Take it only if a blood test showed you're low. Too much is harmful, and an overdose can kill a child, so lock it away. It can block thyroid medicine and some antibiotics.", more: NIH("Iron"), nhs: true },
  calcium: { label: "Calcium", q: "calcium citrate", must: /calcium/i, not: re("chews?|bundle|seaweed spray|child|coral", NO_LIQUID), unit: "mg", max: 1000, care: "Count the calcium in your food first. It can block thyroid medicine, iron and some antibiotics. Ask first if you've had kidney stones.", more: NIH("Calcium"), nhs: true },
  k2: { label: "Vitamin K2", q: "vitamin k2", must: /\bk-?2\b/i, not: re("d-?3|calcium|bundle", NO_LIQUID), care: "Vitamin K can stop warfarin working properly, so don't start it without asking if you take warfarin.", more: NIH("VitaminK"), nhs: true },
  selenium: { label: "Selenium", q: "selenium", must: /selenium/i, not: re("immune|thyroid|multi|bundle|shampoo", NO_LIQUID), unit: "mcg", max: { CA: 400, US: 400, GB: 350 }, care: "Too much can make hair and nails fall out. Count what's in your multivitamin and any Brazil nuts you eat.", more: NIH("Selenium"), nhs: true },
  coq10: { label: "CoQ10", q: "coenzyme q10 ubiquinol", must: /q-?10|ubiquinol/i, not: re("cream|serum|bundle|toothpaste", NO_LIQUID), hold: WAIT, care: "It can weaken warfarin and add to blood pressure medicine.", more: "https://www.nccih.nih.gov/health/coenzyme-q10" },
  curcumin: { label: "Turmeric (curcumin)", q: "turmeric curcumin capsules", must: /(turmeric|curcumin).*(cap|tab|gel|\bmg\b)/i, not: re("multi|root|ground|spice|tea\\b|latte|cauliflower|bundle|d3|cream", NO_LIQUID), hold: WAIT, care: "Strong forms have been linked to liver injury, though it's rare. Stop and see a doctor if your skin or eyes turn yellow. It can add to blood thinners.", more: "https://www.nccih.nih.gov/health/turmeric" },
  probiotic: { label: "Probiotic", q: "probiotic capsules", q2: "live cultures bacteria capsules", must: /probio|biotic\b|live (cultures|bacteria)/i, not: re("ibs|antibio|cranrich|travel|prebiotic|cleanse|gumm|new mother|cream|bundle", NO_LIQUID), care: "Not for anyone seriously ill or with a weak immune system unless their doctor agrees.", more: NIH("Probiotics") },
  psyllium: { label: "Psyllium fibre", q: "psyllium husk", must: /psyllium/i, not: /tea\b|cookie|cleanse|bread/i, care: "Take it with a full glass of water and well apart from medicines. Not if you have trouble swallowing or a blocked bowel.", more: "" } };
for (const s of Object.values(SUPPS)) s.supp = true;
Object.assign(NEEDS, SUPPS);
const NOT_FOR_US = /\b(dogs?|cats?|pets?|bab(y|ies)|infants?|kids?'?|child(ren)?('?s)?|teens?|junior)\b|gumm/i;
// Some multivitamins are made for a group. They're used only when they suit the person.
const MADE_FOR = [["woman", /\b(women|woman|her|female|ladies)\b/i, "women"], ["man", /\b(men|man|him|male)\b/i, "men"], ["older", /\b(4[05]|50|55|60)\s?\+|over (45|50|60)|senior|silver|menopaus/i, "people over 45 or 50"]];
// The strength of one pill, when the name or description gives it.
function strength(text, unit) {
  const t = text.replace(/(\d),(?=\d{3})/g, "$1").replace(/(\d) (?=\d{3}\b)/g, "$1"), hit = p => (m => m ? +m[1] : null)(p.exec(t)), MCG = /(\d+(?:\.\d+)?)\s*(?:mcg|µg|μg|ug|micrograms?)\b/i, MG = /(\d+(?:\.\d+)?)\s*mg\b/i;
  if (unit === "iu") return hit(/(\d+(?:\.\d+)?)\s*(?:i\.?u|u\.?i)\b/i) ?? (m => m ? m * 40 : null)(hit(MCG));
  if (unit === "mcg") return hit(MCG) ?? (m => m ? m * 1000 : null)(hit(MG));
  return hit(MG);
}
const pills = t => (m => m ? +m[1] : null)(/(\d+)\s*(?:\+\s*\d+\s*)?(?:veg\w*\s*|vegan\s*|fish\s*|soft\s*|coated\s*|delayed release\s*)*(?:v-?)?(?:caps?\w*|cap\b|tabs?\b|tablets?|comp\b|gels?\b|softgels?|sg\b|lozenges?|nuggets?)/i.exec(t));

// Something the person types in. Anything that needs a professional first is refused by name, and so is anything typed in pregnancy.
const ASK_FIRST = /ephedr|ma huang|yohimb|kava|\bdnp\b|sarms?|steroid|testosterone|dhea|pregnenolone|hormone|5-?htp|st\.?\s?john|hypericum|red yeast|kratom|\bcbd\b|hemp|cannabis|germanium|colloidal|silver|laetrile|amygdalin|\bb-?17\b|apricot kernel|comfrey|pennyroyal|aristoloch|cohosh|weight|slim|fat burn|diet pill|detox|cleanse|iodine|iodide|kelp|potassium|vitamin a\b|retinol|beta.?carotene|niacin|nicotinic|chelat|edta|melatonin|lithium|insulin|ozempic|peptide|caffeine|liver|organ\b|glandular|thyroid|adrenal/i;
function addTyped(text, expecting) {
  for (const k of Object.keys(SUPPS)) if (SUPPS[k].typed) { delete SUPPS[k]; delete NEEDS[k]; }
  const keys = [], refused = [];
  for (const raw of text.split(",").map(w => w.trim()).filter(Boolean).slice(0, 4)) {
    const word = raw.replace(/[^\p{L}\p{N} .+-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40), known = Object.keys(SUPPS).find(k => !SUPPS[k].typed && SUPPS[k].label.toLowerCase() === word.toLowerCase());
    if (known) { keys.push(known); continue; }
    if (word.replace(/[^\p{L}]/gu, "").length < 3) { refused.push([raw, "That's too short to search for."]); continue; }
    if (ASK_FIRST.test(word)) { refused.push([raw, "This isn't searched here, because it needs a doctor or pharmacist first."]); continue; }
    if (expecting) { refused.push([raw, "Only the listed supplements have been checked for pregnancy and breastfeeding, so ask your midwife or doctor about this one."]); continue; }
    const parts = word.toLowerCase().split(" ").filter(w => w.length > 2).map(w => w.replace(/[.+]/g, "\\$&")), k = `typed${keys.length}`;
    NEEDS[k] = SUPPS[k] = { typed: true, plain: /omega\W?3|fish oil|\b(dha|epa)\b/i.test(word) && !HAS_SIX.test(word), supp: true, label: word[0].toUpperCase() + word.slice(1), q: `${word} supplement`, must: new RegExp(parts.map(w => `(?=.*${w})`).join("") || "$^", "i"), not: re("cream|serum|shampoo|soap|tea\\b|bundle|snack|sauce|juice|balm|lotion|\\bbar\\b", NO_LIQUID),
      care: "This page has no strength limit for this one. Show the label to a pharmacist, and ask about any medicine you take.", more: "" };
    keys.push(k);
  }
  return { keys: [...new Set(keys)], refused };
}
// Two products that hold the same nutrient can pass the daily limit together, so only one of each pair is filled.
const PAIRS = [["d3", "d3k2"], ["mag", "magcit"], ["multi", "prenatal"]];
const twice = keys => { const p = PAIRS.find(([a, b]) => keys.includes(a) && keys.includes(b)); return p && { key: p[1], text: `You've chosen both ${p.map(k => SUPPS[k].label[0].toLowerCase() + SUPPS[k].label.slice(1)).join(" and ")}. Together they could pass the daily limit, so untick one.` }; };
const EXPECTING = ["pregnant", "trying_to_conceive", "breastfeeding"];
const expecting = h => h.people.some(p => (p.life_stage || []).some(s => EXPECTING.includes(s)));

function considerSupp(gate, h, key, shop, p, today) {
  const n = SUPPS[key], max = typeof n.max === "object" ? n.max[h.country] : n.max, unitName = { iu: "IU", mcg: "micrograms" }[n.unit] || n.unit, title = p.title.trim(), v = p.variants.nodes.find(x => x.availableForSale !== false && +x.price.amount > 0);
  if (!v || p.requiresSellingPlan || SHOPS[shop].skip?.test(title)) return null;
  const full = v.title && !/^default/i.test(v.title) && !title.replace(/\s/g, "").toLowerCase().includes(v.title.replace(/\s/g, "").toLowerCase()) ? `${title}, ${v.title}` : title;
  if (!n.must.test(title) || n.not.test(full) || NOT_FOR_US.test(full) || n.plain && blended(`${full}. ${p.description}`)) return null;
  const group = MADE_FOR.filter(([, x]) => x.test(full)), about = h.about || [];
  if (key === "multi" && group.some(([g]) => (g === "woman" && about.includes("man") && !about.includes("woman")) || (g === "man" && about.includes("woman") && !about.includes("man")))) return null;
  // label_market is left out, because allergens don't have to be named on every country's supplements yet. So "gelatin" or "glucosamine" is held for a fish or shellfish allergy.
  // The checker refuses anything called a supplement, because food carts shouldn't hold one. Here the person asked for it, so only the label is judged.
  const clean = t => t.replace(/dietary supplements?|natural health products?|\bNPN\b[\s#:]*\d*/gi, " "), ingredients = clean(labelFrom(p.description.replace(/(Ingredients:?) (?:Suggested Use|Directions)/g, "$1")));
  let r = gate.checkItem({ name: clean(full), ingredients, contains: clean(containsLine(p.description)), page_text: clean(pageText(p.description)) || title, kind: null, label_market: "", label_source: pageLink(shop, p.handle), label_checked: today }, h, today), note = [];
  if (r.verdict === "ASK" && r.reasons.filter(x => x.verdict === "ASK").every(x => x.person_can_settle && NO_LIST.test(x.why))) { r = { ...r, verdict: "OK" }; note.push("The shop doesn't show an ingredient list."); }
  const pill = x => key === "d3k2" && !/\b(i\.?u|u\.?i)\b/i.test(x) ? null : strength(x, n.unit), dose = n.unit ? pill(full) ?? pill(p.description) : null, // a lone microgram figure could be the K2
     below = STANDARDS.slice(0, 3).filter(([, x]) => x.test(ingredients)).map(([w]) => w), marks = marksOn(`${full} . ${p.description}`, "supp"), good = marks.map(m => [m.label, m.score]).sort((a, b) => b[1] - a[1]), count = pills(full);
  if (max && dose > max) below.push(`more in one pill than the daily limit of ${max.toLocaleString("en-CA")} ${unitName}`);
  const b6 = /\bb-?6\b[^.;,\d]{0,40}?(\d+(?:\.\d+)?)\s*mg/i.exec(`${full} ${p.description}`); if (b6 && +b6[1] > (h.country === "GB" ? 10 : 100)) below.push(`more vitamin B6 than the ${h.country === "GB" ? "10 mg UK advice says to keep to" : "daily limit of 100 mg"}`);
  if (expecting(h) && /retin(ol|yl)|vitamin\s*a\b\W{0,3}(\(?\s*as\s+)?(palmitate|acetate)|(cod|fish) liver/i.test(`${full} ${p.description}`) || expecting(h) && /vitamin\s*a\b(?!\W{0,6}(?:\(?\s*(?:as|from)\s+)?(?:100% (?:as |from )?)?(?:mixed |natural )?(?:beta|provitamin|carot))/i.test(`${full} ${p.description}`)) r = { verdict: "ASK", reasons: [{ verdict: "ASK", why: "It has vitamin A that is retinol, or doesn't say which kind. Retinol can harm a baby, so ask your midwife or doctor." }] };
  if (key === "prenatal") note.push("Check the label has no retinol (a kind of vitamin A).");
  if (n.hold && expecting(h)) r = { verdict: "ASK", reasons: [{ verdict: "ASK", why: n.hold }] };
  if (key === "multi" && group.length) note.unshift(`Made for ${group.map(g => g[2]).join(", ")}.`);
  if (n.unit) note.push(dose ? `${dose.toLocaleString("en-CA")} ${unitName} shown.` : "Check the strength on the bottle.");
  if (h.country === "CA" && !/\bNPN\b/.test(p.description)) note.push("Look for an NPN, Health Canada's licence number, on the bottle.");
  return { key, shop, id: v.id.split("/").pop(), name: full, brand: p.vendor || "", price: +v.price.amount, img: photoUrl(p), size: null, count, dose, url: pageLink(shop, p.handle),
    verdict: r.verdict, why: r.reasons.filter(x => x.verdict === r.verdict && x.verdict !== "OK").map(x => x.why), note: note.join(" "), below, marks: marks.map(m => m.id), good: good.map(g => g[0]), score: good.reduce((t, g) => t + g[1], 0),
    fit: key === "multi" ? (group.some(([g]) => !about.includes(g)) ? 30 : .7 ** group.length) : key === "omega" && /vitamin d|\bd3\b/i.test(title) ? 1.4 : n.typed && /\+|&|\bwith\b|\bplus\b|complex/i.test(title) ? 1.6 : 1 };
}
function suppKeys(h, picked) { const swap = (h.switches || []).some(s => ["fish_free", "vegan", "vegetarian", "pescatarian", "halal", "kosher", "no_red_meat", "no_beef", "no_pork"].includes(s)); return [...new Set(picked.map(k => k === "omega" && swap ? "algae" : k))]; }
// Price for about two months, so a big bottle isn't punished for being big.
const suppWorth = (c, care) => c.price * c.fit * Math.sqrt(60 / Math.min(240, Math.max(30, c.count || 60))) * Math.max(.4, 1 - [0, .15, .3][care] * c.score);
function planSupps(found, h, o, changes = {}) {
  // A multivitamin holds vitamin D too, so a separate one beside it is kept to 2,000 IU to stay well inside 4,000.
  const options = {}, missing = [], trimmed = []; let lines = [], best = null;
  for (const [k, list] of Object.entries(found)) options[k] = list.filter(c => c.verdict === "OK" && !c.below.length && !(found.multi && ["d3", "d3k2"].includes(k) && c.dose > 2000)).sort((a, b) => suppWorth(a, o.care) - suppWorth(b, o.care));
  const shops = Object.keys(SHOPS).filter(s => SHOPS[s].country === h.country && SHOPS[s].supps);
  for (let mask = 1; mask < 1 << shops.length; mask++) {
    const use = shops.filter((_, i) => mask >> i & 1); let cost = use.length * (o.mix ? 1 : 10); const pick = [];
    for (const k of Object.keys(options)) { const c = options[k].find(x => use.includes(x.shop)); if (c) { pick.push({ key: k, c, n: 1 }); cost += suppWorth(c, o.care); } else if (options[k].length) cost += 80 + 2 * Math.min(...options[k].map(x => suppWorth(x, o.care))); }
    if (pick.length && (!best || cost < best.cost)) best = { cost, pick, use };
  }
  if (best) lines = best.pick;
  for (const l of lines) { const c = changes.swap?.[l.key] && options[l.key].find(x => x.shop + x.id === changes.swap[l.key]); if (c) l.c = c; if (changes.n?.[l.key] != null) l.n = changes.n[l.key]; }
  lines = lines.filter(l => l.n > 0);
  const total = () => lines.reduce((t, l) => t + l.c.price * l.n, 0);
  while (o.budget > 0 && total() > o.budget) {
    let pick = null;
    for (const l of lines) if (!changes.swap?.[l.key]) for (const c of options[l.key]) { const save = (l.c.price - c.price) * l.n; if (best.use.includes(c.shop) && c.fit <= l.c.fit && save > .5 && (!pick || save > pick.save)) pick = { l, c, save }; }
    if (!pick) break; trimmed.push("Cheaper " + SUPPS[pick.l.key].label.toLowerCase()); pick.l.c = pick.c;
  }
  for (const k of Object.keys(options)) if (!options[k].length) { const w = found[k].find(c => c.why.length || c.below.length); missing.push({ key: k, label: SUPPS[k].label, why: w ? w.why[0] || `It has ${w.below.join(" and ")}.` : found.multi && /^d3/.test(k) ? "Only strong ones were found. Your multivitamin already holds some vitamin D." : "None of these shops had one that fits.", url: w?.url }); }
  const all = Object.values(found).flat();
  return { meals: [], lines, options, local: [], missing, total: total(), limit: o.budget, over: o.budget > 0 && total() > o.budget, trimmed: [...new Set(trimmed)], checked: all.length, kept: all.filter(c => c.verdict !== "OK" || c.below.length).length };
}
