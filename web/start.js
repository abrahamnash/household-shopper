/* Runs last: shows the right part of the site, then the menus and the search. */
span = +$("span").value; home = place(); changed();

/* The parts of the site. Each has its own address, such as #recipes/fish, so links and the back button work. */
const VIEWS = { home: "healthy food and safer basics for your home", shop: "Household Shopper", recipes: "recipes", supplements: "supplements", aisle: "the aisles", check: "health check", basket: "your basket", ways: "ways of eating", practitioners: "find a practitioner", research: "research library", kids: "healthy kids", discover: "discover" };
let view = "";
const filled = {}; // the last weekly shop and the last supplements, so looking at one doesn't lose the other
function go(to) { if (location.hash !== "#" + to) history.pushState(null, "", "#" + to); visit(false); }
const now = () => JSON.stringify([homeKey(), household(), options()]);
function swapTo(want) { // "food" or "supps"
  if (mode() === want) return; if (found && asked && !$("result").hidden) filled[mode()] = { found, asked, changes, at: now() };
  $("mode-" + want).checked = true; changed(); const f = filled[want]; $("go").textContent = "Fill my basket";
  if (f && f.at === now()) { ({ found, asked, changes } = f); $("slide").min = want === "supps" ? 10 : 40; $("slide").max = Math.max(want === "supps" ? 150 : 300, Math.ceil(asked.o.budget * 2 / 50) * 50); $("slide").value = asked.o.budget; $("status").textContent = ""; $("go").textContent = "Fill my basket again"; show(); }
}
let lastAt = null, pressed = false; // pressed: a link was used, so this isn't the back button
const spots = {}; // how far down each part was, for coming back to it
history.scrollRestoration = "manual";
addEventListener("scroll", () => { if (lastAt != null && !$("dish").open) spots[lastAt] = scrollY; }, { passive: true });
function moved() { if (location.hash === lastAt) { pressed = false; return; } const back = !pressed; pressed = false; visit(false, back); }
function visit(first, back) {
  const was = lastAt, hash = location.hash; lastAt = hash;
  const [a, b, c] = hash.slice(1).split("/"), dish = a === "dish" && MEALS.some(m => m.id === b) && b, at = a === "cook" || dish ? "recipes" : a === "search" ? "home" : a || "home";
  if ($("dish").open && !dish) $("dish").close();
  if (!dish && was?.startsWith("#dish/") && dishOver && first !== true) { dishOver = false; return; } // back from a recipe: what's behind it never changed
  if (dish && view && first !== true) { openDish(dish); return; }
  if (!VIEWS[at] || at === "aisle" && !AISLES[b]) { if (first === true || !view) turnTo(document.getElementById(a) ? "shop" : "home"); document.getElementById(a)?.scrollIntoView(); return; }
  waiting = false; document.querySelectorAll(".askhere").forEach(e => e.classList.remove("askhere"));
  if (at === "supplements") swapTo("supps"); else if (["shop", "recipes", "home", "check", "ways"].includes(at)) swapTo("food");
  if (at === "recipes") { kind = KIND[b] && !dish ? b : "all"; $("kind-" + kind).checked = true; every = false; drawn = ""; drawMenu(); }
  const slot = $(at === "basket" ? "termsbag" : "termsshop"), terms = document.querySelector(".terms"); if (terms.parentElement !== slot) slot.append(terms); // one notice and one tick, wherever it's needed
  turnTo(at, b, c); document.querySelectorAll(".drop[open],.burger[open]").forEach(d => { d.open = false; });
  if (at === "check") checkAt(b); if (at === "aisle") drawAisle(b, c); if (at === "basket") drawBag(); if (at === "ways") drawWays(); if (at === "practitioners") drawClinics(); if (at === "research") drawPapers(b || ""); if (at === "kids") drawKids(); if (at === "discover") drawDiscover(b || ""); if (at === "home") homeRow(); drawKeeps();
  if (first !== true) { ({ home: $("homehead"), recipes: $("cookhead"), aisle: $("aislehead"), check: [$("checkhead"), $("askhead"), $("endhead")].find(e => !e.closest("[hidden]")), basket: $("baghead"), ways: $("wayshead"), practitioners: $("clinhead"), research: $("paperhead"), kids: $("kidshead"), discover: $("dischead") }[at] || $("title")).focus({ preventScroll: true }); const y = back && spots[hash] || 0; scrollTo({ top: y, behavior: "instant" }); if (y) requestAnimationFrame(() => scrollTo({ top: y, behavior: "instant" })); }
  if (dish) openDish(dish); if (a === "search") $("q").focus();
}
function turnTo(at, b, c) {
  const cat = at === "aisle" && CATS.find(x => x.aisle === b && x.slug === c);
  view = at; document.querySelectorAll("[data-view]").forEach(e => e.classList.toggle("away", !e.dataset.view.split(" ").includes(at))); document.title = `${cat ? cat.name : at === "aisle" ? AISLES[b].name : VIEWS[at].replace(/^./, x => x.toUpperCase())} | ${BRAND}`;
  const here = at === "aisle" ? b : at === "ways" ? "recipes" : ["check", "practitioners", "research"].includes(at) ? "clinic" : ["kids", "discover"].includes(at) ? "journal" : at; document.querySelectorAll("[data-nav]").forEach(e => { if (e.dataset.nav === here) e.setAttribute("aria-current", "page"); else e.removeAttribute("aria-current"); });
}
// The back button can bring back an old copy of this page. If the choices or the basket have changed since, it starts again from the saved ones.
addEventListener("pageshow", e => { if (!e.persisted) return; try { if (sessionStorage.getItem("home") !== homeText() || sessionStorage.getItem("basket") !== bagText()) location.reload(); } catch (x) { location.reload(); } });
addEventListener("hashchange", moved); addEventListener("popstate", moved); visit(true); countBag();
document.addEventListener("click", e => { const a = e.target.closest?.("a[href^='#']"); if (a && a.hash === location.hash) visit(false); else if (a) pressed = true; document.querySelectorAll(".drop[open],.burger[open]").forEach(d => { if (!d.contains(e.target)) d.open = false; }); if (!$("find").contains(e.target)) $("hits").hidden = true; });
document.addEventListener("keydown", e => { if (e.key !== "Escape") return; const d = [...document.querySelectorAll(".drop[open],.burger[open]")].pop(); if (d) { d.open = false; d.firstElementChild.focus(); } if (!$("hits").hidden) { $("hits").hidden = true; $("q").focus(); } });
document.querySelectorAll(".drop").forEach(d => d.addEventListener("focusout", e => { if (e.relatedTarget && !d.contains(e.relatedTarget) && !d.closest(".burger")) d.open = false; }));
document.querySelectorAll("[data-shut]").forEach(b => { b.onclick = () => b.closest("dialog").close(); });
// On a computer the menus open as the pointer rests on them, and a click still works.
if (matchMedia("(hover: hover) and (min-width: 1001px)").matches) document.querySelectorAll(".main .drop").forEach(d => { d.addEventListener("mouseenter", () => { document.querySelectorAll(".main .drop[open]").forEach(o => { o.open = false; }); d.open = true; }); d.addEventListener("mouseleave", () => { d.open = false; }); d.firstElementChild.addEventListener("click", e => { if (e.detail) e.preventDefault(); }); });

/* Search at the top. It looks through this page only, so nothing typed here leaves the device. */
const catOf = k => CATS.find(c => c.keys.includes(k));
const PAGES = [["Ways of eating", "#ways", "mediterranean mark hyman bryan johnson pegan blueprint blue zones plants diet style " + WAYS.map(w => `${w.name} ${w.person}`).join(" ").toLowerCase()], ["Tested: what’s really in it", "guides/tested.html", "tested tests heavy metals lead cadmium arsenic mercury plastic microplastics chocolate rice tuna cinnamon protein baby food"], ["Find a practitioner", "#practitioners", "find doctor clinic practitioner functional medicine integrative near me consultation"], ["Healthy kids", "#kids", "kids children family things to do activities farm mud garden fussy lunchbox vitamins sleep"], ["Children’s vitamins: official advice", "guides/kids-vitamins.html", "children kids baby vitamin d iron multivitamin drops omega probiotic"], ["Eat well when you’re out: a map", "map.html", "map near me restaurant cafe eating out travel coffee takeaway on the go"], ["Discover", "#discover", "discover new inventions kickstarter kettle umbrella magazine podcast retreat community parkrun akkermansia probiotic microbiome gut"], ["Research library", "#research", "research studies papers evidence science trials " + TOPICS.join(" ").toLowerCase()], ["Clinic, coming soon", "guides/clinic.html", "clinic consultation appointment pre-consult booking"], ["How we choose", "guides/how-we-choose.html", "standards rules ewg marks choose"], ["Shops and makers", "guides/makers.html", "shops brands makers delivery"], ...READS.map(r => [r.title, `journal/${r.slug}.html`, r.words]), ["Eating well, made simple", "guides/eating-well.html", "food guide healthy habits fibre vegetables olive oil sugar organic seed oils children functional medicine"], ["How to choose a supplement", "guides/not-all-supplements-are-equal.html", "supplements vitamins seals nsf usp ifos quality fake tested"], ["Questions and answers", "guides/questions.html", "help shops delivery cost free privacy allergies account pay order"], ["About us", "guides/about.html", "about who made doctor contact"]];
function seek() {
  const q = $("q").value.trim(), box = $("hits"); if (q.length < 2) { box.hidden = true; return; }
  const row = (type, text, to) => { const b = el(typeof to === "string" ? "a" : "button"); b.append(el("small", type), text); if (typeof to === "string") b.href = to; else { b.type = "button"; b.onclick = to; } return b; }, low = q.toLowerCase(), shut = f => () => { box.hidden = true; f(); };
  const dishes = can.filter(m => matches(m, q)), kinds = Object.entries(NEEDS).filter(([k, n]) => catOf(k) && (needFor(k, place()).label + " " + n.label).toLowerCase().includes(low)), cats = CATS.filter(c => c.name.toLowerCase().includes(low)), makers = MAKERS.filter(m => m.name.toLowerCase().includes(low) && m.countries.includes(place())), pages = PAGES.filter(([a, , w]) => `${a} ${w}`.toLowerCase().includes(low));
  const rows = [...cats.slice(0, 2).map(c => row("Aisle", c.name, "#" + c.to)), ...kinds.slice(0, 4).map(([k]) => row("Shop", needFor(k, place()).label, "#" + catOf(k).to)), ...makers.slice(0, 2).map(m => row("Maker", m.name, "#" + (CATS.find(c => c.aisle === m.aisle && c.name === m.cat) || { to: "aisle/" + m.aisle }).to)), ...dishes.slice(0, 4).map(m => row("Recipe", nameIn(m, place()), shut(() => openDish(m.id)))), ...(dishes.length > 4 ? [row("Recipes", `See all ${dishes.length} with “${q}”`, shut(() => all(q)))] : []), ...pages.slice(0, 2).map(([a, href]) => row("Read", a, href))];
  box.replaceChildren(...(rows.length ? rows : [el("p", `Nothing for “${q}”. Try one food, such as salmon.`)])); box.hidden = false;
}
function all(q) { go("recipes"); $("rq").value = q; drawMenu(); }
$("q").addEventListener("input", seek); $("q").addEventListener("focus", seek); $("hits").addEventListener("click", e => { if (e.target.closest("a")) $("hits").hidden = true; });
$("find").addEventListener("submit", e => { e.preventDefault(); $("hits").hidden = true; const q = $("q").value.trim(); if (!q) return; seek(); const top = $("hits").querySelector("a,button"); if (can.some(m => matches(m, q)) && !["Aisle", "Shop"].includes(top?.firstChild.textContent)) all(q); else if (top) { $("hits").hidden = true; top.click(); } else $("hits").hidden = false; });
// The bar at the bottom is only there while the open buttons are out of sight, so there is never more than one.
new IntersectionObserver(([e]) => $("bar").classList.toggle("off", e.isIntersecting)).observe($("open"));
