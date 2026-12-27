// Supplements: finds products the person has already chosen. It never suggests one, and it holds back anything too strong.
const NIH = p => `https://ods.od.nih.gov/factsheets/${p}-Consumer/`, NO_LIQUID = "liquid|drops?|spray|powder|\\bml\\b|\\d+ml";
const re = (s, extra) => new RegExp(s + (extra ? "|" + extra : ""), "i");
const SUPPS = {
  d3: { label: "Vitamin D3", q: "vitamin d3", must: /vitamins? d-?3|\bd3\b/i, not: re("k2|calcium|magnesium", NO_LIQUID), unit: "iu", max: 4000, care: "Most adults shouldn't pass 4,000 IU a day, counting your multivitamin. Ask first if you take a water pill (thiazide), a statin or steroids.", more: NIH("VitaminD") },
  omega: { label: "Omega-3 fish oil", q: "omega 3 fish oil", must: /omega|fish oil/i, not: re("alga|seaweed|plant|vegan|3.?6.?9|krill|women|flax", NO_LIQUID), care: "High doses can cause bleeding with warfarin and other blood thinners, so ask first if you take one.", more: NIH("Omega3FattyAcids") },
  algae: { label: "Omega-3 from algae", q: "algae omega 3", must: /alga|seaweed|plant.?based omega|vegan.*(omega|dha)/i, not: re("3.?6.?9|spirulina|chlorella", NO_LIQUID), care: "High doses can cause bleeding with warfarin and other blood thinners, so ask first if you take one.", more: NIH("Omega3FattyAcids") },
  mag: { label: "Magnesium glycinate", q: "magnesium glycinate", must: /magnesium.*glycinate/i, not: re("melatonin|relax|night|sleep|blueberry", NO_LIQUID), unit: "mg", max: 350, care: "Keep supplements to 350 mg a day. It can block some antibiotics and bone medicines. Don't take it with kidney disease unless your doctor agrees.", more: NIH("Magnesium") },
  multi: { label: "Multivitamin", q: "multivitamin adult", must: /multi/i, not: re("prenatal|chew|probiotic|\\bmen|women|senior|50|40\\+|immune", NO_LIQUID), care: "Many contain vitamin K, which matters if you take warfarin. Count what's in it before adding single vitamins.", more: NIH("MVMS") },
  prenatal: { label: "Prenatal vitamin", q: "prenatal multivitamin", must: /pr[eé].?natal/i, not: re("probiotic|dha only|postnatal", NO_LIQUID), care: "Choose this with your doctor or midwife. They'll want folic acid, iron and iodine in the right amounts.", more: "https://ods.od.nih.gov/factsheets/Pregnancy-Consumer/" },
  b12: { label: "Vitamin B12", q: "vitamin b12 methylcobalamin", must: /b-?12/i, not: re("folate|b6", NO_LIQUID), care: "Tiredness has many causes, so ask for a blood test before treating it with B12.", more: NIH("VitaminB12") },
  c: { label: "Vitamin C", q: "vitamin c capsules", must: /vitamin c\b|ester-?c/i, not: re("zinc|chew|crystals|serum|cream|collagen|d3", NO_LIQUID), unit: "mg", max: 2000, care: "Keep to 2,000 mg a day. Ask first if you've had kidney stones or store too much iron.", more: NIH("VitaminC") },
  zinc: { label: "Zinc", q: "zinc bisglycinate", must: /\bzinc\b/i, not: re("carnosine|lozenge|magnesium|vitamin c|cream|sunscreen|soap|quercetin", NO_LIQUID), unit: "mg", max: 40, care: "Keep to 40 mg a day. Too much for months can lower your copper. It can block some antibiotics.", more: NIH("Zinc") },
  probiotic: { label: "Probiotic", q: "probiotic capsules", must: /probio/i, not: re("ibs|antibio|cranrich|travel|prebiotic|cleanse", NO_LIQUID), care: "Not for anyone seriously ill or with a weak immune system unless their doctor agrees.", more: NIH("Probiotics") },
  psyllium: { label: "Psyllium fibre", q: "psyllium husk", must: /psyllium/i, not: /tea|cookie|cleanse/i, care: "Take it with a full glass of water and well apart from medicines. Not if you have trouble swallowing or a blocked bowel.", more: "" } };
for (const s of Object.values(SUPPS)) s.supp = true;
Object.assign(NEEDS, SUPPS);
const NOT_FOR_US = /\b(dogs?|cats?|pets?|bab(y|ies)|infants?|kids?|child(ren)?('?s)?|teens?|junior)\b|gumm/i;
const PROOF = [["Canadian licence number shown", /\bNPN\b/, 1], ["Independently tested", /\bNSF\b|USP verified|third.?party|\bIFOS\b|informed.?(choice|sport)|consumerlab/i, 1]];
// The strength of one pill, when the name or description gives it.
function strength(text, unit) {
  const t = text.replace(/(\d),(?=\d{3})/g, "$1").replace(/(\d) (?=\d{3}\b)/g, "$1"), hit = p => (m => m ? +m[1] : null)(p.exec(t));
  if (unit === "iu") return hit(/(\d+(?:\.\d+)?)\s*i\.?u\b/i) ?? (m => m ? m * 40 : null)(hit(/(\d+(?:\.\d+)?)\s*(?:mcg|µg|ug)\b/i));
  return hit(/(\d+(?:\.\d+)?)\s*mg\b/i);
}
const pills = t => (m => m ? +m[1] : null)(/(\d+)\s*(?:\+\s*\d+\s*)?(?:veg\w*\s*|vegan\s*|fish\s*|soft\s*|coated\s*|delayed release\s*)*(?:v-?)?(?:caps?\w*|cap\b|tabs?\b|tablets?|comp\b|gels?\b|softgels?|sg\b|lozenges?|nuggets?)/i.exec(t));

function considerSupp(gate, h, key, shop, p, today) {
  const n = SUPPS[key], title = p.title.trim(), v = p.variants.nodes.find(x => x.availableForSale !== false && +x.price.amount > 0);
  if (!v || p.requiresSellingPlan) return null;
  const full = v.title && !/^default/i.test(v.title) && !title.replace(/\s/g, "").toLowerCase().includes(v.title.replace(/\s/g, "").toLowerCase()) ? `${title}, ${v.title}` : title;
  if (!n.must.test(title) || n.not.test(full) || NOT_FOR_US.test(full)) return null;
  // The checker refuses anything called a supplement, because food carts shouldn't hold one. Here the person asked for it, so only the label is judged.
  const clean = t => t.replace(/dietary supplements?|natural health products?|\bNPN\b[\s#:]*\d*/gi, " "), ingredients = clean(labelFrom(p.description.replace(/(Ingredients:?) (?:Suggested Use|Directions)/g, "$1")));
  let r = gate.checkItem({ name: clean(full), ingredients, page_text: clean(pageText(p.description)) || title, kind: null, label_market: SHOPS[shop].country, label_source: `https://${shop}/products/${p.handle}`, label_checked: today }, h, today), note = [];
  if (r.verdict === "ASK" && r.reasons.filter(x => x.verdict === "ASK").every(x => x.person_can_settle && /ingredient/i.test(x.why))) { r = { ...r, verdict: "OK" }; note.push("The shop doesn't show an ingredient list."); }
  const dose = n.unit ? strength(full, n.unit) ?? strength(p.description, n.unit) : null, below = STANDARDS.slice(0, 3).filter(([, x]) => x.test(ingredients)).map(([w]) => w), good = PROOF.filter(([, x]) => x.test(p.description + full)), count = pills(full);
  if (n.max && dose > n.max) below.push(`more in one pill than the daily limit of ${n.max.toLocaleString("en-CA")} ${n.unit === "iu" ? "IU" : n.unit}`);
  if (n.unit) note.push(dose ? `${dose.toLocaleString("en-CA")} ${n.unit === "iu" ? "IU" : n.unit} shown.` : "Check the strength on the bottle.");
  if (h.country === "CA" && !/\bNPN\b/.test(p.description)) note.push("Look for an NPN on the bottle.");
  return { key, shop, id: v.id.split("/").pop(), name: full, brand: p.vendor || "", price: +v.price.amount, img: photoUrl(p), size: null, count, url: `https://${shop}/products/${p.handle}`,
    verdict: r.verdict, why: r.reasons.filter(x => x.verdict === r.verdict && x.verdict !== "OK").map(x => x.why), note: note.join(" "), below, good: good.map(g => g[0]), score: good.length };
}
function suppKeys(h, picked) { const swap = (h.switches || []).some(s => ["fish_free", "vegan", "vegetarian"].includes(s)); return [...new Set(picked.map(k => k === "omega" && swap ? "algae" : k))]; }
// Price for about two months, so a big bottle isn't punished for being big.
const suppWorth = (c, care) => c.price * Math.sqrt(60 / Math.min(240, Math.max(30, c.count || 60))) * (1 - [0, .15, .3][care] * c.score);
function planSupps(found, h, o, changes = {}) {
  const options = {}, missing = [], trimmed = []; let lines = [], best = null;
  for (const [k, list] of Object.entries(found)) options[k] = list.filter(c => c.verdict === "OK" && !c.below.length).sort((a, b) => suppWorth(a, o.care) - suppWorth(b, o.care));
  const shops = Object.keys(SHOPS).filter(s => SHOPS[s].country === h.country && SHOPS[s].supps);
  for (let mask = 1; mask < 1 << shops.length; mask++) {
    const use = shops.filter((_, i) => mask >> i & 1); let cost = use.length * 10; const pick = [];
    for (const k of Object.keys(options)) { const c = options[k].find(x => use.includes(x.shop)); if (c) { pick.push({ key: k, c, n: 1 }); cost += suppWorth(c, o.care); } else if (options[k].length) cost += 80; }
    if (pick.length && (!best || cost < best.cost)) best = { cost, pick, use };
  }
  if (best) lines = best.pick;
  for (const l of lines) { const c = changes.swap?.[l.key] && options[l.key].find(x => x.shop + x.id === changes.swap[l.key]); if (c) l.c = c; if (changes.n?.[l.key] != null) l.n = changes.n[l.key]; }
  lines = lines.filter(l => l.n > 0);
  const total = () => lines.reduce((t, l) => t + l.c.price * l.n, 0);
  while (o.budget > 0 && total() > o.budget) {
    let pick = null;
    for (const l of lines) if (!changes.swap?.[l.key]) for (const c of options[l.key]) { const save = (l.c.price - c.price) * l.n; if (best.use.includes(c.shop) && save > .5 && (!pick || save > pick.save)) pick = { l, c, save }; }
    if (!pick) break; trimmed.push("Cheaper " + SUPPS[pick.l.key].label.toLowerCase()); pick.l.c = pick.c;
  }
  for (const k of Object.keys(options)) if (!options[k].length) { const w = found[k].find(c => c.why.length || c.below.length); missing.push({ key: k, label: SUPPS[k].label, why: w ? w.why[0] || `It has ${w.below.join(" and ")}.` : "None of these shops had one that fits.", url: w?.url }); }
  const all = Object.values(found).flat();
  return { meals: [], lines, options, local: [], missing, total: total(), limit: o.budget, over: o.budget > 0 && total() > o.budget, trimmed: [...new Set(trimmed)], checked: all.length, kept: all.filter(c => c.verdict !== "OK" || c.below.length).length };
}
