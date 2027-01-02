/* Eat well when you're out. The places come from OpenStreetMap, a free map made by volunteers. This page is separate from the rest of the site:
   it asks for your area only when you press a button, and it never sends your food choices anywhere. */
const $ = id => document.getElementById(id), el = (t, text, cls) => { const e = document.createElement(t); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const out = (text, href, cls) => { const a = el("a", text, cls); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; };
const LEVELS = { easy: ["Easy to eat well", "✓"], care: ["Choose with care", "~"], treat: ["Treat stop", "★"] }, ORDER = ["easy", "care", "treat"];
const DIETS = { vegan: "Vegan", vegetarian: "Vegetarian", halal: "Halal", kosher: "Kosher", gluten_free: "Gluten-free" };
const KINDS = { cafe: "Café", restaurant: "Restaurant", fast_food: "Fast food", pub: "Pub", bar: "Bar", food_court: "Food court", ice_cream: "Ice cream", marketplace: "Market", drinking_water: "Drinking water", greengrocer: "Greengrocer", farm: "Farm shop", health_food: "Health food shop", deli: "Deli", bakery: "Bakery", pastry: "Pastry shop", confectionery: "Sweet shop", supermarket: "Supermarket", convenience: "Corner shop", coffee: "Coffee shop", tea: "Tea shop" };
// One place, from what the map says about it. Nothing is guessed from its name except sweet tea shops, which the map often just calls a café.
function rate(t) {
  const kind = KINDS[t.amenity] ? t.amenity : KINDS[t.shop] ? t.shop : null; if (!kind) return null;
  const food = (t.cuisine || "").toLowerCase().split(/[;,]/).map(c => c.trim().replace(/ /g, "_")).filter(Boolean); if (/\b(bubble|boba)\b.*\btea\b|\bboba\b/i.test(t.name || "")) food.unshift("bubble_tea");
  const known = food.filter(c => RULES.cuisines[c]), base = RULES.kinds[kind], rows = known.slice(0, 3).map(c => RULES.cuisines[c]), why = [], tips = [];
  let level = rows.length ? rows.map(r => r[0]).sort((a, b) => ORDER.indexOf(b) - ORDER.indexOf(a))[0] : base[0]; // a mixed menu takes the more careful label
  if (kind === "fast_food" && level === "easy" && !food.includes("salad")) level = "care";
  for (const r of rows.length ? rows : [base]) { why.push(r[1]); tips.push(r[2]); } if (kind === "cafe" && rows.length && !known.includes("coffee_shop") && !known.includes("bubble_tea")) tips.push("To drink: an Americano or plain tea, with no syrup");
  if (/^(yes|only)$/.test(t.organic || "")) { why.push(t.organic === "only" ? "All organic" : "Some organic food"); if (level === "care") level = "easy"; }
  const diets = Object.keys(DIETS).filter(d => /^(yes|only)$/.test(t["diet:" + d] || "") || d === "vegan" && food.includes("vegan") || d === "vegetarian" && (food.includes("vegetarian") || food.includes("vegan") || /^(yes|only)$/.test(t["diet:vegan"] || "")) || d === "halal" && food.includes("halal") || d === "kosher" && food.includes("kosher"));
  const extras = [t.outdoor_seating === "yes" && "Tables outside", t.highchair === "yes" && "High chairs", t.wheelchair === "yes" && "Step-free", t.takeaway === "only" && "Takeaway only"].filter(Boolean);
  const cup = base[3] || known.some(c => ["coffee_shop", "tea", "bubble_tea"].includes(c)) ? kind === "drinking_water" ? "Bring a steel bottle." : t.takeaway === "only" ? "They only do takeaway, so bring your own steel cup." : /^(yes|only)$/.test(t["reusable_packaging:accept"] || t.reusable_packaging || "") ? "The map says they fill your own cup." : "Ask for a real mug if you’re staying, or hand over your own steel cup." : "";
  return { kind, level, why: [...new Set(why)], tips: [...new Set(tips)], diets, extras, cup };
}
const far = (a, b) => { const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.sqrt(x * x + y * y) * 6371000; };
const say = m => m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`;
let map, pins, places = [], centre = null, busy = false, asked = 0;
const wants = { diet: new Set(), level: "", kind: "" };
function start() {
  map = L.map("map", { zoomControl: true, attributionControl: true }).setView([49, -40], 3); map.attributionControl.setPrefix("");
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
  pins = L.layerGroup().addTo(map); map.on("moveend", () => { $("again").hidden = !centre || busy || map.getZoom() < 13 || far(centre, [map.getCenter().lat, map.getCenter().lng]) < 500; });
  chips("diets", Object.entries(DIETS), "checkbox", () => { wants.diet = new Set([...document.querySelectorAll("#diets input:checked")].map(i => i.value)); if (!wants.diet.size) $("fromhome").hidden = true; draw(); });
  chips("levels", [["", "All"], ...ORDER.map(k => [k, LEVELS[k][0]])], "radio", v => { wants.level = v; draw(); });
  chips("sorts", [["", "Everything"], ["eat", "Eat in"], ["coffee", "Coffee and tea"], ["shop", "Shops and markets"], ["water", "Free water"]], "radio", v => { wants.kind = v; draw(); });
  try { const g = JSON.parse(sessionStorage.getItem("home"))?.g, has = [...(g?.choices || []), ...(g?.switches || [])]; for (const [a, b] of [["vegan", "vegan"], ["vegetarian", "vegetarian"], ["halal", "halal"], ["kosher", "kosher"], ["coeliac", "gluten_free"]]) if (has.includes(a)) { document.querySelector(`#diets input[value=${b}]`).checked = true; wants.diet.add(b); } if (wants.diet.size) $("fromhome").hidden = false; } catch (e) { /* no choices kept */ }
  $("moving").replaceChildren(...RULES.moving.map(([a, b]) => { const li = el("li"); li.append(el("b", a), el("p", b)); return li; }));
}
function chips(box, list, type, done) { $(box).replaceChildren(...list.map(([v, t], n) => { const l = el("label"), i = el("input"); i.type = type; i.name = box; i.value = v; i.checked = type === "radio" && !n; i.onchange = () => done(v); l.append(i, el("span", t)); return l; })); }
const GROUPS = { eat: ["restaurant", "fast_food", "pub", "bar", "food_court", "cafe"], coffee: ["cafe", "coffee", "tea"], shop: ["marketplace", "greengrocer", "farm", "health_food", "deli", "bakery", "pastry", "confectionery", "supermarket", "convenience"], water: ["drinking_water"] };
// Asks the free map service for food places within about 1.2 km. Two services hold the same map, in case one is busy.
async function look(lat, lon, zoom) {
  if (busy) return; busy = true; const mine = ++asked; centre = [lat, lon]; $("again").hidden = true; $("results").hidden = false; $("status").textContent = "Looking at the map around here."; map.setView([lat, lon], zoom || Math.max(15, map.getZoom())); requestAnimationFrame(() => map.invalidateSize());
  const at = `(around:1200,${lat.toFixed(3)},${lon.toFixed(3)})`, q = `[out:json][timeout:20];(nwr["amenity"~"^(cafe|restaurant|fast_food|pub|food_court|ice_cream|marketplace)$"]["name"]${at};nwr["shop"~"^(greengrocer|farm|health_food|deli|bakery|pastry|confectionery|supermarket|convenience|coffee|tea)$"]["name"]${at};node["amenity"="drinking_water"]["access"!~"private|no"]${at};);out center tags 400;`;
  let got = null; for (const host of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 22000); try { const r = await fetch(host, { method: "POST", body: new URLSearchParams({ data: q }), signal: stop.signal, credentials: "omit" }); if (r.ok) got = (await r.json()).elements; } catch (e) { /* try the next one */ } finally { clearTimeout(t); } if (got) break; }
  busy = false; if (mine !== asked) return; if (!got) { $("status").textContent = "The free map service didn’t answer. It gets busy, so wait a minute and try again."; return; }
  const seen = new Set(); places = got.map(x => { const t = x.tags || {}, r = rate(t), p = [x.lat ?? x.center?.lat, x.lon ?? x.center?.lon]; if (!r || p[0] == null || /^(yes|abandoned)$/.test(t.disused || t.abandoned || "")) return null; const name = t.name || KINDS[r.kind], id = `${name}|${p[0].toFixed(3)}|${p[1].toFixed(3)}`; if (seen.has(id)) return null; seen.add(id); return { ...r, t, name, at: p, m: far(centre, p), id: `${x.type}/${x.id}` }; }).filter(Boolean); draw();
}
function shown() { return places.filter(p => (!wants.level || p.level === wants.level) && (!wants.kind || GROUPS[wants.kind].includes(p.kind)) && [...wants.diet].every(d => p.diets.includes(d) || ["greengrocer", "farm", "supermarket", "marketplace", "drinking_water"].includes(p.kind))).sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level) || a.m - b.m); }
let full = false;
function draw(keep) {
  if (!centre) return; if (!keep) full = false; const rows = shown(), list = full ? rows : rows.slice(0, 24); pins.clearLayers();
  rows.slice(0, 200).forEach(p => { L.marker(p.at, { icon: L.divIcon({ className: "pin " + p.level, html: LEVELS[p.level][1], iconSize: [30, 30] }), title: `${p.name}, ${LEVELS[p.level][0].toLowerCase()}`, alt: p.name, keyboard: false }).addTo(pins).bindPopup(() => card(p, "div"), { maxWidth: 310, minWidth: 250 }); });
  L.circleMarker(centre, { radius: 6, color: "#fff", weight: 2, fillColor: "#16241d", fillOpacity: 1 }).addTo(pins);
  $("status").textContent = !places.length ? "The map shows no food places here. It’s made by volunteers, so some areas are thin. Try a bigger town nearby." : !rows.length ? `Nothing here is marked ${[...wants.diet].map(d => DIETS[d].toLowerCase()).join(" and ") || "like that"}. That may only mean nobody has added it to the map yet, so ring and ask, or take a choice off.` : `${rows.length} ${rows.length === 1 ? "place" : "places"} within a 15-minute walk or so. Easy ones first, then the nearest.`;
  $("places").replaceChildren(...list.map(p => card(p, "li"))); $("more").hidden = rows.length <= list.length; $("more").textContent = `Show all ${rows.length}`;
}
function card(p, tag) {
  const box = el(tag, null, "place " + p.level), head = el("p", null, "lev"), dot = el("span", LEVELS[p.level][1], "dot"), links = el("p", null, "links"), tip = el("p", null, "tip"); dot.setAttribute("aria-hidden", "true"); head.append(dot, LEVELS[p.level][0]);
  box.append(head, el("h3", p.name), el("p", [KINDS[p.kind], (p.t.cuisine || "").split(/[;,]/).slice(0, 3).map(c => c.trim().replace(/_/g, " ")).filter(Boolean).join(", ").replace(/^./, c => c.toUpperCase()), say(p.m) + " away"].filter(Boolean).join(". "), "what"));
  const plant = wants.diet.has("vegan") ? "vegan" : wants.diet.has("vegetarian") ? "vegetarian" : "", meaty = /fish|chicken|meat|prawn|salmon|steak|shish|grill|lamb|beef|ceviche|sashimi|mussels|egg|cheese|yoghurt|flat white|roast|burger/i;
  const tips = plant && p.tips.some(t => meaty.test(t)) ? [...p.tips.filter(t => !meaty.test(t)), `Ask for the ${plant} dish with beans, lentils or tofu${plant === "vegetarian" ? ", or eggs" : ""}, and extra vegetables`, ...(p.cup ? [`Americano or plain tea${plant === "vegan" ? ", or coffee with a plant milk" : ""}`] : [])] : p.tips;
  tip.append(el("b", p.kind === "drinking_water" ? "" : "What to get: "), tips.join(". ") + "."); box.append(tip); if (p.cup) { const c = el("p", p.cup + " ", "cup"); const a = el("a", "See steel cups and bottles"); a.href = "index.html#aisle/household/bottles-cups-and-water"; c.append(a); box.append(c); }
  box.append(el("p", `Why: ${p.why.join(". ")}.`, "why")); const tags = [...p.diets.map(d => `Says ${DIETS[d].toLowerCase()}`), ...p.extras]; if (tags.length) { const u = el("ul", null, "tags"); u.append(...tags.map(x => el("li", x))); box.append(u); }
  if (p.t.opening_hours) box.append(el("p", `Hours on the map: ${p.t.opening_hours.slice(0, 120)}`, "why"));
  const where = encodeURIComponent(`${p.name} ${p.at[0].toFixed(5)},${p.at[1].toFixed(5)}`); if (p.kind !== "drinking_water") links.append(out("Reviews", `https://www.google.com/maps/search/?api=1&query=${where}`)); links.append(out("Directions", `https://www.google.com/maps/dir/?api=1&destination=${p.at[0].toFixed(6)},${p.at[1].toFixed(6)}&travelmode=walking`)); const site = p.t.website || p.t["contact:website"]; if (/^https:\/\/[\w.-]+(\/|$)/.test(site || "")) links.append(out("Website", site)); links.append(out("Fix on the map", `https://www.openstreetmap.org/${p.id}`)); box.append(links); return box;
}
$("more").onclick = () => { full = true; draw(true); };
$("again").onclick = () => { const c = map.getCenter(); look(c.lat, c.lng); };
$("near").onclick = () => { if (!navigator.geolocation) { $("status").textContent = "This browser can’t share where you are. Type a town instead."; $("results").hidden = false; return; } $("results").hidden = false; $("status").textContent = "Waiting for your device to say where you are."; navigator.geolocation.getCurrentPosition(p => look(p.coords.latitude, p.coords.longitude), () => { $("status").textContent = "We couldn’t get your location. Type a town or postcode instead."; $("town").focus(); }, { timeout: 12000, maximumAge: 120000 }); };
$("search").addEventListener("submit", async e => {
  e.preventDefault(); const q = $("town").value.trim(); if (q.length < 2 || busy) return; $("results").hidden = false; $("status").textContent = "Finding that place.";
  try { const r = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q, format: "jsonv2", limit: 1 })}`, { credentials: "omit" }), [x] = await r.json(); if (!x) { $("status").textContent = `We couldn’t find “${q}”. Try the town and country, such as “Halifax, Canada”.`; return; } look(+x.lat, +x.lon); } catch (err) { $("status").textContent = "The free map service didn’t answer. Wait a minute and try again."; }
});
start();
