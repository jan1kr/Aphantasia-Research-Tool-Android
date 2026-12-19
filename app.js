"use strict";
// Imagery-Radar, eigenständige Version: holt Studien direkt bei PubMed (NCBI E-utilities), ohne Konto, ohne Schlüssel.
// Alles wird nur auf diesem Gerät gespeichert (localStorage).

const EU = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/";
const TOOL = "&tool=imagery-radar";
const TOPICS = {
  aphantasie: { name: "Aphantasie", q: "aphantasia OR aphantasic OR hyperphantasia OR anauralia OR \"congenital aphantasia\" OR \"acquired aphantasia\"", re: /aphant|hyperphant|anaural/i },
  imagery: { name: "Mental Imagery", q: "\"mental imagery\"[tiab] OR \"visual imagery\"[tiab] OR \"imagery vividness\"[tiab] OR \"vividness of imagery\"[tiab] OR \"auditory imagery\"[tiab] OR \"multisensory imagery\"[tiab] OR \"mental images\"[tiab] OR VVIQ[tiab]", re: /mental imagery|visual imagery|vividness/i },
  eyetracking: { name: "Eyetracking", zotero: "YCL3ZUSP", q: "(imagery[tiab] OR aphantasia[tiab] OR visualization[ti]) AND (\"eye tracking\"[tiab] OR eye-tracking[tiab] OR \"eye movements\"[tiab] OR \"Eye Movements\"[MeSH] OR \"Eye-Tracking Technology\"[MeSH] OR pupillometry[tiab] OR pupil[tiab] OR gaze[tiab] OR saccad*[tiab])", re: /eye[- ]?track|eye movement|gaze|pupil|saccad|fixation/i },
  training: { name: "Training", zotero: "8PXX8UF4", rev: 2, q: "\"imagery training\"[tiab] OR \"imagery rescripting\"[tiab] OR \"guided imagery\"[tiab] OR \"motor imagery training\"[tiab] OR \"functional imagery training\"[tiab] OR \"imagery practice\"[tiab] OR \"Imagery, Psychotherapy\"[MeSH]",
    // Specificity-Trainings (z. B. Future Event Specificity Training), nur mit Ergebnissen zu episodischem Gedächtnis, Imagery oder Vividness; einmalig 10 Jahre zurück
    more: [{ q: "(\"future event specificity training\"[tiab] OR \"future specificity training\"[tiab] OR \"event specificity training\"[tiab] OR \"memory specificity training\"[tiab] OR \"episodic specificity training\"[tiab] OR \"episodic specificity induction\"[tiab] OR \"specificity induction\"[tiab] OR \"episodic future thinking training\"[tiab] OR \"episodic future thinking intervention\"[tiab] OR \"specificity training\"[tiab]) AND (\"episodic memory\"[tiab] OR \"autobiographical memory\"[tiab] OR \"episodic detail\"[tiab] OR \"episodic details\"[tiab] OR imagery[tiab] OR vividness[tiab])", backfill: 3650 }], re: /imagery training|rescripting|guided imagery|imagery intervention|imagery therapy|specificity (training|induction)|episodic future thinking (training|intervention)/i },
  moral: { name: "Moralische Entscheidungen", zotero: "V4E4MQAI", backfill: 3650, q: "(aphantasia OR \"mental imagery\"[tiab] OR \"visual imagery\"[tiab] OR \"imagery vividness\"[tiab] OR \"vivid imagery\"[tiab] OR \"mental simulation\"[tiab]) AND (moral[ti] OR morality[tiab] OR \"moral judgment\"[tiab] OR \"moral judgments\"[tiab] OR \"moral judgement\"[tiab] OR \"moral judgements\"[tiab] OR \"moral decision\"[tiab] OR \"moral decisions\"[tiab] OR \"moral dilemma\"[tiab] OR \"moral dilemmas\"[tiab] OR Morals[MeSH] OR ethical[ti] OR ethics[ti])", re: /moral (judg|decision|dilemma|choice|reasoning)|morality|ethical decision/i },
  eeg: { name: "EEG", zotero: "MBFQVTGE", backfill: 730, q: "(aphantasia OR \"mental imagery\"[tiab] OR \"visual imagery\"[tiab] OR \"imagery vividness\"[tiab]) AND (EEG[tiab] OR electroencephalography[tiab] OR electroencephalographic[tiab] OR Electroencephalography[MeSH] OR \"event-related potentials\"[tiab] OR \"event-related potential\"[tiab] OR ERP[tiab] OR MEG[tiab] OR magnetoencephalography[tiab])", re: /\bEEG\b|electroencephalogra|event-related potential|\bERPs?\b|\bMEG\b/ },
};
const NOISE = /^(abstract supplement|author correction|correction|corrigendum|erratum|retraction|publisher correction|expression of concern)/i;
const MAX_KEEP = 400;

// ---------- Ursache → Wirkung aus dem englischen Titel ----------
const STOP = new Set("diverse design evaluation efficacy effectiveness impact influence novel mental psychological clinical qualitative quantitative individual brief experiences experience approach approaches framework perspective perspectives insights implications findings results case report editorial commentary comment reply response comparative randomized randomised controlled trial protocol pilot preliminary analysis investigation investigating exploring examining associated association systematic narrative a an the of in on for and or to with by from at as is are was were be been via vs versus its their into during between among under over using use used based study studies evidence effect effects role new toward towards than that this these those how what why when do does can not no across after before within without through about our we".split(" "));
const words = (text, n) => {
  const out = [];
  for (const w of String(text).replace(/[“”"'‘’()\[\]{}]/g, "").split(/[\s:;,.?!\/–—]+/)) {
    const word = w.replace(/^-+|-+$/g, "");
    if (word.length < 3 || STOP.has(word.toLowerCase()) || out.some(o => o.toLowerCase() === word.toLowerCase())) continue;
    out.push(word);
    if (out.length === n) break;
  }
  return out.join(" ");
};
const CUT = /\s+(?:in|among|during|through|via|after|before|within|with|using|across|compared|relative|than|when|while|whereas|but|which)\s+.*$|[:,;].*$/i;
// Letzte n Wörter (für die Ursache: "our findings suggest that negative birth imagery" → "negative birth imagery").
const wordsEnd = (text, n) => {
  const t = String(text).replace(/^.*\b(?:that|whether|suggest|indicate|show|showed|found|revealed|conclusion)\b/i, "");
  const all = [];
  for (const w of t.replace(/[“”"'‘’()\[\]{}]/g, "").split(/[\s:;,.?!\/–—]+/)) { const word = w.replace(/^-+|-+$/g, ""); if (word.length >= 3 && !STOP.has(word.toLowerCase())) all.push(word); }
  return all.slice(-n).join(" ");
};
const UP = /increas|improv|enhanc|boost|higher|greater|more/i, DOWN = /reduc|decreas|impair|lower|less|fewer|weaker|attenuat/i;
const ASSOC = /^(.+?)\s+(?:was|were|is|are)\s+(?:significantly\s+|positively\s+|negatively\s+|strongly\s+|independently\s+)*(?:associated|correlated|linked|related)\s+(?:to|with)\s+(.+)/i;
const CAUSE = /^(.+?)\s+(?:significantly\s+|substantially\s+|markedly\s+)?(predicted|predicts|improved|improves|reduced|reduces|increased|increases|decreased|decreases|enhanced|enhances|impaired|impairs|modulated|modulates|lowered|lowers|boosted|boosts|alleviated|alleviates|attenuated|attenuates)\s+(.+)/i;
const STRONG = [
  /\blink(?:ing|s|ed)?\s+(.+?)\s+(?:to|with|and)\s+(.+)/i,
  /^(.+?)\s+(?:is|are|was|were)\s+(?:linked|associated|related|correlated)\s+(?:to|with)\s+(.+)/i,
  /\b(?:effects?|impacts?|influence|efficacy|effectiveness)\s+of\s+(.+?)\s+(?:on|for|in|among)\s+(.+)/i,
];
const VERB = /^(.+?)\s+(?:predicts?|modulates?|reduces?|improves?|enhances?|increases?|decreases?|affects?|shapes?|impairs?|alters?|boosts?|drives?|reflects?)\s+(.+)/i;
const side = (t, n = 3) => words(String(t).replace(CUT, ""), n);
const subj = (t, n = 3) => wordsEnd(String(t), n);
const join = (a, mark, b) => a && b ? a + " " + mark + " " + b : null;
// Nur sichere Muster aus dem Titel; sonst null (dann zeigt die Karte den Originaltitel).
function headline(title) {
  const parts = String(title).split(/:\s+/), head = parts[0], rest = parts.slice(1).join(": ");
  const pair = (m, mark) => m ? join(subj(m[1].replace(CUT, "")), mark, side(m[2])) : null;
  for (const [k, re] of STRONG.entries()) for (const part of [head, rest]) { const p = pair(re.exec(part), k === 2 ? "→" : "↔"); if (p) return p; }
  const effect = /\beffects?\s+on\s+(.+)/i.exec(rest);
  if (effect) { const p = join(side(head), "→", side(effect[1])); if (p) return p; }
  for (const part of [head, rest]) {
    const m = CAUSE.exec(part);
    if (m) { const dir = UP.test(m[2]) ? "↑ " : DOWN.test(m[2]) ? "↓ " : ""; const p = join(subj(m[1]), "→", side(m[3]) && dir + side(m[3])); if (p) return p; }
  }
  for (const part of [head, rest]) { const p = pair(VERB.exec(part), "→"); if (p) return p; }
  const m = /^(.+?)\s+(?:for|to treat|to reduce|to improve)\s+(.+)/i.exec(head);
  if (m && /imagery|training|therap|intervention|rescripting|music|meditation|exercise/i.test(m[1])) return pair(m, "→");
  return null;
}
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

// ---------- PubMed-XML auswerten ----------
const pad = n => String(n).padStart(2, "0");
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function dateOf(node) {
  if (!node) return "";
  const t = sel => node.querySelector(sel)?.textContent?.trim() || "";
  const y = t("Year"); if (!y) return "";
  const mRaw = t("Month"), m = MON[mRaw.slice(0, 3).toLowerCase()] || Number(mRaw) || 1;
  return y + "-" + pad(m) + "-" + pad(Number(t("Day")) || 1);
}
function artOf(types) {
  const has = t => types.includes(t);
  if (has("Meta-Analysis")) return "Meta-Analyse";
  if (has("Systematic Review")) return "Systematischer Review";
  if (has("Randomized Controlled Trial")) return "RCT";
  if (has("Review")) return "Review";
  if (has("Case Reports")) return "Fallbericht";
  if (has("Editorial")) return "Editorial";
  if (has("Comment") || has("Letter")) return "Kommentar";
  if (has("Clinical Trial")) return "Klinische Studie";
  if (has("Preprint")) return "Preprint";
  return "Studie";
}
function parseArticles(doc, topicsById) {
  const out = [];
  for (const a of doc.querySelectorAll("PubmedArticle")) {
    const mc = a.querySelector("MedlineCitation");
    const pmid = mc?.querySelector("PMID")?.textContent?.trim();
    if (!pmid) continue;
    const art = mc.querySelector("Article");
    const title = (art?.querySelector("ArticleTitle")?.textContent || "").replace(/\s+/g, " ").trim().replace(/\.$/, "");
    if (!title || NOISE.test(title)) continue;
    const abs = [...(art?.querySelectorAll("Abstract > AbstractText") || [])].map(x => {
      const label = x.getAttribute("Label"); const text = x.textContent.replace(/\s+/g, " ").trim();
      return label ? label.charAt(0) + label.slice(1).toLowerCase() + ": " + text : text;
    }).join("\n");
    const journal = art?.querySelector("Journal ISOAbbreviation")?.textContent?.trim() || art?.querySelector("Journal Title")?.textContent?.trim() || "";
    const authors = [...(art?.querySelectorAll("AuthorList > Author") || [])];
    const first = authors[0] ? (authors[0].querySelector("LastName")?.textContent || authors[0].querySelector("CollectiveName")?.textContent || "") : "";
    const authorsFull = authors.map(x => {
      const last = x.querySelector("LastName")?.textContent?.trim(), fore = x.querySelector("ForeName")?.textContent?.trim();
      return last ? last + (fore ? ", " + fore : "") : (x.querySelector("CollectiveName")?.textContent?.trim() || "");
    }).filter(Boolean);
    const journalFull = art?.querySelector("Journal Title")?.textContent?.trim() || journal;
    const volume = art?.querySelector("JournalIssue Volume")?.textContent?.trim() || "";
    const issue = art?.querySelector("JournalIssue Issue")?.textContent?.trim() || "";
    const pages = art?.querySelector("Pagination MedlinePgn")?.textContent?.trim() || "";
    const pubYear = art?.querySelector("JournalIssue PubDate Year")?.textContent?.trim() || (art?.querySelector("JournalIssue PubDate MedlineDate")?.textContent || "").slice(0, 4);
    let doi = "";
    for (const id of a.querySelectorAll("PubmedData > ArticleIdList > ArticleId")) if (id.getAttribute("IdType") === "doi") doi = id.textContent.trim();
    if (!doi) for (const e of art?.querySelectorAll("ELocationID") || []) if (e.getAttribute("EIdType") === "doi") doi = e.textContent.trim();
    let entrez = "";
    for (const d of a.querySelectorAll("PubmedData > History > PubMedPubDate")) if (d.getAttribute("PubStatus") === "entrez") entrez = dateOf(d);
    const datum = entrez || dateOf(art?.querySelector("ArticleDate")) || dateOf(art?.querySelector("Journal PubDate"));
    const types = [...(art?.querySelectorAll("PublicationTypeList > PublicationType") || [])].map(x => x.textContent.trim());
    const themen = new Set(topicsById?.[pmid] || []);
    const text = title + " " + abs;
    for (const [id, t] of Object.entries(TOPICS)) if (t.re.test(text)) themen.add(id);
    if (!themen.size) themen.add("imagery");
    out.push({ pmid, title, abstract: abs, journal, autoren: first ? first + (authors.length > 1 ? " et al." : "") : "",
      doi, datum, art: artOf(types), themen: Object.keys(TOPICS).filter(id => themen.has(id)), kern: headline(title) ? cap(headline(title)) : "",
      authorsFull, journalFull, volume, issue, pages, year: pubYear || datum.slice(0, 4), types });
  }
  return out;
}


const tagTopics = (s, extra = []) => {
  const set = new Set([...(s.themen || []), ...extra]), text = s.title + " " + (s.abstract || "");
  for (const [id, t] of Object.entries(TOPICS)) if (t.re.test(text)) set.add(id);
  return Object.keys(TOPICS).filter(id => set.has(id));
};

// ---------- Zotero ----------
const ZOTERO = "https://api.zotero.org";
const CLASSICS = "WIJ78C6Q";
const ZOTERO_PRESET = { YCL3ZUSP: "Eyetracking Studien", "8PXX8UF4": "Trainingsstudien", V4E4MQAI: "Moralische Entscheidungen", MBFQVTGE: "EEG", [CLASSICS]: "Classics" }; // aus deinen Links; weitere Sammlungen lädt die App selbst
function toZoteroItem(s, collectionKey) {
  const creators = (s.authorsFull?.length ? s.authorsFull : [s.autoren]).filter(Boolean).map(a => {
    const [last, first] = String(a).split(/,\s*/);
    return first ? { creatorType: "author", lastName: last, firstName: first } : { creatorType: "author", name: last };
  });
  return {
    itemType: "journalArticle", title: s.title || "", creators, abstractNote: s.abstract || "",
    publicationTitle: s.journalFull || s.journal || "", journalAbbreviation: s.journal || "", volume: s.volume || "", issue: s.issue || "",
    pages: s.pages || "", date: s.datum || s.year || "", DOI: s.doi || "",
    url: s.doi ? "https://doi.org/" + s.doi : (s.pmid ? "https://pubmed.ncbi.nlm.nih.gov/" + s.pmid + "/" : ""),
    extra: s.pmid ? "PMID: " + s.pmid : "",
    tags: [...(s.themen || []).map(t => ({ tag: TOPICS[t]?.name || t })), { tag: "Imagery-Radar" }],
    collections: collectionKey ? [collectionKey] : [],
  };
}

// ---------- Oberfläche ----------
if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  const store = {
    get(k, f) { try { const v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); } catch { return f; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  };
  try { for (const k of ["ir2.projects", "ir2.picks", "ir2.pickData", "ir2.exported"]) localStorage.removeItem(k); } catch {}
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const parseDay = s => { const [y, m, d] = String(s || "").split("-").map(Number); return y ? new Date(y, (m || 1) - 1, d || 1) : null; };
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  const fmtDay = s => parseDay(s)?.toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" }) || "";
  const fmtMonth = s => parseDay(s)?.toLocaleDateString("de-DE", { month: "long", year: "numeric" }) || "Ohne Datum";
  const doiUrl = doi => /^10\.\S+$/.test(doi || "") ? "https://doi.org/" + doi.split("/").map(encodeURIComponent).join("/") : null;
  const pmUrl = pmid => /^\d+$/.test(String(pmid)) ? "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" : null;
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) { if (v == null || v === false) continue; if (k === "class") e.className = v; else if (k === "style") e.style.cssText = v; else e.setAttribute(k, v); }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k instanceof Node ? k : String(k));
    return e;
  }
  const VIEWS = ["classics", "zotero"];
  const validView = v => v in TOPICS || VIEWS.includes(v);
  const tkey = id => id + (TOPICS[id]?.rev ? "@" + TOPICS[id].rev : ""); // neue Suchbegriffe → einmalig weiter zurück suchen

  let studies = store.get("ir2.studies", []).map(s => ({ ...s, themen: tagTopics(s) }));
  let lastCheck = store.get("ir2.lastCheck", 0), lastRun = store.get("ir2.lastRun", lastCheck);
  let topicsDone = store.get("ir2.topicsDone", ["aphantasie", "imagery", "eyetracking", "training"]);
  let topic = validView(location.hash.slice(1)) ? location.hash.slice(1) : "alle";
  let onlyNew = false, running = false;
  let zot = store.get("ir2.zotero", null);        // { key, userID, username, canWrite, collections: [{key, name}], shown: [keys] }
  let zotSent = store.get("ir2.zotSent", {});      // "PMID|Sammlung" -> Zeitpunkt
  let zotData = store.get("ir2.zotData", {});      // PMID -> Studie (für den Reiter Classics)
  if (zot) for (const k of Object.keys(ZOTERO_PRESET)) if (!zot.collections.some(c => c.key === k)) { zot.collections.push({ key: k, name: ZOTERO_PRESET[k] }); zot.shown = [...new Set([...zot.shown, k])]; }
  const saveZot = () => { store.set("ir2.zotero", zot); store.set("ir2.zotSent", zotSent); store.set("ir2.zotData", zotData); };
  const zh = () => ({ "Zotero-API-Key": zot.key, "Zotero-API-Version": "3" });
  async function zFetch(path, opts = {}) {
    const r = await fetch(ZOTERO + path, { ...opts, headers: { ...zh(), ...(opts.headers || {}) }, credentials: "omit", referrerPolicy: "no-referrer" });
    if (r.status === 403) throw new Error("Zotero lehnt den Schlüssel ab (fehlende Rechte?)");
    if (r.status === 429) throw new Error("Zotero bittet um eine Pause, gleich noch mal versuchen");
    if (!r.ok) throw new Error("Zotero antwortet mit " + r.status);
    return r;
  }
  async function zConnect(key) {
    zot = { key, userID: null, username: "", collections: [], shown: Object.keys(ZOTERO_PRESET) };
    const info = await (await zFetch("/keys/current")).json();
    if (!info?.userID) throw new Error("Zotero hat keine Nutzer-ID geliefert");
    zot.userID = info.userID; zot.username = info.username || ""; zot.canWrite = !!info.access?.user?.write;
    await zLoadCollections();
  }
  async function zLoadCollections() {
    const list = await (await zFetch("/users/" + zot.userID + "/collections?limit=100")).json();
    zot.collections = list.map(c => ({ key: c.key, name: c.data?.name || c.key })).sort((a, b) => a.name.localeCompare(b.name, "de"));
    for (const [k, n] of Object.entries(ZOTERO_PRESET)) if (!zot.collections.some(c => c.key === k)) zot.collections.unshift({ key: k, name: n + " (nicht gefunden)" });
    saveZot();
  }
  async function zSend(s, coll) {
    const token = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
    const r = await zFetch("/users/" + zot.userID + "/items", { method: "POST", headers: { "Content-Type": "application/json", "Zotero-Write-Token": token }, body: JSON.stringify([toZoteroItem(s, coll)]) });
    const res = await r.json();
    if (res?.failed && Object.keys(res.failed).length) throw new Error(Object.values(res.failed)[0]?.message || "Zotero hat den Eintrag abgelehnt");
    zotSent[s.pmid + "|" + coll] = Date.now(); zotData[s.pmid] = s; saveZot();
  }
  const sentTo = coll => Object.keys(zotSent).filter(k => k.endsWith("|" + coll)).map(k => zotData[k.split("|")[0]]).filter(Boolean);

  const seen = new Set(store.get("ir2.seen", []));
  const lastVisit = store.get("ir2.lastVisit", 0), prevVisit = store.get("ir2.prevVisit", 0);
  const since = Date.now() - lastVisit > 3600e3 ? lastVisit : prevVisit;
  if (Date.now() - lastVisit > 3600e3) { store.set("ir2.prevVisit", lastVisit); store.set("ir2.lastVisit", Date.now()); }
  const isNew = s => !seen.has(s.pmid) && ((since && s.addedAt > since) || ((today() - (parseDay(s.datum) || 0)) / 864e5 <= 7));
  const markSeen = pmid => { seen.add(pmid); store.set("ir2.seen", [...seen].slice(-1000)); for (const c of document.querySelectorAll('[data-pmid="' + pmid + '"]')) { c.classList.add("seen"); c.querySelector(".new")?.remove(); } };
  const log = msg => { $("log").textContent = msg; $("log").classList.toggle("on", !!msg); };
  const colorOf = id => id in TOPICS ? id : "aphantasie";

  function chips() {
    const all = [["alle", "Alle"], ...Object.entries(TOPICS).map(([id, t]) => [id, t.name]), ["classics", "Classics"], ["zotero", "Zotero"]];
    $("chips").replaceChildren(...all.map(([id, name]) => {
      const n = id === "alle" ? studies.length : id === "classics" ? sentTo(CLASSICS).length : id === "zotero" ? null : studies.filter(s => s.themen.includes(id)).length;
      const b = h("button", { type: "button", class: "chip", "aria-pressed": String(topic === id), style: "--c:var(--c-" + colorOf(id) + ")" }, id in TOPICS ? h("i") : null, name, n == null ? null : h("b", null, n));
      b.addEventListener("click", () => { topic = id; history.replaceState(null, "", id === "alle" ? location.pathname : "#" + id); chips(); render(); });
      return b;
    }));
  }
  function card(s) {
    const main = s.themen[0] || "imagery", paper = doiUrl(s.doi) || pmUrl(s.pmid), pm = pmUrl(s.pmid);
    const c = h("article", { class: "card" + (seen.has(s.pmid) ? " seen" : ""), "data-pmid": s.pmid, style: "--c:var(--c-" + main + ")" },
      h("div", { class: "meta" }, isNew(s) ? h("span", { class: "new" }, "Neu") : null,
        h("span", { class: "tag" }, s.themen.map(t => TOPICS[t]?.name).filter(Boolean).join(" · ")), h("span", null, fmtDay(s.datum)), h("span", null, s.art)),
      s.kern ? h("p", { class: "kern" }, h("span", null, "Kern: "), s.kern) : null,
      h("h3", { lang: "en" }, paper ? h("a", { href: paper, target: "_blank", rel: "noopener noreferrer" }, s.title) : s.title),
      h("div", { class: "meta" }, [s.autoren, s.journal].filter(Boolean).join(" · ")),
      s.abstract ? h("details", null, h("summary", null, "Abstract anzeigen (englisch)"), h("p", { lang: "en" }, s.abstract)) : h("div", { class: "meta" }, "Kein Abstract in PubMed"),
      h("div", { class: "links" }, paper ? h("a", { class: "go", href: paper, target: "_blank", rel: "noopener noreferrer" }, "Paper öffnen") : null,
        pm ? h("a", { class: "pm", href: pm, target: "_blank", rel: "noopener noreferrer" }, "PubMed") : null),
      zoteroRow(s));
    c.querySelectorAll("a").forEach(a => a.addEventListener("click", () => markSeen(s.pmid)));
    return c;
  }
  // Knöpfe je Sammlung; die zum Thema passenden und Classics stehen vorn und sind hervorgehoben.
  function zoteroRow(s) {
    if (!zot?.userID) return h("div", { class: "proj" }, h("a", { href: "#zotero", class: "zlink" }, "Zotero verbinden, um Studien in deine Sammlungen zu schicken"));
    const suggested = new Set([CLASSICS, ...s.themen.map(t => TOPICS[t]?.zotero).filter(Boolean)]);
    const shown = zot.collections.filter(c => zot.shown.includes(c.key)).sort((a, b) => (suggested.has(b.key) - suggested.has(a.key)));
    if (!shown.length) return null;
    const row = h("div", { class: "proj" });
    const draw = (busy = "") => row.replaceChildren(h("span", null, "An Zotero:"), ...shown.map(c => {
      const done = !!zotSent[s.pmid + "|" + c.key];
      const b = h("button", { type: "button", class: "pchip" + (suggested.has(c.key) ? " sug" : ""), "aria-pressed": String(done), disabled: done || busy === c.key ? "" : null }, (done ? "✓ " : busy === c.key ? "… " : "→ ") + c.name);
      b.addEventListener("click", async () => {
        draw(c.key);
        try { await zSend(s, c.key); log("In Zotero › " + c.name + ": " + s.title.slice(0, 70) + (s.title.length > 70 ? " …" : "")); chips(); }
        catch (e) { log("Zotero: " + (e?.message || "Fehler")); }
        draw();
      });
      return b;
    }));
    draw();
    return row;
  }
  function zoteroPanel() {
    const sec = h("section", { class: "pbox" }, h("h2", null, "Zotero"));
    if (!zot?.userID) {
      sec.append(h("p", { class: "hint" }, "Studien direkt in deine Zotero-Sammlungen schicken. Lege auf zotero.org/settings/keys einen privaten Schlüssel an: Zugriff nur auf deine Bibliothek, mit Schreibrecht. Der Schlüssel bleibt nur auf diesem Gerät."));
      const f = h("form", { class: "addp", autocomplete: "off" },
        h("input", { id: "zkey", type: "password", placeholder: "Zotero-API-Schlüssel", "aria-label": "Zotero-API-Schlüssel", autocomplete: "off", spellcheck: "false" }),
        h("button", { type: "submit" }, "Verbinden"));
      f.addEventListener("submit", async e => {
        e.preventDefault();
        const key = $("zkey").value.trim();
        if (!/^[A-Za-z0-9]{16,40}$/.test(key)) { log("Das sieht nicht wie ein Zotero-Schlüssel aus."); return; }
        log("Verbinde mit Zotero …");
        try { await zConnect(key); saveZot(); log("Verbunden" + (zot.username ? " als " + zot.username : "") + (zot.canWrite ? "." : ". Achtung: Der Schlüssel hat kein Schreibrecht.")); }
        catch (err) { zot = null; saveZot(); log("Zotero: " + (err?.message || "Verbindung fehlgeschlagen")); }
        render(); chips();
      });
      sec.append(f);
      return sec;
    }
    sec.append(h("p", { class: "hint" }, "Verbunden" + (zot.username ? " als " + zot.username : "") + ". Diese Sammlungen erscheinen als Knöpfe an jeder Studie; die zum Thema passende und Classics stehen vorn:"));
    const list = h("div", { class: "zcols" });
    for (const c of zot.collections) {
      const id = "zc-" + c.key, box = h("input", { type: "checkbox", id, checked: zot.shown.includes(c.key) ? "" : null });
      box.addEventListener("change", () => { zot.shown = box.checked ? [...new Set([...zot.shown, c.key])] : zot.shown.filter(k => k !== c.key); saveZot(); });
      const n = sentTo(c.key).length;
      list.append(h("label", { for: id }, box, " " + c.name + (n ? " · " + n + " gesendet" : "")));
    }
    sec.append(list);
    const btns = h("div", { class: "links" });
    const reload = h("button", { type: "button", class: "pm" }, "Sammlungen neu laden");
    reload.addEventListener("click", async () => { try { await zLoadCollections(); log("Sammlungen aktualisiert."); } catch (e) { log("Zotero: " + e.message); } render(); });
    const off = h("button", { type: "button", class: "pm" }, "Schlüssel entfernen");
    off.addEventListener("click", () => confirmBox(sec, "Zotero-Schlüssel von diesem Gerät löschen?", () => { zot = null; saveZot(); render(); chips(); log("Schlüssel entfernt. Lösche ihn zusätzlich auf zotero.org, wenn du ihn nicht mehr brauchst."); }));
    btns.append(reload, off); sec.append(btns);
    return sec;
  }
  function confirmBox(where, text, yes) {
    where.querySelector(".confirm")?.remove();
    const b = h("div", { class: "confirm" }, h("span", null, text));
    const ok = h("button", { type: "button", class: "go" }, "Ja"), no = h("button", { type: "button", class: "pm" }, "Abbrechen");
    ok.addEventListener("click", yes); no.addEventListener("click", () => b.remove());
    b.append(ok, no); where.append(b);
  }
  const matches = s => { const q = $("q").value.trim().toLowerCase(); return (!onlyNew || isNew(s)) && (!q || [s.kern, s.title, s.journal, s.autoren, s.abstract].join(" ").toLowerCase().includes(q)); };
  const visible = () => topic === "classics" ? sentTo(CLASSICS).filter(matches) : studies.filter(s => (topic === "alle" || s.themen.includes(topic)) && matches(s));
  function groupList(list) {
    const groups = new Map();
    for (const s of list) { const m = fmtMonth(s.datum); if (!groups.has(m)) groups.set(m, []); groups.get(m).push(s); }
    return [...groups].flatMap(([m, items]) => [h("h2", { class: "month" }, m + " · " + items.length), h("div", { class: "list" }, items.map(card))]);
  }
  function render() {
    if (topic === "zotero") { $("main").replaceChildren(zoteroPanel()); return; }
    const list = visible().sort((a, b) => (b.datum || "").localeCompare(a.datum || ""));
    const head = topic === "classics" ? h("p", { class: "hint" }, "Projektübergreifend wichtige Studien: alles, was du mit „→ Classics“ in deine Zotero-Sammlung Classics geschickt hast.") : null;
    if (!list.length) {
      const msg = topic === "classics" ? "Noch nichts in Classics. Tippe an einer Studie auf „→ Classics“." : studies.length ? "Keine Studie passt zu diesem Filter." : running ? "Suche läuft …" : "Noch keine Studien. Tippe oben auf „Nach neuen Studien suchen“.";
      $("main").replaceChildren(...[head, h("div", { class: "empty" }, msg)].filter(Boolean)); return;
    }
    $("main").replaceChildren(...[head, ...groupList(list)].filter(Boolean));
  }
  function status() {
    const n = studies.filter(isNew).length;
    $("stat").textContent = studies.length + (studies.length === 1 ? " Studie" : " Studien") + (n ? " · " + n + " neu" : "") + (lastRun ? " · zuletzt gesucht " + new Date(lastRun).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
  }

  // PubMed erlaubt ohne Schlüssel etwa 3 Anfragen pro Sekunde; bei Überlast (429) fehlt die CORS-Kopfzeile, deshalb Pausen und ein zweiter Versuch.
  async function pm(url) {
    for (let attempt = 0; attempt < 4; attempt++) {
      try { const r = await fetch(url); if (r.ok) return r; if (r.status !== 429 && r.status < 500) throw new Error("PubMed antwortet mit " + r.status); }
      catch (e) { if (attempt === 3) throw e; }
      await sleep(2000 * 2 ** attempt);
    }
    throw new Error("PubMed ist gerade überlastet");
  }
  const getJson = async url => (await pm(url)).json();
  const getXml = async url => new DOMParser().parseFromString(await (await pm(url)).text(), "application/xml");

  async function refresh() {
    if (running) return;
    if (!navigator.onLine) { log("Keine Internetverbindung. Gespeicherte Studien bleiben sichtbar."); return; }
    running = true; $("run").disabled = true;
    try {
      const days = lastCheck ? Math.min(365, Math.max(3, Math.ceil((Date.now() - lastCheck) / 864e5) + 2)) : 120;
      const topicsById = {}, failed = [], ok = [];
      for (const [id, t] of Object.entries(TOPICS)) {
        const fresh = !topicsDone.includes(tkey(id)); // neue Themen oder neue Suchbegriffe: einmalig weiter zurück
        log("Durchsuche PubMed: " + t.name + " …");
        try {
          for (const sub of [{ q: t.q, backfill: t.backfill }, ...(t.more || [])]) {
            const span = fresh ? (sub.backfill || 365) : days;
            const j = await getJson(EU + "esearch.fcgi?db=pubmed&retmode=json&retmax=200&datetype=edat&reldate=" + span + "&term=" + encodeURIComponent(sub.q) + TOOL);
            for (const pmid of j?.esearchresult?.idlist || []) if (!(topicsById[pmid] ||= []).includes(id)) topicsById[pmid].push(id);
            await sleep(1100);
          }
          ok.push(tkey(id));
        } catch { failed.push(t.name); }
      }
      if (!ok.length) throw new Error("PubMed nicht erreichbar");
      for (const s of studies) if (topicsById[s.pmid]) s.themen = tagTopics(s, topicsById[s.pmid]);
      const known = new Set(studies.map(s => s.pmid));
      const fresh = Object.keys(topicsById).filter(id => !known.has(id));
      const added = [];
      for (let i = 0; i < fresh.length; i += 40) {
        log("Lade Details: " + Math.min(i + 40, fresh.length) + " von " + fresh.length + " …");
        const doc = await getXml(EU + "efetch.fcgi?db=pubmed&retmode=xml&id=" + fresh.slice(i, i + 40).join(",") + TOOL);
        added.push(...parseArticles(doc, topicsById).map(s => ({ ...s, addedAt: Date.now() })));
        await sleep(1100);
      }
      studies = [...added, ...studies].sort((a, b) => (b.datum || "").localeCompare(a.datum || "")).slice(0, MAX_KEEP);
      if (!failed.length) lastCheck = Date.now(); else if (!lastCheck) lastCheck = Date.now() - 118 * 864e5;
      topicsDone = [...new Set([...topicsDone, ...ok])];
      if (!store.set("ir2.studies", studies)) { studies = studies.slice(0, 200); store.set("ir2.studies", studies); }
      lastRun = Date.now();
      store.set("ir2.lastCheck", lastCheck); store.set("ir2.lastRun", lastRun); store.set("ir2.topicsDone", topicsDone);
      log((added.length ? added.length + (added.length === 1 ? " neue Studie" : " neue Studien") + " gefunden." : "Keine neuen Studien seit der letzten Suche.") + (failed.length ? " Nicht erreicht: " + failed.join(", ") + ". Beim nächsten Mal wird es erneut versucht." : ""));
    } catch (e) {
      log("Die Suche hat nicht geklappt (" + (e?.message || "Fehler") + "). Bitte später noch einmal versuchen.");
    } finally { running = false; $("run").disabled = false; chips(); render(); status(); }
  }

  $("run").addEventListener("click", refresh);
  $("q").addEventListener("input", render);
  $("only").addEventListener("click", e => { onlyNew = !onlyNew; e.currentTarget.setAttribute("aria-pressed", String(onlyNew)); render(); });
  addEventListener("hashchange", () => { const t = location.hash.slice(1); if (validView(t) || t === "") { topic = t || "alle"; chips(); render(); } });
  chips(); render(); status();
  if (Date.now() - lastRun > 12 * 3600e3 || Object.keys(TOPICS).some(t => !topicsDone.includes(tkey(t)))) refresh();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}

if (typeof module !== "undefined") module.exports = { headline, parseArticles, toZoteroItem, TOPICS };
