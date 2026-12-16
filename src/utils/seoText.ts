/**
 * Arama sonucunda kesilmeyen başlık ve açıklama (Çelebi, 16 Aralık 2026):
 * başlık ≤ 60, açıklama ≤ 155 karakter. Sayfa içindeki H1 ve metin değişmez; yalnızca <title> ve meta açıklama kısalır.
 */

/** İyi çalışan sayfalar: başlık/açıklamalarına dokunulmaz (Search Console'da tıklama ve ilk 10 konum). */
export const SEO_PROTECTED = new Set<string>(['de/info/visa_free_tr', 'tr/info/visa_free_tr', 'en/info/id_card_travel']);

const BRAND = ' | Vizamigo';

/** "Başlık | Vizamigo" sığmıyorsa marka eki düşer; o da sığmıyorsa en yakın ":" / " — " / "," sınırından kısaltılır. */
export function seoTitle(core: string, max = 60): string {
  const t = core.trim();
  if ((t + BRAND).length <= max) return t + BRAND;
  if (t.length <= max) return t;
  const cut = [': ', ' — ', ' – ', ' - ', ', ', '? ']
    .map((sep) => {
      let i = t.lastIndexOf(sep, max);
      while (i > 0 && i + (sep === '? ' ? 1 : 0) > max) i = t.lastIndexOf(sep, i - 1);
      return i > 0 ? t.slice(0, i + (sep === '? ' ? 1 : 0)).trim() : '';
    })
    .filter((x) => x.length >= 25 && x.length <= max)
    .sort((a, b) => b.length - a.length)[0];
  if (cut) return cut;
  const sp = t.lastIndexOf(' ', max);
  return (sp > 25 ? t.slice(0, sp) : t.slice(0, max)).replace(/[\s,:;–—-]+$/, '');
}

/** Açıklama ≤ 155: önce tam cümle, olmazsa kelime sınırında "…". */
export function seoDesc(d: string, max = 155): string {
  const t = (d || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const end = Math.max(t.lastIndexOf('. ', max - 1), t.lastIndexOf('! ', max - 1), t.lastIndexOf('? ', max - 1));
  if (end >= 80) return t.slice(0, end + 1);
  const sp = t.lastIndexOf(' ', max - 1);
  return `${t.slice(0, sp > 80 ? sp : max - 1).replace(/[\s,:;–—-]+$/, '')}…`;
}
