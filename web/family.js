/* Healthy kids, and the Discover page. Both are lists in this page, so choosing here tells nobody anything. */
const SEASONS = ["spring", "summer", "autumn", "winter"], PLACES = { home: "At home", "garden or balcony": "Garden or balcony", park: "Park", farm: "Farm", "shop or market": "Shop or market", woods: "Woods", beach: "Beach" }, COSTS = { free: "Free", low: "Costs a little", some: "Costs some money" }, HOWSURE = { good: "Good evidence", some: "Some evidence", early: "Early evidence", "just for fun": "Just for fun" };
const youngest = t => +(/\d+/.exec(t)?.[0] ?? 0);
function picks(box, name, list, chosen, done) { box.replaceChildren(...list.map(([v, t]) => { const l = el("label"), i = el("input"); i.type = "radio"; i.name = name; i.value = v; i.checked = v === chosen; i.onchange = () => done(v); l.append(i, el("span", t)); return l; })); }
let doWhere = "", ideaNow = 0;
function activityCard(x) {
  const li = el("li", null, "idea"), why = el("p", null, "why2"); li.append(el("p", `${PLACES[x.where]}. ${x.ages === "any age" ? "Any age" : `Ages ${x.ages}`}. ${COSTS[x.cost]}.`, "when"), el("h3", x.name), el("p", x.do));
  why.append(el("b", HOWSURE[x.sure]), ". ", x.why.replace(/^Just for fun[.,]? ?/, "").replace(/^./, c => c.toUpperCase()), " "); if (x.source) why.append(out("Source", x.source)); li.append(why, el("p", x.safe, "safe2"));
  if (x.to) { const a = el("a", x.to.startsWith("#dish") ? "See the recipe" : "Find the food"); a.href = x.to; const p = el("p"); p.append(a); li.append(p); } return li;
}
function drawKids() {
  picks($("dowhere"), "dowhere", [["", "Anywhere"], ...Object.entries(PLACES)], doWhere, v => { doWhere = v; drawKids(); });
  const age = +$("doage").value, when = $("dowhen").value, rows = ACTIVITIES.activities.filter(x => (!doWhere || x.where === doWhere) && (!age || youngest(x.ages) <= age) && (!when || x.season.includes("any") || x.season.includes(when)));
  $("dosay").textContent = rows.length ? `${rows.length} ${rows.length === 1 ? "idea" : "ideas"}` : "Nothing matches. Try another place or season."; $("ideas").replaceChildren(...rows.map(activityCard));
  $("farms").replaceChildren(...ACTIVITIES.finders.filter(f => f.country === { CA: "Canada", US: "USA", GB: "UK" }[place()]).map(f => { const li = el("li"); li.append(out(f.name, f.url), `. ${f.say}`); return li; }));
}
for (const id of ["doage", "dowhen"]) $(id).addEventListener("change", drawKids);
$("dosurprise").onclick = () => { const all = [...$("ideas").children]; if (!all.length) return; ideaNow = (ideaNow + 1 + Math.floor(Math.random() * Math.max(1, all.length - 1))) % all.length; all.forEach((x, i) => x.classList.toggle("lucky", i === ideaNow)); all[ideaNow].scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); $("dosay").textContent = `How about this: ${all[ideaNow].querySelector("h3").textContent.toLowerCase()}?`; };

let found4 = "things", thingKind = "";
const TABS4 = { things: "Clever things", science: "Science to watch", reads: "Good reads", places: "Get out and join in" }, BANDS = { free: "Free", low: "Low cost", middle: "Mid price", high: "Pricey" }, HERE = () => ({ CA: "Canada", US: "USA", GB: "UK" }[place()]);
const pill4 = (t, cls) => el("span", t, "pill4" + (cls ? " " + cls : ""));
function findCard(title, url, when, lines, honest, extra) { const li = el("li", null, "idea"), h = el("h3"); h.append(url ? out(title, url) : title); li.append(el("p", when, "when"), h, ...lines.filter(Boolean).map(t => el("p", t))); if (honest) { const p = el("p", null, "safe2"); p.append(el("b", "Worth knowing: "), honest); li.append(p); } for (const x of extra || []) if (x) li.append(x); return li; }
function drawDiscover(part) {
  if (TABS4[part]) found4 = part; else if (part === "") found4 = "things";
  $("disctabs").replaceChildren(...Object.entries(TABS4).map(([k, t]) => { const a = el("a", t); a.href = "#discover/" + k; if (k === found4) a.setAttribute("aria-current", "page"); return a; })); { const tabs = $("disctabs"), at = tabs.querySelector("[aria-current]"); tabs.scrollLeft = at.offsetLeft - tabs.offsetLeft - 20; }
  const D = DISCOVER, say = { things: "Well-made objects and bright ideas that help with good food, fresh air and less plastic. Most aren’t in our carts, and nobody pays us to show them.", science: "New ideas that researchers are excited about, what human studies show so far, and what isn’t known yet. Early science often changes its mind. We read each paper’s summary, and no doctor has checked these notes yet. They’re for interest, not advice about you.", reads: "Magazines, newsletters and podcasts worth a quiet half hour.", places: "Retreats and breaks for tired parents, and things going on near you that are good for body and mind." }; $("discsay").textContent = say[found4]; $("discmore").replaceChildren(); $("disckinds").hidden = found4 !== "things"; $("disc2").hidden = found4 !== "places"; let cards = [];
  if (found4 === "things") {
    const here = D.things.filter(x => x.countries.includes(place()) && !(x.closes && x.closes < new Date().toISOString().slice(0, 10))), kinds = [...new Set(here.map(x => x.group))]; if (!kinds.includes(thingKind)) thingKind = ""; picks($("disckinds"), "disckind", [["", "All"], ...kinds.map(k => [k, k])], thingKind, v => { thingKind = v; drawDiscover(); });
    cards = here.filter(x => !thingKind || x.group === thingKind).sort((a, b) => !!b.quirky - !!a.quirky).map(x => findCard(x.name, x.url, `${x.group}. ${BANDS[x.cost]}`, [x.what, x.why], x.honest, [x.stage && el("p", `Raising money. ${x.stage}`, "stage")]));
    $("discmore").append(el("h2", "See what’s new today"), el("p", "These open a live search, newest first. We haven’t checked what you’ll find.", "under"), list4(D.searches));
  } else if (found4 === "science") cards = D.science.map(x => { const src = el("p", null, "why2"); src.append("Read: "); x.papers.forEach((p, i) => src.append(i ? ", " : "", out(`${p.journal}, ${p.year}`, p.url))); const live = el("p"); live.append(out("See the newest studies", x.latest)); return findCard(x.name, "", x.stage.replace(/^./, c => c.toUpperCase()), [x.in_short, `So far: ${x.so_far}`, `What you can do now: ${x.food_first}`], x.not_yet, [src, live]); });
  else if (found4 === "reads") cards = D.reads.map(x => findCard(x.name, x.url, `${x.kind.replace(/^./, c => c.toUpperCase())}. ${x.free === true ? "Free" : x.free === false ? "Paid" : "Some free"}`, [x.what], x.honest));
  else { cards = D.places.filter(x => x.country === HERE()).map(x => findCard(x.name, x.url, `${x.region}. ${BANDS[x.cost]}`, [x.what, x.for && `For ${x.for.replace(/^./, c => c.toLowerCase())}.`], x.honest)); $("discjoin").replaceChildren(...D.community.filter(x => x.countries.includes(place())).map(x => findCard(x.name, x.url, BANDS[x.cost], [x.what, x.why]))); }
  $("discs").className = "ideas"; $("discs").replaceChildren(...cards);
}
const list4 = rows => { const ul = el("ul", null, "links2"); ul.append(...rows.map(x => { const li = el("li"); li.append(out(x.name, x.url), x.say ? `. ${x.say}` : ""); return li; })); return ul; };
$("tosurprise").onclick = e => { e.preventDefault(); $("doshead").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); };
