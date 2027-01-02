/* The health check. Answers live in this page's memory only: they're never saved, sent or put in an address. */
const SCALE = ["Hardly ever", "Now and then, and it’s mild", "Now and then, and it bothers me", "Often, but I get by", "Often, and it gets in my way"];
let areas = [], step = 0, answers = {}, outcome = null;
const areaOf = id => CHECK.find(a => a.id === id);
function startCheck() {
  $("check-expect").checked = expecting(homeFor(true)); $("check-med").checked = homeFor(true).people[0].takes_medicine;
  $("areas").replaceChildren(...CHECK.map(a => { const l = el("label", null, "areapick"), i = el("input"); i.type = "checkbox"; i.value = a.id; i.name = "area"; i.addEventListener("change", sayAreas); l.append(i, el("span", a.name)); return l; })); sayAreas();
}
function sayAreas() { const ids = on("area"), n = ids.reduce((t, id) => t + areaOf(id).q.length + (areaOf(id).life ? 1 : 0), 0); $("checkgo").disabled = !ids.length; $("checkgo").textContent = ids.length ? `Start, ${n} short questions` : "Choose at least one"; $("checkall").textContent = ids.length === CHECK.length ? "Clear all" : "Choose all 12"; }
function showCheck(part) { for (const p of ["checkpick", "checkask", "checkend"]) $(p).hidden = p !== part; scrollTo({ top: 0, behavior: "instant" }); $({ checkpick: "checkhead", checkask: "askhead", checkend: "endhead" }[part]).focus({ preventScroll: true }); }
function question(name, text, options, cls) {
  const f = el("fieldset", null, "ask " + cls), row = el("div", null, "opts"); f.append(el("legend", text));
  options.forEach((o, v) => { const l = el("label"), i = el("input"); i.type = "radio"; i.name = "q-" + name; i.checked = answers[name] === v; i.addEventListener("change", () => { answers[name] = v; urgent(); }); l.append(i, el("span", o)); row.append(l); }); f.append(row); return f;
}
function drawStep() {
  const a = areaOf(areas[step]); $("askhead").textContent = a.name; $("askwhere").textContent = `Part ${step + 1} of ${areas.length}. Think about the last month. Skip any you like.`; $("askbar").max = areas.length; $("askbar").value = step;
  $("askqs").replaceChildren(...a.q.map((q, i) => question(a.id + i, q, SCALE, "five")), ...(a.life ? [question(a.id + "L", a.life.q, a.life.a, "four")] : [])); $("asknext").textContent = step === areas.length - 1 ? "See my results" : "Next"; urgent(); showCheck("checkask");
}
// Signs that shouldn't wait for the end of a questionnaire.
const lowMood = () => answers.mood1 > 0 || answers.moodL === 3 || answers.stressL >= 2, chest = () => answers.breathing2 > 0;
function urgent() { const box = $("askurgent"), say = []; if (chest()) say.push("New, sudden or severe chest tightness or trouble breathing is an emergency. Call 911, or 999 in the UK. If you’ve had it for a while, see a doctor soon."); if (lowMood()) say.push("That sounds hard, and you don’t have to handle it alone. In Canada and the USA, call or text 988. In the UK, call Samaritans on 116 123. They’re free, day and night. If you’re in danger now, call 911 or 999."); box.hidden = !say.length; if (box.textContent !== say.join("")) box.replaceChildren(...say.map(t => el("p", t))); }
function score(a) { const v = a.q.map((_, i) => answers[a.id + i]).filter(x => x != null); return v.length ? Math.round((1 - v.reduce((t, x) => t + x, 0) / (v.length * 4)) * 100) : null; }
const wordFor = s => s == null ? ["Skipped", "none"] : s >= 71 ? ["Going well", "well"] : s >= 46 ? ["Worth a look", "look"] : ["Needs care", "care"];
// Each one is offered only to the people its evidence is about.
const offer = key => key === "psyllium" ? answers.gut2 > 0 && !(answers.gut3 > 0) : key === "b12" ? answers.nourish3 > 0 || on("choices").includes("vegan") : true;
const triggered = a => (HEALTH[a.id].trigger || []).some(i => answers[a.id + i] > 0);
function endCheck() {
  const windy = answers.gut0 > 0 || answers.after2 > 0, expectingNow = expecting(homeFor(true)); // beans can make wind and bloating worse
  const list = areas.map(id => { const a = areaOf(id), s = score(a); return { a, s, see: s != null && (s < 46 || triggered(a)) }; }).sort((x, y) => (x.s ?? 101) - (y.s ?? 101)), help = list.filter(x => x.s != null && x.s < 71), full = list.some(x => x.s != null);
  const h = homeFor(false), able = dinnersFor(G, h).map(m => m.id), dinners = []; for (let i = 0; i < 6; i++) for (const x of help) { const id = HEALTH[x.a.id].dinners[i]; const m = MEALS.find(x => x.id === id), oily = x => "salmon" in x.use || "sardines" in x.use; if (id && able.includes(id) && !dinners.includes(id) && !(windy && m.kind === "beans") && !(oily(m) && dinners.filter(d => oily(MEALS.find(x => x.id === d))).length > 1)) dinners.push(id); } // no more than two oily fish dinners
  const words = []; for (let i = 0; i < 4; i++) for (const x of help) for (const k of HEALTH[x.a.id].foods[i]?.shop || []) if (!words.some(w => w.key === k) && !(windy && NEEDS[k].bean) && !(windy && k === "lentils")) words.push({ key: k, text: HEALTH[x.a.id].foods[i].text });
  const pills = []; for (const x of help) if (!expectingNow) for (const p of HEALTH[x.a.id].supplements || []) if (offer(p.key)) if (!pills.some(q => q.key === p.key)) pills.push({ ...p, area: x.a.name });
  outcome = { help, dinners: dinners.slice(0, 7), words: words.slice(0, 6), pills };
  $("endhead").textContent = !full ? "You skipped every question" : help.length ? `${help.length === 1 ? "One area" : `${help.length} areas`} could use some care` : "You’re doing well"; $("endsay").textContent = !full ? "That’s fine. Go back any time, or start with a normal healthy week." : help.length ? "Here’s what may help, and a week of food to match." : "Keep going with good everyday food. A normal healthy week is ready for you.";
  const warn = [chest() && "New, sudden or severe chest tightness or trouble breathing is an emergency. Call 911, or 999 in the UK. If you’ve had it for a while, see a doctor soon.", expectingNow && "You told us about pregnancy, trying for a baby or breastfeeding. If you’re pregnant, sudden swelling of the face, hands or feet, a bad headache, or changes to your sight need urgent help from your maternity unit. We don’t suggest supplements here, so ask your midwife or doctor.", homeFor(true).people[0].takes_medicine && "You take regular medicine or have a health condition. If you’ve been told to limit drinks, salt, iron or any food, follow that first, and show a pharmacist or doctor before you change your diet.", lowMood() && "Some of what you told us sounds hard. Please talk to someone. In Canada and the USA, call or text 988. In the UK, call Samaritans on 116 123. Both are free, day and night. A doctor can help too."].filter(Boolean); $("endwarn").hidden = !warn.length; $("endwarn").replaceChildren(...warn.map(t => el("p", t)));
  $("endlist").replaceChildren(...list.map(({ a, s, see }) => {
    const li = el("li", null, "area " + wordFor(s)[1]), head = el("header"), t = HEALTH[a.id]; head.append(el("h3", a.name), el("b", wordFor(s)[0])); li.append(head); if (s == null) return li;
    const m = el("meter"); m.min = 0; m.max = 100; m.low = 46; m.high = 71; m.optimum = 100; m.value = s; m.setAttribute("aria-hidden", "true"); li.append(m);
    if (s < 71) { const ul = el("ul"); for (const x of t.habits.slice(0, 2)) ul.append(el("li", x.text)); for (const x of t.foods.slice(0, 2)) ul.append(el("li", x.text)); li.append(ul); const src = [...t.habits.slice(0, 2), ...t.foods.slice(0, 2)].map(x => x.source).filter((x, i, l) => x && l.indexOf(x) === i), p = el("p", "Where this comes from: ", "hint"); src.forEach((u, i) => p.append(i ? ", " : "", out(new URL(u).hostname.replace(/^www\./, ""), u))); if (src.length) li.append(p); }
    if (see) { const p = el("div", null, "see"); p.append(el("b", "When to get help")); li.append(p); const ul = el("ul", null, "signs"); ul.append(...t.see_doctor.when.map(w => { const m = /^([^:]{8,90}:)(.*)$/s.exec(w), x = el("li"); if (m) x.append(el("b", m[1]), m[2]); else x.textContent = w; return x; })); p.append(ul, out("Official advice", t.see_doctor.source)); } return li; }));
  drawPlan(); showCheck("checkend");
}
// What goes in the basket: the normal week, with fitting dinners and foods. Supplements are only ever offered.
async function drawPlan() {
  const o = outcome, h = homeFor(false), dishes = o.dinners.map(id => MEALS.find(m => m.id === id)); $("plandinners").replaceChildren(...dishes.slice(0, 4).map((m, n) => card(m, h, n, openDish))); $("plandinnersbox").hidden = !dishes.length;
  $("planfoods").replaceChildren(); $("planfoodbox").hidden = !o.words.length; $("planpills").replaceChildren(); $("planpillbox").hidden = !o.pills.length;
  $("planpills").replaceChildren(...o.pills.map(p => { const li = el("li"), a = el("a", "See what passes our checks"); a.href = "#" + CATS.find(c => c.keys.includes(p.key)).to; li.append(el("b", SUPPS[p.key].label), el("p", p.why), el("p", `Ask first: ${p.ask_first}`, "aside"), a); if (p.source) li.append(" ", out("The evidence", p.source)); return li; }));
  if (!o.words.length) return; $("planfoodsay").textContent = "Finding these at the shops now."; const how = await stock(o.words.map(w => w.key)); if (o !== outcome) return;
  const rows = goodsFor(o.words.map(w => w.key)).filter(r => passes(r.c)); o.rows = o.words.map(w => { const r = rows.filter(x => x.key === w.key).sort((x, y) => y.c.score - x.c.score || x.c.price - y.c.price)[0]; return r && { ...r, text: w.text }; }).filter(Boolean);
  $("planfoods").replaceChildren(...o.rows.map((r, n) => { const li = el("li"), l = el("label", null, "tick"), i = el("input"); i.type = "checkbox"; i.checked = true; i.addEventListener("change", () => { r.off = !i.checked; }); l.append(i, el("span", `${r.c.name}, ${cash(r.c.price)}`)); li.append(l, el("small", `${r.text}`)); return li; }));
  $("planfoodsay").textContent = o.rows.length ? "These go in with your week. Untick any you don’t want." : how === "none" ? "The shops didn’t answer, so your week goes in without extras." : "Nothing extra passed our checks today. Your dinners already cover the basics."; }
$("planfill").onclick = () => {
  const o = outcome, dinnersWanted = options(); if (o.dinners.length) { const rest = MEALS.filter(m => dinnersFor(G, household()).includes(m)).map(m => m.id).filter(id => !o.dinners.includes(id)), want = Math.min(7, dinnersWanted.dinners); setPicks([...o.dinners, ...rest].slice(0, Math.max(want, 1)), MEALS.map(m => m.id)); }
  for (const r of o.rows || []) if (!r.off && !inBag(r)) addToBag(r, 1, "From your health check");
  go("shop"); $("frombox").hidden = false; $("fromsay").textContent = `${o.dinners.length ? "Your dinners now match your health check" : "Your normal healthy week is ready"}${(o.rows || []).some(r => !r.off) ? ", and the extra foods are in your basket" : ""}. Check who you’re feeding and your allergies, then fill your cart.`;
};
for (const [k, real] of [["expect", "pregnant"], ["med", "medicine"]]) $("check-" + k).addEventListener("change", () => { $("who-" + real).checked = $("check-" + k).checked; changed(); });
$("checkgo").onclick = () => { areas = on("area"); if (areas.length) { step = 0; drawStep(); } }; $("checkall").onclick = () => { const all = on("area").length !== CHECK.length; document.querySelectorAll("input[name=area]").forEach(i => { i.checked = all; }); sayAreas(); };
$("asknext").onclick = () => { if (++step < areas.length) drawStep(); else endCheck(); }; $("askback").onclick = () => { if (--step < 0) { step = 0; showCheck("checkpick"); } else drawStep(); };
$("checkagain").onclick = () => { answers = {}; outcome = null; startCheck(); showCheck("checkpick"); }; startCheck();
