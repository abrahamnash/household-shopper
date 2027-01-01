/* basics */
// A clear starting point for people new to supplements. It explains, and the person chooses. Each tick sets the same choice in the list below, so every later check still applies.
const HYMAN = "https://drhyman.com/blogs/content/5-foundational-supplements-you-don-t-want-to-skip", NOT_EQUAL = "guides/not-all-supplements-are-equal.html";
const BASICS = [
  { keys: ["multi"], name: "Multivitamin", does: "A mix of vitamins and minerals, mostly in the amounts you need in a day. It can't take the place of food.", ask: "you're pregnant, trying for a baby or breastfeeding, you take warfarin, or you smoke or used to." },
  { keys: ["omega"], name: "Omega-3", does: "A fat that helps build every cell. One kind, called DHA, is high in the brain and eyes. Oily fish such as salmon and sardines has it too.", ask: "you take warfarin or another blood thinner. If you're allergic to fish, choose Omega-3 from algae in the list below." },
  { keys: ["d3"], name: "Vitamin D3", does: "Helps your body take in calcium for strong bones. Muscles and nerves use it too. Your skin makes it in sunlight.", ask: "you take a water pill (thiazide), a statin or steroids.", limit: "Adults shouldn't pass 4,000 IU (100 micrograms) a day in all. We leave out any pill that says it holds more." },
  { keys: ["mag", "magcit"], name: "Magnesium", does: "Helps your muscles and nerves work, and is part of your bones. Nuts, beans, whole grains and leafy greens have it.", limit: "Keep to 350 mg a day from supplements, or 400 mg in UK advice.", ask: "you have kidney disease, or take antibiotics, bone medicine, a water pill or stomach acid medicine.", kinds: { mag: ["Glycinate:", "usually the gentler one on your stomach."], magcit: ["Citrate:", "can loosen stools, so it may suit you if you tend to be constipated."] } },
  { keys: ["probiotic"], name: "Probiotic", extra: "optional", does: "Live bacteria or yeasts that act mainly in the gut. No official advice says healthy people should take one.", ask: "you're seriously ill or have a weak immune system." } ];
function buildBasics(box) {
  const pick = (k, name, more, about) => { const l = el("label", null, "pick"), i = el("input"), s = el("span"); i.type = "checkbox"; i.id = "basic-" + k; i.setAttribute("aria-describedby", about); s.append(el("b", name), more ? " " + more : ""); l.append(i, s);
    i.addEventListener("input", () => { $("supps-" + k).checked = i.checked; if (i.checked) for (const o of BASICS.find(b => b.keys.includes(k)).keys) if (o !== k) $("supps-" + o).checked = false; }); return l; };
  const list = el("ul"), from = el("details"), why = el("p");
  for (const b of BASICS) {
    const li = el("li"), id = "about-" + b.keys[0], words = el("div"), ask = el("p", null, "ask"), hold = el("p", null, "hold"); words.id = id; hold.id = "hold-" + b.keys[0]; hold.hidden = true;
    ask.append(el("b", "Ask first if "), b.ask); words.append(el("p", b.does), ...(b.limit ? [el("p", b.limit)] : []), ask, hold);
    if (b.kinds) { const g = el("div", null, "kinds"); g.setAttribute("role", "group"); g.setAttribute("aria-label", "Magnesium: choose one kind"); g.append(...b.keys.map(k => pick(k, ...b.kinds[k], id))); li.append(el("h3", b.name), words, g); }
    else li.append(pick(b.keys[0], b.name, b.extra && `(${b.extra})`, id), words);
    list.append(li);
  }
  why.append("It starts from a ", out("list by Dr Mark Hyman", HYMAN), ", a US doctor who also sells supplements. We changed two things. He counts a probiotic, with a prebiotic, among his five, and we mark it optional. The vitamin D he lists is 5,000 IU a day, and we stop at 4,000, the official limit for adults. He isn't connected with this site and hasn't endorsed it. What each one does comes from the US National Institutes of Health: ",
    ...BASICS.flatMap((b, i) => [i ? ", " : "", out(b.name.toLowerCase().replace("vitamin d", "vitamin D"), SUPPS[b.keys[0]].more)]), ".");
  from.append(el("summary", "Where this list comes from"), why);
  const first = el("p", null, "food"), safe = el("p", "For adults only. If you take medicine or have a health condition, show a pharmacist what you've picked before you buy.", "hint"), read = el("p"), wait = el("p", "You told us about pregnancy, trying for a baby or breastfeeding, so ask your midwife or doctor before you add any of these.", "hold"); first.id = "basicsfood"; wait.id = "basicswait"; wait.hidden = true; read.append(out("How to tell a good supplement from a bad one", NOT_EQUAL));
  const note = el("p", null, "note"); note.id = "basicsnote"; note.setAttribute("role", "status");
  box.append(el("h2", "Start with the basics"), first, wait, list, note, safe, read, from);
}
function drawBasics() {
  const box = $("basics"), h = household(), waiting = expecting(h); if (!box.childElementCount) buildBasics(box);
  $("basicsfood").replaceChildren("New to supplements? Food comes first, and you may not need any of these. Experts disagree on whether healthy people do. In most studies, multivitamins made little or no difference to people's risk of disease. ",
    ...(h.country === "GB" ? ["Vitamin D is the exception in the UK: ", out("the NHS says", NHS + "vitamin-d/"), " everyone should consider 10 micrograms (400 IU) a day in autumn and winter."] : []));
  $("basicswait").hidden = !waiting;
  for (const b of BASICS) {
    const held = waiting && SUPPS[b.keys[0]].hold, hold = $("hold-" + b.keys[0]), swap = b.keys[0] === "omega" && suppKeys(h, ["omega"])[0] === "algae";
    for (const k of b.keys) { const i = $("basic-" + k); i.checked = $("supps-" + k).checked; i.disabled = !!held && !i.checked; }
    const say = held ? `Left out for now. ${held} That's “Prenatal vitamin” in the list below. Choose it with your midwife or doctor.` : swap ? "You keep out fish, so we'll look for omega-3 from algae instead." : "";
    hold.hidden = !say; if (hold.textContent !== say) hold.textContent = say;
  }
  const keys = on("supps"), sum = keys.includes("multi") && (keys.includes("d3") || keys.includes("d3k2")) ? "Your multivitamin probably holds vitamin D too. Add up both labels, and keep the total to 4,000 IU (100 micrograms) a day." : "", text = [twice(keys)?.text, sum, h.people[0].takes_medicine && keys.length ? "You take regular medicine, so show your pharmacist this list before you buy." : ""].filter(Boolean).join(" ");
  if ($("basicsnote").textContent !== text) $("basicsnote").textContent = text;
}
