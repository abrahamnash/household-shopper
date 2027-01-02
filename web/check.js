/* The health check. Answers live in this page's memory only: they're never saved, sent or put in an address. */
const SCALE = ["Hardly ever", "Now and then, and it’s mild", "Now and then, and it bothers me", "Often, but I get by", "Often, and it gets in my way"];
let areas = [], step = 0, answers = {}, outcome = null;
const WHO = [["nhs.uk", "NHS"], ["ods.od.nih.gov", "US National Institutes of Health"], ["cdc.gov", "CDC"], ["canada.ca", "Health Canada"]];
const TWIN = { sardinerice: "sardine", chickencauli: "chicken", eggrice: "paneggs", beeflentil: "ragu" }, face = id => TWIN[id] || id; // dinners that share a photo
const areaOf = id => CHECK.find(a => a.id === id);
function startCheck() {
  $("check-expect").checked = expecting(homeFor(true)); $("check-med").checked = homeFor(true).people[0].takes_medicine;
  $("areas").replaceChildren(...CHECK.map(a => { const l = el("label", null, "areapick"), i = el("input"); i.type = "checkbox"; i.value = a.id; i.name = "area"; i.addEventListener("change", sayAreas); l.append(i, el("span", a.name)); return l; })); sayAreas();
}
function sayAreas() { const ids = on("area"), n = asksIn(ids); $("wholesay").textContent = `All 12 areas, ${asksIn(CHECK.map(a => a.id))} quick taps. About 10 minutes, and you can skip any.`; $("checkgo").disabled = !ids.length; $("checkgo").textContent = ids.length ? `Start, ${n} short questions` : "Choose at least one"; }
const asksIn = ids => ids.reduce((t, id) => t + areaOf(id).q.length + (areaOf(id).life ? 1 : 0), 0);
function showCheck(part) { if (view !== "check") return; for (const p of ["checkpick", "checkask", "checkend"]) $(p).hidden = p !== part; scrollTo({ top: 0, behavior: "instant" }); $({ checkpick: "checkhead", checkask: "askhead", checkend: "endhead" }[part]).focus({ preventScroll: true }); }
function question(name, text, options, cls) {
  const f = el("fieldset", null, "ask " + cls), row = el("div", null, "opts"); f.append(el("legend", text));
  options.forEach((o, v) => { const l = el("label"), i = el("input"); i.type = "radio"; i.name = "q-" + name; i.checked = answers[name] === v; i.addEventListener("change", () => { answers[name] = v; urgent(); }); l.append(i, el("span", o)); row.append(l); }); f.append(row); return f;
}
function drawStep() {
  const a = areaOf(areas[step]); $("askhead").textContent = a.name; $("askwhere").textContent = `Part ${step + 1} of ${areas.length}. Think about the last month. Skip any you like.`; $("askbar").max = areas.length; $("askbar").value = step;
  $("askqs").replaceChildren(...a.q.map((q, i) => question(a.id + i, q, SCALE, "five")), ...(a.life ? [question(a.id + "L", a.life.q, a.life.a, "four")] : [])); $("asknext").textContent = step === areas.length - 1 ? "See my results" : "Next"; urgent(); showCheck("checkask");
}
// Signs that shouldn't wait for the end of a questionnaire.
const worst = (id, n) => Array.from({ length: n }, (_, i) => answers[id + i]).includes(4);
const lowMood = () => answers.mood1 > 0 || worst("mood", 6) || worst("stress", 5) || answers.moodL === 3 || answers.stressL >= 2, chest = () => answers.breathing2 > 0;
function urgent() { const box = $("askurgent"), say = []; if (chest()) say.push("New, sudden or severe chest tightness or trouble breathing is an emergency. Call 911, or 999 in the UK. If you’ve had it for a while, see a doctor soon."); if (lowMood()) say.push("That sounds hard, and you don’t have to handle it alone. In Canada and the USA, call or text 988. In the UK, call Samaritans on 116 123. They’re free, day and night. If you’re in danger now, call 911 or 999."); box.hidden = !say.length; if (box.textContent !== say.join("")) box.replaceChildren(...say.map(t => el("p", t))); }
// A simple tally. One answer at its worst, or one that can matter on its own, is never called "going well".
function score(a) {
  const v = a.q.map((_, i) => answers[a.id + i]).filter(x => x != null), life = answers[a.id + "L"]; if (!v.length && life == null) return null;
  const s = v.length ? Math.round((1 - v.reduce((t, x) => t + x, 0) / (v.length * 4)) * 100) : 100; return v.includes(4) || triggered(a) || life === 3 || a.id === "stress" && life === 2 || a.id === "mood" && answers.mood1 > 0 ? Math.min(s, 70) : s;
}
const wordFor = s => s == null ? ["Skipped", "none"] : s >= 71 ? ["Going well", "well"] : s >= 46 ? ["Worth a look", "look"] : ["Needs care", "care"];
// Each one is offered only to the people its evidence is about.
const offer = key => key === "psyllium" ? answers.gut2 > 0 && !(answers.gut3 > 0) : key === "b12" ? answers.nourish3 > 0 || on("choices").includes("vegan") : true;
const triggered = a => (HEALTH[a.id].trigger || []).some(i => answers[a.id + i] > 0);
// Beans can make wind and bloating worse. No more than two oily fish dinners, and no two dinners with the same photo.
const windy = () => answers.gut0 > 0 || answers.after2 > 0, oily = id => { const m = MEALS.find(x => x.id === id); return "salmon" in m.use || "sardines" in m.use; };
const suits = (id, list) => !list.includes(id) && !list.some(d => face(d) === face(id)) && !(windy() && MEALS.find(m => m.id === id).kind === "beans") && !(oily(id) && list.filter(oily).length > 1);
// A tip that names a food the home keeps out isn't shown.
const fits = t => !(t.names || []).some(n => keepsOut(G, homeFor(false), n));
function endCheck() {
  const list = areas.map(id => { const a = areaOf(id), s = score(a); return { a, s, see: s != null && (s < 46 || triggered(a) || a.q.some((_, i) => answers[a.id + i] === 4)) }; }).sort((x, y) => (x.s ?? 101) - (y.s ?? 101)), help = list.filter(x => x.s != null && x.s < 71), full = list.some(x => x.s != null), expectingNow = expecting(homeFor(true));
  const h = homeFor(false), able = dinnersFor(G, h).map(m => m.id), dinners = []; for (let i = 0; i < 6; i++) for (const x of help) { const id = HEALTH[x.a.id].dinners[i]; if (id && able.includes(id) && suits(id, dinners)) dinners.push(id); }
  const words = []; for (let i = 0; i < 4; i++) for (const x of help) if (HEALTH[x.a.id].foods[i] && fits(HEALTH[x.a.id].foods[i])) for (const k of HEALTH[x.a.id].foods[i].shop) if (!words.some(w => w.key === k) && !(windy() && NEEDS[k].bean) && !(windy() && k === "lentils")) words.push({ key: k, text: HEALTH[x.a.id].foods[i].text, teas: HEALTH[x.a.id].foods[i].names });
  const pills = []; for (const x of help) if (!expectingNow) for (const p of HEALTH[x.a.id].supplements || []) if (offer(p.key)) if (!pills.some(q => q.key === p.key)) pills.push({ ...p, area: x.a.name });
  $("planhead").textContent = help.length ? "Your week, ready to fill" : "Your normal healthy week"; $("plansay").textContent = help.length ? "Your normal healthy shop stays the base. This adds what may help." : "Nothing extra is needed. Your usual dinners are picked for you."; $("planfill").textContent = help.length ? "Put this in my week" : "Plan my weekly shop";
  outcome = { help, dinners: dinners.slice(0, 7), words: words.slice(0, 6), pills };
  $("endhead").textContent = !full ? "You skipped every question" : help.length ? `${help.length === 1 ? "One area" : `${help.length} areas`} could use some care` : "You’re doing well"; $("endsay").textContent = !full ? "That’s fine. Go back any time, or start with a normal healthy week." : help.length ? "Here’s what may help, and a week of food to match." : "The parts you answered look good. A normal healthy week is ready for you.";
  $("endrest").hidden = areas.length === CHECK.length; $("endrest").firstElementChild.textContent = `You checked ${areas.length} of 12 areas. The gap may be in one you haven’t looked at.`;
  const warn = [chest() && "New, sudden or severe chest tightness or trouble breathing is an emergency. Call 911, or 999 in the UK. If you’ve had it for a while, see a doctor soon.", expectingNow && "You told us about pregnancy, trying for a baby or breastfeeding. If you’re pregnant, sudden swelling of the face, hands or feet, a bad headache, or changes to your sight need urgent help from your maternity unit. We don’t suggest supplements here, so ask your midwife or doctor.", homeFor(true).people[0].takes_medicine && "You take regular medicine or have a health condition. If you’ve been told to limit drinks, salt, iron or any food, follow that first, and show a pharmacist or doctor before you change your diet.", lowMood() && "Some of what you told us sounds hard. Please talk to someone. In Canada and the USA, call or text 988. In the UK, call Samaritans on 116 123. Both are free, day and night. A doctor can help too."].filter(Boolean); $("endwarn").hidden = !warn.length; $("endwarn").replaceChildren(...warn.map(t => el("p", t)));
  $("endlist").replaceChildren(...list.map(({ a, s, see }) => {
    const li = el("li", null, "area " + wordFor(s)[1]), head = el("header"), t = HEALTH[a.id]; head.append(el("h3", a.name), el("b", wordFor(s)[0])); li.append(head); if (s == null) return li;
    const m = el("meter"); m.min = 0; m.max = 100; m.low = 46; m.high = 71; m.optimum = 100; m.value = s; m.setAttribute("aria-hidden", "true"); li.append(m);
    if (s < 71) { const ul = el("ul"); const tips = [...t.habits.filter(fits).slice(0, 2), ...t.foods.filter(fits).slice(0, 2)]; for (const x of tips) ul.append(el("li", x.text)); li.append(ul); const src = tips.map(x => x.source).filter((x, i, l) => x && l.indexOf(x) === i), p = el("p", "Where this comes from: ", "hint"); const names = src.map(u => WHO.find(([h]) => u.includes(h))?.[1] || "a published review"); src.forEach((u, i) => p.append(i ? ", " : "", out(names[i] + (names.filter(x => x === names[i]).length > 1 ? ` (${names.slice(0, i + 1).filter(x => x === names[i]).length})` : ""), u))); if (src.length) li.append(p); }
    if (see) { const p = el("div", null, "see"), line = w => { const m = /^([^:]{8,90}:)(.*)$/s.exec(w), x = el("li"); if (m) x.append(el("b", m[1]), m[2]); else x.textContent = w; return x; }, now = t.see_doctor.when.filter(w => /\b(911|999|988)\b|^Get medical help today|maternity unit/.test(w)), later = t.see_doctor.when.filter(w => !now.includes(w)), first = el("ul", null, "signs"), rest = el("details"), more = el("ul", null, "signs"); first.append(...now.map(line)); more.append(...later.map(line)); rest.append(el("summary", "When to see a doctor"), more); p.append(first, ...(later.length ? [rest] : []), out("Official advice", t.see_doctor.source)); li.append(p); } return li; }));
}
// What goes in the basket: the normal week, with fitting dinners and foods. Supplements are only ever offered.
async function drawPlan() {
  const o = outcome, h = homeFor(false), tea = r => r.key !== "x_herbaltea" || !expecting(homeFor(true)) && new RegExp(o.words.find(w => w.key === r.key).teas.flatMap(n => n.match(/peppermint|ginger|chamomile|rooibos/) || []).join("|") || "peppermint|rooibos|chamomile", "i").test(r.c.name), dishes = o.dinners.map(id => MEALS.find(m => m.id === id)); $("plandinners").replaceChildren(...dishes.slice(0, 4).map((m, n) => card(m, h, n, openDish))); $("plandinnersbox").hidden = !dishes.length;
  $("planfoods").replaceChildren(); $("planfoodbox").hidden = !o.words.length; $("planpills").replaceChildren(); $("planpillbox").hidden = !o.pills.length;
  $("planpills").replaceChildren(...o.pills.map(p => { const li = el("li"), a = el("a", "See what passes our checks"); a.href = "#" + CATS.find(c => c.keys.includes(p.key)).to; li.append(el("b", SUPPS[p.key].label), el("p", p.why), el("p", `Ask first: ${p.ask_first}`, "aside"), a); if (p.source) li.append(" ", out("The evidence", p.source)); return li; }));
  if (!o.words.length) return; $("planfoodsay").textContent = "Finding these at the shops now."; const how = await stock(o.words.map(w => w.key)); if (o !== outcome) return;
  const rows = goodsFor(o.words.map(w => w.key)).filter(r => passes(r.c) && tea(r)); o.rows = o.words.map(w => { const r = rows.filter(x => x.key === w.key).sort((x, y) => y.c.score - x.c.score || x.c.price - y.c.price)[0]; return r && { ...r, text: w.text }; }).filter(Boolean);
  $("planfoods").replaceChildren(...o.rows.map((r, n) => { const li = el("li"), l = el("label", null, "tick"), i = el("input"); i.type = "checkbox"; i.checked = true; i.addEventListener("change", () => { r.off = !i.checked; }); l.append(i, el("span", `${r.c.name}, ${cash(r.c.price)}`)); li.append(l, el("small", `${r.text}`)); return li; }));
  $("planfoodsay").textContent = o.rows.length ? "These go in with your week. Untick any you don’t want." : how === "none" ? "The shops didn’t answer, so your week goes in without extras." : "Nothing extra passed our checks today. Your dinners already cover the basics."; }
$("planfill").onclick = () => {
  const o = outcome, dinnersWanted = options(); if (o.dinners.length) { const list = o.dinners.filter(id => dinnersFor(G, household()).some(m => m.id === id)), want = Math.max(1, Math.min(7, dinnersWanted.dinners)); for (const m of dinnersFor(G, household())) if (list.length < want && suits(m.id, list)) list.push(m.id); setPicks(list.slice(0, want), MEALS.map(m => m.id)); }
  for (const r of o.rows || []) if (!r.off && !inBag(r) && passes(judge(r.key, r.shop, r.node))) addToBag(r, 1, "From your health check");
  go("shop"); $("frombox").hidden = false; $("fromsay").textContent = `${o.dinners.length ? "Your dinners now match your health check" : "Your normal healthy week is ready"}${(o.rows || []).some(r => !r.off) ? ", and the extra foods are in your basket" : ""}. Check who you’re feeding and your allergies, then fill your basket.`;
};
for (const [k, real] of [["expect", "pregnant"], ["med", "medicine"]]) $("check-" + k).addEventListener("change", () => { $("who-" + real).checked = $("check-" + k).checked; changed(); });
function checkAt(part) { const n = parseInt(part, 10); if (n >= 1 && n <= areas.length) { step = n - 1; drawStep(); } else if (part === "done" && outcome) { endCheck(); drawPlan(); showCheck("checkend"); } else showCheck("checkpick"); }
$("checkgo").onclick = () => { areas = on("area"); if (areas.length) go("check/1"); }; $("checkwhole").onclick = () => { areas = CHECK.map(a => a.id); go("check/1"); };
$("checkrest").onclick = () => { const n = areas.length; areas = [...areas, ...CHECK.map(a => a.id).filter(id => !areas.includes(id))]; go(`check/${n + 1}`); };
$("asknext").onclick = () => { if (step + 1 < areas.length) go(`check/${step + 2}`); else { outcome = {}; go("check/done"); } }; $("askback").onclick = () => go(step ? `check/${step}` : "check");
$("checkagain").onclick = () => { answers = {}; outcome = null; startCheck(); go("check"); }; startCheck();
