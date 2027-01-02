/* Ways of eating: an optional start. Each is based on what its author has published, with the source, and nobody named here is connected with this site. */
function drawWays() {
  const h = homeFor(false), able = dinnersFor(G, h).map(m => m.id);
  $("ways").replaceChildren(...WAYS.map(w => {
    const li = el("li", null, "way"), pics = el("div", null, "waypics"), mine = w.dinners.filter(id => able.includes(id)), more = el("details"), go1 = el("button", "Fill my week this way", "big"), src = el("p", "Read it yourself: ", "hint");
    for (const id of mine.filter((x, n) => mine.findIndex(y => face(y) === face(x)) === n).slice(0, 3)) { const i = el("img"); i.src = `photos/dish-${id}.webp`; i.width = 1200; i.height = 900; i.loading = "lazy"; i.alt = nameIn(MEALS.find(m => m.id === id), h.country); pics.append(i); }
    w.sources.forEach((s, i) => src.append(i ? ", " : "", out(s.title, s.url)));
    more.append(el("summary", "How sure is it, and what we leave out"), el("p", w.evidence), ...(w.leave_out ? [el("p", w.leave_out)] : []), ...(w.sells ? [el("p", `Worth knowing: ${w.sells}`)] : []), src);
    go1.type = "button"; go1.disabled = !mine.length; go1.onclick = () => useWay(w);
    li.append(pics, el("h2", w.name), ...(w.person ? [el("p", `Based on what ${w.person} has published. ${w.who}`, "wayby")] : [el("p", w.who, "wayby")]), el("p", w.says), ...(w.ask_first ? [el("p", `Ask a doctor or dietitian first if: ${w.ask_first[0].toLowerCase()}${w.ask_first.slice(1)}`, "aside")] : []), more, go1);
    if (mine.length < w.dinners.length) li.append(el("p", mine.length ? `${w.dinners.length - mine.length} of its ${w.dinners.length} dinners ${w.dinners.length - mine.length === 1 ? "is" : "are"} left out for your home.` : "None of its dinners suit what your home keeps out.", "hint"));
    return li;
  }));
}
async function useWay(w) {
  const able = dinnersFor(G, household()).map(m => m.id), want = Math.max(1, Math.min(7, options().dinners)), list = w.dinners.filter(id => able.includes(id)).slice(0, want);
  setPicks(list, MEALS.map(m => m.id)); go("shop"); $("frombox").hidden = false; $("fromsay").textContent = `Your week now has ${list.length} ${list.length === 1 ? "dinner" : "dinners"} in this style: ${w.name}. Check who you’re feeding and your allergies, then fill your basket.`;
  const key = homeKey(), was = WAYS.map(x => `${x.name} week`); bag = bag.filter(b => !was.includes(b.from)); keepBag(); countBag(); // trying another style swaps the extras, it doesn’t pile them up
  await stock(w.foods); if (key !== homeKey()) return; // their allergies changed while the shops were answering
  const good = goodsFor(w.foods).filter(r => passes(r.c)), added = w.foods.map(k => good.filter(r => r.key === k).sort((x, y) => y.c.score - x.c.score || x.c.price - y.c.price)[0]).filter(r => r && !inBag(r)); for (const r of added) addToBag(r, 1, `${w.name} week`);
  if (added.length) tell(`${added.length} ${added.length === 1 ? "food" : "foods"} to go with it ${added.length === 1 ? "is" : "are"} in your basket.`);
}
