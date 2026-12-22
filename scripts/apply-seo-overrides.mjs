// Safe post-build SEO override injector (used by SEO Paneli · Bulut 24+).
// Reads seo-overrides.json from repo root and updates <title>, meta description, OG/Twitter tags, and H1 in dist/.
// Zero dependencies. No-op when seo-overrides.json is missing or empty.
import fs from "node:fs";
import path from "node:path";

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function applySeoOverrides(distDir = path.resolve("dist"), overridesPath = path.resolve("seo-overrides.json")) {
  if (!fs.existsSync(overridesPath) || !fs.existsSync(distDir)) return 0;
  let data;
  try {
    data = JSON.parse(fs.readFileSync(overridesPath, "utf8"));
  } catch (e) {
    console.warn("seo-overrides.json skipped (invalid JSON):", e.message);
    return 0;
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return 0;
  let updated = 0;
  for (const [urlPath, entry] of Object.entries(data)) {
    if (!entry || typeof entry !== "object") continue;
    const rel = urlPath.replace(/^\/+|\/+$/g, "");
    const htmlPath = rel ? path.join(distDir, rel, "index.html") : path.join(distDir, "index.html");
    if (!fs.existsSync(htmlPath)) continue;
    let html = fs.readFileSync(htmlPath, "utf8");
    const orig = html;
    if (entry.title) {
      const t = esc(entry.title);
      html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/i, `<title>${t}</title>`);
      html = html.replace(/(<meta[^>]+property=["']og:title["'][^>]+content=["'])[^"']*(["'])/i, `$1${t}$2`);
      html = html.replace(/(<meta[^>]+name=["']twitter:title["'][^>]+content=["'])[^"']*(["'])/i, `$1${t}$2`);
    }
    if (entry.description) {
      const d = esc(entry.description);
      html = html.replace(/(<meta[^>]+name=["']description["'][^>]+content=["'])[^"']*(["'])/i, `$1${d}$2`);
      html = html.replace(/(<meta[^>]+content=["'])[^"']*(["'][^>]+name=["']description["'])/i, `$1${d}$2`);
      html = html.replace(/(<meta[^>]+property=["']og:description["'][^>]+content=["'])[^"']*(["'])/i, `$1${d}$2`);
      html = html.replace(/(<meta[^>]+name=["']twitter:description["'][^>]+content=["'])[^"']*(["'])/i, `$1${d}$2`);
    }
    if (entry.h1) {
      const h = esc(entry.h1);
      html = html.replace(/(<h1\b[^>]*>)[\s\S]*?(<\/h1>)/i, `$1${h}$2`);
    }
    if (html !== orig) {
      fs.writeFileSync(htmlPath, html, "utf8");
      updated++;
    }
  }
  if (updated) console.log(`Applied seo-overrides.json to ${updated} page(s).`);
  return updated;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  applySeoOverrides();
}
