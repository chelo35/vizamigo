import data from './extraFaq.json';

export interface ExtraFaq { q: string; a: string; u?: string; h?: string; d?: string; p?: string[] }

/** Arama sorularından eklenen, kaynaklı ek SSS (ülke sayfası + JSON-LD + önceden işlenmiş HTML). */
export function getExtraFaq(code: string, lang: string, passport: string, onlyPassport = false): ExtraFaq[] {
  const byLang = (data as unknown as Record<string, Record<string, ExtraFaq[]>>)[lang];
  const list = byLang?.[code.toUpperCase()] || [];
  // ikili pasaport sayfası (onlyPassport): yalnızca bu pasaporta özel sorular; genel sorular düz ülke sayfasında
  return list.filter((f) => (onlyPassport ? !!f.p && f.p.includes(passport.toUpperCase()) : !f.p || f.p.includes(passport.toUpperCase())));
}
