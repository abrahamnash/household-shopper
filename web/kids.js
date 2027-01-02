// Children's vitamins. They have their own, stricter rules: the adult ones would read "400 IU per ml" as a dose, and would let a missing label through.
// Nothing shows until the child's age is known, and anything we can't read for certain is held back.
const AGES = { baby: "Under 1", a1: "1 to 3", a4: "4 to 8", a9: "9 to 13" }, BAND = { a1: ["1-3y", 1, 3], a4: ["4-8y", 4, 8], a9: ["9-13y", 9, 13] };
const isKid = key => !!KIDS.items[key];
let kidAge = ""; try { const a = sessionStorage.getItem("kid"); if (AGES[a]) kidAge = a; } catch (e) { /* asked again each time */ }
for (const [k, n] of Object.entries(KIDS.items)) NEEDS[k] = { ...n, kid: true, must: new RegExp(n.must, "i"), not: new RegExp(n.not, "i") };
// Every amount the page gives for one nutrient, in one unit. null means the nutrient is named with no amount we can trust.
const NUTRIENT = {
  vitamin_a_retinol_mcg: [/vitamin a\b|retin(?:ol|yl)[\w ]*|beta.?carotene/i, "mcg", .3], vitamin_d_iu: [/vitamin d-?[23]?\b|\bd3\b|cholecalciferol/i, "iu", 40], vitamin_c_mg: [/vitamin c\b|ascorbic acid/i, "mg"], vitamin_b6_mg: [/vitamin b-?6\b|pyridoxine/i, "mg"],
  niacin_mg: [/\bniacin(?:amide)?\b|nicotinamide|vitamin b-?3\b/i, "mg"], folic_acid_mcg: [/folic acid|\bfolate\b/i, "mcg"], zinc_mg: [/\bzinc\b/i, "mg"], iodine_mcg: [/\biod(?:ine|ide)\b/i, "mcg"], selenium_mcg: [/\bselenium\b/i, "mcg"], calcium_mg: [/\bcalcium\b(?! (?:carbonate|stearate|pantothenate|ascorbate|phosphate))/i, "mg"] };
function amountsOf(text, key) {
  const [name, unit, iu] = NUTRIENT[key], all = []; let named = false;
  for (const m of text.matchAll(new RegExp(`(?:${name.source})(.{0,40})`, "gi"))) {
    named = true; const a = /^[^a-z0-9]*(?:\([^)]{0,30}\)[^a-z0-9]*)?(\d[\d,]*(?:\.\d+)?)\s*(i\.?u\.?|mcg|µg|μg|ug|micrograms?|mg|milligrams?)(?![a-z])(\s*(?:per|\/)\s*(?:1\s*)?ml)?/i.exec(m[1]); if (!a) continue;
    if (a[3]) return { named, bad: true }; // an amount for each millilitre isn't a dose
    const n = +a[1].replace(/,/g, ""), u = /^i/i.test(a[2]) ? "iu" : /^(mg|milli)/i.test(a[2]) ? "mg" : "mcg";
    if (unit === "iu") all.push(u === "iu" ? n : u === "mcg" ? n * iu : n * 1000 * iu); else if (u === "iu") all.push(iu ? n * iu : NaN); else all.push(unit === u ? n : unit === "mg" ? n / 1000 : n * 1000);
  }
  return { named, all };
}
// Vitamin D on its own: every figure on the page, before or after the name. They must all agree.
function dropDose(text) {
  if (/\d\s*(?:i\.?u\.?|mcg|µg|μg|ug|micrograms?)\s*(?:per|\/|in each|each)\s*(?:1\s*)?m(?:l|illilit)/i.test(text)) return null;
  const all = [...text.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(i\.?u\b|mcg|µg|μg|ug|micrograms?)/gi)].map(m => +m[1].replace(/,/g, "") * (/^i/i.test(m[2]) ? 1 : 40)); return all.length && all.every(n => n === all[0]) ? all[0] : null;
}
// The ages on the label, in years. null means none was found.
function agesOn(text) {
  const span = /(?:ages?|aged|for|kids|children|toddlers?)\s*:?\s*\(?(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\s*(months?|mths?|years?|yrs?)?/i.exec(text); if (span) { const m = /^m/i.test(span[3] || ""); return [span[1] / (m ? 12 : 1), span[2] / (m ? 12 : 1)]; }
  const from = /(?:from|ages?|aged|over|kids|children)\s*:?\s*\(?(\d{1,2})\s*(\+|months?|mths?|years?|yrs?)/i.exec(text); return from ? [/^m/i.test(from[2]) ? from[1] / 12 : +from[1], 99] : null;
}
function considerKid(gate, h, key, shop, p, today) {
  const n = needFor(key, SHOPS[shop].country), title = p.title.trim(), v = p.variants.nodes.find(x => x.availableForSale !== false && +x.price.amount > 0); if (!v || p.requiresSellingPlan || !KIDS.items[key].countries.includes(h.country)) return null;
  const full = v.title && !/^default/i.test(v.title) && !title.toLowerCase().includes(v.title.toLowerCase()) ? `${title}, ${v.title}` : title; if (!n.must.test(title) || n.not.test(full)) return null;
  const text = `${full}. ${p.description}`.replace(/\s+/g, " "), clean = t => t.replace(/dietary supplements?|food supplements?|natural health products?|\bNPN\b[\s#:]*\d*/gi, " "), ingredients = clean(labelFrom(p.description)), why = [], hold = w => why.push(w), no = "Ask a pharmacist for one made for your child’s age.";
  let r = gate.checkItem({ name: clean(full), ingredients, contains: clean(containsLine(p.description)), page_text: clean(pageText(p.description)) || title, kind: null, label_market: "", label_source: pageLink(shop, p.handle), label_checked: today }, h, today);
  if (r.verdict !== "OK") why.push(...r.reasons.filter(x => x.verdict === r.verdict).map(x => x.why)); // unlike the adult ones, a missing ingredient list is never let through
  const band = BAND[kidAge]; if (!kidAge) hold("Choose your child’s age first."); else if (!band) hold("For a baby, ask your pharmacist, doctor or health visitor which drops to use. Formula already has vitamins in it.");
  if (/\b(iron|ferrous|ferric)\b(?!.?free)/i.test(text.replace(/\b(?:no|without|zero|free (?:of|from)|not contain|excludes?) (?:any |added )?iron\b/gi, " "))) hold("It mentions iron. Too much iron can kill a small child, so ask your doctor first.");
  const ages = agesOn(text); let dose = null;
  if (band) {
    if (ages && (ages[0] > band[1] || ages[1] < band[2] && !(key === "k_acd" && band[1] === 1 && ages[1] >= 3))) hold("Its label is for a different age.");
    if (key === "k_acd" && band[1] > 3) hold("These are for children under 5. For a child of 4, ask your health visitor.");
    if (/gumm(y|ies)|jell(y|ies)|pastille|chews?\b/i.test(text) && band[1] < 4) hold("Gummies can choke a child under 4. Ask for drops.");
    else if (/chewable/i.test(text) && band[1] < 4) hold("Chewable tablets aren’t for very young children. Ask for drops.");
    else if (/capsules?|soft.?gels?|\btablets?\b|caplets?/i.test(text) && !/chewable/i.test(text) && band[1] < 9) hold("It may be a tablet or capsule to swallow. Ask for drops.");
    if (h.country === "CA" && !/\bNPN\b/.test(text)) hold("No Canadian licence number (NPN) is shown.");
    if (key === "k_vitd") { dose = dropDose(text); const top = h.country === "US" ? 600 : 400; if (dose == null) hold(`We couldn’t read one clear daily amount. ${no}`); else if (dose > top || dose < 400) hold(`It holds ${dose.toLocaleString("en-CA")} IU, which isn’t the amount official advice gives. ${no}`); }
    else {
      if (!ages && key === "k_multi") hold(`No age is shown. ${no}`);
      for (const k of Object.keys(NUTRIENT)) { const a = amountsOf(text, k), cap = k === "vitamin_d_iu" ? KIDS.caps[k][h.country] : k === "vitamin_a_retinol_mcg" && h.country === "GB" && band[1] < 4 ? 233 : KIDS.caps[k][band[0]], must = k === "vitamin_d_iu" || k === "vitamin_a_retinol_mcg";
        if (a.bad || a.named && !a.all.length || must && !a.named) { hold(`We couldn’t read every amount on the page. ${no}`); break; } if (a.named && a.all.some(x => !(x <= cap))) { hold("It holds more of one vitamin or mineral than we allow for this age."); break; } if (k === "vitamin_d_iu") dose = a.all?.[0] ?? null; }
      if (/nicotinic acid/i.test(text)) hold("It has a form of niacin that isn’t advised for children.");
    }
  }
  const below = STANDARDS.slice(0, 3).filter(([, x]) => x.test(ingredients)).map(([w]) => w), marks = marksOn(text, "supp");
  return { key, shop, id: v.id.split("/").pop(), name: full, brand: p.vendor || "", price: +v.price.amount, img: photoUrl(p), size: null, dose, url: pageLink(shop, p.handle), verdict: why.length ? r.verdict === "BLOCK" ? "BLOCK" : "ASK" : "OK", why, below, marks: marks.map(m => m.id), good: marks.map(m => m.label), score: marks.reduce((t, m) => t + m.score, 0),
    note: [dose && `${dose.toLocaleString("en-CA")} IU of vitamin D shown.`, "Check how many drops or sprays make one dose."].filter(Boolean).join(" ") };
}
