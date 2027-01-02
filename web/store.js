/* The aisles and the basket. Every product here comes live from a shop, in the visitor's own browser, and passes the same checks as the weekly shop. */
// any: the word "powder" is fine here. GB: what British shops call it.
const SWEET = "(?<!un)flavou?red|vanilla|(?<!un)sweetened|syrup|candy|candied";
const MORE = {
  x_matcha: { label: "Matcha", q: "organic matcha powder", must: /matcha/i, not: re("latte|collagen|protein|cookie|bar\\b|whisk|bowl|set\\b|kit\\b|chocolate|capsule|blend|mix\\b|chai|bags?\\b|genmai", SWEET), any: true },
  x_greentea: { label: "Green tea", q: "organic green tea", must: /green tea|sencha/i, not: re("extract|capsule|matcha latte|lotion|cream|soap|kombucha|iced", SWEET), any: true },
  x_herbaltea: { label: "Herbal tea", q: "organic peppermint tea", q2: "organic chamomile rooibos ginger tea", must: /chamomile|camomile|pepper ?mint|spearmint|rooibos|ginger|lemon ?balm|lemongrass|fennel/i, nowhere: /\bsenna\b|laxative|cascara|st\.? john|\bkava\b|comfrey|pennyroyal|licorice|liquorice/i, not: re("extract|capsule|oil\\b|detox|slim|lotion|soap|candle|kombucha|iced|green tea|black tea|matcha|support|immun|reishi|moringa|cleanse|mother|ground|root\\b|crystal|chews|toothpaste|latte|shampoo|balm stick", SWEET), any: true },
  x_coffee: { label: "Coffee", q: "organic whole bean coffee", must: /coffee/i, not: re("creamer|instant mix|pods? |filter|substitute|scrub|capsule|mushroom", SWEET), any: true },
  x_cacao: { label: "Cacao powder", q: "organic cacao powder unsweetened", must: /cacao|cocoa/i, not: re("butter|bar\\b|hot chocolate|drinking|nib|protein|spread|cookie|chips", "flavou?red|vanilla|syrup"), any: true },
  x_avooil: { label: "Avocado oil", q: "avocado oil cold pressed", must: /avocado oil/i, not: re("spray|mayo|chips|dressing|soap|lotion|skin|hair|sardine|tuna", "garlic|chili|chilli|lime") },
  x_coconutoil: { label: "Coconut oil", q: "organic virgin coconut oil", must: /coconut oil/i, not: re("spray|mct|soap|lotion|skin|hair|lip|capsule", "butter flavou?r") },
  x_ghee: { label: "Ghee", q: "organic grass fed ghee", must: /ghee/i, not: re("vegan|garlic|truffle", SWEET) },
  x_buckwheat: { label: "Buckwheat", q: "organic buckwheat groats", must: /buckwheat/i, not: re("flour|pancake|noodle|soba|pasta|pillow|crisp|cracker|granola", SWEET) },
  x_mackerel: { label: "Mackerel", q: "mackerel olive oil tinned", must: /mackerel/i, not: re("king mackerel|smoked|cat\\b|dog|pate|pâté", SWEET) },
  x_walnuts: { label: "Walnuts", q: "organic raw walnuts", must: /walnut/i, not: re("oil|butter|cookie|bread|salted|chocolate|bar\\b|mix|hull|scrub", SWEET) },
  x_almonds: { label: "Almonds", q: "organic raw almonds", must: /almonds?/i, not: re("butter|milk|flour|oil|extract|salted|smoked|chocolate|bar\\b|mix|soap|drink|meal", SWEET) },
  x_chia: { label: "Chia seeds", q: "organic chia seeds", must: /chia/i, not: re("pudding|bar\\b|cracker|oil|mix|drink|granola", SWEET) },
  x_hemp: { label: "Hemp seeds", q: "organic hemp hearts shelled", must: /hemp.*(seed|heart)|(seed|heart).*hemp/i, not: re("oil|protein|soap|bar\\b|cbd|granola", SWEET) },
  x_almondbutter: { label: "Almond butter", q: "organic almond butter unsweetened", must: /almond butter/i, not: re("bar\\b|cookie|cup|chocolate|cracker", SWEET) },
  x_broth: { label: "Bone broth", q: "organic bone broth", must: /bone broth|\bbroth\b/i, not: re("protein|collagen powder|capsule|ramen|noodle|dog|cat\\b", SWEET), any: true },
  x_sauerkraut: { label: "Sauerkraut", q: "raw organic sauerkraut", must: /sauerkraut/i, not: re("capsule|chips|juice", SWEET) },
  x_kimchi: { label: "Kimchi", q: "organic kimchi", must: /kimchi/i, not: re("noodle|ramen|crisps|sauce|seasoning|snack", SWEET) },
  x_miso: { label: "Miso", q: "organic miso paste", must: /miso/i, not: re("soup|ramen|noodle|dressing|instant|glaze", SWEET) },
  x_turmeric: { label: "Ground turmeric", q: "organic ground turmeric spice", must: /turmeric/i, not: re("capsule|extract|latte|tea\\b|soap|drink|golden|tablet|supplement|shot|curcumin", SWEET), any: true },
  x_cinnamon: { label: "Cinnamon", q: "organic ceylon cinnamon ground", must: /cinnamon/i, not: re("capsule|extract|cereal|granola|toothpaste|tea\\b|gum|oil\\b|cookie|supplement", SWEET), any: true },
  x_seasalt: { label: "Sea salt", q: "sea salt", must: /sea salt/i, not: re("chocolate|chips|crisps|popcorn|caramel|scrub|bath|nuts|almond|cashew|seaweed|cracker|spray|butter", SWEET), any: true },
  x_darkchoc: { label: "Very dark chocolate", q: "organic 90% dark chocolate", must: /(8[5-9]|9\d|100)\s?%/i, not: re("powder|drink|protein|chips|baking", SWEET) },
  x_seaweed: { label: "Seaweed snacks", q: "organic roasted seaweed", must: /seaweed|nori/i, not: re("hijiki|hiziki|capsule|salad dressing|teriyaki|wasabi|barbecue|bbq|soap|shampoo|supplement", SWEET) },
  x_stain: { label: "Stain remover", q: "stain remover fragrance free", must: /stain/i, not: /carpet|pet\b|wine/i, home: true, mild: true },
  x_cloths: { label: "Cleaning cloths", q: "swedish dish cloth cellulose sponge", must: /cloth|sponge/i, not: /makeup|face|bath|wipe|baby|body/i, home: true, g: 1 },
  x_wraps: { label: "Food wraps", q: "beeswax food wrap reusable", must: /wrap/i, not: /tortilla|coconut|gift|hair|heat|body/i, home: true, g: 1 },
  x_barsoap: { label: "Bar soap", q: "unscented bar soap", must: /soap/i, not: /dish|laundry|liquid|hand wash|foaming|stain|dog|\bset\b|holder/i, home: true, mild: true },
  x_conditioner: { label: "Conditioner", q: "conditioner fragrance free", must: /conditioner/i, not: /fabric|softener|baby|kids?|\bset\b|leave.?in|beard|cleaner/i, home: true, mild: true },
  x_lotion: { label: "Body lotion", q: "body lotion fragrance free", must: /lotion|moisturi[sz]/i, not: /baby|kids?|sunscreen|spf|tattoo|self.?tan|anti.?ag/i, home: true, mild: true },
  x_sunscreen: { label: "Mineral sunscreen", q: "mineral sunscreen zinc oxide unscented", q2: "mineral sunscreen zinc oxide fragrance free", must: /sun ?(screen|cream|lotion|stick|block)|spf/i, not: /lip|tinted|after.?sun|spray|powder/i, notIn: /oxybenzone|octinoxate|homosalate|octocrylene/i, home: true, mild: true, tabs: true },
  x_toothpaste: { label: "Toothpaste", q: "toothpaste", must: /toothpaste|tooth ?paste/i, not: /kids?|child|baby|charcoal|whitening strips|holder|squeezer/i, home: true },
  x_floss: { label: "Dental floss", q: "dental floss", must: /floss/i, not: /pick holder|candy|kids?/i, home: true },
  x_deodorant: { label: "Deodorant", q: "deodorant fragrance free", q2: "deodorant unscented", must: /deodorant/i, not: /foot|shoe|room|bin|kids?|\bset\b/i, home: true, mild: true },
  x_babywash: { label: "Baby wash", q: "baby wash fragrance free", q2: "baby shampoo unscented", must: /baby.*(wash|shampoo|soap)|(wash|shampoo|soap).*baby/i, not: /bottle|dish|laundry|cloth|stain/i, home: true, mild: true },
  x_diapers: { label: "Diapers", q: "diapers fragrance free", must: /diaper|napp(y|ies)/i, not: /cream|balm|bag|rash|wipe|swim|pail|insert|liner|powder/i, home: true },
  x_wipes: { label: "Baby wipes", q: "baby wipes fragrance free", q2: "baby wipes unscented water", must: /wipes/i, not: /disinfect|surface|makeup|dog|toilet|facial|feminine/i, home: true, mild: true },
  x_pads: { label: "Pads", q: "organic cotton pads period", must: /\bpads?\b|panty ?liners?/i, not: /nursing|breast|makeup|cotton rounds|scour|heating|face|incontinence|cleans/i, home: true },
  x_tampons: { label: "Tampons", q: "organic cotton tampons", must: /tampon/i, not: /holder|case/i, home: true } };
Object.assign(MORE.x_diapers, { GB: { label: "Nappies", q: "nappies" } }); Object.assign(MORE.x_coffee, { GB: { q: "organic coffee beans" } }); Object.assign(MORE.x_broth, { GB: { q: "bone broth" } }); Object.assign(MORE.x_lotion, { GB: { q: "body lotion fragrance free", q2: "moisturiser unscented" } });
// The longer list is in web/shelves.json. The patterns there are written as text, so they're turned into patterns here.
const readPatterns = n => { for (const k of ["must", "not", "notIn"]) if (n[k]) n[k] = new RegExp(n[k], "i"); if (n.GB) readPatterns(n.GB); return n; };
for (const [k, n] of Object.entries(SHELVES.items)) { MORE[k] = readPatterns(n); if (n.cold) COLD.push(k); }
Object.assign(NEEDS, MORE);
for (const w of SHELVES.words) { const n = NEEDS[w.key], to = w.country === "ALL" ? n : n[w.country] ??= {}; to.q = w.q; to.q2 = w.q2; }
// Wrong things that were seen on a live shelf, such as make-up called KimChi. "key@GB" is for Britain only.
for (const [at, words] of Object.entries(SHELVES.never)) { const [k, c] = at.split("@"); if (c) NEEDS[k][c].never = new RegExp([words, SHELVES.never[k]].filter(Boolean).join("|"), "i"); else NEEDS[k].never = new RegExp(words, "i"); }
for (const k of ["x_babywash", "x_wipes", "x_diapers", "x_barsoap"]) NEEDS[k].any = true; // the word "baby" is fine here
NEEDS.laundry.tabs = true; NEEDS.laundry.GB.must = /laundry|washing (liquid|powder)/i; NEEDS.whitebeans.GB.must = /cannellini|white (kidney )?beans?|navy beans|great northern|haricot/i;

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const CATS = Object.entries(AISLES).flatMap(([a, x]) => x.cats.map(([name, keys]) => ({ aisle: a, name, keys, slug: slug(name), to: `aisle/${a}/${slug(name)}` })));
const shelf = new Map(); // what each shop answered, so changing an allergy checks again without asking again
const inFlight = new Map();
let bag = []; // { shop, key, node, n, from }
let trolley = { food: null, supps: null }; // the filled weekly shop and supplements, as last shown
const isPill = key => !!SUPPS[key];
// Everyone at home, as the weekly form has it. Supplements are for adults, so children there don't change them.
function homeFor(pill) {
  const all = [...new Set([...on("who"), ...on("about")])], h = { country: place(), about: on("about"), switches: [...on("switches"), ...on("choices")], people: [{ name: "Your house", age: 30, allergies: others().entries,
    life_stage: all.filter(w => ["pregnant", "trying_to_conceive", "breastfeeding"].includes(w)), takes_medicine: all.includes("medicine") }], easy: on("easy").length > 0 };
  if (!pill && all.includes("baby")) h.people.push({ name: "Baby", age: .5 });
  if (!pill && all.includes("child")) h.people.push({ name: "Child", age: 1 }, { name: "Child", age: 4 });
  return h;
}
const homeKey = () => JSON.stringify([homeFor(false), homeFor(true), $("other").value, others().stop]);
// The one judge for the aisles and the basket: the same two functions the weekly shop uses. Anything it can't read is held back.
function judge(key, shop, node, at) { // at: the day the label was read
  const h = homeFor(isPill(key) || isKid(key)); let c = null;
  try { c = (isKid(key) ? considerKid : isPill(key) ? considerSupp : consider)(G, h, key, shop, node, today()); } catch (e) { return null; }
  if (c && others().stop) c = { ...c, verdict: "ASK", why: ["One of your allergies needs its spelling checked first."] };
  if (c && at && at !== today()) c = { ...c, verdict: "ASK", why: ["We read this label on another day. Take it out and add it again, so we can check it afresh."] };
  if (c && ["x_herbaltea", "x_rooibos"].includes(key) && expecting(h)) c = { ...c, verdict: "ASK", why: ["Some herbal teas aren’t advised in pregnancy or breastfeeding. Ask your midwife which are safe."] };
  if (c && key === "x_cinnamon" && ALERTS.some(b => ` ${c.name} ${c.brand} `.toLowerCase().includes(` ${b.toLowerCase().split(" / ")[0].replace(/ \(.*\)/, "")} `))) c = { ...c, verdict: "ASK", why: ["The FDA has listed batches of this brand’s ground cinnamon for lead."] };
  if (c && c.collect) return null;
  return c;
}
const passes = c => c && c.verdict === "OK" && !c.below.length;
const shopsFor = key => Object.keys(SHOPS).filter(s => SHOPS[s].country === place() && (isKid(key) ? SHOPS[s].supps && KIDS.items[key].countries.includes(SHOPS[s].country) : isPill(key) ? SHOPS[s].supps : !SHOPS[s].only));

// Asks each shop for a few kinds of product at once, and remembers the answer for this visit.
let shelfDay = today();
async function stock(keys) {
  if (shelfDay !== today()) { shelf.clear(); shelfDay = today(); }
  const c = place(), jobs = {}; let failed = 0;
  for (const k of keys) for (const s of shopsFor(k)) if (!shelf.has(`${s}|${k}`)) (jobs[s] ??= []).push(k);
  const calls = Object.entries(jobs).flatMap(([s, ks]) => { const out = []; for (let i = 0; i < ks.length; i += 3) out.push([s, ks.slice(i, i + 3)]); return out; });
  await Promise.all(calls.map(([s, ks]) => { const id = s + "|" + ks.join(); if (!inFlight.has(id)) inFlight.set(id, ask(s, ks, c, 18).then(d => { for (const k of ks) { const seen = new Set(); shelf.set(`${s}|${k}`, [...(d[k]?.nodes || []), ...(d[k + "2"]?.nodes || [])].filter(p => p.handle && !seen.has(p.handle) && seen.add(p.handle))); } }).finally(() => inFlight.delete(id))); return inFlight.get(id).catch(() => { failed++; }); }));
  return failed && failed === calls.length ? "none" : failed ? "some" : "all";
}
function goodsFor(keys) {
  const rows = [], seen = new Set();
  for (const key of keys) for (const shop of shopsFor(key)) for (const node of shelf.get(`${shop}|${key}`) || []) { const c = judge(key, shop, node); const twin = c && `${c.shop} ${c.brand} ${c.name}`.toLowerCase(); if (c && !seen.has(c.shop + c.id) && !seen.has(twin)) { seen.add(c.shop + c.id).add(twin); rows.push({ key, shop, node, c }); } }
  return rows;
}

/* One product, as a card */
const inBag = r => bag.find(b => b.shop === r.shop && b.key === r.key && b.node.handle === r.node.handle);
function addToBag(r, by, from) {
  if (isKid(r.key) && by > 0) { if (inBag(r)) { tell("One is enough. Giving two could be too much."); return 1; } const other = bag.find(b => isKid(b.key) && b.n > 0); if (other) { bag = bag.filter(b => b !== other); setTimeout(() => tell("We swapped it for the one you had, as two children’s vitamins can add up to too much."), 50); } }
  const at = inBag(r); if (at) at.n = Math.max(0, Math.min(40, at.n + by)); else if (by > 0) bag.push({ shop: r.shop, key: r.key, node: r.node, n: by, at: today(), from: from || "" });
  bag = bag.filter(b => b.n > 0); keepBag(); countBag(); return inBag(r)?.n || 0;
}
function goodsCard(r, say) {
  const { c, key } = r, li = el("li", null, "item"), pic = el("a", null, "shot"), label = needFor(key, place()).label, ok = passes(c), foot = el("div", null, "act"), name = el("h3"), link = out(c.name, c.url);
  pic.href = c.url; pic.target = "_blank"; pic.rel = "noopener noreferrer"; pic.tabIndex = -1; pic.setAttribute("aria-hidden", "true"); pic.append(el("span", label)); if (c.img) pic.append(photo(c));
  name.append(link); li.append(pic); if (c.brand && !c.name.toLowerCase().startsWith(c.brand.toLowerCase())) li.append(el("p", c.brand, "brand")); li.append(name);
  const seal = ["ewg", "safer", "madesafe"].find(m => c.marks?.includes(m)), marks = el("p", null, "proof"); if (seal) marks.append(out(seal === "ewg" ? "Says EWG Verified: check it" : seal === "safer" ? "Says Safer Choice: check it" : "Says MADE SAFE: check it", checkLink(seal, key, c.name))); else if (c.good.length) marks.textContent = c.good.slice(0, 3).join(", ").replace(/^./, x => x.toUpperCase()); if (marks.textContent) li.append(marks);
  const note = (say || c.note).replace("No ingredient list could be read here, so check the shop's page.", "Ingredients not shown here.").replace("The shop doesn't show an ingredient list.", "Ingredients not shown here.").replace(/ ?Pack size not shown, so check the amount\./, ""); if (note) li.append(el("p", note, "aside"));
  li.append(el("p", cash(c.price), "price"), el("p", `From ${SHOPS[c.shop].name}`, "from"));
  const draw = focus => {
    const n = inBag(r)?.n || 0; foot.replaceChildren(); li.classList.toggle("held", !ok);
    if (!ok) { foot.append(el("p", `Held back. ${c.why[0] || `It has ${c.below.join(" and ")}.`}`, "why-not")); return; }
    if (!n) { const b = el("button", "Add", "put"); b.type = "button"; b.setAttribute("aria-label", `Add ${c.name} to your basket`); b.onclick = () => { addToBag(r, 1); draw(true); tell(`${c.name} is in your basket.`); }; foot.append(b); if (focus) b.focus(); return; }
    foot.append(stepper(c.name, n, by => { addToBag(r, by); draw(by); })); if (focus) foot.querySelectorAll("button")[focus === -1 ? 0 : 1].focus();
  };
  draw(); li.append(foot); return li;
}
function stepper(name, n, move) {
  const box = el("div", null, "step"), b = (t, say, by) => { const x = el("button", t); x.type = "button"; x.setAttribute("aria-label", say); x.onclick = () => move(by); return x; };
  box.append(b("−", n > 1 ? `One fewer ${name}` : `Take out ${name}`, -1), el("span", n), b("+", `One more ${name}`, 1)); return box;
}
let telling = 0;
function tell(text, undo) { $("toastundo").hidden = !undo; $("toastsee").hidden = !!undo; $("toastundo").onclick = undo || null; $("toasttext").textContent = text; $("toast").hidden = false; clearTimeout(telling); telling = setTimeout(() => { $("toast").hidden = true; }, undo ? 9000 : 5000); }

/* An aisle */
let aisleAt = ["food", ""], sorted = "best", markOnly = "", drawnAisle = 0;
function crumbs(a, cat) { const n = $("crumbs"); n.replaceChildren(); const add = (t, h) => { const x = el(h ? "a" : "span", t); if (h) x.href = h; if (n.childNodes.length) { const s = el("i", "/"); s.setAttribute("aria-hidden", "true"); n.append(s); } n.append(x); }; add("Home", "#home"); if (cat) { add(AISLES[a].name, "#aisle/" + a); add(cat.name); } else add(AISLES[a].name); }
function makerCard(m) {
  const li = el("li", null, "maker"), h = el("h3"); h.append(out(m.name, m.url)); li.append(h, el("p", m.makes));
  const proof = el("p", null, "proof"); (m.marks || []).forEach((k, i) => proof.append(i ? ", " : "", out(k.name, k.url))); (m.from || []).forEach((k, i) => proof.append(i || (m.marks || []).length ? ". " : "", out(k.name, k.url))); if (proof.childNodes.length) li.append(proof);
  if (m.ask_first) li.append(el("p", /^you/i.test(m.ask_first) ? `Ask first if ${m.ask_first.replace(/^Y/, "y")}` : `Before you buy: ${m.ask_first}`, "aside")); return li;
}
async function drawAisle(a, slugged) {
  const aisle = AISLES[a], cat = CATS.find(c => c.aisle === a && c.slug === slugged), keys = cat ? cat.keys : aisle.start, mine = ++drawnAisle; aisleAt = [a, cat ? slugged : ""];
  crumbs(a, cat); $("aislehead").textContent = cat ? cat.name : aisle.name; $("aislesay").textContent = aisle.say;
  $("aislecats").replaceChildren(...[{ name: "All", to: "aisle/" + a, slug: "" }, ...CATS.filter(c => c.aisle === a)].map(c => { const x = el("a", c.name); x.href = "#" + c.to; if (c.slug === aisleAt[1]) x.setAttribute("aria-current", "page"); return x; })); const tab = $("aislecats").querySelector("[aria-current]"); $("aislecats").scrollLeft = tab.offsetLeft - $("aislecats").offsetLeft - 20;
  const kids = keys.some(isKid); $("kidbox").hidden = !kids; if (kids) { $("kidage").value = kidAge; $("kidpoison").textContent = KIDS.safety.find(s => s.id === "poison_" + place()).say; $("aislesay").textContent = "Made for children, and checked against official advice for their age."; }
  $("aislesupp").hidden = a !== "supplements" || kids; $("aislemed").hidden = a !== "supplements" || kids; drawKeeps();
  const list = MAKERS.filter(m => m.aisle === a && (!cat || m.cat === cat.name) && m.countries.includes(place())); $("makersbox").hidden = !list.length; $("notendorsed").hidden = !list.some(m => /Hyman|Johnson/.test(JSON.stringify(m.from || []))); $("makers").replaceChildren(...list.map(makerCard));
  drawTested(cat); $("goodshead").textContent = cat ? "" : "Good places to start"; $("goodshead").hidden = !!cat;
  const shelfless = !keys.length; document.querySelector(".filters").hidden = $("goods").hidden = $("aislesays").hidden = shelfless; if (shelfless) { $("goodshead").hidden = $("heldbox").hidden = true; return; }
  if (kids && !BAND[kidAge]) { $("goods").replaceChildren(); $("heldbox").hidden = true; document.querySelector(".filters").hidden = true; $("aislesays").textContent = kidAge === "baby" ? "For a baby, ask your pharmacist, doctor or health visitor which drops to use. Formula already has vitamins in it." : "Choose your child’s age to see what passes."; return; }
  const waiting = keys.some(k => shopsFor(k).some(s => !shelf.has(`${s}|${k}`)));
  if (waiting) { $("goods").replaceChildren(...Array.from({ length: 8 }, () => { const s = el("li", null, "item wait"); s.append(el("div", null, "shot"), el("p"), el("p")); return s; })); $("aislesays").textContent = "Asking the shops and reading the labels."; }
  const how = await stock(keys); if (mine !== drawnAisle || view !== "aisle") return;
  const all = goodsFor(keys), ok = all.filter(r => passes(r.c)), held = all.filter(r => !passes(r.c)), proven = ok.filter(r => r.c.good.length);
  const best = (x, y) => y.c.score - x.c.score || x.c.price - y.c.price; // each kind of product takes a turn, so one kind never fills the page
  const seen = MARKS.map(m => [m, ok.filter(r => r.c.marks?.includes(m.id)).length]).filter(([, n]) => n); if (markOnly && markOnly !== "any" && !seen.some(([m]) => m.id === markOnly)) markOnly = "";
  $("markpick").replaceChildren(...[["", "Everything"], ["any", `Any quality mark (${proven.length})`], ...seen.map(([m, n]) => [m.id, `${m.label[0].toUpperCase()}${m.label.slice(1)} (${n})`])].map(([v, t]) => { const o = el("option", t); o.value = v; return o; })); $("markpick").value = markOnly;
  let rows = markOnly === "any" ? proven : markOnly ? ok.filter(r => r.c.marks?.includes(markOnly)) : ok; if (sorted === "low") rows = [...rows].sort((x, y) => x.c.price - y.c.price); else { const by = keys.map(k => rows.filter(r => r.key === k).sort(best)); rows = []; for (let i = 0; by.some(b => b[i]); i++) for (const b of by) if (b[i]) rows.push(b[i]); }
  if (!cat) rows = rows.slice(0, 12);
  $("goods").replaceChildren(...rows.map(r => goodsCard(r)));
  $("aislesays").textContent = how === "none" ? "The shops didn't answer. Check your connection, or try Chrome or Safari if an ad blocker is on." : !rows.length ? (markOnly && ok.length ? "Nothing here shows a quality mark today. Choose Everything to see the rest." : how === "some" ? "We found nothing here today that passes our checks, but one shop didn’t answer. Try again later." : "The shops we search have nothing here today that passes our checks.") : `${rows.length} ${rows.length === 1 ? "product" : "products"}, with today's prices.${how === "some" ? " One shop didn't answer, so some may be missing." : ""}`;
  $("heldbox").hidden = !held.length || !cat; $("heldsum").textContent = `${held.length} held back, and why`; $("held").replaceChildren(...held.slice(0, 24).map(r => { const li = el("li"); li.append(el("b", r.c.name), ` ${r.c.why[0] || `It has ${r.c.below.join(" and ")}.`}`); return li; }));
}
// What independent tests have found for this shelf: how to take in less, and two findings, from the person's own country if there are any.
function drawTested(cat) {
  const t = cat && TESTED[cat.name], box = $("testedbox"); box.hidden = !t; $("easyrow").hidden = !t || !cat.keys.some(k => EASY[k]); if (!t) return;
  const near = t.found.filter(f => f.where[0] === place()), two = [...near, ...t.found.filter(f => !near.includes(f))].slice(0, 2), more = $("testedmore");
  $("testedtips").replaceChildren(...t.tips.slice(0, 4).map(x => el("li", x)));
  $("testedfound").replaceChildren(...two.map(f => { const li = el("li", f.what + " "); li.append(out(`${f.who}, ${f.when}`, f.url)); return li; }));
  more.replaceChildren(...t.topics.map(([name, id]) => { const a = el("a", `All the tests on ${name[0].toLowerCase()}${name.slice(1)}`); a.href = `guides/tested.html#${id}`; return a; }));
}
// What the home keeps out, in every aisle, and one tap from being changed.
function drawKeeps() {
  const names = [...on("switches").map(s => NAMES.switches[s] || NAMES.switches2[s]), ...on("choices").map(s => NAMES.choices[s]).filter(Boolean), ...others().entries], eats = on("choices").map(s => NAMES.eats[s]).filter(Boolean);
  document.querySelectorAll(".keeps").forEach(e => { e.textContent = homeLost ? "We couldn’t read your saved choices, so please set your allergies again." : [eats.length && `How you eat: ${eats.join(", ").toLowerCase()}`, names.length && `Keeping out: ${names.join(", ").toLowerCase()}`].filter(Boolean).join(". ") || "No allergies or food choices set"; });
}
function openKeeps() { // the same choices as the weekly form. Each tick here sets that one, so there's only ever one list.
  const box = $("keepchips"); box.replaceChildren();
  for (const [group, title] of [["switches", "Allergies and coeliac"], ["switches2", "More to keep out"], ["eats", "How you eat"], ["choices", "Leave out"]]) { const f = el("fieldset"), c = el("div", null, "chips"); f.append(el("legend", title), c);
    for (const [v, text] of Object.entries(NAMES[group])) { const l = el("label"), i = el("input"), real = $(`${group}-${v}`); i.type = "checkbox"; i.checked = real.checked; i.onchange = () => { real.checked = i.checked; changed(); }; l.append(i, el("span", text)); c.append(l); } box.append(f); }
  sayKeeps(); $("keepbox").showModal();
}
function sayKeeps() { $("keepother").value = $("other").value; $("keepnote").textContent = others().unsure.join(" "); drawFixes($("keepfix"), sayKeeps); }
$("keepother").addEventListener("change", () => { $("other").value = $("keepother").value; changed(); sayKeeps(); });
document.querySelectorAll("[data-keeps]").forEach(b => { b.onclick = openKeeps; });
$("keepdone").onclick = () => { homeLost = false; $("other").value = $("keepother").value; changed(); sayKeeps(); if (!others().stop) $("keepbox").close(); else { $("keepfix").scrollIntoView({ block: "center" }); $("keepfix").firstChild?.focus(); } };
$("keepbox").addEventListener("close", () => { if ($("other").value !== $("keepother").value) { $("other").value = $("keepother").value; changed(); } refresh(); });
$("kidage").addEventListener("change", () => { kidAge = $("kidage").value; try { sessionStorage.setItem("kid", kidAge); } catch (e) { /* asked again next time */ } countBag(); drawAisle(...aisleAt); });
$("easyaisle").addEventListener("change", () => { $("easy-metals").checked = $("easyaisle").checked; changed(); drawAisle(...aisleAt); });
$("sortby").addEventListener("change", () => { sorted = $("sortby").value; drawAisle(...aisleAt); }); $("markpick").addEventListener("change", () => { markOnly = $("markpick").value; drawAisle(...aisleAt); });

/* The basket. It lives in this tab only, so it's still here after reading an article, and gone when the tab closes. */
const bagText = () => JSON.stringify(bag.map(({ from, ...b }) => b));
function keepBag() { try { sessionStorage.setItem("basket", bagText()); } catch (e) { /* it then lasts until the page closes */ } }
const homeText = () => JSON.stringify({ f: Object.fromEntries(FIELDS.map(f => [f, $(f).value])), g: Object.fromEntries(GROUPS.map(g => [g, on(g)])), d: picked });
function keepHome() { try { sessionStorage.setItem("home", homeText()); } catch (e) { /* as above */ } }
// Kept products are from today only, as labels and prices change, and they are dropped if the home's allergies couldn't be read back.
try { const b = homeLost ? null : JSON.parse(sessionStorage.getItem("basket")); if (Array.isArray(b)) bag = b.filter(x => x && x.at === today() && SHOPS[x.shop] && NEEDS[x.key] && x.node?.handle && Number.isInteger(x.n) && x.n > 0 && x.n <= 40); } catch (e) { /* start empty */ }
keepBag(); // so the saved basket always matches the one on the page
const linesIn = part => { const t = trolley[part]; return t && t.home === homeKey() && t.at === today() ? t.lines : []; };
function bagRows() { return bag.map(b => ({ ...b, c: judge(b.key, b.shop, b.node, b.at) })); }
function countBag() {
  const n = [...linesIn("food"), ...linesIn("supps")].reduce((t, l) => t + l.n, 0) + bagRows().filter(b => passes(b.c) && SHOPS[b.shop].country === place()).reduce((t, b) => t + b.n, 0);
  $("count").textContent = n || ""; $("count").setAttribute("aria-label", `${n} ${n === 1 ? "item" : "items"}`); return n;
}
function drawBag() {
  const rows = bagRows(), here = rows.filter(r => SHOPS[r.shop].country === place()), ok = here.filter(r => passes(r.c)), held = here.filter(r => !passes(r.c)), away = rows.length - here.length, food = linesIn("food"), pills = linesIn("supps"), stale = ["food", "supps"].some(p => trolley[p] && trolley[p].home !== homeKey() && trolley[p].lines.length);
  const by = {}; const at = s => by[s] ??= { food: [], pills: [], extra: [] }; for (const l of food) at(l.c.shop).food.push(l); for (const l of pills) at(l.c.shop).pills.push(l); for (const r of ok) at(r.shop).extra.push(r);
  const groups = Object.entries(by), sum = ls => ls.reduce((t, l) => t + l.c.price * l.n, 0), total = groups.reduce((t, [, g]) => t + sum(g.food) + sum(g.pills) + sum(g.extra), 0), count = countBag(), costs = place() === "GB" ? "delivery" : "tax and delivery";
  $("bagempty").hidden = count > 0; $("bagfull").hidden = !count; $("bagstale").hidden = !stale; $("bagaway").hidden = !away; $("bagaway").textContent = away ? `${away} ${away === 1 ? "product is" : "products are"} from another country's shops. Change the country at the top to see them.` : "";
  $("bagheld").hidden = !held.length; $("bagheldlist").replaceChildren(...held.map(r => { const li = el("li"), b = el("button", "Take out", "swap"); b.type = "button"; b.onclick = () => { addToBag(r, -r.n); drawBag(); }; li.append(el("b", r.c?.name || r.node.title), ` ${r.c?.why[0] || (r.c ? `It has ${r.c.below.join(" and ")}.` : "We can't check it now.")} `, b); return li; }));
  if (!count) { $("bagshops").replaceChildren(); return; }
  $("bagsum").textContent = cash(total); $("bagcount").textContent = `${count} ${count === 1 ? "item" : "items"} from ${groups.length} ${groups.length === 1 ? "shop" : "shops"}, before ${costs}`;
  $("bagmany").textContent = groups.length > 1 ? `Each shop has its own checkout and delivery, so you'll open ${groups.length} carts. Fewer shops usually means less to pay for delivery.` : "One checkout and one delivery.";
  const taken = [...pills.map(l => [l.key, l.c.id]), ...ok.filter(r => isPill(r.key)).map(r => [r.key, r.c.id])], kinds = [...new Set(taken.map(t => t[0]))], same = kinds.find(k => new Set(taken.filter(t => t[0] === k).map(t => t[1])).size > 1);
  clash = twice(kinds)?.text || (same ? `You have two different products for ${SUPPS[same].label}. Keep one, so you don't take too much.` : kinds.some(k => k === "multi" || k === "prenatal") && [...pills.map(l => l.c), ...ok.map(r => r.c)].some(c => ["d3", "d3k2"].includes(c.key) && !(c.dose <= 2000)) ? "Your multivitamin probably holds vitamin D too. Choose a separate vitamin D of 2,000 IU (50 micrograms) or less, or take one out." : ""); $("bagclash").hidden = !clash; $("bagclash").textContent = clash;
  $("bagshops").replaceChildren(...groups.map(([shop, g]) => {
    const box = el("section", null, "bagshop"), head = el("header"), list = el("ul", null, "baglist"), all = sum(g.food) + sum(g.pills) + sum(g.extra), merged = new Map(); for (const l of [...g.food, ...g.pills, ...g.extra]) merged.set(l.c.id, { c: l.c, n: (merged.get(l.c.id)?.n || 0) + l.n });
    head.append(el("h2", SHOPS[shop].name), el("b", cash(all))); box.append(head, el("p", SHOPS[shop].about, "hint"));
    if (SHOPS[shop].min?.cost > all || SHOPS[shop].min?.grams && !g.food.length) box.append(el("p", `${SHOPS[shop].min.say}.`, "warn"));
    for (const [part, name, to] of [["food", "Weekly shop", "#shop"], ["pills", "Supplements you filled", "#supplements"]]) if (g[part].length) { const li = el("li", null, "bundle"), n = g[part].reduce((t, l) => t + l.n, 0), d = el("details"), ul = el("ul"), a = el("a", "Edit"); a.href = to; ul.append(...g[part].map(l => el("li", `${l.n} × ${l.c.name}`))); d.append(el("summary", `${name}: ${n} ${n === 1 ? "item" : "items"}`), ul); li.append(d, a, el("b", cash(sum(g[part])))); list.append(li); }
    for (const r of g.extra) { const li = el("li"), pic = el("div", null, "mini"), words = el("div"), nm = out(r.c.name, r.c.url); if (r.c.img) pic.append(photo(r.c)); words.append(nm); if (r.from) words.append(el("small", r.from)); if (r.c.note) words.append(el("small", r.c.note)); li.append(pic, words, stepper(r.c.name, r.n, by => { addToBag(r, by); drawBag(); tell(by > 0 ? "One more added." : "One taken out."); }), el("b", cash(r.c.price * r.n))); list.append(li); }
    const lines = [...merged.values()], ready = $("agree").checked && !clash; let a; // the cart's address is only on the page once the notice is ticked
    if (ready) { a = out(`Open my ${SHOPS[shop].name} cart`, cartLink(shop, lines), "big"); const done = () => { a.classList.add("done"); a.textContent = `Opened. Open ${SHOPS[shop].name} again`; }; if (opened.has(a.href)) done(); a.addEventListener("click", () => { opened.add(a.href); done(); }); }
    else { a = el("button", `Open my ${SHOPS[shop].name} cart`, "big"); a.type = "button"; a.onclick = stopBag; }
    box.append(list, a); return box; }));
  const h = homeFor(true), you = h.people[0]; const young = ok.filter(r => isKid(r.key)); $("bagcare").hidden = !taken.length && !young.length;
  if (taken.length || young.length) $("bagcarelist").replaceChildren(...young.map(r => { const li = el("li"); li.append(el("b", `${needFor(r.key, place()).label}. `), KIDS.items[r.key].care + " ", out("Official advice", KIDS.items[r.key].more)); return li; }), ...[(you.takes_medicine || expecting(h)) && el("li", `You told us ${[you.takes_medicine && "you take regular medicine", expecting(h) && "about pregnancy or breastfeeding"].filter(Boolean).join(" and ")}. Show this list to your ${expecting(h) ? "midwife or doctor" : "pharmacist"} before you buy.`), ...kinds.map(k => { const li = el("li"); li.append(el("b", SUPPS[k].label + ". "), SUPPS[k].care + " "); if (SUPPS[k].more) li.append(out("Official fact sheet", SUPPS[k].more)); return li; })].filter(Boolean));
}
let clash = ""; // two of the same nutrient
function stopBag() { if (clash) { $("bagclash").scrollIntoView({ block: "center" }); return; } $("bagstop").textContent = "One last step: read this and tick the box. Then open your cart."; const t = document.querySelector(".terms"); t.classList.add("askhere"); t.scrollIntoView({ block: "center" }); $("agree").focus({ preventScroll: true }); }
$("agree").addEventListener("change", () => { if (view === "basket") drawBag(); if (!$("agree").checked) $("topup").hidden = true; else if (!$("result").hidden) show(); $("bagstop").textContent = ""; document.querySelector(".terms").classList.remove("askhere"); });
$("bagclear").onclick = () => { const had = [bag, trolley]; bag = []; trolley = { food: null, supps: null }; keepBag(); drawBag(); $("baghead").focus(); tell("Basket emptied.", () => { [bag, trolley] = had; keepBag(); drawBag(); $("toast").hidden = true; $("baghead").focus(); }); };
function refresh() { drawKeeps(); countBag(); if (view === "aisle") drawAisle(...aisleAt); if (view === "basket") drawBag(); if (view === "ways") drawWays(); if (view === "practitioners") drawClinics(); if (view === "kids") drawKids(); if (view === "discover") drawDiscover(); if (view === "home") homeRow(); }

/* Home: one row of real products. The shops are only asked once the row is near the screen. */
let rowSeen = false;
async function homeRow() {
  if (!rowSeen) return; const keys = ["oil", "x_matcha", "lentils", "dish", "x_walnuts", "sardines"]; if (await stock(keys) === "none") { $("homegoods").hidden = true; return; }
  const all = goodsFor(keys).filter(r => passes(r.c)), rows = keys.map(k => all.filter(r => r.key === k).sort((x, y) => y.c.score - x.c.score || x.c.price - y.c.price)[0]).filter(Boolean).slice(0, 5); $("homegoods").hidden = rows.length < 3; $("homegoodslist").replaceChildren(...rows.map(r => goodsCard(r)));
}
new IntersectionObserver(([e], me) => { if (e.isIntersecting) { rowSeen = true; me.disconnect(); homeRow(); } }, { rootMargin: "500px" }).observe($("homemark"));
$("place").addEventListener("change", () => { $("country").value = $("place").value; changed(); refresh(); });
