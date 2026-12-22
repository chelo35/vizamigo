// SEO panelinden yayımlanan metin. scripts/apply-seo-overrides.mjs bunu derlemede sayfanın HTML'ine yazar;
// React sayfayı yeniden çizdiğinde aynı metin korunsun diye burada okunur. Yalnızca o adres ve dil için geçerlidir.
export interface SeoOverride {
  path: string;
  lang?: string;
  title?: string;
  description?: string;
  h1?: string;
  faqs?: { q: string; a: string }[];
}

let cached: SeoOverride | null | undefined;

export function readSeoOverride(): SeoOverride | null {
  if (typeof document === 'undefined') return null;
  if (cached === undefined) {
    cached = null;
    try {
      const el = document.getElementById('seo-override');
      if (el?.textContent) cached = JSON.parse(el.textContent) as SeoOverride;
    } catch {}
  }
  if (!cached) return null;
  const here = window.location.pathname.endsWith('/') ? window.location.pathname : `${window.location.pathname}/`;
  return cached.path === here ? cached : null;
}
