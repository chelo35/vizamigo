/**
 * Arama motoru dizinleme kuralları (Çelebi, 23 Kasım 2026 — "index bloat" temizliği).
 * Bu sayfalar silinmez; kullanıcılar site içinden açabilir. Yalnızca <meta name="robots" content="noindex, follow">
 * alırlar ve sitemap.xml'e girmezler. Aynı kural sitemap üreticisi, prerender ve istemci tarafı SeoHead'de kullanılır.
 */

/** Arama değeri olmayan kurumsal/yasal bilgi sayfaları (/:lang/info/:id). */
export const NOINDEX_INFO_IDS = new Set(['disclaimer', 'attributions', 'kvkk_gdpr', 'standards', 'careers', 'press', 'community']);

/** İkincil hedef pasaport kombinasyonları (/:lang/:ulke/:pasaport) — şimdilik dizin dışı. */
export const NOINDEX_SECONDARY_PASSPORTS: Record<string, string[]> = {
  de: ['osterreich', 'schweiz'],
  en: ['canada', 'united-kingdom', 'india', 'australia'],
  es: ['colombia', 'mexico', 'argentina'],
  ru: ['ukraina', 'kazakhstan'],
  pt: ['portugal']
};

/**
 * Pilot beyaz listesi (Çelebi, 16 Aralık 2026 — 180 sayfalık pilotun 1. dalgası, 60 sayfa).
 * Bu ikili pasaport sayfaları NOINDEX_SECONDARY_PASSPORTS kuralına rağmen dizine açıktır ve sitemap'e girer.
 * Seçim: Search Console + Bing gösterimi olan sayfalar ve plan dosyasındaki Grup A–D koridorları.
 * Yeni dalga eklemeden önce bu dalganın 3–4 haftalık Search Console sonucuna bakılır.
 */
export const PILOT_INDEX = new Set<string>([
  // Grup A — İsviçre/Avusturya (DE)
  '/de/finnland/schweiz', '/de/spanien/schweiz', '/de/argentinien/schweiz',
  '/de/laos/schweiz', '/de/deutschland/schweiz', '/de/australien/schweiz',
  '/de/bolivien/schweiz', '/de/lettland/schweiz', '/de/kuba/schweiz',
  '/de/namibia/schweiz', '/de/simbabwe/schweiz', '/de/italien/schweiz',
  '/de/frankreich/schweiz', '/de/vietnam/schweiz', '/de/peru/schweiz',
  '/de/philippinen/osterreich', '/de/kambodscha/osterreich', '/de/singapur/osterreich',
  '/de/sudafrika/osterreich', '/de/tunesien/osterreich', '/de/indien/osterreich',
  '/de/thailand/osterreich', '/de/marokko/osterreich', '/de/mauritius/osterreich',
  '/de/syrien/osterreich',
  // Grup B — İngiltere/Kanada/Avustralya (EN)
  '/en/spain/united-kingdom', '/en/indonesia/united-kingdom', '/en/costa-rica/united-kingdom',
  '/en/oman/united-kingdom', '/en/kenya/united-kingdom', '/en/sri-lanka/united-kingdom',
  '/en/cambodia/canada', '/en/new-zealand/canada', '/en/singapore/australia',
  // Grup C — Ukrayna/Kazakistan (RU), Meksika/Kolombiya (ES)
  '/ru/respublika-koreya/ukraina', '/ru/singapur/ukraina', '/ru/kitay/ukraina',
  '/ru/avstraliya/ukraina', '/ru/yaponiya/ukraina', '/ru/filippiny/ukraina',
  '/ru/saudovskaya-araviya/ukraina', '/ru/malayziya/ukraina', '/ru/taiwan/ukraina',
  '/ru/braziliya/ukraina', '/ru/mongoliya/ukraina', '/ru/turkmenistan/kazakhstan',
  '/ru/iordaniya/kazakhstan', '/ru/panama/kazakhstan', '/es/espana/mexico',
  '/es/francia/mexico', '/es/hungria/mexico', '/es/iran/mexico',
  '/es/libano/mexico', '/es/espana/colombia',
  // Grup D — Hindistan (EN)
  '/en/poland/india', '/en/peru/india', '/en/turkiye/india',
  '/en/kenya/india', '/en/maldives/india', '/en/thailand/india',
]);

/** Pilot sayfaların sitemap lastmod tarihi (yayın günü). */
export const PILOT_LASTMOD = '2026-12-16';

/** Yolun (ör. "/de/argentinien/schweiz" ya da tam URL) dizin dışı tutulması gerekiyorsa true. */
export function isNoindexPath(input: string): boolean {
  let p = input || '/';
  try {
    if (/^https?:\/\//i.test(p)) p = new URL(p).pathname;
  } catch {
    /* yol olarak devam */
  }
  p = p.replace(/[?#].*$/, '');
  const seg = p.split('/').filter(Boolean).map((s) => {
    try {
      return decodeURIComponent(s).toLowerCase();
    } catch {
      return s.toLowerCase();
    }
  });
  if (seg.length === 2 && seg[1] === 'profile') return true;
  if (seg.length === 3 && seg[1] === 'info') return NOINDEX_INFO_IDS.has(seg[2]);
  if (seg.length === 3) return !PILOT_INDEX.has(`/${seg.join('/')}`) && (NOINDEX_SECONDARY_PASSPORTS[seg[0]] || []).includes(seg[2]);
  return false;
}
