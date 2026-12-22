// Post-build SEO override injector for the SEO panel. The same file is used in every site repo.
// Reads seo-overrides.json ({ "/path/": { title, description, h1, faqs:[{q,a}] } }) and edits the built HTML:
//   <title>, meta description, og/twitter title+description, H1, visible FAQ, FAQPage and other JSON-LD.
// It also embeds the values as <script type="application/json" id="seo-override">, so that a site whose own
// JavaScript rewrites the title in the browser can keep the published text.
// No dependencies. Does nothing when seo-overrides.json is missing or empty.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) =>
  String(s ?? "").replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos|nbsp));/gi, (_, hex, dec, name) =>
    name ? NAMED[name.toLowerCase()] : String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec)),
  );
const text = (html) => decode(String(html ?? "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
const fold = (s) => text(s).toLowerCase();
const clean = (s) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");
const jsonForHtml = (v) => JSON.stringify(v).replace(/</g, "\\u003c");

const ATTR = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const META = /<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const LD = /(<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>)([\s\S]*?)(<\/script>)/gi;

const attrs = (tag) => {
  const out = {};
  for (const m of tag.replace(/^<[a-z0-9-]+/i, "").matchAll(ATTR)) out[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? m[4] ?? "");
  return out;
};

function setMeta(html, key, value) {
  let done = false;
  let old = "";
  const next = html.replace(META, (tag) => {
    if (done) return tag;
    const a = attrs(tag);
    if ((a.name || a.property || "").toLowerCase() !== key || !("content" in a)) return tag;
    done = true;
    old = a.content;
    return tag.replace(/(\scontent\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s"'>]+)/i, (_, lead) => `${lead}"${esc(value)}"`);
  });
  return { html: next, done, old };
}

function setTitle(html, value) {
  let old = "";
  // Only the document title: an inline SVG can hold its own <title>.
  const head = html.search(/<\/head>/i);
  const cut = head < 0 ? html.length : head;
  const top = html.slice(0, cut).replace(/(<title\b[^>]*>)([\s\S]*?)(<\/title>)/i, (_, a, inner, b) => {
    old = text(inner);
    return a + esc(value) + b;
  });
  return { html: top + html.slice(cut), old };
}

// Keeps a decorated part of the H1 (for example a coloured suffix) when the new text still contains it.
function setH1(html, value) {
  return html.replace(/(<h1\b[^>]*>)([\s\S]*?)(<\/h1>)/i, (_, open, inner, close) => {
    const kept = [...inner.matchAll(/<([a-z]+)\b[^>]*>([^<]+)<\/\1>/gi)].find((m) => {
      const t = text(m[2]);
      return t && value.includes(t) && value !== t;
    });
    if (kept) {
      const t = text(kept[2]);
      const at = value.lastIndexOf(t);
      return open + esc(value.slice(0, at)) + kept[0] + esc(value.slice(at + t.length)) + close;
    }
    const only = inner.match(/^(\s*(?:<[^>]+>\s*)*)([^<]*[^<\s][^<]*)((?:\s*<\/[^>]+>)*\s*)$/);
    return only ? open + only[1] + esc(value) + only[3] + close : open + esc(value) + close;
  });
}

const walk = (node, fn) => {
  if (!node || typeof node !== "object") return;
  fn(node);
  for (const v of Array.isArray(node) ? node : Object.values(node)) walk(v, fn);
};
const isFaqPage = (n) => [].concat(n?.["@type"] || []).includes("FAQPage");
const toQuestion = (f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } });

function updateJsonLd(html, swaps, faqs, lang) {
  let faqDone = !faqs.length;
  let next = html.replace(LD, (whole, open, body, close) => {
    let data;
    try {
      data = JSON.parse(body);
    } catch {
      return whole;
    }
    const before = JSON.stringify(data);
    walk(data, (n) => {
      for (const k of ["name", "headline", "description"]) {
        if (typeof n[k] !== "string") continue;
        const hit = swaps.find(([from]) => from && clean(decode(n[k])) === from);
        if (hit) n[k] = hit[1];
      }
      if (!faqDone && isFaqPage(n)) {
        n.mainEntity = [].concat(n.mainEntity || []);
        const have = new Set(n.mainEntity.map((q) => fold(q?.name)));
        for (const f of faqs) if (!have.has(fold(esc(f.q)))) n.mainEntity.push(toQuestion(f));
        faqDone = true;
      }
    });
    return JSON.stringify(data) === before ? whole : open + jsonForHtml(data) + close;
  });
  if (!faqDone) {
    const block = `<script type="application/ld+json">${jsonForHtml({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      ...(lang ? { inLanguage: lang } : {}),
      mainEntity: faqs.map(toQuestion),
    })}</script>`;
    next = next.replace(/<\/head>/i, () => block + "</head>");
  }
  return next;
}

const FAQ_HEADING = {
  en: "Frequently asked questions", tr: "Sık sorulan sorular", de: "Häufige Fragen", fr: "Questions fréquentes",
  es: "Preguntas frecuentes", pt: "Perguntas frequentes", it: "Domande frequenti", nl: "Veelgestelde vragen",
  pl: "Najczęściej zadawane pytania", ru: "Частые вопросы", uk: "Поширені запитання", ar: "الأسئلة الشائعة",
  ja: "よくある質問", ko: "자주 묻는 질문", zh: "常见问题", id: "Pertanyaan umum", vi: "Câu hỏi thường gặp",
};

const isolate = (html) => html.replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, (m) => " ".repeat(m.length));
const dropKeys = (tag) => tag.replace(/\s(?:data-[\w-]+|id)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");

// data-seo-faq lets a site's own script hide the added questions after an in-page language change.
const mark = (tag) => tag.replace(/>$/, " data-seo-faq>");

function fromDetails(sample, f) {
  const m = sample.match(/^(<details\b[^>]*>)(\s*)(<summary\b[^>]*>)([\s\S]*?)(<\/summary>)(\s*)([\s\S]*?)(\s*<\/details>)$/i);
  if (!m) return "";
  let placed = false;
  const inner = m[4].replace(/(^|>)([^<]*[^<\s][^<]*)(?=<|$)/g, (_, pre, t) => {
    if (placed) return pre + t;
    placed = true;
    return pre + esc(f.q);
  });
  const p = m[7].match(/<p\b[^>]*>/i);
  const wrap = m[7].match(/^<div\b[^>]*>/i);
  const answer = `${wrap ? dropKeys(wrap[0]) : ""}${p ? dropKeys(p[0]) : "<p>"}${esc(f.a)}</p>${wrap ? "</div>" : ""}`;
  return mark(dropKeys(m[1]).replace(/\sopen(?:="[^"]*")?(?=[\s>])/i, "")) + m[2] + dropKeys(m[3]) + inner + m[5] + m[6] + answer + m[8];
}

// Adds the questions to the page's own FAQ list, in the markup that the page already uses.
function addVisibleFaq(html, faqs, lang) {
  const view = isolate(html);
  const known = [];
  for (const m of html.matchAll(LD)) {
    try {
      walk(JSON.parse(m[2]), (n) => {
        if (isFaqPage(n)) for (const q of [].concat(n.mainEntity || [])) known.push(fold(esc(q?.name)));
      });
    } catch {}
  }
  const present = new Set();
  const spots = [];
  for (const m of view.matchAll(/<details\b[^>]*>(?:(?!<details\b)[\s\S])*?<\/details>/gi)) {
    const q = fold(m[0].match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i)?.[1]);
    const asked = known.find((k) => k && q.startsWith(k));
    present.add(asked || q);
    if (asked) spots.push({ end: m.index + m[0].length, make: (f) => fromDetails(m[0], f) });
  }
  for (const m of view.matchAll(/(<div\b[^>]*>)?(<(h[3-5])\b[^>]*>)((?:(?!<\/\3>)[\s\S])*)<\/\3>\s*(<p\b[^>]*>)(?:(?!<\/p>)[\s\S])*<\/p>(\s*<\/div>)?/gi)) {
    const q = fold(m[4]);
    present.add(q);
    if (!known.includes(q)) continue;
    const boxed = m[1] && m[6];
    const end = m.index + m[0].length - (m[6] && !boxed ? m[6].length : 0);
    spots.push({
      end,
      make: (f) =>
        `${boxed ? mark(dropKeys(m[1])) : ""}${boxed ? dropKeys(m[2]) : mark(dropKeys(m[2]))}${esc(f.q)}</${m[3]}>${boxed ? dropKeys(m[5]) : mark(dropKeys(m[5]))}${esc(f.a)}</p>${boxed ? "</div>" : ""}`,
    });
  }
  const fresh = faqs.filter((f) => !present.has(fold(esc(f.q))));
  if (!fresh.length) return html;
  const spot = spots.sort((a, b) => a.end - b.end).at(-1);
  if (spot) {
    const block = fresh.map(spot.make).join("");
    if (block) return html.slice(0, spot.end) + block + html.slice(spot.end);
  }
  const heading = FAQ_HEADING[(lang || "en").toLowerCase().split("-")[0]] || FAQ_HEADING.en;
  const section = `<section class="faq seo-faq" data-seo-faq><h2>${esc(heading)}</h2>${fresh
    .map((f) => `<details><summary>${esc(f.q)}</summary><div class="faq-body"><p>${esc(f.a)}</p></div></details>`)
    .join("")}</section>`;
  // vizamigo has no <main>: its static page ends with a link list inside #root, which React replaces.
  const at = [/<\/main>(?![\s\S]*<\/main>)/i, /<nav\b[^>]*\bvzs-links\b/i, /<\/body>/i].map((x) => view.search(x)).find((i) => i >= 0);
  return at === undefined ? html : html.slice(0, at) + section + html.slice(at);
}

export function normalizeKey(key) {
  let p = String(key || "").split(/[?#]/)[0].replace(/\/index\.html?$/i, "/").replace(/\.html?$/i, "/");
  return "/" + p.replace(/^\/+|\/+$/g, "") + (/^\/*$/.test(p) ? "" : "/");
}

export function applyToHtml(source, entry, urlPath = "/") {
  let html = source;
  const lang = html.match(/<html\b[^>]*\blang\s*=\s*["']?([\w-]+)/i)?.[1] || "";
  const title = clean(entry.title);
  const description = clean(entry.description);
  const h1 = clean(entry.h1);
  const faqs = (Array.isArray(entry.faqs) ? entry.faqs : [])
    .map((f) => ({ q: clean(f?.q), a: clean(f?.a) }))
    .filter((f) => f.q && f.a);
  const swaps = [];
  if (title) {
    const r = setTitle(html, title);
    html = r.html;
    swaps.push([clean(r.old), title]);
    for (const k of ["og:title", "twitter:title"]) {
      const o = setMeta(html, k, title);
      html = o.html;
      if (o.done) swaps.push([clean(o.old), title]);
    }
  }
  if (description) {
    for (const k of ["description", "og:description", "twitter:description"]) {
      const o = setMeta(html, k, description);
      html = o.html;
      if (o.done) swaps.push([clean(o.old), description]);
      else if (k === "description")
        html = html.replace(/<\/title>/i, (t) => `${t}<meta name="description" content="${esc(description)}">`);
    }
  }
  if (h1) html = setH1(html, h1);
  if (faqs.length) html = addVisibleFaq(html, faqs, lang);
  html = updateJsonLd(html, swaps, faqs, lang);
  const keep = { path: urlPath, lang, ...(title && { title }), ...(description && { description }), ...(h1 && { h1 }), ...(faqs.length && { faqs }) };
  html = html.replace(/<script\b[^>]*id="seo-override"[^>]*>[\s\S]*?<\/script>/i, "");
  return html.replace(/<\/head>/i, () => `<script type="application/json" id="seo-override">${jsonForHtml(keep)}</script></head>`);
}

export function applySeoOverrides(distDir = path.resolve("dist"), overridesPath = path.resolve("seo-overrides.json")) {
  if (!fs.existsSync(overridesPath) || !fs.existsSync(distDir)) return 0;
  // A broken file must stop the build. Skipping it would silently remove every published override.
  const data = JSON.parse(fs.readFileSync(overridesPath, "utf8"));
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("seo-overrides.json must be an object");
  let updated = 0;
  for (const [key, entry] of Object.entries(data)) {
    if (!entry || typeof entry !== "object") continue;
    const urlPath = normalizeKey(key);
    const rel = urlPath.replace(/^\/|\/$/g, "");
    const file = [path.join(distDir, rel, "index.html"), ...(rel ? [path.join(distDir, rel + ".html")] : [])].find(
      (f) => path.resolve(f).startsWith(path.resolve(distDir) + path.sep) && fs.existsSync(f),
    );
    if (!file) {
      console.warn(`seo-overrides.json: no built page for ${key}`);
      continue;
    }
    const before = fs.readFileSync(file, "utf8");
    const after = applyToHtml(before, entry, urlPath);
    if (after !== before) {
      fs.writeFileSync(file, after, "utf8");
      updated++;
    }
  }
  if (updated) console.log(`Applied seo-overrides.json to ${updated} page(s).`);
  return updated;
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  applySeoOverrides(...process.argv.slice(2, 4).map((p) => path.resolve(p)));
}
