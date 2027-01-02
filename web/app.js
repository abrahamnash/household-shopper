const G = makeGate(ALLERGENS, LIFE, PLAIN, LABEL_WORDS), $ = id => document.getElementById(id);
const NAMES = {
  switches: { coeliac: "Gluten (coeliac)", dairy_free: "Dairy", egg_free: "Eggs", nut_free: "Nuts and peanuts", shellfish_free: "Shellfish", soy_free: "Soy" },
  switches2: { fish_free: "Fish", sesame_free: "Sesame", mustard_free: "Mustard", wheat_free: "Wheat only", sulphite_free: "Sulphites", corn_free: "Corn" },
  choices: { vegetarian: "Meat and fish", vegan: "Anything from animals", no_pork: "Pork" },
  who: { pregnant: "Pregnant", trying_to_conceive: "Trying for a baby", breastfeeding: "Breastfeeding", baby: "Baby under 1", child: "Child 1 to 4", medicine: "Takes regular medicine" },
  about: { woman: "Woman", man: "Man", older: "Over 50", pregnant: "Pregnant", trying_to_conceive: "Trying for a baby", breastfeeding: "Breastfeeding", medicine: "Takes regular medicine" },
  also: { breakfast: "Breakfasts", lunch: "Lunches" },
  home: { dish: "Dish soap", laundry: "Laundry detergent", hand: "Hand soap", cleaner: "Cleaner", dishwasher: "Dishwasher detergent", body: "Body wash", shampoo: "Shampoo", tp: "Toilet paper", towels: "Paper towels", storage: "Glass containers" },
  mix: { 0: "Fewest deliveries", 1: "Best from every shop" },
  care: { 0: "Lowest cost", 1: "Balanced", 2: "Best quality" } };
NAMES.supps = Object.fromEntries(Object.entries(SUPPS).map(([k, s]) => [k, s.label]));
const SPANS = { 1: ["A week", "the week"], 2: ["Two weeks", "two weeks"], 4: ["A month", "the month"] };
const opened = new Set(); // which carts have been opened on this visit
let found = null, asked = null, changes = {};
let picked = null; // the dinners someone chose, or null while the page picks for them

function chips(id, type) {
  for (const [v, text] of Object.entries(NAMES[id])) {
    const l = document.createElement("label"), i = document.createElement("input"), s = document.createElement("span");
    i.type = type; i.name = id === "switches2" ? "switches" : id; i.value = v; i.id = id + "-" + v; s.textContent = text; l.append(i, s); $(id).append(l);
  }
}
["switches", "switches2", "choices", "who", "about", "also", "home", "supps"].forEach(id => chips(id, "checkbox")); chips("care", "radio"); chips("mix", "radio"); $("mix-0").checked = true;
["also-breakfast", "also-lunch", "care-1"].forEach(id => { $(id).checked = true; });
const on = id => [...document.querySelectorAll(`input[name=${id}]:checked`)].map(i => i.value);
const mode = () => on("mode")[0], supps = () => mode() === "supps";
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const place = () => $("country").value, sign = () => (place() === "GB" ? "£" : "$");
const cash = n => sign() + n.toLocaleString("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = (id, lo, hi) => Math.min(hi, Math.max(lo, parseFloat($(id).value) || lo));

const sure = new Set(); // words with no list that the person has confirmed, for this visit only
// An allergy this page doesn't know stops the shop, until the person fixes the spelling or says it's right.
function others() {
  const words = $("other").value.split(",").map(w => w.trim()).filter(Boolean), unsure = [], entries = [], fix = []; let stop = false;
  for (const w of words) {
    let hit; try { hit = G.resolve(w)[0]; } catch (e) { stop = true; unsure.push(`“${w}” isn't a food this can check.`); continue; }
    entries.push(w);
    for (const [k, name] of hit) if (!k) { const s = G.suggest(name), ok = !s && sure.has(w.toLowerCase()); if (!ok) { stop = true; fix.push([w, s]); } unsure.push(s ? `Did you mean “${s}” when you typed “${w}”?` : ok ? `“${w}” is checked by that exact word only, so read the labels yourself too.` : `This page doesn't know “${w}” as an allergy. Is it a food, and is it spelled right?`); }
  }
  return { entries, unsure, stop, fix };
}
function household() {
  const who = on(supps() ? "about" : "who"), h = { country: place(), about: supps() ? who : [], switches: [...on("switches"), ...on("choices")], people: [{ name: "Your house", age: 30, allergies: others().entries,
    life_stage: who.filter(w => ["pregnant", "trying_to_conceive", "breastfeeding"].includes(w)), takes_medicine: who.includes("medicine") }] };
  if (who.includes("baby")) h.people.push({ name: "Baby", age: .5 });
  if (who.includes("child")) h.people.push({ name: "Child", age: 1 }, { name: "Child", age: 4 });
  return h;
}
const weeks = () => (w => w === 4 ? 30 / 7 : w)(+$("span").value); // a month is 30 days
const options = () => ({ people: num("people", 1, 10), span: +$("span").value, weeks: weeks(), dinners: Math.round(num("dinners", 1, 7) * weeks()), budget: num("budget", 30, 6000), care: +on("care")[0], breakfast: on("also").includes("breakfast"), lunch: on("also").includes("lunch"), home: on("home") });

/* Filling the carts */
async function ask(shop, keys, country) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 15000);
  try { // Only search words go to the shop. Allergies, names, health answers and budget stay here.
    const r = await fetch(`https://${shop}/api/2026-04/graphql.json`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: searchQuery(keys, country) }), signal: stop.signal, credentials: "omit", referrerPolicy: "no-referrer" });
    return (await r.json()).data || {};
  } finally { clearTimeout(t); }
}
// Says what's in the way, in plain sight, and takes the person to it.
function stopAt(text, box, field) {
  if (box.tagName === "DETAILS") box.open = true;
  $("status").textContent = text; $("status").classList.add("alert"); box.classList.add("askhere"); box.scrollIntoView({ block: "center" }); field.focus({ preventScroll: true });
}
let waiting = false; // someone pressed the button before ticking, so it carries on once they have
async function fill() {
  const bad = others(), status = $("status");
  document.querySelectorAll(".askhere").forEach(e => e.classList.remove("askhere")); status.classList.remove("alert");
  if (supps() && !on("supps").length) return stopAt("Choose at least one supplement above.", $("basics"), $("basics").querySelector("input:not(:disabled)"));
  const both = supps() && twice(on("supps")); if (both) return stopAt(both.text, $("suppbox"), $("supps-" + both.key));
  if (!$("agree").checked) { waiting = true; return stopAt("Please read this and tick the box. Then it starts filling.", document.querySelector(".terms"), $("agree")); }
  waiting = false;
  if (bad.stop) { $("extra").open = true; return stopAt("One allergy needs a quick check first. " + bad.unsure.join(" "), $("other").parentElement, $("otherFix").firstChild || $("other")); }
  save(); const h = household(), o = options(), pillMode = supps(), look = pillMode ? considerSupp : consider, keys = pillMode ? suppKeys(h, on("supps")) : searches(h, o), shops = Object.keys(SHOPS).filter(s => SHOPS[s].country === h.country && (pillMode ? SHOPS[s].supps : !SHOPS[s].only)), jobs = [], failed = new Set();
  found = Object.fromEntries(keys.map(k => [k, []])); changes = {}; asked = { h, o, pillMode };
  $("go").disabled = true; $("go").textContent = "Filling your carts"; $("result").hidden = $("bar").hidden = true;
  for (const shop of shops) for (let i = 0; i < keys.length; i += 5) jobs.push([shop, keys.slice(i, i + 5)]);
  // Real progress only: the line moves when a shop answers, and a name is ticked once something for it has passed every check.
  const rows = Object.fromEntries(keys.map(k => [k, el("li", needFor(k, h.country).label)])), tick = () => { $("back").value++; };
  $("back").max = jobs.length; $("back").value = 0; $("got").replaceChildren(...Object.values(rows)); $("basket").hidden = false; $("basket").scrollIntoView({ block: "nearest" });
  status.textContent = `Reading labels at ${shops.map(s => SHOPS[s].name).join(", ").replace(/, ([^,]*)$/, " and $1")}. This can take 15 seconds, or longer on a slow connection.`;
  const work = async () => { for (let j; (j = jobs[next++]);) { const [shop, ks] = j;
    try { const d = await ask(shop, ks, h.country); for (const k of ks) for (const p of [...(d[k]?.nodes || []), ...(d[k + "2"]?.nodes || [])]) { let c = null; try { c = look(G, h, k, shop, p, today()); } catch (e) { /* a product that can't be checked is left out */ } if (c && !found[k].some(x => x.shop + x.id === c.shop + c.id)) { found[k].push(c); if (c.verdict === "OK") rows[k].className = "got"; } } }
    catch (e) { failed.add(SHOPS[shop].name); } tick(); } };
  let next = 0; await Promise.all([work(), work(), work(), work()]);
  $("go").disabled = false; $("basket").hidden = true; $("go").textContent = "Fill my cart again";
  // An allergy ticked while the shops were answering wasn't in these checks, so these carts are never shown.
  if (JSON.stringify([household(), supps(), options()]) !== JSON.stringify([h, pillMode, o])) { found = {}; status.textContent = "You changed something while it was working. Press “Fill my cart again” to check everything against it."; return; }
  if (!Object.values(found).flat().length) { status.textContent = `Couldn't reach ${[...failed].join(" or ") || "the shops"}. Check your connection and try again. An ad blocker or a preview window can also stop this. Opening the page in Chrome or Safari usually works.`; return; }
  status.textContent = failed.size ? `Couldn't reach all of ${[...failed].join(" and ")}, so some items may be missing.` : "Done. Look it over below.";
  const top = Math.max(pillMode ? 150 : 300, Math.ceil(o.budget * 2 / 50) * 50); $("slide").min = pillMode ? 10 : 40; $("slide").max = top; $("slide").value = o.budget; show(); $("sum").focus({ preventScroll: true }); $("result").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
function photo(c) { const i = document.createElement("img"); i.alt = ""; i.loading = "lazy"; i.referrerPolicy = "no-referrer"; i.onload = () => { i.className = "in"; }; i.src = c.img; i.onerror = () => { i.remove(); }; return i; }
function show() {
  const { h, pillMode } = asked, o = { ...asked.o, budget: +$("slide").value, care: +on("care")[0], mix: on("mix")[0] === "1", picked }, p = (pillMode ? planSupps : plan)(found, h, o, changes, G), by = Object.entries(carts(p.lines)); p.shops = by.map(([s]) => s); p.mix = o.mix;
  const costs = h.country === "GB" ? "delivery" : "tax and delivery";
  $("result").hidden = false; $("slideout").textContent = cash(o.budget).replace(".00", "");
  if (pillMode) preview(); else serve(p);
  $("cartnow").hidden = pillMode || !by.length; if (!pillMode) $("cartnow").replaceChildren(`Your cart now: ${cash(p.total)}. `, (() => { const a = el("a", "See it"); a.href = "#shop"; return a; })());
  $("dinnerline").hidden = pillMode || !by.length; if (!pillMode) { const n = new Set(p.meals).size; $("dinnersay").textContent = picked && n < picked.length ? `These shops have the food for ${n || "none"} of the ${picked.length} dinners you chose.` : n ? `It covers ${n === 1 ? "1 dinner" : `${n} dinners`}${n < o.dinners && n > 1 ? " that take turns" : ""}.` : "It covers no dinners."; }
  $("sum").textContent = pillMode ? `${cash(p.total)} in all` : p.nearby.length ? `${cash(p.total)} in your cart${by.length > 1 ? "s" : ""}` : `${cash(p.total)} for ${SPANS[o.span][1]}`;
  $("sumnote").textContent = (p.over ? `${p.total > o.budget ? `That's ${cash(p.total - o.budget)} over your budget` : `That leaves only ${cash(o.budget - p.total)} for fresh food and ${costs}`}, and nothing cheaper passes. Take something out or raise the budget.` : `${cash(o.budget - p.total)} is left for ${pillMode || !p.local.length ? "" : `the food on your “Buy nearby” list${h.country === "GB" ? " and " : ", "}`}${costs}.`) + ` It read ${p.checked} products${p.kept ? ` and kept out ${p.kept}` : ""}.`;
  $("trim").textContent = p.trimmed.length ? (p.trimmed.every(t => t.startsWith("A little extra")) ? "" : "To fit the budget: ") + p.trimmed.map(t => t.startsWith("A little extra") ? t : t.toLowerCase()).join(", ").replace(/^./, x => (p.trimmed[0].startsWith("A little extra") ? x.toUpperCase() : x)) + "." : ""; $("trim").hidden = !p.trimmed.length;
  $("yours").hidden = !by.length; $("yourshead").textContent = by.length > 1 ? `Your ${by.length} carts are ready` : "Your cart is ready";
  $("shopnote").textContent = by.length > 1 ? "Each shop has its own checkout and delivery, so open and pay for each one separately."
    : "One checkout and one delivery.";
  $("open").replaceChildren(...by.map(([shop, lines]) => { const li = el("li", null, by.length > 1 ? "" : "one"), what = el("div"), a = out(`Open ${SHOPS[shop].name} cart`, cartLink(shop, lines), "big"), n = lines.reduce((t, l) => t + l.n, 0);
    const seen = () => { a.classList.add("done"); a.textContent = `Opened. Open ${SHOPS[shop].name} again`; }; if (opened.has(a.href)) seen(); a.addEventListener("click", () => { opened.add(a.href); seen(); });
    what.append(el("b", SHOPS[shop].name), el("span", `${n} ${n === 1 ? "item" : "items"}, ${cash(lines.reduce((t, l) => t + l.c.price * l.n, 0))} before ${costs}`)); if (by.length > 1) li.append(what); li.append(a); return li; }));
  $("carts").replaceChildren(...by.map(([shop, lines]) => cart(shop, lines, p)));
  if (!p.lines.length) $("carts").append(el("p", "There's nothing in your cart. Fill it again to start over, or try a bigger budget. Leave your allergies on."));
  $("fresh").replaceChildren(...nearList(p).map(([f, extra]) => { const li = el("li"), name = f[0].toUpperCase() + f.slice(1); li.append(el("span", name)); if (extra) li.append(el("b", extra)); return li; }));
  $("freshwhen").textContent = o.weeks <= 1 ? (p.freshInCart ? "The rest of your fresh vegetables are already in your cart." : "") : p.freshInCart ? "Amounts are for one week. Your cart holds the first week where the shop had them. Buy them again each week, as they won't keep." : "Amounts are for one week. Buy them again each week, as they won't keep.";
  const organic = p.local.filter(f => DIRTY_DOZEN.includes(f)); $("organic").textContent = organic.length ? `If you buy some of it organic, start with ${organic.join(", ").replace(/, ([^,]+)$/, " and $1")}.` : "";
  const count = p.lines.reduce((t, l) => t + l.n, 0); $("both").hidden = pillMode || !by.length || !p.local.length; $("inn").textContent = `${count} ${count === 1 ? "item" : "items"}`; $("innsub").textContent = by.length > 1 ? `in your ${by.length} carts` : "in your cart"; $("still").textContent = `${p.local.length} ${p.local.length === 1 ? "food" : "foods"}`;
  const later = p.lines.filter(l => l.later > 0), cost = later.reduce((t, l) => t + l.c.price * l.later, 0);
  $("topup").hidden = !later.length;
  if (later.length) {
    $("topuptext").textContent = `Some chilled food won't keep for a month, so the carts above hold the first two weeks. The rest is about ${cash(cost)}, already counted in your total: ${later.map(l => `${l.later} × ${needFor(l.key, h.country).label.toLowerCase()}`).join(", ")}. Open this then, or save the link now.`;
    $("topuplinks").replaceChildren(...Object.entries(carts(later)).map(([shop, ls]) => out(`Open the top-up at ${SHOPS[shop].name}`, cartLink(shop, ls, "later"), "big")));
  }
  $("freshbox").hidden = pillMode || !p.local.length;
  const life = h.people[0].life_stage, carer = life.length ? "midwife or doctor" : "pharmacist or doctor"; const med = h.people[0].takes_medicine, said = [life.includes("pregnant") && "you're pregnant", life.includes("trying_to_conceive") && "you're trying for a baby", life.includes("breastfeeding") && "you're breastfeeding", med && "you take regular medicine"].filter(Boolean).join(" and ");
  $("askfirst").hidden = !p.lines.length || !(pillMode || med); $("askfirsttext").replaceChildren(...(pillMode
    ? [said ? `You said ${said}. This page can't tell whether each one is safe with that. Press “Copy this list” and show it to your ${carer} first.` : "If you take any medicine, are pregnant or have a health condition, show this list to a pharmacist first. Some supplements are risky with blood thinners and other medicines."]
    : ["If you take warfarin, a sudden change in how many leafy greens you eat can affect it. Ask your pharmacist or clinic before you change. ", out("What the NHS says", "https://www.nhs.uk/medicines/warfarin/")])); $("carebox").hidden = !pillMode;
  if (pillMode) $("care-list").replaceChildren(...Object.keys(found).map(k => { const s = SUPPS[k], li = el("li"); li.append(el("strong", s.label + ". "), s.care + " "); const more = s.nhs && h.country === "GB" ? NHS : s.more; if (more) li.append(out("Official fact sheet", more)); return li; }), el("li", "Tell your doctor and pharmacist everything you take, and stop and ask before any surgery."));
  const gone = p.missing; $("missbox").hidden = !gone.length;
  $("miss").replaceChildren(...gone.map(m => { const li = el("li"); li.append(el("strong", m.label + ". "), m.why + " "); return li; }));
  drawPickup(p, h, o);
  $("bar").hidden = !p.lines.length; $("barsum").textContent = cash(p.lines.reduce((t, l) => t + l.c.price * l.n, 0)); $("barleft").textContent = p.over ? "over budget" : by.length > 1 ? "in your carts" : "in your cart";
  $("barlinks").replaceChildren(by.length === 1 ? out(`Open ${SHOPS[by[0][0]].name} cart`, cartLink(...by[0])) : (() => { const a = el("a", `Open your ${by.length} carts`); a.href = "#yours"; return a; })());
}
function out(text, href, cls) { const a = el("a", text, cls); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; }
function cart(shop, lines, p) {
  const box = el("section", null, "shop"), top = el("header"), words = el("div"), list = el("ul", null, "goods"), count = lines.reduce((t, l) => t + l.n, 0);
  words.append(el("h3", `${count} ${count === 1 ? "item" : "items"} from ${SHOPS[shop].name}`), el("p", `Change or swap anything here before you open the cart.${asked.pillMode && shop === "goodnessme.ca" ? "" : " " + SHOPS[shop].about}`));
  top.append(words); box.append(top, list);
  for (const l of lines) {
    const li = el("li"), pic = el("div", null, "pic"), buy = el("div", null, "buy"), why = el("div", l.c.good.slice(0, 3).join(", ").replace(/^./, x => x.toUpperCase()), "why"), alt = p.options[l.key].filter(c => c === l.c || p.mix || p.shops.includes(c.shop));
    if (l.c.img) pic.append(photo(l.c)); const tag = el("span", needFor(l.key, asked.h.country).label); tag.setAttribute("aria-hidden", "true"); pic.append(tag); if (ART[l.key]) pic.append(picture(ART[l.key])); // shown until there is a photo, and instead of one
    const note = [l.c.note, !asked.pillMode && asked.o.weeks > 1 && FREEZE.includes(l.key) ? "Freeze what you won't cook in a day or two." : ""].filter(Boolean).join(" "); if (note) why.append(el("i", note));
    const seal = ["ewg", "safer", "madesafe"].find(m => l.c.marks?.includes(m)); if (seal) why.append(out(`Check it on ${seal === "ewg" ? "EWG" : seal === "safer" ? "the EPA list" : "MADE SAFE"}`, checkLink(seal, l.key, l.c.name), "seal"));
    const b = (t, say, f, cls) => { const x = el("button", t, cls); x.type = "button"; x.setAttribute("aria-label", say); x.onclick = () => { const at = `${l.key}|${t}`; f(); show(); (document.querySelector(`[data-at="${at}"]`) || $("sum")).focus({ preventScroll: true }); }; x.dataset.at = `${l.key}|${t}`; return x; };
    const setN = n => { (changes.n ??= {})[l.key] = n; };
    buy.append(el("b", cash(l.c.price * l.n)), b("−", l.n > 1 ? "One fewer " + l.c.name : "Take out " + l.c.name, () => setN(l.n - 1)), el("span", l.n), b("+", "One more " + l.c.name, () => setN(l.n + 1)));
    li.append(pic, out(l.c.name.replace(/(\d) (\w+)$/, "$1\u00a0$2"), l.c.url, "nm"), why);
    if (alt.length > 1) buy.append(b("Swap", "Swap " + l.c.name, () => { const c = alt[(alt.indexOf(l.c) + 1) % alt.length]; (changes.swap ??= {})[l.key] = c.shop + c.id; if (changes.n) delete changes.n[l.key]; }, "swap"));
    li.append(buy); list.append(li);
  }
  return box;
}

// Food no cart can bring: the filling things first, with amounts, then vegetables.
const nearList = p => [...p.local].sort((a, b) => p.nearby.includes(b) - p.nearby.includes(a)).map(f => [f, p.much?.[f] || ""]);

/* A plain list to share or take to a shop. It holds food only, never allergies or health answers. */
function listText() {
  const o = { ...asked.o, budget: +$("slide").value, care: +on("care")[0], mix: on("mix")[0] === "1", picked }, p = (asked.pillMode ? planSupps : plan)(found, asked.h, o, changes, G), rows = [];
  for (const [shop, lines] of Object.entries(carts(p.lines))) { rows.push(SHOPS[shop].name, ...lines.map(l => `- ${l.n} × ${l.c.name}`), `Open this cart: ${cartLink(shop, lines)}`, ""); const top = lines.filter(l => l.later > 0); if (top.length) rows.push("Two weeks later", ...top.map(l => `- ${l.later} × ${l.c.name}`), `Open this cart then: ${cartLink(shop, top, "later")}`, ""); }
  if (p.local.length) rows.push("Buy nearby", ...nearList(p).map(([f, extra]) => `- ${f}${extra ? ` (${extra})` : ""}`), "");
  return rows.join("\n").trim();
}
$("copy").onclick = async () => { try { await navigator.clipboard.writeText(listText()); $("copy").textContent = "Copied"; } catch (e) { $("copy").textContent = "Couldn't copy"; } setTimeout(() => { $("copy").textContent = "Copy this list"; }, 2500); };
const near = { CA: ["CA", "US"], US: ["US", "CA"], GB: ["GB", "EU"] };
function guide() { // marks from the person's own part of the world come first
  const rank = m => { const i = near[place()].indexOf(m.from); return !m.from ? 1.5 : i < 0 ? 3 : i; };
  $("marks").replaceChildren(...[["home", "Home"], ["food", "Food"], ["supp", "Supplements"]].map(([at, name]) => { const d = el("div"); d.append(el("h3", name));
    for (const m of MARKS.filter(x => x.at.includes(at)).sort((a, b) => rank(a) - rank(b))) { const q = el("p"), label = m.label[0].toUpperCase() + m.label.slice(1); q.append(m.url ? out(label, m.url) : el("strong", label), m.from ? ` (${FROM[m.from]}). ` : ". ", m.means); d.append(q); } return d; }));
}

/* Feedback, and a payment link once there is one. Both are set in web/launch.json. */
$("feedback").href = LAUNCH.feedback;
if (LAUNCH.pay) { $("pay").href = LAUNCH.pay; $("pay").textContent = LAUNCH.pay_button; $("paynote").textContent = LAUNCH.pay_note; $("pay").hidden = $("paynote").hidden = false; }

/* Choosing dinners. The cart is worked out again from what's ticked, with no need to ask the shops a second time. */
const nights = o => o.weeks > 1 ? Infinity : o.dinners; // a longer shop can hold every dinner, and they take turns
const SHOWN = 12, KIND = { all: "All", ...KINDS, quick: "45 minutes or less" };
let shownDinners = [], can = [], lost = new Set(), kind = "all", every = false, turn = 0, drawn = ""; // can: the dinners this home can eat. lost: those these shops don't have the food for
for (const [v, text] of Object.entries(KIND)) { const l = el("label"), i = el("input"); i.type = "radio"; i.name = "kind"; i.value = v; i.id = "kind-" + v; i.checked = v === "all"; i.addEventListener("change", () => { kind = v; every = false; drawMenu(); history.replaceState(null, "", v === "all" ? "#recipes" : "#recipes/" + v); }); l.append(i, el("span", text)); $("kinds").append(l); }
document.querySelectorAll(".howmany").forEach(e => { e.textContent = MEALS.length; });
const quick = m => RECIPES[m.id].total <= 45;
function drawMenu() {
  const h = household(), q = $("rq").value.trim(), now = JSON.stringify([can.map(m => m.id), h, q, kind, every]);
  if (now !== drawn) { // the week's own dinners come first, and the order then stays put while someone is choosing
    drawn = now; const some = can.filter(m => (kind === "all" || (kind === "quick" ? quick(m) : m.kind === kind)) && (!q || matches(m, q))).sort((a, b) => shownDinners.includes(b.id) - shownDinners.includes(a.id)), list = every ? some : some.slice(0, SHOWN);
    $("menu").replaceChildren(...list.map((m, n) => card(m, h, n, openDish, choose)));
    $("found").textContent = some.length ? `${some.length} ${some.length === 1 ? "dinner" : "dinners"}${q ? ` with “${q}”` : ""}` : `Nothing with “${q}”${kind === "all" ? "" : " in this group"}. Try one food, such as chicken.`;
    $("showall").hidden = list.length === some.length; $("showall").textContent = `Show all ${some.length}`;
  }
  for (const m of can) { const box = $("dish-" + m.id); if (!box) continue; box.checked = shownDinners.includes(m.id); box.closest(".card").classList.toggle("lost", lost.has(m.id)); $("good-" + m.id).textContent = lost.has(m.id) ? "These shops don't have all its food today." : `${RECIPES[m.id].total} minutes. ${m.good}.`; }
}
function serve(p) { // p: the filled plan, or null before filling
  const h = household(), o = options(), nightly = []; can = dinnersFor(G, h); $("title").textContent = `${SPANS[o.span][0]} of healthy food, sorted.`;
  const mine = picked ? (x => p ? x.filter(m => p.meals.includes(m) || !p.fits.includes(m.id)) : o.weeks > 1 ? x : x.slice(0, o.dinners))(can.filter(m => picked.includes(m.id))) : p ? [...new Set(p.meals)] : can.slice(0, Math.min(o.dinners, AUTO));
  shownDinners = mine.map(m => m.id); lost = new Set(p ? can.filter(m => !p.fits.includes(m.id)).map(m => m.id) : []); for (let i = 0; mine.length && i < o.dinners; i++) nightly.push(mine[i % mine.length]);
  drawMenu(); const few = mine.slice(0, 4), key = JSON.stringify([mine.map(m => m.id), h]);
  if ($("homecards").dataset.key !== key) { $("homecards").dataset.key = key; $("homecards").replaceChildren(...few.map((m, n) => card(m, h, n, openDish))); $("shopcards").replaceChildren(...mine.map((m, n) => card(m, h, n, openDish))); }
  $("shopdinners").hidden = !mine.length;
  const n = mine.length, per = Math.round(o.dinners / o.weeks), also = on("also").map(k => NAMES.also[k].toLowerCase()).join(" and "), b = balance(G, h, nightly, o), unit = o.weeks > 1 ? " a week" : "";
  $("weektop").textContent = n ? `${n} ${n === 1 ? "dinner" : "dinners"}` : "My week";
  $("cooknote").textContent = n ? `${n} ${n === 1 ? "dinner" : "dinners"} ${picked ? "chosen" : "picked for you"}${n < o.dinners ? `, taking turns over ${o.weeks > 1 ? SPANS[o.span][1] : `${per} nights`}` : ""}.${also ? ` Your cart covers ${also} too.` : ""}` : `No dinners chosen.${also ? ` Your cart still covers ${also}.` : ""}`;
  const say = { fish: "fish", meat: "chicken or beef", eggs: "eggs or tofu", beans: "beans or lentils" }, hidden = MEALS.length - can.length;
  $("weeknote").textContent = [n && `${Object.keys(KINDS).filter(k => b.kinds[k]).map(k => `${say[k]} ${b.kinds[k] === 1 ? "once" : b.kinds[k] === 2 ? "twice" : `${b.kinds[k]} times`}`).join(", ").replace(/^./, x => x.toUpperCase())}${unit}, and ${b.plants} different plants.`,
    b.oily > 2 && "That's a lot of oily fish. The NHS says no more than two portions a week for girls, and for women who are pregnant, breastfeeding or may have a baby one day.", hidden > 0 && `${hidden} ${hidden === 1 ? "dinner is" : "dinners are"} hidden because of what you keep out.`].filter(Boolean).join(" ");
  $("weekstop").textContent = ""; $("picknone").hidden = !n; $("go2").hidden = !n && !on("also").length; $("go2").textContent = p ? "See my cart" : "Fill my cart with these";
}
function choose(id, yes) {
  const o = options();
  if (yes && shownDinners.length >= nights(o)) { const box = $("dish-" + id); if (box) box.checked = false; $("weekstop").textContent = `You have ${o.dinners === 1 ? "your 1 dinner" : `${o.dinners} dinners`} already. Take one out first, then add this one.`; $("week").scrollIntoView({ block: "center" }); return false; }
  setPicks(yes ? [...shownDinners, id] : shownDinners.filter(x => x !== id), [id]); return true;
}
function setPicks(list, moved) {
  picked = list; // amounts set by hand for these foods start again, so the cart really matches the dinners
  for (const m of MEALS.filter(x => moved.includes(x.id))) for (const k of [...Object.keys(m.use), ...m.fresh.map(f => FRESH[f][0])]) if (changes.n) delete changes.n[k];
  save(); if (!$("result").hidden) show(); else preview();
}
$("picknone").onclick = () => { setPicks([], shownDinners); $("pickforme").focus(); };
// Another week: about the same mix of fish, meat, eggs and beans, from further down each list.
$("pickforme").onclick = () => {
  const o = options(), want = Math.min(Math.round(o.dinners / o.weeks) * Math.min(2, Math.ceil(o.weeks)), can.length), by = Object.fromEntries(Object.keys(KINDS).map(k => [k, can.filter(m => m.kind === k && !lost.has(m.id))])), order = ["fish", "beans", "meat", "eggs", "beans", "meat", "fish"], list = []; turn++;
  for (let i = 0; list.length < want && i < 99; i++) { const some = by[order[i % order.length]]; if (!some.length) continue; const m = some[(turn * 2 + Math.floor(i / order.length) * 2 + order.slice(0, i % order.length).filter(k => k === order[i % order.length]).length) % some.length]; if (!list.includes(m.id)) list.push(m.id); else { const other = some.find(x => !list.includes(x.id)); if (other) list.push(other.id); } }
  drawn = ""; setPicks(list, MEALS.map(m => m.id));
};
$("go2").onclick = () => { go("shop"); if ($("result").hidden) fill(); else $("sum").focus(); };
$("showall").onclick = () => { every = true; const at = $("menu").children.length; drawMenu(); $("menu").children[at]?.querySelector("h3 button").focus(); };
$("rq").addEventListener("input", () => { every = false; drawMenu(); }); $("rfind").addEventListener("submit", e => { e.preventDefault(); $("rq").blur(); });
function openDish(id) {
  const m = MEALS.find(x => x.id === id), d = $("dish"), label = () => { const yes = shownDinners.includes(id); $("dishadd").textContent = yes ? "Take out of my week" : "Add to my week"; $("dishadd").classList.toggle("in", yes); };
  $("dishbody").replaceChildren(drawRecipe(m, household(), options().people)); label(); $("dishadd").onclick = () => { if (choose(id, !shownDinners.includes(id))) label(); else $("dishadd").textContent = "Your week is full. Take one out first."; };
  document.body.classList.add("reading"); d.showModal(); d.scrollTop = 0; $("dishhead").focus({ preventScroll: true });
}
$("dishshut").onclick = () => $("dish").close(); $("dish").addEventListener("close", () => document.body.classList.remove("reading")); $("dish").addEventListener("click", e => { if (e.target === $("dish")) $("dish").close(); });
function preview() {
  if (supps()) { $("title").textContent = "Supplements, checked and in your cart."; return; }
  serve(null);
}

/* Remembering, only if asked */
const FIELDS = ["people", "span", "dinners", "budget", "other", "country", ], GROUPS = ["switches", "choices", "who", "about", "also", "home", "supps"];
function save() { try { if (!$("keep").checked) return localStorage.removeItem("shopper"); localStorage.setItem("shopper", JSON.stringify({ f: Object.fromEntries(FIELDS.map(f => [f, $(f).value])), g: Object.fromEntries(GROUPS.map(g => [g, on(g)])), d: picked })); } catch (e) { /* storage is off, so nothing is kept */ } }
try { const s = JSON.parse(localStorage.getItem("shopper")); if (s) { $("keep").checked = true; for (const f of FIELDS) if (typeof s.f?.[f] === "string") $(f).value = s.f[f]; for (const g of GROUPS) document.querySelectorAll(`input[name=${g}]`).forEach(i => { i.checked = (s.g?.[g] || []).includes(i.value); }); if (Array.isArray(s.d)) picked = MEALS.map(m => m.id).filter(id => s.d.includes(id)); } } catch (e) { /* start fresh */ }

const LEADS = { food: $("lead").textContent, supps: "Pick what you're after. It finds the products, checks the strength, the label and your allergies, then fills your carts." }, budgets = { food: 250, supps: 100 };
let was = "food", span = 1, home = "CA";
const inPounds = c => c === "GB";
function setMode() {
  const m = mode(); if (m !== was) { budgets[was] = $("budget").value; $("budget").value = budgets[m]; was = m; }
  document.querySelectorAll("[data-mode]").forEach(e => { e.hidden = e.dataset.mode !== m; });
  $("lead").textContent = LEADS[m];
  $("extralabel").textContent = m === "supps" ? "Other allergies and choices" : "Children, pregnancy, other allergies, extras"; $("slidelabel").textContent = m === "supps" ? "Budget" : `Budget for ${SPANS[$("span").value][1]}`; $("fields").classList.toggle("few", m === "supps");
}
function changed() {
  const s = +$("span").value; if (s !== span) { if (!supps()) $("budget").value = Math.round(num("budget", 30, 6000) * s / span / 10) * 10; span = s; } // a longer shop needs a bigger budget
  if (inPounds(place()) !== inPounds(home)) { const by = inPounds(place()) ? .64 : 1 / .64, to = v => Math.max(30, Math.round(v * by / 5) * 5); $("budget").value = to(num("budget", 30, 6000)); for (const m of ["food", "supps"]) if (m !== mode()) budgets[m] = to(+budgets[m]); } // pounds go further than dollars
  home = place(); $("sign").textContent = sign(); setMode(); guide(); drawBasics();
  for (const k of Object.keys(NAMES.home)) $("home-" + k).nextElementSibling.textContent = place() === "GB" && UK[k]?.label || NAMES.home[k];
  const o = others(); $("otherNote").textContent = o.unsure.length ? o.unsure.join(" ") : "Separate foods with commas."; $("otherNote").classList.toggle("alert", o.stop);
  $("otherFix").replaceChildren(...o.fix.map(([w, s]) => { const b = el("button", s ? `Change it to ${s}` : `Yes, “${w}” is right`); b.type = "button"; b.onclick = () => { if (s) $("other").value = $("other").value.split(",").map(x => x.trim() === w ? s : x.trim()).join(", "); else sure.add(w.toLowerCase()); changed(); $("other").focus(); }; return b; }));
  if (!$("result").hidden) { $("status").textContent = "You changed something. Fill the carts again to update them."; $("result").hidden = $("bar").hidden = $("cartnow").hidden = true; }
  preview();
}
document.querySelectorAll("[data-by]").forEach(b => { b.onclick = () => { const i = $(b.dataset.for); i.value = Math.min(+i.max, Math.max(+i.min, (+i.value || 0) + +b.dataset.by)); changed(); }; });
$("house").addEventListener("input", changed); $("keep").addEventListener("change", save); $("house").addEventListener("input", () => { document.querySelectorAll(".askhere").forEach(e => e.classList.remove("askhere")); $("status").classList.remove("alert"); }, true);
$("house").addEventListener("submit", e => { e.preventDefault(); fill(); }); $("agree").addEventListener("change", () => { if (waiting && $("agree").checked) fill(); });
$("slide").addEventListener("input", show); $("care").addEventListener("input", show); $("mix").addEventListener("input", show);
span = +$("span").value; home = place(); changed();

/* The parts of the site. Each has its own address, such as #recipes/fish, so links and the back button work. */
const VIEWS = { home: "healthy food for your home, sorted", shop: "Household Shopper", recipes: "recipes", supplements: "supplements" };
let view = "";
function go(to) { if (location.hash !== "#" + to) history.pushState(null, "", "#" + to); visit(); }
function visit(first) {
  const [a, b] = location.hash.slice(1).split("/"), at = a === "cook" ? "recipes" : a || "home"; if (!VIEWS[at]) { if (first === true || !view) turnTo("shop"); document.getElementById(a)?.scrollIntoView(); return; }
  const want = at === "supplements" ? "supps" : at === "shop" ? "food" : mode(); if (at === "recipes" || at === "home" ? supps() : mode() !== want) { $("mode-" + (at === "supplements" ? "supps" : "food")).checked = true; changed(); }
  if (at === "recipes") { kind = KIND[b] ? b : "all"; $("kind-" + kind).checked = true; every = false; drawn = ""; drawMenu(); }
  turnTo(at); document.querySelectorAll(".drop[open]").forEach(d => { d.open = false; });
  if (first !== true) { scrollTo({ top: 0, behavior: "instant" }); ({ home: $("homehead"), recipes: $("cookhead") }[at] || $("title")).focus({ preventScroll: true }); }
}
function turnTo(at) {
  view = at; document.querySelectorAll("[data-view]").forEach(e => e.classList.toggle("away", !e.dataset.view.split(" ").includes(at))); document.title = `${BRAND}: ${VIEWS[at]}`;
  for (const [id, v] of [["nav-food", "shop"], ["nav-recipes", "recipes"], ["nav-supps", "supplements"]]) if (v === at) $(id).setAttribute("aria-current", "page"); else $(id).removeAttribute("aria-current");
}
addEventListener("hashchange", visit); addEventListener("popstate", visit); visit(true);
document.addEventListener("click", e => { const a = e.target.closest?.("a[href^='#']"); if (a && a.hash === location.hash) visit(); document.querySelectorAll(".drop[open]").forEach(d => { if (!d.contains(e.target)) d.open = false; }); if (!$("find").contains(e.target)) $("hits").hidden = true; });
document.addEventListener("keydown", e => { if (e.key !== "Escape") return; const d = document.querySelector(".drop[open]"); if (d) { d.open = false; d.firstElementChild.focus(); } if (!$("hits").hidden) { $("hits").hidden = true; $("q").focus(); } });

/* Search at the top. It looks through this page only, so nothing typed here leaves the device. */
const PAGES = [["Eating well, made simple", "guides/eating-well.html", "food guide healthy habits fibre vegetables olive oil sugar organic seed oils children functional medicine"], ["How to choose a supplement", "guides/not-all-supplements-are-equal.html", "supplements vitamins seals nsf usp ifos quality fake tested"], ["Questions and answers", "guides/questions.html", "help shops delivery cost free privacy allergies account pay order"], ["About us", "guides/about.html", "about who made doctor contact"]];
function seek() {
  const q = $("q").value.trim(), box = $("hits"); if (q.length < 2) { box.hidden = true; return; }
  const row = (type, text, to) => { const b = el(typeof to === "string" ? "a" : "button"); b.append(el("small", type), text); if (typeof to === "string") b.href = to; else { b.type = "button"; b.onclick = to; } return b; }, low = q.toLowerCase(), shut = f => () => { box.hidden = true; f(); };
  const dishes = can.filter(m => matches(m, q)), pills = Object.values(SUPPS).filter(s => s.label.toLowerCase().includes(low)), pages = PAGES.filter(([a, , w]) => `${a} ${w}`.toLowerCase().includes(low));
  const rows = [...dishes.slice(0, 4).map(m => row("Recipe", nameIn(m, place()), shut(() => openDish(m.id)))), ...(dishes.length > 4 ? [row("Recipes", `See all ${dishes.length} with “${q}”`, shut(() => all(q)))] : []), ...pills.slice(0, 3).map(s => row("Supplement", s.label, "#supplements")), ...pages.slice(0, 2).map(([a, href]) => row("Guide", a, href))];
  box.replaceChildren(...(rows.length ? rows : [el("p", `Nothing for “${q}”. Try one food, such as salmon.`)])); box.hidden = false;
}
function all(q) { go("recipes"); $("rq").value = q; drawMenu(); }
$("q").addEventListener("input", seek); $("q").addEventListener("focus", seek); $("hits").addEventListener("click", e => { if (e.target.closest("a")) $("hits").hidden = true; });
$("find").addEventListener("submit", e => { e.preventDefault(); $("hits").hidden = true; const q = $("q").value.trim(); if (q) all(q); });
// The bar at the bottom is only there while the open buttons are out of sight, so there is never more than one.
new IntersectionObserver(([e]) => $("bar").classList.toggle("off", e.isIntersecting)).observe($("open"));
