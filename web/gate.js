// The basket gate for the web page. It must give the same answers as scripts/shopper.py: tests/test_web.py compares them.
function makeGate(ALLERGENS, LIFE, PLAIN, LABEL_WORDS) {
  const OK = "OK", ASK = "ASK", BLOCK = "BLOCK", RANK = { OK: 0, ASK: 1, BLOCK: 2 };
  ALLERGENS = Object.fromEntries(Object.entries(ALLERGENS).filter(([k]) => k[0] !== "_"));
  LABEL_WORDS = new Set(LABEL_WORDS);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const memo = f => { const m = new Map(); return (...a) => { const k = JSON.stringify(a); if (!m.has(k)) m.set(k, f(...a)); return m.get(k); }; };
  const PRECAUTION = "\\b(?:may (?:also )?contain|might contain|can contain|could contain|traces?(?: amounts?)? of|traces? (?:eventuelles? )?(?:de|d)|" +
    "peut (?:aussi )?contenir|peuvent contenir|pourrait contenir|" +
    "(?:made|produced|processed|packaged|packed|manufactured|prepared|roasted) (?:in|on|with)[a-z ]{0,40}?" +
    "(?:facility|plant|equipment|line|machinery|kitchen|factory|bakery)|" +
    "shared (?:facility|equipment|line)|same (?:facility|equipment|line)|" +
    "(?:fabrique|produit|emballe|transforme) dans)\\b";
  const NOT_BEFORE = "(?! (?:chocolate|chocolat|toffee|caramel|cookie|cookies|biscuit|biscuits|cake|crunch|brittle|croissant|croissants|fudge|solids|powder solids))(?!(?<= free) (?:from|of|range|run|roam|roaming)\\b)";
  const BEFORE = "whole|dried|rolled|plain|flat|short|ginger|sour|sweet|salted|unsalted|mixed|skim|skimmed|modified|roasted|toasted|ice|organic|white|brown|raw|ground|fresh|hydrolysed|hydrolyzed";
  const AFTER = "oil|flour|starch|powder|protein|isolate|lecithine?|syrup|sauce|paste|meal|meat|milk|cream|butter|bread|cake|stick|flake|white|yolk|juice|" +
    "extract|bran|germ|seed|solid|fat|scotch|vinegar|gelatine?|stock|broth|finger|concentrate|malt|curd|cheese|roll|crumb|loaf";
  const LOOKALIKE = Object.fromEntries([..."аеорсухіѕјԁӏοανιρκτυχεı"].map((c, i) => [c, "aeopcyxisjdloavipktuxei"[i]]));

  function norm(text) {
    text = String(text).replace(/&amp;/gi, "&").replace(/&([a-z])(?:acute|grave|circ|uml|cedil|tilde|ring|caron);|&(oe|ae)lig;/gi, (_, a, b) => a || b)
      .replace(/&#(?:([0-9]{1,7})|x([0-9a-f]{1,6}));/gi, (_, d, x) => { const n = d ? +d : parseInt(x, 16); return n < 0x110000 ? String.fromCodePoint(n) : " "; }).replace(/&[a-z]{2,8};/gi, " ").replace(/[\u2070\u00b9\u00b2\u00b3\u2074-\u2079]/g, " ");
    text = text.replace(/\p{Cf}/gu, "").replace(/(?<=\p{L})[-\u2010\u00ad]\s*[\r\n]+\s*(?=\p{L})/gu, "");
    text = text.replace(/œ|Œ/g, "oe").replace(/ß/g, "ss").replace(/æ/g, "ae");
    text = text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\x00-\x7f]/g, c => LOOKALIKE[c] || c);
    text = text.replace(/[,;:()[\]{}•·\n\r\t/]|\.(?=\s|$)/g, " | ").replace(/[^a-z0-9|]+/g, " ").replace(/(?<=[a-z]{3})(?=[0-9])|(?<=[0-9])(?=[a-z]{3})/g, " ");
    return text.replace(/\s+/g, " ").trim();
  }
  const UNFREE = /\b(?:(?<!do )not|do not (?:claim|guarantee|promise)|cannot|can t|isn t|aren t|doesn t|don t|won t|no longer|never|unable to|almost|nearly|virtually|mostly)(?: [a-z]+){0,12}? free\b/g, FREE_NO = /\bfree(?: \|)? no\b(?= \||$| [a-z]+ free\b)/g;
  const plainly = text => text.replace(UNFREE, m => m.slice(0, -5)).replace(FREE_NO, "no");
  function readings(raw) {
    raw = String(raw || "");
    return [...new Set([raw, raw.replace(/(?<=[a-zà-öø-ÿ])(?=[A-ZÀ-ÖØ-Þ])|(?<=[A-Z]{2})(?=[A-Z][a-z]{2})/g, " | ")])].map(t => plainly(norm(t)));
  }
  const source = memo(terms => {
    const parts = [...new Set(terms.map(norm).filter(Boolean))].sort((a, b) => b.length - a.length);
    if (!parts.length) return "(?!x)x";
    const alts = parts.map(p => p.split(" ").map(w => esc(w) + "(?:s|es|x)?").join("[ ]"));
    for (const p of parts) if (p.endsWith("y") && !p.includes(" ")) alts.push(esc(p.slice(0, -1)) + "ies");
    return "(?<![a-z0-9])(?:" + alts.join("|") + ")(?![a-z0-9])";
  });
  const pattern = memo(terms => new RegExp(source(terms)));
  const patterns = memo((key, claimed) => {
    const d = ALLERGENS[key], fine = d.fine_with_claim || [], inc = d.includes || [];
    let terms = d.terms, safe = [...d.safe], vague = [...d.vague];
    if (claimed) terms = terms.filter(t => !fine.includes(t));
    terms = [...terms];
    for (const o of inc) { terms.push(...ALLERGENS[o].terms); safe.push(...ALLERGENS[o].safe); vague.push(...ALLERGENS[o].vague); }
    if (key === "gluten") safe = safe.filter(s => !/\b(oat|barley|rye|avoine|orge|seigle)\b/.test(s) || s.includes("gluten"));
    const stems = [key, ...inc].flatMap(k => ALLERGENS[k].stems || []).filter(w => !(claimed && fine.includes(w)));
    const abroad = [key, ...inc].flatMap(k => ALLERGENS[k].abroad || []), short = [...new Set(terms.map(norm).filter(w => /^[a-z]{3,}$/.test(w)))].sort((a, b) => b.length - a.length);
    const glued = `|(?<![a-z0-9])(?:${BEFORE})*(?:${short.join("|")})(?:s|es)?(?:${AFTER})*s?(?![a-z0-9])` + (stems.length ? "|(?<![a-z0-9])[a-z]*(?:" + stems.map(esc).join("|") + ")[a-z]*(?![a-z0-9])" : "")
      + (abroad.length ? `|(?<![a-z0-9])(?:${abroad.join("|")})[a-z]*(?![a-z0-9])` : "");
    return [new RegExp(source(terms) + glued), new RegExp(source(safe) + NOT_BEFORE, "g"), new RegExp(source(vague))];
  });
  const pats = (k, claimed) => patterns(k, !!claimed);
  function find(text, terms, safe) {
    if (safe) text = text.replace(new RegExp(safe.source, "g"), " ~ ");
    const m = terms.exec(text);
    return m ? m[0] : null;
  }
  function oneSlip(a, b) {
    if (a === b || Math.abs(a.length - b.length) > 1) return false;
    if (a.length === b.length) {
      const d = [...a].map((_, i) => i).filter(i => a[i] !== b[i]);
      return d.length === 1 || (d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]);
    }
    if (a.length > b.length) [a, b] = [b, a];
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i) === b.slice(i + 1);
  }
  const slipWords = memo(key => {
    const ks = [key, ...(ALLERGENS[key].includes || [])];
    return [...new Set([...ks.flatMap(k => ALLERGENS[k].stems || []).filter(w => w.length >= 6),
      ...ks.flatMap(k => ALLERGENS[k].aliases).filter(w => w.length >= 6 && /^\p{L}+$/u.test(w))])];
  });
  function nearMiss(text, key, safe) {
    const words = new Set(text.replace(new RegExp(safe.source, "g"), " ~ ").match(/[a-z0-9]{5,}/g) || []);
    for (const w of [...words].sort()) if (slipWords(key).some(s => oneSlip(w, s) || oneSlip(w, s + "s"))) return w;
    return null;
  }

  const FILLER = /\b(?:allergy|allergies|allergic|allergen|free|no|avoid|avoids|without|sans|ingredients?|to|intolerance|intolerant|sensitivity|sensitive|severe|mild|serious|anaphylaxis|anaphylactic|reaction|reactions|diagnosed|confirmed|has|have|a|an|the|all|any|every|most|types?|kinds?|of|products?|protein|foods?|containing|based|cow s|cows|allergique|allergie|aux|au|les|le|la|des|de|du|tous|toutes)\b/g;
  const NONE = new Set(["none", "no", "nil", "n a", "na", "nothing", "aucune", "aucun", "no known", "none known", "nka", "nkda"]);
  const singular = w => w.endsWith("ies") && w.length > 4 ? w.slice(0, -3) + "y" : w.endsWith("oes") ? w.slice(0, -2)
    : w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
  const label = k => ALLERGENS[k].label;
  function oneAllergy(text) {
    const plain = text.replace(/\|/g, " ").replace(/\b(shell|sea) (fish|food)\b/g, "$1$2").replace(FILLER, " ").replace(/\s+/g, " ").trim().replace(/^(?!passion |dragon |star )(.+) fruits?$/, "$1");
    if (!plain) return [];
    if (["shellfish", "seafood", "fruits mer"].includes(plain))
      return ["crustacean", "mollusc", ...(plain === "shellfish" ? [] : ["fish"])].map(k => [k, label(k)]);
    if (["nut", "nuts", "noix", "fruits coque", "fruit coque"].includes(plain)) return [["tree_nut", label("tree_nut")], ["peanut", label("peanut")]];
    const keys = Object.keys(ALLERGENS), bare = plain.replace(/s+$/, "");
    const exact = keys.find(k => { const n = [k.replaceAll("_", " "), label(k), ...ALLERGENS[k].aliases].map(norm); return n.includes(plain) || n.includes(bare); });
    if (exact) return [[exact, label(exact)]];
    let found = keys.filter(k => find(plain, pats(k)[0], pats(k)[1]));
    if (found.includes("gluten") && found.includes("wheat") && !plain.includes("gluten")) found = found.filter(k => k !== "gluten");
    return found.length ? found.map(k => [k, label(k)]) : [[null, plain]];
  }
  function resolve(entry) {
    const name = typeof entry === "string" ? entry : entry.name, extra = typeof entry === "string" ? [] : (entry.also || []).map(String);
    if (typeof name !== "string" || !/\p{L}/u.test(name)) throw new Error(`'${name}' isn't an allergy anyone could check. Ask what it means.`);
    const bare = norm(name).replaceAll(" | ", " ");
    if (NONE.has(bare) || NONE.has(bare.replace(/ (allergy|allergies)$/, ""))) return [[], extra];
    let out = [];
    const raw = name.replace(/[()[\]]/g, ",").split(/\s*(?:\||[/&+]|\band\b|\bor\b|\bplus\b|\bet\b|\bou\b|,|;)\s*/);
    for (const part of raw) for (const h of oneAllergy(norm(part))) if (!out.some(o => o[0] === h[0] && o[1] === h[1])) out.push(h);
    const known = out.filter(h => h[0]);
    if (known.length && raw.length > 1) out = [...known, ...out.filter(h => !h[0])];
    if (!out.length && !extra.length) throw new Error(`'${name}' doesn't name a food. Ask which food it means.`);
    return [out, extra];
  }
  function farSlip(a, b) {
    if (a[0] !== b[0] || Math.abs(a.length - b.length) > 2) return false;
    let row = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next.push(Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]))); row = next; }
    return row[b.length] <= 2;
  }
  const FILLERS = ["and", "or", "in", "on", "at", "my", "is", "raw", "red", "not", "so", "it", "i", "we", "tea", "fig", "broad"];
  function suggest(words) {
    const known = ["shellfish", "seafood", ...Object.values(ALLERGENS).flatMap(d => [...d.aliases, ...(d.stems || [])].map(norm))], terms = Object.values(ALLERGENS).flatMap(d => d.terms.map(norm)), foods = [...PLAIN.words.map(norm), ...[...ALLERGENS.gluten.needs_claim.map(norm), ...terms].filter(n => n.length > 4)], all = new Set([...known, ...foods, ...terms, ...FILLERS, "sago", "mace"]);
    for (const w of words.match(/[a-z]{2,}/g) || []) {
      if ([w, singular(w), w.length > 5 ? w.slice(0, -2) : w].some(x => all.has(x))) continue;
      const near = (w.length < 4 ? ["egg", "nut", "soy", "milk"] : [...known, ...foods]).find(k => (k.length >= 4 || w.length < 4) && (oneSlip(w, k) || oneSlip(singular(w), k))) || known.find(k => w.length >= 6 && k.length >= 6 && farSlip(w, k));
      if (near) return near;
    }
    return null;
  }

  function isPlainFood(name) {
    const t = norm(name);
    return !pattern(PLAIN.processed_words).test(t) && !pattern(PLAIN.loose_words).test(t) && pattern(PLAIN.words).test(t);
  }
  function labelProblem(raw) {
    const text = String(raw).trim(), letters = text.match(/\p{L}/gu) || [];
    if (letters.length < 3) return "The ingredient list is empty or unreadable.";
    if (/(\.\.\.|…)\s*$|\bsee (?:more|full|pack|package|label)|\bread more|\bvoir plus|\[?(?:illegible|unreadable)\]?|\?\?|\uFFFD/i.test(text)) return "The ingredient list looks cut off or partly unreadable.";
    if ([...new Set(letters)].some(c => !/\p{Script=Latin}/u.test(c) || !norm(c))) return "Part of the label uses letters that aren't English or French.";
    if (text.split("(").length !== text.split(")").length) return "The ingredient list looks incomplete: a bracket never closes.";
    const words = norm(text).split(" ").filter(w => w !== "|" && w.length > 2);
    if (words.length >= 6 && !words.some(w => LABEL_WORDS.has(w) || LABEL_WORDS.has(w.replace(/s+$/, "")))) return "The label doesn't look like English or French.";
    return null;
  }
  function itemTexts(item) {
    let maybe = readings(item.may_contain).join(" | "); const contains = [];
    for (const t of ["name", "ingredients", "contains"].flatMap(f => readings(item[f]))) {
      const m = new RegExp(PRECAUTION).exec(t);
      if (!m) { contains.push(t); continue; }
      contains.push(t.slice(0, m.index));
      const rest = t.slice(m.index + m[0].length); maybe += " | " + rest;
      const after = /\| (?:contains|contient|ingredients) (?:\| )?(.*)/.exec(rest);
      if (after) contains.push(after[1]);
    }
    return [contains.join(" | "), maybe];
  }
  const NEGATED = /\b(?:without|no|never any|free of|free from|excluded|excludes|sans)(?: (?:the|any|added|of))? [a-z]+(?: free)?/g;
  function readPage(item) {
    const t = readings(item.page_text).join(" | ");
    return [[...t.matchAll(new RegExp(PRECAUTION, "g"))].map(m => t.slice(m.index + m[0].length, m.index + m[0].length + 200)).join(" | "), t.replace(NEGATED, " ~ ")];
  }
  const GLUTEN_FREE = /(?<!not )(?<!non )(?<!pas )\b(?:gluten free(?! (?:range|version|option|alternative|recipe|variet|line|collection))|sans gluten)\b/;
  const ELSEWHERE = /\b(?:also (?:make|sell|offer|stock|have|do|come|available)|try our|see our|looking for|prefer)(?: [a-z]+){0,4} (?:gluten free|sans gluten)\b/g;
  const WHOLE = /^(?:.* )?gluten free(?: (?:and|vegan|certified|by|products?|non|dairy|nut|soy|kosher|organic|foods?)\b.*)?$|^(?:produit )?sans gluten$/;
  function claims(item) {
    let page = plainly(norm(item.page_text || ""));
    for (const piece of norm(item.ingredients || "").split(" | ")) if (/gluten free|sans gluten/.test(piece) && !WHOLE.test(piece)) page = page.replaceAll(piece, " ~ ");
    return [plainly(norm(item.name || "")), page].some(t => GLUTEN_FREE.test(t.replace(ELSEWHERE, " ~ ")));
  }
  const HIDES = ["spice", "spices", "epice", "epices", "seasoning", "assaisonnement", "natural flavour", "natural flavor", "arome", "arome naturel", "flavouring", "flavoring", "artificial flavour", "vegetable", "fruit", "extract", "vegetable oil"];

  class Result {
    constructor() { this.verdict = OK; this.reasons = []; }
    add(verdict, who, why, src, can) {
      const e = { verdict, for: who, why };
      if (verdict === ASK) e.person_can_settle = !!can;
      if (src) e.source = src;
      if (!this.reasons.some(r => JSON.stringify(r) === JSON.stringify(e))) this.reasons.push(e);
      if (RANK[verdict] > RANK[this.verdict]) this.verdict = verdict;
    }
  }
  // An oat allergy, not coeliac disease: gluten-free oats are still oats.
  const OATS = pattern(["oat", "oatmeal", "avoine", "gruau"]);
  const meansOats = entry => { const t = norm(typeof entry === "object" ? entry.name : entry); return /\b(?:oats?|oatmeal|avoine)\b/.test(t) && !/gluten|celiac|coeliac/.test(t); };
  function checkAllergy(res, who, entry, contains, maybe, plain, market, claimed, home) {
    if (meansOats(entry)) {
      claimed = false;
      if (find(contains + " | " + maybe, OATS)) { res.add(BLOCK, who, "Contains or may contain oats. Gluten-free oats are still oats."); return; }
    }
    const [found, extra] = resolve(entry), strict = !(typeof entry === "object" && entry.may_contain === "ok");
    const unknown = found.filter(f => !f[0]).map(f => f[1]), title = String(typeof entry === "object" ? entry.name : entry);
    if (unknown.length || extra.length) {
      const own = pattern([...unknown, ...extra].flatMap(w => [w, singular(w), singular(w) + "fruit"])), hit = find(contains, own);
      if (hit) res.add(BLOCK, who, `Contains ${hit} (${title} allergy).`);
      else if (find(maybe, own)) res.add(strict ? BLOCK : ASK, who, `May contain ${title}.`);
    }
    if (unknown.length && !plain) {
      const hit = find(contains, pattern(HIDES));
      if (hit) res.add(ASK, who, `'${hit}' could hide ${title}, which shops don't have to spell out. Ask the maker.`, null, true);
    }
    for (const [k, nm] of found) {
      if (!k) continue;
      const [terms, safe, vague] = pats(k, claimed), name = k === "gluten" ? "gluten" : nm, D = ALLERGENS[k];
      let hit = find(contains, terms, safe);
      if (hit && home && k === "gluten") { res.add(ASK, who, `Contains ${hit} (gluten). Coeliac disease is about swallowing it, so this matters most for lips, hands and dishes. Your choice.`, null, true); continue; }
      if (hit) { res.add(BLOCK, who, k === "gluten" ? `Contains ${hit} (${name}).` : `Contains ${hit} (${name} allergy).`); continue; }
      if (D.needs_claim && !claimed && !home) {
        const risky = find(contains, pattern(D.needs_claim), /\bgluten free(?: [a-z]+){1,3}/);
        if (risky && !find(contains, pattern(D.no_claim_needed))) res.add(ASK, who, `No gluten-free claim. Foods like ${risky} often pick up gluten in fields and mills, so choose one labelled gluten-free.`);
      }
      hit = find(maybe, terms, safe);
      if (hit) { res.add(strict ? BLOCK : ASK, who, `May contain ${hit} (${name} allergy).`); continue; }
      const slip = nearMiss(contains + " | " + maybe, k, safe);
      if (slip) { res.add(ASK, who, `'${slip}' looks like a misspelling of something with ${name}. Read the label again.`); continue; }
      const declared = market === "CA" ? D.priority : ["US", "GB"].includes(market) ? D[`named_on_${market.toLowerCase()}_labels`] : false;
      hit = plain || declared ? null : find(contains, vague, safe);
      if (hit) res.add(ASK, who, `'${hit}' can hide ${name}. Check with the maker.`, null, true);
    }
  }
  function checkPage(res, who, entry, page, claimed) {
    if (meansOats(entry)) {
      claimed = false;
      if (find(page, OATS) && !res.reasons.some(r => r.for === who && r.verdict === BLOCK)) res.add(ASK, who, "The page mentions oats, but the ingredient list doesn't. Check which is right.");
    }
    const [found, extra] = resolve(entry);
    for (const [k, name] of found) {
      const hit = k ? find(page, pats(k, claimed)[0], pats(k, claimed)[1]) : find(page, pattern([name, singular(name), ...extra]));
      if (hit && !res.reasons.some(r => r.for === who && r.verdict === BLOCK)) res.add(ASK, who, `The page mentions ${hit}, but the ingredient list doesn't. Check which is right.`);
    }
  }
  function checkAvoid(res, who, entry, contains) {
    const [found, extra] = resolve(entry), title = String(typeof entry === "object" ? entry.name : entry);
    for (const [k] of found) if (k) { const hit = find(contains, pats(k)[0], pats(k)[1]); if (hit) res.add(BLOCK, who, `Contains ${hit} (avoids ${title}).`); }
    let words = [...found.filter(f => !f[0]).map(f => f[1]), ...extra];
    words = [...words, ...words.map(singular)];
    if (words.length) {
      const hit = find(contains, pattern(words), pattern([...words.map(w => w + " free"), ...words.map(w => "sans " + w)]));
      if (hit) res.add(BLOCK, who, `Contains ${hit} (avoids ${title}).`);
    }
  }
  const SWITCHES = { coeliac: ["coeliac disease"], wheat_free: ["wheat"], dairy_free: ["milk"], nut_free: ["tree nuts", "peanut"],
    egg_free: ["egg"], soy_free: ["soy"], fish_free: ["fish"], shellfish_free: ["shellfish"],
    sesame_free: ["sesame"], mustard_free: ["mustard"], sulphite_free: ["sulphites"], corn_free: ["corn"] };
  // Halal and kosher meat can't be confirmed from a shop page, so for those homes all meat stays out.
  const CHOICES = { vegetarian: ["red meat", "fish", "shellfish", "chicken", "turkey", "duck"],
    vegan: ["red meat", "fish", "shellfish", "chicken", "turkey", "duck", "milk", "egg", "honey", "beeswax", "cera alba", "lanolin", "carmine", "shellac"],
    pescatarian: ["red meat", "chicken", "turkey", "duck"],
    halal: ["red meat", "chicken", "turkey", "duck", "wine", "beer", "rum", "brandy", "whisky", "whiskey", "bourbon", "liqueur", "sherry", "mirin", "sake", "marsala"],
    kosher: ["red meat", "chicken", "turkey", "duck", "shellfish", "carmine", "scaleless fish"],
    no_red_meat: ["red meat"],
    no_pork: ["pork only"],
    no_beef: ["beef only"],
    no_poultry: ["chicken", "turkey", "duck"],
    fragrance_free: ["fragrance"] };
  function everyoneIn(h) {
    const on = h.switches || [];
    if (on.some(s => !SWITCHES[s] && !CHOICES[s])) throw new Error("Unknown switch.");
    return on.length ? [...h.people, { name: "Whole household", allergies: on.flatMap(s => SWITCHES[s] || []), avoid: on.flatMap(s => CHOICES[s] || []) }] : h.people;
  }
  function ruleApplies(r, p) {
    if (r.stage) return (p.life_stage || []).includes(r.stage);
    if (r.takes_medicine) return !!(p.takes_medicine || (p.medicines || []).length);
    return p.age != null && p.age >= (r.min_age || 0) && p.age < r.max_age;
  }
  function checkItem(item, household, today) {
    const country = String(household.country || "CA").toUpperCase().replace(/^UK$/, "GB"), home = item.kind === "household";
    if (!["CA", "US", "GB"].includes(country)) throw new Error("Unknown country.");
    const res = new Result(), people = everyoneIn(household), allergic = people.filter(p => (p.allergies || []).length);
    if (!String(item.name || "").trim()) throw new Error("A basket item has no name.");
    const claimedPlain = item.kind === "plain_food", plain = !item.ingredients && ((claimedPlain && isPlainFood(item.name)) || (home && pattern(PLAIN.hard_goods).test(norm(item.name))));
    const all = "Everyone", names = allergic.map(p => p.name).join(", ");
    if (!plain) {
      if (!item.ingredients) res.add(ASK, all, claimedPlain ? "This isn't on the plain-food list, so it needs an ingredient list." : "No ingredient list, so it can't be checked.", null, !allergic.length);
      else { const p = labelProblem(item.ingredients); if (p) res.add(ASK, all, p, null, !allergic.length); }
      if (allergic.length && item.ingredients) {
        const age = /^\d{4}-\d\d-\d\d$/.test(item.label_checked || "") ? Math.round((Date.parse(today) - Date.parse(item.label_checked)) / 864e5) : null;
        if (age === null) res.add(ASK, names, "No date for when this label was read. Recipes change.");
        else if (age > 30 || age < 0) res.add(ASK, names, `The label was last read on ${item.label_checked}. Read it again.`);
        if (!item.label_source) res.add(ASK, names, "No source for this label, so no one can check it.");
        else if (item.label_from !== "pack") {
          if (!String(item.page_text || "").trim()) res.add(ASK, names, "Only the ingredient box was read. Warnings are often elsewhere on the page.");
          else if (!home && !new RegExp(PRECAUTION).test(norm([item.ingredients || "", item.may_contain || "", item.page_text || ""].join(" ")))) res.add(OK, names, "This page has no 'may contain' line. That doesn't prove there's no risk, so check the pack.");
        }
      }
    }
    if (allergic.length && pattern(PLAIN.loose_words).test(norm(item.name))) res.add(ASK, names, "Sold loose, so it can pick up allergens from the bins next to it.");
    let [contains, maybe] = itemTexts(item); const [warnings, page] = readPage(item); maybe += " | " + warnings;
    const claimed = claims(item), market = home ? "" : String(item.label_market || "").toUpperCase();
    for (const p of people) {
      for (const a of p.allergies || []) { checkAllergy(res, p.name, a, contains, maybe, plain, market, claimed, home); checkPage(res, p.name, a, page, claimed); }
      for (const a of p.avoid || []) checkAvoid(res, p.name, a, contains);
      for (const r of LIFE.rules) if (!home && (r.country || country) === country && ruleApplies(r, p)) { const g = LIFE.groups[r.group]; if (find(contains, pattern(g.terms), pattern(g.safe))) res.add(r.verdict.toUpperCase(), p.name, r.why, LIFE.sources[r[`source_${country.toLowerCase()}`] || r.source], true); }
    }
    for (const a of household.never_buy || []) checkAvoid(res, all, a, contains);
    if (item.kind === "supplement" || pattern(["dietary supplement", "natural health product", "npn"]).test(contains)) res.add(BLOCK, all, "Supplements are outside this plugin. Ask a pharmacist.");
    return { verdict: res.verdict, reasons: res.reasons };
  }
  return { checkItem, resolve, suggest, norm, isPlainFood, SWITCHES, CHOICES };
}
