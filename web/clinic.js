/* The clinic part: finding a practitioner, and the research library. Both search this page only, so nothing typed here leaves the device. */
const AREA = { CA: "Province", US: "State", GB: "Nation" }, SURE = { good: "Good evidence", some: "Some evidence", early: "Early evidence" }, PAPERS_AT_ONCE = 24;
const plain = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const allIn = (text, q) => plain(q).split(/[^\p{L}\d]+/u).filter(w => w.length > 1).every(w => text.includes(w.length > 4 ? w.replace(/(ies|es|s|y)$/, "") : w));
function options2(box, first, list, keep) { box.replaceChildren(...[["", first], ...list.map(x => [x, x])].map(([v, t]) => { const o = el("option", t); o.value = v; return o; })); box.value = list.includes(keep) ? keep : ""; }
function clinicCard(c) {
  const li = el("li", null, "clin"), h = el("h3"), facts = el("dl"), row = (k, v) => { if (v) facts.append(el("dt", k), el("dd", v)); };
  h.append(out(c.name, c.url)); li.append(h, el("p", [c.city, c.region].filter((x, i, l) => x && l.indexOf(x) === i).join(", ") + (c.online && c.city !== "Online" ? ". Also by video or phone" : ""), "where2"), el("p", c.about));
  row("Who", c.who.map(w => `${w.name}, ${w.role.replace(/^(?![A-Z]{2})./, x => x.toLowerCase())}`).join("; ")); row("Training", c.training); row("Online in", c.where_online); row("Ages", c.ages); row("Cost", c.fees); row("New patients", c.new_patients); li.append(facts);
  if (c.helps_with.length) { const t = el("ul", null, "tags"); t.append(...c.helps_with.map(x => el("li", x))); li.append(t); }
  const p = el("p", null, "go3"); p.append(out("Visit their website", c.url, "big plain")); li.append(p); return li;
}
function drawClinics() {
  const here = CLINICS.list.filter(c => c.country === place()), q = $("clinq").value, near = $("clinwhere").value, need = $("clinneed").value, regions = [...new Set(here.map(c => c.region).filter(Boolean))].sort(), needs = [...new Set(here.flatMap(c => c.helps_with))].sort();
  $("clinwherelab").textContent = AREA[place()]; options2($("clinwhere"), "Anywhere", regions, near); options2($("clinneed"), "Anything", needs, need);
  const rows = here.filter(c => (!$("clinwhere").value || c.region === $("clinwhere").value || $("clinonline").checked && c.online) && (!$("clinneed").value || c.helps_with.includes($("clinneed").value)) && (!$("clinonline").checked || c.online) && allIn(plain([c.name, c.city, c.region, c.about, c.training, ...c.who.flatMap(w => [w.name, w.role]), ...c.helps_with].join(" ")), q));
  $("clinsay").textContent = rows.length ? `${rows.length} ${rows.length === 1 ? "clinic" : "clinics"} in ${{ CA: "Canada", US: "the USA", GB: "the UK" }[place()]}` : here.length ? "Nothing here matches. Try fewer choices, or look further below." : `We’re still checking clinics in ${{ CA: "Canada", US: "the USA", GB: "the UK" }[place()]}, so none are listed yet. The lists below can help now.`; $("clinform").hidden = document.querySelector(".ticks").hidden = !here.length;
  $("clinics").replaceChildren(...rows.map(clinicCard));
  for (const [id, list] of [["clincheck", CLINICS.licence[place()]], ["clinmore", CLINICS.more[place()]]]) $(id).replaceChildren(...list.map(x => { const li = el("li"); li.append(out(x.name, x.url)); if (x.say) li.append(`. ${x.say}`); return li; }));
}
for (const id of ["clinwhere", "clinneed", "clinonline"]) $(id).addEventListener("change", drawClinics);
$("clinq").addEventListener("input", drawClinics); $("clinform").addEventListener("submit", e => e.preventDefault());

// A standing line for topics where acting on one study alone could do harm.
const CARE = { "Mood and stress": "Food, exercise and rest can help, but they don’t replace treatment. If you’re struggling, talk to your doctor. In Canada and the USA you can call or text 988, and in the UK call Samaritans on 116 123.", "Supplements": "Don’t stop folic acid, or anything you’ve been told to take, because of one study. Ask a pharmacist, doctor or midwife first.", "Heart and blood pressure": "Salt with added potassium can be unsafe if you have kidney disease or take some medicines. Ask first, and never stop a medicine on your own.", "Hormones and women’s health": "Whether hormone treatment suits you depends on your own risks, such as clots, stroke and breast cancer. Talk it through with your doctor.", "Blood sugar and weight": "If you take insulin or other diabetes medicine, talk to your care team before you cut carbs or fast. Your sugar could drop too low.", "Sleep and energy": "If tiredness lasts or gets worse after activity, see a doctor before you push through it.", "Children": "Babies with bad eczema or a known food allergy need a doctor’s advice before peanut or egg. Never give whole nuts to children under 5. Don’t start iron or vitamin D, or skip antibiotics, because of one study.", "Functional medicine": "The evidence for functional medicine as a whole is still thin. Its basics, such as food, sleep and movement, have much more behind them." };
let paperTopic = "", papersShown = PAPERS_AT_ONCE;
const CASES = "Case stories", KINDSAY = { "went well": "It went well", "went wrong": "It went wrong", "missed diagnosis": "A hidden cause" };
function caseCard(c) {
  const li = el("li", null, "paper case"), p = el("p", null, "cite"), d = el("dl"); li.append(el("p", `${KINDSAY[c.kind]}. ${c.person}`, "when"), el("h3", c.title)); for (const [a, b] of [["What happened", c.what_happened], ["What they did", c.what_they_did], ["What changed", c.what_changed], ["Why it isn’t proof", c.catch]]) d.append(el("dt", a), el("dd", b));
  const t = el("p", null, "take"); t.append(el("b", "Worth taking away: "), c.lesson); p.append(out(c.paper.title, c.paper.url), ` ${c.paper.authors}. ${c.paper.journal}, ${c.paper.year}. `, out("PubMed", `https://pubmed.ncbi.nlm.nih.gov/${c.paper.pmid}/`), c.free ? ". Free to read." : ""); li.append(d, t, p); return li;
}
const TOPICS = [...new Set(PAPERS.list.map(p => p.topic))];
function paperCard(p) {
  const li = el("li", null, "paper"), about = el("p", null, "cite"); li.append(el("p", `${p.topic}. ${p.year}`, "when"), el("h3", p.found));
  about.append(out(p.title, p.url), ` ${p.authors}. ${p.journal}, ${p.year}. `, out("PubMed", `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`)); li.append(about);
  const more = el("p", null, "how"); more.append(el("b", SURE[p.sure]), `. ${p.kind}${p.people ? `: ${p.people}` : ""}.${p.free ? " Free to read." : ""}`); li.append(more); if (p.limits) li.append(el("p", `Keep in mind: ${p.limits}`, "aside")); return li;
}
function drawPapers(slugged) {
  if (slugged !== undefined) { paperTopic = [...TOPICS, CASES].find(t => slug(t) === slugged) || ""; papersShown = PAPERS_AT_ONCE; }
  $("papertopics").replaceChildren(...["", CASES, ...TOPICS].map(t => { const a = el("a", t || "Everything"); a.href = "#research" + (t ? "/" + slug(t) : ""); if (t === paperTopic) a.setAttribute("aria-current", "page"); return a; }));
  $("papercare").hidden = !CARE[paperTopic]; $("papercare").textContent = CARE[paperTopic] || "";
  const now4 = $("papertopics").querySelector("[aria-current]"); $("papertopics").scrollLeft = now4.offsetLeft - $("papertopics").offsetLeft - 20;
  const story = paperTopic === CASES; $("papernote").hidden = story; $("paperform").hidden = story; $("casenote").hidden = !story; if (story) { $("papersay").textContent = `${STORIES.list.length} stories from medical journals`; $("papers").replaceChildren(...STORIES.list.map(caseCard)); $("papermore").hidden = true; return; }
  const q = $("paperq").value, rank = { good: 0, some: 1, early: 2 }, sort = $("papersort").value;
  const rows = PAPERS.list.filter(p => (!paperTopic || p.topic === paperTopic) && (!$("paperfree").checked || p.free) && allIn(plain([p.title, p.found, p.topic, p.kind, p.journal, p.authors, ...p.tags].join(" ")), q)).sort((a, b) => sort === "sure" && rank[a.sure] - rank[b.sure] || b.year - a.year || rank[a.sure] - rank[b.sure]);
  $("papersay").textContent = rows.length ? `${rows.length} ${rows.length === 1 ? "paper" : "papers"}` : "Nothing matches yet. Try one word, such as sleep or fibre."; $("papers").replaceChildren(...rows.slice(0, papersShown).map(paperCard));
  $("papermore").hidden = rows.length <= papersShown; $("papermore").textContent = `Show ${Math.min(PAPERS_AT_ONCE, rows.length - papersShown)} more`;
}
$("papermore").onclick = () => { const n = papersShown; papersShown += PAPERS_AT_ONCE; drawPapers(); $("papers").children[n].querySelector("a").focus(); };
for (const [id, type] of [["paperq", "input"], ["papersort", "change"], ["paperfree", "change"]]) $(id).addEventListener(type, () => { papersShown = PAPERS_AT_ONCE; drawPapers(); });
$("paperform").addEventListener("submit", e => e.preventDefault());
