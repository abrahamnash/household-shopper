/* basics */
// A clear starting point for people new to supplements. It explains, and the person chooses. Each tick sets the same choice in the list below, so every later check still applies.
const HYMAN = "https://drhyman.com/blogs/content/5-foundational-supplements-you-don-t-want-to-skip", NOT_EQUAL = "guides/not-all-supplements-are-equal.html";
// line is always in view. more, limit and ask are one tap away. med shows as soon as the person says they take medicine.
const BASICS = [
  { keys: ["multi"], name: "Multivitamin", line: "A little of many vitamins.", more: "A mix of vitamins and minerals, mostly in the amounts you need in a day. It can't take the place of food.", ask: "you're pregnant, trying for a baby or breastfeeding, you take warfarin, or you smoke or used to.", med: "Many hold vitamin K, which can stop warfarin working properly." },
  { keys: ["omega"], name: "Omega-3", line: "A fat found in the brain and eyes.", more: "It helps build every cell. Oily fish such as salmon and sardines has it too.", ask: "you take warfarin or another blood thinner. If you're allergic to fish, choose Omega-3 from algae in the list below.", med: "High doses can cause bleeding with warfarin and other blood thinners." },
  { keys: ["d3"], name: "Vitamin D3", line: "Helps your body take in calcium.", more: "That's for strong bones. Muscles and nerves use it too. Your skin makes it in sunlight.", limit: "Adults shouldn't pass 4,000 IU (100 micrograms) a day in all. We leave out any pill that says it holds more.", ask: "you take a water pill (thiazide), a statin or steroids.", med: "Check first if you take a water pill (thiazide), a statin or steroids." },
  { keys: ["mag", "magcit"], name: "Magnesium", line: "Helps your muscles and nerves work.", more: "It's part of your bones too. Nuts, beans, whole grains and leafy greens have it. Citrate can loosen stools.", limit: "Keep to 350 mg a day from supplements, or 400 mg in UK advice.", ask: "you have kidney disease, or take antibiotics, bone medicine, a water pill or stomach acid medicine.", med: "It can block some antibiotics and bone medicines. Check first if you take a water pill or stomach acid medicine.", kinds: { mag: ["Glycinate:", "usually gentler"], magcit: ["Citrate:", "if you tend to be constipated"] } },
  { keys: ["probiotic"], name: "Probiotic", extra: "optional", line: "Live bacteria that act in the gut.", more: "Some are yeasts. No official advice says healthy people should take one.", ask: "you're seriously ill or have a weak immune system." } ];
function buildBasics(box) {
  const pick = (k, name, more, about) => { const l = el("label", null, "pick"), i = el("input"), s = el("span"); i.type = "checkbox"; i.id = "basic-" + k; i.setAttribute("aria-describedby", about); s.append(el("b", name), more ? " " + more : ""); l.append(i, s);
    i.addEventListener("input", () => { $("supps-" + k).checked = i.checked; if (i.checked) for (const o of BASICS.find(b => b.keys.includes(k)).keys) if (o !== k) $("supps-" + o).checked = false; }); return l; };
  const list = el("ul"), from = el("details"), why = el("p");
  for (const b of BASICS) {
    const k = b.keys[0], about = `line-${k} ask-${k} hold-${k}`, li = el("li"), line = el("p", b.line, "line"), more = el("div", null, "tell"), ask = el("p"), hold = el("p", null, "hold"), open = el("button", "Ask first", "open");
    line.id = "line-" + k; more.id = "more-" + k; ask.id = "ask-" + k; hold.id = "hold-" + k; more.hidden = hold.hidden = true; ask.append(el("b", "Ask first if "), b.ask); more.append(el("p", b.more), ...(b.limit ? [el("p", b.limit)] : []), ask);
    open.type = "button"; open.setAttribute("aria-label", `Ask first: who should check before taking ${b.name.toLowerCase().replace(" d3", " D3")}`); open.setAttribute("aria-controls", more.id); open.setAttribute("aria-expanded", "false");
    open.addEventListener("click", () => { more.hidden = !more.hidden; open.setAttribute("aria-expanded", String(!more.hidden)); });
    li.append(b.kinds ? el("h3", b.name) : pick(k, b.name, b.extra && `(${b.extra})`, about), open, line);
    if (b.kinds) { const g = el("div", null, "kinds"); g.setAttribute("role", "group"); g.setAttribute("aria-label", "Magnesium: choose one kind"); g.append(...b.keys.map(x => pick(x, ...b.kinds[x], about))); li.append(g); }
    li.append(hold, more); list.append(li);
  }
  why.append("In most studies, multivitamins made little or no difference to people's risk of disease. The list starts from ", out("one by Dr Mark Hyman", HYMAN), ", a US doctor who also sells supplements. We changed two things. He counts a probiotic, with a prebiotic, among his five, and we mark it optional. The vitamin D he lists is 5,000 IU a day, and we stop at 4,000, the official limit for adults. He isn't connected with this site and hasn't endorsed it. What each one does comes from the US National Institutes of Health: ",
    ...BASICS.flatMap((b, i) => [i ? ", " : "", out(b.name.toLowerCase().replace("vitamin d", "vitamin D"), SUPPS[b.keys[0]].more)]), ".");
  from.append(el("summary", "Where this list comes from"), why);
  const first = el("p", null, "food"), read = el("p", "For adults only. If you take medicine or have a health condition, show a pharmacist your picks first. ", "hint"), wait = el("p", "You told us about pregnancy, trying for a baby or breastfeeding, so ask your midwife or doctor before you add any of these.", "hold"), note = el("p", null, "note");
  first.id = "basicsfood"; wait.id = "basicswait"; wait.hidden = true; note.id = "basicsnote"; note.setAttribute("role", "status"); read.append(out("How to tell a good one from a bad one", NOT_EQUAL));
  box.append(el("h2", "Start with the basics"), first, wait, list, note, read, from);
}
function drawBasics() {
  const box = $("basics"), h = household(), you = h.people[0], waiting = expecting(h); if (!box.childElementCount) buildBasics(box);
  $("basicsfood").replaceChildren("Food comes first, and you may not need any of these. Experts disagree on whether healthy people do. ",
    ...(h.country === "GB" ? ["But ", out("the NHS says", NHS + "vitamin-d/"), " everyone should consider 10 micrograms (400 IU) of vitamin D a day in autumn and winter."] : []));
  $("basicswait").hidden = !waiting;
  for (const b of BASICS) {
    const k = b.keys[0], held = waiting && SUPPS[k].hold, hold = $("hold-" + k), fish = k !== "omega" ? "" : suppKeys(h, ["omega"])[0] === "algae" ? "You keep out fish, so we'll look for omega-3 from algae instead." : you.allergies.some(a => /(^|[^l])fish|salmon|\bcod\b|tuna/i.test(a)) ? "You told us about a fish allergy, so choose Omega-3 from algae in the list below instead." : "";
    for (const x of b.keys) { const i = $("basic-" + x); i.checked = $("supps-" + x).checked; i.disabled = !!held && !i.checked; }
    const say = [held && `Left out for now. ${held} That's “Prenatal vitamin” in the list below. Choose it with your midwife or doctor.`, fish, !held && you.takes_medicine && b.med].filter(Boolean).join(" ");
    hold.hidden = !say; if (hold.textContent !== say) hold.textContent = say;
  }
  const keys = on("supps"), sum = keys.includes("multi") && (keys.includes("d3") || keys.includes("d3k2")) ? "Your multivitamin probably holds vitamin D too. Add up both labels, and keep the total to 4,000 IU (100 micrograms) a day." : "", text = [twice(keys)?.text, sum, you.takes_medicine && keys.length ? "You take regular medicine, so show your pharmacist this list before you buy." : ""].filter(Boolean).join(" ");
  if ($("basicsnote").textContent !== text) $("basicsnote").textContent = text;
}
