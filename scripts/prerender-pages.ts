/**
 * Derlemeden sonra her sayfa için hazır HTML üretir:
 *   dist/<dil>/index.html, dist/<dil>/<ülke>/index.html, dist/<dil>/<araç>/index.html,
 *   dist/<dil>/info/<sayfa>/index.html ve dist/404.html.
 *
 * Arama motorları ve bağlantı önizlemeleri JavaScript beklemeden doğru başlığı, açıklamayı,
 * kanonik adresi, dil alternatiflerini, sayfanın özetini ve iç bağlantıları görür. React
 * yüklenince aynı içerik canlı uygulamayla değişir. Vercel önce dosyaya baktığı için
 * yönlendirme kuralına dokunmak gerekmez.
 *
 * Hata olursa derlemeyi bozmaz: uyarı yazar ve çıkar.
 */
import { isNoindexPath } from '../src/utils/indexPolicy';
import { seoTitle, seoDesc, SEO_PROTECTED } from '../src/utils/seoText';
import { getInfoPage } from '../src/data/infoPages';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
import { applyDict, loadDict, makeSubstTranslator, mapStrings, DATA_LANGS } from './data-i18n';
import { buildExtras } from './i18n-extras';
import { getFestivalGuide, buildFestivalCalendar, type FestivalGuideEntry } from '../src/data/festivalGuide';
const DIST = path.resolve(__dirname, '../dist');

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function main() {
  // Elle doğrulanmış ülke düzeltmeleri: veri üreticileri (getCountryInsights vb.) derleme boyunca bunları uygular
  {
    const dir = path.join(process.cwd(), 'src', 'data', 'country-fixes');
    const all: Record<string, unknown> = {};
    if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (/^[A-Z]{2}\.json$/.test(f)) { try { all[f.slice(0, 2)] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { console.warn('[prerender] okunamadı:', f); } }
    (globalThis as { __vzCountryFixes?: unknown }).__vzCountryFixes = all;
  }
  // Festival rehberi (src/data/festival-guide/<KOD>.json): kartlar ülke JSON'una, takvim ayrı dosyaya yazılır
  const FG: Record<string, FestivalGuideEntry[]> = {};
  {
    const dir = path.join(process.cwd(), 'src', 'data', 'festival-guide');
    if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (/^[A-Z]{2}\.json$/.test(f)) { try { FG[f.slice(0, 2)] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { console.warn('[prerender] festival okunamadı:', f); } }
  }
  const tplPath = path.join(DIST, 'index.html');
  if (!fs.existsSync(tplPath)) {
    console.warn('[prerender] dist/index.html yok, atlandı');
    return;
  }
  const tpl = fs.readFileSync(tplPath, 'utf8');

  // Vite manifest: sayfanın ihtiyaç duyduğu parçaları erkenden indir (bekleme zincirini kısaltır)
  type ME = { file: string; imports?: string[] };
  const manPath = path.join(DIST, '.vite', 'manifest.json');
  const man: Record<string, ME> = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : {};
  const walk = (key: string, seen = new Set<string>()): Set<string> => {
    const e = man[key];
    if (!e || seen.has(key)) return seen;
    seen.add(key);
    (e.imports || []).forEach((i) => walk(i, seen));
    return seen;
  };
  const preloadFor = (entry: string) =>
    [...walk(entry)]
      .map((k) => man[k].file)
      .filter((f) => f.endsWith('.js') && !tpl.includes(f))
      .map((f) => `<link rel="modulepreload" crossorigin href="/${f}" />`)
      .join('\n    ');
  const PRE: Record<string, string> = {
    country: preloadFor('src/next/CountryPage.tsx'),
    plan: preloadFor('src/next/RoutePage.tsx'),
    track: preloadFor('src/next/WalletPage.tsx'),
    nomad: preloadFor('src/next/ToolsHub.tsx'),
    consular: preloadFor('src/next/ToolsHub.tsx'),
    profile: preloadFor('src/next/ProfilePage.tsx'),
    info: preloadFor('src/next/InfoPage.tsx')
  };
  const { getCountryVisual, getOptimizedImageUrl } = await import('../src/data/countryVisuals');
  const { generateCountryJsonLd } = await import('../src/utils/countrySchemaGenerator');
  const { GUIDE_IDS, GUIDE_META, getGuide, guideGroups, guideIdsFor, sourceLabel, keyGuidesForCountry } = await import('../src/data/guides');
  const { BEST_MONTHS, WTG_IDS, isWtgId, wtgMonth, wtgIdFor, wtgCountries, wtgHeads, wtgMonthName, buildWtgFaq } = await import('../src/data/whereToGo');
  const { festivalWhen } = await import('../src/data/festivalGuide');

  const { GEO_DATA } = await import('../src/data/geoData');
  // İspanyolca/Rusça/Almanca otomatik çeviri sözlükleri tarayıcıda sonradan yüklenir; derlemede baştan yükle
  {
    const { loadLanguageDictionary } = await import('../src/i18n');
    for (const l of ['de', 'es', 'ru', 'pt'] as const) await loadLanguageDictionary(l);
  }
  const { capitalName } = await import('../src/data/capitalNames');
  // Türkçe dışı sayfalarda Türkçe kalmış veri metinlerini çevir: sözlük (cümle içi parçalar dahi) + başkent adları
  const SUBST: Record<string, (s: string) => string> = {};
  const DICTS: Record<string, Record<string, string>> = {};
  for (const l of DATA_LANGS) {
    DICTS[l] = loadDict(path.resolve(DIST, '..'), l);
    SUBST[l] = makeSubstTranslator(DICTS[l], await buildExtras(l));
  }
  const { ptArticles } = await import('../src/i18n/ptArticles');
  const trOut = (lang: string, html: string) => { const h = SUBST[lang] ? SUBST[lang](html) : html; return lang === 'pt' ? ptArticles(h) : h; };
  const { getCountryName, countryToRegion, getRegionName, getCategoryBadgeLabel, INFO: VISA_INFO } = await import('../src/data/passportData');
  const { getPassportItems } = await import('../src/utils/calculator');
  const { getCountrySeoMeta } = await import('../src/utils/schemaGenerator');
  const { buildLocalizedPath, buildAbsoluteLocalizedUrl, getHreflangAlternatesForRoute, CORE_SEO_LANGUAGES, BASE_URL } = await import('../src/utils/seoRouter');
  const { getTabSeo } = await import('../src/utils/tabSeo');

  const LANGS = CORE_SEO_LANGUAGES as readonly string[];
  const allCodes = Object.keys(GEO_DATA).sort();
  const OG: Record<string, string> = { tr: 'tr_TR', en: 'en_US', de: 'de_DE', es: 'es_ES', ru: 'ru_RU', pt: 'pt_BR' };
  const EYEBROW: Record<string, string> = { tr: 'Vize rehberi', en: 'Visa guide', de: 'Visa-Ratgeber', es: 'Guía de visados', pt: 'Guia de vistos', ru: 'Визовый гид' };
  const HOME_TITLE: Record<string, string> = {
    tr: 'Vizamigo - 199 Ülke Vize Rejimi ve Küresel Pasaport Rehberi',
    en: 'Vizamigo - Global Visa Policy & Passport Mobility Guide',
    de: 'Vizamigo - Weltweite Visabestimmungen & Reisepass-Guide',
    es: 'Vizamigo - Política Global de Visados y Guía de Pasaportes', pt: 'Vizamigo - Política global de vistos e guia de passaportes',
    ru: 'Vizamigo - Глобальный визовый режим и гид по паспортам'
  };
  const HOME_DESC: Record<string, string> = {
    tr: '199 ülkenin güncel vize kuralları ve kalış süreleri, pasaport karşılaştırma, Schengen 90/180 gün sayacı, rota planlayıcı, acil durum numaraları ve dijital göçebe rehberi.',
    en: 'Up-to-date visa rules and stay limits for 199 countries, passport comparison, Schengen 90/180 calculator, route planner, emergency numbers and a digital nomad guide.',
    de: 'Aktuelle Visaregeln und Aufenthaltsdauer für 199 Länder, Passvergleich, Schengen-Rechner 90/180, Routenplaner, Notrufnummern und Nomaden-Guide.',
    es: 'Reglas de visado y estancia para 199 países, comparación de pasaportes, calculadora Schengen 90/180, planificador de rutas, emergencias y guía para nómadas digitales.', pt: 'Regras de visto e permanência para 199 países, comparação de passaportes, calculadora Schengen 90/180, planejador de roteiros, emergências e guia para nômades digitais.',
    ru: 'Актуальные визовые правила и сроки пребывания для 199 стран, сравнение паспортов, калькулятор Шенгена 90/180, планировщик маршрута и экстренные номера.'
  };
  const CAPITAL: Record<string, string> = { tr: 'Başkent', en: 'Capital', de: 'Hauptstadt', es: 'Capital', pt: 'Capital', ru: 'Столица' };
  const UI: Record<string, { home: string; countries: string; tools: string; region: string }> = {
    tr: { home: 'Ana sayfa', countries: 'Ülkelere göre vize rehberi', tools: 'Araçlar', region: 'Aynı bölgedeki ülkeler' },
    en: { home: 'Home', countries: 'Visa guide by country', tools: 'Tools', region: 'Countries in the same region' },
    de: { home: 'Startseite', countries: 'Visa-Ratgeber nach Land', tools: 'Tools', region: 'Länder in derselben Region' },
    es: { home: 'Inicio', countries: 'Guía de visados por país', tools: 'Herramientas', region: 'Países de la misma región' },
    pt: { home: 'Início', countries: 'Guia de vistos por país', tools: 'Ferramentas', region: 'Países da mesma região' },
    ru: { home: 'Главная', countries: 'Визовый гид по странам', tools: 'Инструменты', region: 'Страны того же региона' }
  };
  const TABS = ['plan', 'track', 'nomad', 'profile', 'consular'] as const;
  // bilgi sayfaları (yedekleme aracı hariç)
  const INFO: Record<string, [string, string, string, string, string, string]> = {
    terms: ['Kullanım koşulları', 'Terms of use', 'Nutzungsbedingungen', 'Condiciones de uso', 'Условия использования', 'Termos de uso'],
    privacy: ['Gizlilik politikası', 'Privacy policy', 'Datenschutzerklärung', 'Política de privacidad', 'Политика конфиденциальности', 'Política de privacidade'],
    disclaimer: ['Sorumluluk reddi', 'Disclaimer', 'Haftungsausschluss', 'Aviso legal', 'Отказ от ответственности', 'Aviso legal'],
    kvkk_gdpr: ['KVKK ve GDPR', 'KVKK & GDPR', 'KVKK & DSGVO', 'KVKK y RGPD', 'KVKK и GDPR', 'KVKK e GDPR'],
    standards: ['Kaynaklar ve doğrulama', 'Sources & verification', 'Quellen & Überprüfung', 'Fuentes y verificación', 'Источники и проверка', 'Fontes e verificação'],
    attributions: ['Görsel kaynakları', 'Photo credits', 'Bildnachweise', 'Créditos de las fotos', 'Источники фотографий', 'Créditos das fotos'],
    appeals: ['Vize reddine itiraz', 'Visa refusal appeals', 'Widerspruch gegen Visumablehnung', 'Recurso contra la denegación de visado', 'Обжалование отказа в визе', 'Recurso contra a recusa de visto'],
    passport_lost: ['Yurt dışında pasaport kaybı', 'Lost passport abroad', 'Reisepass im Ausland verloren', 'Pasaporte perdido en el extranjero', 'Потеря паспорта за границей', 'Passaporte perdido no exterior'],
    crisis: ['Kriz masası', 'Crisis desk', 'Krisenhilfe', 'Centro de crisis', 'Кризисный центр', 'Central de crises'],
    transit: ['Transit kuralları', 'Transit rules', 'Transitbestimmungen', 'Normas de tránsito', 'Правила транзита', 'Regras de trânsito'],
    partners: ['Acenteler', 'Agencies', 'Reisebüros', 'Agencias', 'Агентства', 'Agências'],
    airlines: ['Havayolları', 'Airlines', 'Fluggesellschaften', 'Aerolíneas', 'Авиакомпании', 'Companhias aéreas'],
    insurance: ['Seyahat sigortası', 'Travel insurance', 'Reiseversicherung', 'Seguro de viaje', 'Туристическая страховка', 'Seguro viagem'],
    community: ['Topluluk', 'Community', 'Community', 'Comunidad', 'Сообщество', 'Comunidade'],
    api: ['Kurumsal API', 'Business API', 'Business-API', 'API para empresas', 'API для бизнеса', 'API para empresas'],
    mission: ['Hakkımızda', 'About Vizamigo', 'Über Vizamigo', 'Sobre Vizamigo', 'О Vizamigo', 'Sobre a Vizamigo'],
    sustainability: ['Sürdürülebilirlik', 'Sustainability', 'Nachhaltigkeit', 'Sostenibilidad', 'Устойчивое развитие', 'Sustentabilidade'],
    careers: ['Kariyer', 'Careers', 'Karriere', 'Empleo', 'Карьера', 'Vagas'],
    press: ['İletişim', 'Contact', 'Kontakt', 'Contacto', 'Контакты', 'Contato']
  };


  const tabName = (t: string, lang: string) => (getTabSeo(t, lang)?.title || t).replace(/ \| Vizamigo$/, '').split(':')[0];
  const tabLinks = (lang: string) => TABS.map((t) => `<a href="${buildLocalizedPath(lang as never, t, null)}">${esc(tabName(t, lang))}</a>`).join(' · ');
  const countryLinks = (lang: string, codes: string[]) =>
    codes.map((c) => `<a href="${buildLocalizedPath(lang as never, 'explore', c)}">${esc(getCountryName(c, lang))}</a>`).join(' · ');
  // Ülke sayfasının ihtiyaç duyduğu veri HTML'e gömülür: Googlebot ve ziyaretçi sayfayı açarken ayrıca 3 JSON isteği yapmaz
  const INLINE_X: Record<string, string> = {};
  const INLINE_L: Record<string, Record<string, string>> = {};
  let INLINE_PLUGS = '';
  const withCountryData = (code: string, lang: string, html: string) => {
    const x = INLINE_X[code], l = INLINE_L[lang]?.[code];
    if (!x || !l || !INLINE_PLUGS) return html;
    const json = `{"code":${JSON.stringify(code)},"lang":${JSON.stringify(lang)},"x":${x},"l":${l},"plugs":${INLINE_PLUGS}}`.replace(/</g, '\\u003c');
    return html.replace('</head>', () => `<script type="application/json" id="vz-cdata">${json}</script>\n  </head>`);
  };
  const LANG_NATIVE: Record<string, string> = { tr: 'Türkçe', en: 'English', de: 'Deutsch', es: 'Español', ru: 'Русский', pt: 'Português' };
  const navBlock = (lang: string, inner: string) => `<nav class="vzs-wrap vzs-links" aria-label="${esc(UI[lang].countries)}">${inner}</nav>`;
  const homeLink = (lang: string) => `<a href="${buildLocalizedPath(lang as never, 'explore', null)}">${esc(UI[lang].home)}</a>`;
  const eyebrow = (lang: string, parts: string[]) => `<span class="vzs-eye">${esc(parts.filter(Boolean).join(' · ').toLocaleUpperCase(lang))}</span>`;
  const h1 = (main: string, rest = '') =>
    `<h1 class="vzs-h1">${esc(main)}${rest ? `<span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"> — ${esc(rest)}</span>` : ''}</h1>`;
  const lead = (t: string) => `<p class="vzs-lead">${esc(t)}</p>`;

  const TPL_I18N: Record<string, { app: string; site: string; ogAlt: string; kw: string }> = {
    en: { app: 'Visa-free access worldwide, passport comparison, Schengen 90/180-day calculator, consular emergency guide and travel safety updates.', site: 'Passport, Visa & Global Travel Guide', ogAlt: 'Passport & Visa Assistant', kw: 'visa requirements, visa-free countries, passport, Schengen 90/180 calculator, lost passport abroad, consular emergency, digital nomad visa, travel guide' },
    de: { app: 'Visumfreie Einreise weltweit, Reisepass-Vergleich, Schengen-90/180-Tage-Rechner, Notfallhilfe der Konsulate und Reisesicherheit.', site: 'Reisepass-, Visa- & Reiseführer weltweit', ogAlt: 'Reisepass- & Visa-Assistent', kw: 'Einreisebestimmungen, Visum, visumfreie Länder, Reisepass, Schengen 90/180 Rechner, Reisepass verloren, Konsulat Notfall, Digital-Nomaden-Visum, Reiseführer' },
    es: { app: 'Viajes sin visado en todo el mundo, comparación de pasaportes, calculadora Schengen 90/180 días, guía consular de emergencia y seguridad de viaje.', site: 'Guía mundial de pasaportes, visados y viajes', ogAlt: 'Asistente de pasaportes y visados', kw: 'requisitos de visado, países sin visa, pasaporte, calculadora Schengen 90/180, pasaporte perdido, emergencia consular, visa de nómada digital, guía de viaje' },
    pt: { app: 'Viagens sem visto pelo mundo todo, comparação de passaportes, calculadora Schengen 90/180 dias, guia consular de emergência e segurança na viagem.', site: 'Guia mundial de passaportes, vistos e viagens', ogAlt: 'Assistente de passaportes e vistos', kw: 'requisitos de visto, países sem visto, passaporte, calculadora Schengen 90/180, passaporte perdido, emergência consular, visto de nômade digital, guia de viagem' },
    ru: { app: 'Безвизовые страны по всему миру, сравнение паспортов, калькулятор Шенгена 90/180 дней, консульская помощь и безопасность поездок.', site: 'Паспорта, визы и путешествия по всему миру', ogAlt: 'Помощник по паспортам и визам', kw: 'визовые требования, безвизовые страны, паспорт, калькулятор Шенгена 90/180, потеря паспорта, консульская помощь, виза цифрового кочевника, путеводитель' }
  };

  type Opts = { lang: string; canonical: string; alts: { hreflang: string; href: string }[]; title: string; desc?: string; body?: string; nav?: string; noindex?: boolean; head?: string; hero?: string; ogImage?: string; ogAlt?: string };
  const build = ({ lang, canonical, alts, title, desc = '', body = '', nav = '', noindex, head = '', hero = '', ogImage, ogAlt }: Opts) => {
    let html = tpl;
    // hreflang yalnızca dizine açık sayfalar arasında: noindex sayfa hreflang vermez, açık sayfa noindex bir dile işaret etmez
    alts = noindex || isNoindexPath(canonical) ? [] : alts.filter((a) => !isNoindexPath(a.href));
    // Dil değiştirici: tarayıcıların takip edebileceği gerçek <a href> bağlantıları (dizin dışı sayfalara asla bağlanmaz)
    const langLinks = alts
      .filter((a) => a.hreflang !== 'x-default' && a.hreflang !== lang && !isNoindexPath(a.href))
      .map((a) => `<a href="${a.href.replace(BASE_URL, '') || '/'}" hreflang="${a.hreflang}" lang="${a.hreflang}">${LANG_NATIVE[a.hreflang] || a.hreflang}</a>`)
      .join(' · ');
    if (langLinks) {
      const langP = `<p class="vzs-langs">${langLinks}</p>`;
      nav = nav ? nav.replace(/<\/nav>$/, `${langP}</nav>`) : `<nav class="vzs-wrap vzs-links" aria-label="Language">${langP}</nav>`;
    }
    if (ogImage) {
      // ülkeye özel paylaşım görseli (sosyal medyada ve aramada daha çok tıklanır)
      html = html.replace(/(<meta property="og:image" content=")[^"]*(")/, (_m, a, b) => `${a}${ogImage}${b}`);
      html = html.replace(/(<meta name="twitter:image" content=")[^"]*(")/, (_m, a, b) => `${a}${ogImage}${b}`);
      if (!ogImage.includes('/api/og')) html = html.replace(/\s*<meta property="og:image:(width|height)" content="[^"]*" \/>/g, '');
      if (ogAlt) html = html.replace(/(<meta property="og:image:alt" content=")[^"]*(")/, (_m, a, b) => `${a}${esc(ogAlt)}${b}`);
    }
    if (lang !== 'tr') {
      // şablonun Türkçe site tanımlarını sayfa diline çevir (JSON-LD ve paylaşım görseli metni)
      const T = TPL_I18N[lang] || TPL_I18N.en;
      html = html.replace('"Küresel vize serbestisi, çifte pasaport kıyaslama, Schengen 90/180 gün sayacı, acil durum konsolosluk rehberi ve seyahat güvenlik istihbaratı."', () => JSON.stringify(T.app));
      html = html.replace('"Akıllı Pasaport, Vize & Küresel Seyahat Rehberi"', () => JSON.stringify(T.site));
      html = html.replace('content="Vizamigo - Akıllı Pasaport & Vize Asistanı"', () => `content="${esc('Vizamigo - ' + T.ogAlt)}"`);
      html = html.replace(/(<meta name="keywords" content=")[^"]*(")/, (_m, a, b) => `${a}${esc(T.kw)}${b}`);
      if (!desc) desc = T.app;
    }
    if (head) html = html.replace('</head>', () => `    ${head}\n  </head>`);
    html = html.replace(/<html lang="[^"]*"/, `<html lang="${lang}"`);
    html = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(title)}</title>`);
    html = html.replace(/(<meta property="og:title" content=")[^"]*(")/, (_m, a, b) => `${a}${esc(title)}${b}`);
    html = html.replace(/(<meta name="twitter:title" content=")[^"]*(")/, (_m, a, b) => `${a}${esc(title)}${b}`);
    if (desc) {
      html = html.replace(/(<meta name="description" content=")[^"]*(")/, (_m, a, b) => `${a}${esc(desc)}${b}`);
      html = html.replace(/(<meta property="og:description" content=")[^"]*(")/, (_m, a, b) => `${a}${esc(desc)}${b}`);
      html = html.replace(/(<meta name="twitter:description" content=")[^"]*(")/, (_m, a, b) => `${a}${esc(desc)}${b}`);
    }
    html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, (_m, a, b) => `${a}${canonical}${b}`);
    html = html.replace(/(<meta property="og:url" content=")[^"]*(")/, (_m, a, b) => `${a}${canonical}${b}`);
    html = html.replace(/(<meta property="og:locale" content=")[^"]*(")/, (_m, a, b) => `${a}${OG[lang] || 'en_US'}${b}`);
    // dil alternatifleri: eskileri çıkar, bu sayfanınkini koy
    html = html.replace(/\s*<link rel="alternate" hreflang="[^"]*" href="[^"]*" data-dynamic-hreflang="true" \/>/g, '');
    const altTags = alts.map((a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${a.href}" data-dynamic-hreflang="true" />`).join('\n    ');
    html = html.replace(/(<link rel="canonical" href="[^"]*" \/>)/, (_m, a) => `${a}\n    ${altTags}`);
    if (body) {
      html = html.replace(/<span class="vzs-eye" id="vzs-eye">[\s\S]*?<div class="vzs-search"><\/div>\s*<div class="vzs-chips"><\/div>/, () => body);
      // dil başlığını değiştiren küçük betik gerekmez
      html = html.replace(/<script>\s*\(function \(\) \{\s*try \{\s*var m = location\.pathname[\s\S]*?<\/script>/, '');
    }
    if (hero) {
      // ülke vb. sayfalarda ana sayfa kapağını önceden yükleme
      html = html.replace(/\s*<link\s+rel="preload"\s+as="image"[^>]*id="vz-home-preload"\s*\/>/, '');
      html = html.replace(/<section class="vzs-hero">[\s\S]*?<div class="vzs-sea"><\/div><\/section>/, () => `${hero}${nav}`);
      html = html.replace(/<script>\s*\(function \(\) \{\s*try \{\s*var m = location\.pathname[\s\S]*?<\/script>/, '');
    } else if (nav) html = html.replace('<div class="vzs-sea"></div></section>', () => `<div class="vzs-sea"></div></section>${nav}`);
    if (lang !== 'tr' && !body && !hero) {
      // ana sayfanın sabit karşılama metni: tarayıcıdaki küçük betiği beklemeden sayfa dilinde olsun
      const m = html.match(/var t = (\{ en: \[[\s\S]*?\] \})\[m && m\[1\]\];/);
      try {
        const t = m ? (Function(`return ${m[1]}`)() as Record<string, string[]>)[lang] : null;
        if (t) {
          html = html.replace(/(<span class="vzs-eye" id="vzs-eye">)[^<]*(<\/span>)/, (_m, a, b) => `${a}${esc(t[0])}${b}`);
          html = html.replace(/(<h1 class="vzs-h1" id="vzs-h1">)[^<]*(<\/h1>)/, (_m, a, b) => `${a}${esc(t[1])}${b}`);
          html = html.replace(/(<p class="vzs-lead" id="vzs-lead">)[^<]*(<\/p>)/, (_m, a, b) => `${a}${esc(t[2])}${b}`);
        }
      } catch {}
    }
    if (noindex || isNoindexPath(canonical)) html = html.replace(/(<meta name="robots" content=")[^"]*(")/, '$1noindex, follow$2');
    return lang === 'tr' ? html : trOut(lang, html);
  };
  const write = (rel: string, html: string) => {
    const out = path.join(DIST, rel);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, html);
  };

  const { LANG_PASS, PASSPORT_PAGES } = await import('../src/data/passportPages');
  const { buildPassportPath } = await import('../src/utils/seoRouter');
  const { getPassportBrief } = await import('../src/utils/passportBrief');
  const PP_TITLE: Record<string, string> = { tr: 'Diğer pasaportlar', en: 'Entry rules for other passports', de: 'Einreise mit anderen Pässen', es: 'Requisitos para otros pasaportes', pt: 'Requisitos para outros passaportes', ru: 'Правила для других паспортов' };
  const FAQ_TITLE: Record<string, string> = { tr: 'Sık sorulan sorular', en: 'Frequently asked questions', de: 'Häufige Fragen', es: 'Preguntas frecuentes', pt: 'Perguntas frequentes', ru: 'Частые вопросы' };
  // ülke verisi (sayfa içi bilgi bölümü de bundan beslenir)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CDATA: Record<string, Record<string, any>> = {};
  // ülke sayfası verisi: ülke başına küçük JSON (sayfa 1,6 MB'lık dosyayı beklemesin)
  {
    const { getCountryInsights, capSafetyByAdvisory } = await import('../src/data/countryInsights');
    const { getOfficialAdvisories } = await import('../src/data/officialAdvisories');
    const { getCountryTravelIntelligence } = await import('../src/data/countryTravelIntelligence');
    const { getCountryEncyclopedia } = await import('../src/data/countryEncyclopedia');
    const { getCountryItinerary } = await import('../src/data/countryItineraries');
    const { getVerifiedCountryRecord } = await import('../src/data/verifiedCountryData');
    const { getCountryNomadApps } = await import('../src/data/rideAndDeliveryApps');
    const dicts = DICTS;
    const FIX_DIR = path.join(process.cwd(), 'src', 'data', 'country-fixes');
    const COUNTRY_FIXES: Record<string, Record<string, unknown>> = {};
    Object.assign(COUNTRY_FIXES, (globalThis as { __vzCountryFixes?: Record<string, Record<string, unknown>> }).__vzCountryFixes || {});
    const deepMerge = <T,>(a: T, b: unknown): T => {
      if (!b || typeof b !== 'object' || Array.isArray(b) || !a || typeof a !== 'object' || Array.isArray(a)) return (b === undefined ? a : b) as T;
      const o: Record<string, unknown> = { ...(a as Record<string, unknown>) };
      for (const [k, v] of Object.entries(b as Record<string, unknown>)) o[k] = deepMerge(o[k], v);
      return o as T;
    };
    const plugs: Record<string, string[]> = {};
    let files = 0;
    for (const code of allCodes) {
      const intel0 = getCountryTravelIntelligence(code, getCountryName(code, 'en'));
      const trIntelFix = (COUNTRY_FIXES[code]?.tr as { intel?: unknown } | undefined)?.intel;
      const intel = trIntelFix ? deepMerge(intel0, trIntelFix) : intel0;
      plugs[code] = intel.plugs.types;
      const insEn = getCountryInsights(code, 'en');
      INLINE_X[code] = JSON.stringify({ intel, verified: getVerifiedCountryRecord(code), official: getOfficialAdvisories(code), apps: getCountryNomadApps(code, insEn.transport.popularRideApps || []) });
      write(path.join('data', 'country', 'x', `${code}.json`), INLINE_X[code]);
      files++;
      for (const lang of LANGS) {
        const local = { insights: getCountryInsights(code, lang), enc: getCountryEncyclopedia(code, lang as never), itin: getCountryItinerary(code, lang as never) };
        const dict = dicts[lang];
        // Türkçe dışı dillerde, Türkçe kalmış metinleri sözlükten çevir (dilden bağımsız intel dahil)
        let out = dict && Object.keys(dict).length ? { ...applyDict(local, dict), intel: applyDict(intel, dict) } : local;
        if (lang !== 'tr' && SUBST[lang]) {
          out = mapStrings(out, SUBST[lang]);
          const geo = (out as { enc?: { geography?: { capital?: string } } }).enc?.geography;
          if (geo && GEO_DATA[code]) geo.capital = capitalName(code, lang, GEO_DATA[code].capital);
        }
        // Elle doğrulanmış ülke düzeltmeleri (src/data/country-fixes/<KOD>.json): şablondan gelen alanların yerine geçer
        const fix = COUNTRY_FIXES[code]?.[lang] as { intel?: unknown } | undefined;
        if (fix) {
          // intel düzeltmesi varsa tam intel'in üzerine uygulanır (Türkçe dosyada intel ayrıca x/ dosyasından gelir)
          if (fix.intel && !(out as { intel?: unknown }).intel) out = { ...out, intel };
          out = deepMerge(out, fix);
        }
        { const o = out as { insights?: { safety: { safetyScore: number } } }; if (o.insights) o.insights = capSafetyByAdvisory(o.insights, code, lang); }
        if (FG[code]) {
          const cu = (out as { enc?: { culture?: Record<string, unknown> } }).enc?.culture;
          if (cu && Array.isArray(cu.festivals)) { const fg = getFestivalGuide(FG[code], lang, cu.festivals as string[]); if (fg.cards.length) { cu.festivalCards = fg.cards; cu.festivalRest = fg.rest; } }
        }
        const localStr = lang === 'pt' ? ptArticles(JSON.stringify(out)) : JSON.stringify(out);
        (INLINE_L[lang] ||= {})[code] = localStr;
        write(path.join('data', 'country', lang, `${code}.json`), localStr);
        (CDATA[lang] ||= {})[code] = lang === 'tr' && !(out as { intel?: unknown }).intel ? { ...out, intel } : out;
        files++;
      }
    }
    INLINE_PLUGS = JSON.stringify(plugs);
    write(path.join('data', 'plugs.json'), INLINE_PLUGS);
    // takip e-postaları (api/alerts) için: pasaport başına vize durumu ve ülke adresleri
    {
      const { getCountrySlug } = await import('../src/utils/countrySlugs');
      for (const pp of allCodes) write(path.join('data', 'visa', `${pp}.json`), JSON.stringify(getPassportItems(pp).map((x) => [x.c, x.cat, x.v, x.id ? 1 : 0])));
      const slugs: Record<string, Record<string, string>> = {};
      const names: Record<string, Record<string, string>> = {};
      for (const lg of LANGS) {
        slugs[lg] = {};
        names[lg] = {};
        for (const c of allCodes) {
          slugs[lg][c] = getCountrySlug(c, lg as never);
          names[lg][c] = getCountryName(c, lg);
        }
      }
      write(path.join('data', 'countries-meta.json'), JSON.stringify({ slugs, names }));
    }
    console.log(`[prerender] ${files} ülke veri dosyası yazıldı`);
  }

  let n = 0;
  for (const lang of LANGS) {
    // dil ana sayfası: başlık, açıklama ve bütün ülkelere bağlantı (Google sayfaları bulsun)
    write(path.join(buildLocalizedPath(lang as never, 'explore', null), 'index.html'), build({
      lang,
      canonical: buildAbsoluteLocalizedUrl(lang as never, 'explore', null),
      alts: getHreflangAlternatesForRoute('explore', null),
      title: HOME_TITLE[lang],
      desc: HOME_DESC[lang],
      nav: navBlock(lang, `<h2>${esc(UI[lang].countries)}</h2><p>${countryLinks(lang, allCodes)}</p><h2>${esc(UI[lang].tools)}</h2><p>${tabLinks(lang)}</p>`)
    }));
    n++;


    // sayfa içi bilgi bölümü: düzeltilmiş veriden kısa, doğru ve dile özgü metin (arama motoru + JS çalıştırmayan tarayıcılar)
    const OA = await import('../src/data/officialAdvisories');
    const OAL = await import('../src/data/officialAdvisoryLabels');
    const FL: Record<string, Record<string, string>> = {
      tr: { facts: 'Kısaca', adv: 'Resmî seyahat uyarıları', eng: 'İngilizce', capital: 'Başkent', currency: 'Para birimi', best: 'En iyi zaman', plug: 'Priz', water: 'Musluk suyu', waterY: 'İçilebilir', waterN: 'İçilmesi önerilmez', sos: 'Acil numaralar', police: 'Polis', amb: 'Ambulans', gen: 'Genel', safety: 'Güvenlik', tip: 'Bahşiş', pay: 'Ödeme', ride: 'Taksi uygulamaları', langs: 'Dil', budget: 'Günlük bütçe', budgetB: 'ekonomik', budgetM: 'orta', esim: 'İnternet & eSIM', route: 'Önerilen gezi rotası', places: 'Mutlaka görülecek yerler', food: 'Ne yenir', phrases: 'İşe yarar kelimeler', tips: 'Güvenlik ipuçları' },
      en: { facts: 'Quick facts', adv: 'Official travel advisories', eng: 'English', capital: 'Capital', currency: 'Currency', best: 'Best time to visit', plug: 'Plugs', water: 'Tap water', waterY: 'Safe to drink', waterN: 'Not recommended', sos: 'Emergency numbers', police: 'Police', amb: 'Ambulance', gen: 'General', safety: 'Safety', tip: 'Tipping', pay: 'Payments', ride: 'Ride apps', langs: 'Language', budget: 'Daily budget', budgetB: 'budget', budgetM: 'mid-range', esim: 'Internet & eSIM', route: 'Suggested itinerary', places: 'Must-see places', food: 'What to eat', phrases: 'Useful phrases', tips: 'Safety tips' },
      de: { facts: 'Kurz & knapp', adv: 'Offizielle Reisehinweise', eng: 'Englisch', capital: 'Hauptstadt', currency: 'Währung', best: 'Beste Reisezeit', plug: 'Steckdosen', water: 'Leitungswasser', waterY: 'Trinkbar', waterN: 'Nicht empfohlen', sos: 'Notrufnummern', police: 'Polizei', amb: 'Rettung', gen: 'Allgemein', safety: 'Sicherheit', tip: 'Trinkgeld', pay: 'Bezahlen', ride: 'Taxi-Apps', langs: 'Sprache', budget: 'Tagesbudget', budgetB: 'günstig', budgetM: 'Mittelklasse', esim: 'Internet & eSIM', route: 'Empfohlene Reiseroute', places: 'Sehenswürdigkeiten', food: 'Was man essen sollte', phrases: 'Nützliche Wörter', tips: 'Sicherheitstipps' },
      es: { facts: 'Datos rápidos', adv: 'Avisos oficiales de viaje', eng: 'Inglés', capital: 'Capital', currency: 'Moneda', best: 'Mejor época', plug: 'Enchufes', water: 'Agua del grifo', waterY: 'Potable', waterN: 'No recomendable', sos: 'Teléfonos de emergencia', police: 'Policía', amb: 'Ambulancia', gen: 'General', safety: 'Seguridad', tip: 'Propinas', pay: 'Pagos', ride: 'Apps de taxi', langs: 'Idioma', budget: 'Presupuesto diario', budgetB: 'económico', budgetM: 'medio', esim: 'Internet y eSIM', route: 'Itinerario recomendado', places: 'Lugares imprescindibles', food: 'Qué comer', phrases: 'Frases útiles', tips: 'Consejos de seguridad' },
      pt: { facts: 'Resumo rápido', adv: 'Alertas oficiais de viagem', eng: 'Inglês', capital: 'Capital', currency: 'Moeda', best: 'Melhor época', plug: 'Tomadas', water: 'Água da torneira', waterY: 'Potável', waterN: 'Não recomendável', sos: 'Telefones de emergência', police: 'Polícia', amb: 'Ambulância', gen: 'Geral', safety: 'Segurança', tip: 'Gorjetas', pay: 'Pagamentos', ride: 'Apps de táxi', langs: 'Idioma', budget: 'Orçamento diário', budgetB: 'econômico', budgetM: 'médio', esim: 'Internet e eSIM', route: 'Roteiro recomendado', places: 'Lugares imperdíveis', food: 'O que comer', phrases: 'Frases úteis', tips: 'Dicas de segurança' },
      ru: { facts: 'Коротко', adv: 'Официальные предупреждения', eng: 'Английский', capital: 'Столица', currency: 'Валюта', best: 'Лучшее время', plug: 'Розетки', water: 'Вода из-под крана', waterY: 'Можно пить', waterN: 'Пить не рекомендуется', sos: 'Экстренные номера', police: 'Полиция', amb: 'Скорая', gen: 'Общий', safety: 'Безопасность', tip: 'Чаевые', pay: 'Оплата', ride: 'Такси-приложения', langs: 'Язык', budget: 'Бюджет в день', budgetB: 'эконом', budgetM: 'средний', esim: 'Интернет и eSIM', route: 'Рекомендуемый маршрут', places: 'Что посмотреть', food: 'Что попробовать', phrases: 'Полезные фразы', tips: 'Советы по безопасности' }
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const FEST_H: Record<string, string> = { tr: 'Festivaller ve etkinlikler', en: 'Festivals & events', de: 'Feste & Veranstaltungen', es: 'Festivales y eventos', pt: 'Festivais e eventos', ru: 'Праздники и фестивали' };
    const festHtml = (code: string, lang: string): string => {
      const cu = CDATA[lang]?.[code]?.enc?.culture;
      const fg = { cards: (cu?.festivalCards || []) as Array<{ name: string; when: string; place?: string; about: string; tip: string }> };
      if (!fg.cards.length) return '';
      return `<section class="vzs-fest"><h2>${esc(FEST_H[lang] || FEST_H.en)}</h2>${fg.cards.map((f) => `<h3>${esc(f.name)}</h3><p><b>${esc(f.when)}${f.place ? ` · ${esc(f.place)}` : ''}</b></p><p>${esc(f.about)} ${esc(f.tip)}</p>`).join('')}</section>`;
    };
    const WTG_H: Record<string, string> = { tr: 'Gitmek için en iyi aylar', en: 'Best months to go', de: 'Beste Reisemonate', es: 'Mejores meses para ir', pt: 'Melhores meses para ir', ru: 'Лучшие месяцы для поездки' };
    const wtgHtml = (code: string, lang: string): string => {
      const ms = BEST_MONTHS[code];
      if (!ms?.length) return '';
      return `<p><b>${esc(WTG_H[lang] || WTG_H.en)}:</b> ${ms.map((m) => `<a href="/${lang}/info/${wtgIdFor(m)}">${esc(wtgMonthName(m, lang))}</a>`).join(' · ')}</p>`;
    };
    const factsHtml = (code: string, lang: string): string => {
      const d = CDATA[lang]?.[code];
      if (!d) return '';
      const L = FL[lang] || FL.en;
      const t = (x: unknown) => (typeof x === 'string' ? x.trim() : '');
      const arr = (x: unknown): string[] => (Array.isArray(x) ? x.map((y) => (typeof y === 'string' ? y : '')).filter(Boolean) : []);
      const ins = d.insights || {}, enc = d.enc || {}, itin = d.itin || {}, intel = d.intel || {};
      const geo = GEO_DATA[code];
      const rows: Array<[string, string]> = [];
      const add = (k: string, v: string) => { if (v) rows.push([k, v]); };
      add(L.capital, geo?.capital ? capitalName(code, lang, geo.capital) : '');
      add(L.currency, t(ins.currency));
      add(L.best, t(ins.bestMonths) || t(enc.tourism?.bestSeasons));
      const pl = intel.plugs;
      add(L.plug, pl?.types?.length ? `${pl.types.join(', ')}${pl.voltage ? ` · ${pl.voltage}` : ''}${pl.frequency ? ` / ${pl.frequency}` : ''}` : t(ins.plugType));
      const w = intel.waterAndHealth;
      if (w && typeof w.tapWaterSafe === 'boolean') add(L.water, `${w.tapWaterSafe ? L.waterY : L.waterN}${t(w.tapWaterDesc) ? ` – ${t(w.tapWaterDesc)}` : ''}`);
      const em = ins.safety?.emergencyNumbers;
      if (em) add(L.sos, [em.police && `${L.police} ${em.police}`, em.ambulance && `${L.amb} ${em.ambulance}`, em.general && em.general !== em.police && `${L.gen} ${em.general}`].filter(Boolean).join(' · '));
      if (ins.safety?.safetyLevel) add(L.safety, `${t(ins.safety.safetyLevel)}${t(ins.safety.crimeRateSummary) ? ` – ${t(ins.safety.crimeRateSummary)}` : ''}`);
      const oa = OA.getOfficialAdvisories(code);
      const advHtml = oa.items.length ? oa.items.map((x) => `<a href="${x.url}" rel="nofollow noopener">${esc(OAL.advisoryAgencyName(x.agency, lang))}</a>: ${x.level}/4 – ${esc(OAL.advisoryLabel(x, lang))} (${x.date})`).join('; ') : '';
      add(L.tip, t(enc.economy?.tippingCulture));
      add(L.pay, t(enc.economy?.paymentCulture));
      add(L.ride, arr(ins.transport?.popularRideApps).join(', '));
      add(L.langs, [t(enc.language?.officialLanguages).replace(/\.$/, ''), t(enc.language?.englishProficiency) && `${L.eng}: ${t(enc.language?.englishProficiency)}`].filter(Boolean).join(' · '));
      const lc = ins.livingCosts;
      if (lc?.dailyBudgetBackpackerUsd) add(L.budget, `${L.budgetB} ${t(lc.dailyBudgetBackpackerUsd)}${lc.dailyBudgetMidrangeUsd ? ` · ${L.budgetM} ${t(lc.dailyBudgetMidrangeUsd)}` : ''}`);
      add(L.esim, t(ins.internet?.esimAvailability));
      let h = rows.length ? `<section class="vzs-facts"><h2>${esc(L.facts)}</h2><ul>${rows.map(([k, v]) => `<li><b>${esc(k)}:</b> ${esc(v)}</li>`).join('')}${advHtml ? `<li><b>${esc(L.adv)}:</b> ${advHtml}</li>` : ''}</ul></section>` : '';
      const stops = Array.isArray(itin.stops) ? itin.stops : [];
      if (stops.length) {
        h += `<section class="vzs-route"><h2>${esc(L.route)}${t(itin.routeName) ? `: ${esc(t(itin.routeName))}` : ''}</h2>${t(itin.routeSummary) ? `<p>${esc(t(itin.routeSummary))}</p>` : ''}<ol>${stops
          .map((st: { name?: string; durationBadge?: string; recommendedDuration?: string; highlights?: unknown }) => `<li><b>${esc(t(st.name).replace(/^[^:]{1,20}:\s*/, ''))}</b>${t(st.durationBadge) || t(st.recommendedDuration) ? ` (${esc(t(st.durationBadge) || t(st.recommendedDuration))})` : ''}${arr(st.highlights).length ? ` – ${esc(arr(st.highlights).slice(0, 4).join(', '))}` : ''}</li>`)
          .join('')}</ol></section>`;
      }
      const places = arr(enc.tourism?.mustSeePlaces);
      if (places.length) h += `<section><h2>${esc(L.places)}</h2><ul>${places.slice(0, 8).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`;
      const food = arr(enc.gastronomy?.famousDishes);
      if (food.length) h += `<section><h2>${esc(L.food)}</h2><ul>${food.slice(0, 6).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`;
      const tips = arr(ins.safety?.safeTravelTips);
      if (tips.length) h += `<section><h2>${esc(L.tips)}</h2><ul>${tips.slice(0, 4).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`;
      const ph = Array.isArray(enc.language?.phrases) ? enc.language.phrases : [];
      if (ph.length) h += `<section><h2>${esc(L.phrases)}</h2><ul>${ph.slice(0, 5).map((x: { phrase?: string; meaning?: string; translation?: string }) => `<li>${esc(t(x.phrase))} – ${esc(t(x.translation) || t(x.meaning))}</li>`).join('')}</ul></section>`;
      return h;
    };
    // ülke sayfaları: dilin ana pasaportu (tr→TR, en→US, de→DE, es→ES, ru→RU) + pasaporta özel sayfalar
    const GEN_GUIDE: Record<string, string> = { tr: 'Genel ülke rehberi', en: 'General country guide', de: 'Allgemeiner Reiseführer', es: 'Guía general del país', ru: 'Общий гид по стране', pt: 'Guia geral do país' };
    const renderCountry = (code: string, pass: string, passPage: boolean) => {
      const relPath = passPage ? buildPassportPath(lang as never, code, pass) : buildLocalizedPath(lang as never, 'explore', code);
      const ppList = PASSPORT_PAGES[lang as 'en'].filter((p) => p !== code && p !== pass);
      const ppNav = ppList.length || passPage
        ? `<h2>${esc(PP_TITLE[lang])}</h2><p>${passPage ? `<a href="${buildLocalizedPath(lang as never, 'explore', code)}">${esc(getCountryName(code, lang))}: ${esc(getCountryName(LANG_PASS[lang as 'en'], lang))}</a> · ` : ''}${ppList.map((p) => `<a href="${buildPassportPath(lang as never, code, p)}">${esc(getCountryName(p, lang))}</a>`).join(' · ')}</p>`
        : '';
      const meta = getCountrySeoMeta(code, lang as never, pass, passPage);
      const name = getCountryName(code, lang);
      // Değerli rehberlere doğal iç bağlantı (EES, UK ETA, Schengen evrakları, vize ücretleri, sigorta)
      const kCat = code === pass ? 'own' : getPassportItems(pass).find((x) => x.c === code)?.cat;
      const kGuides = code === pass ? [] : keyGuidesForCountry(code, lang, pass, kCat);
      const INS: Record<string, string> = { tr: 'Seyahat sağlık sigortası', en: 'Travel insurance', de: 'Reisekrankenversicherung', es: 'Seguro de viaje', ru: 'Страховка для поездки', pt: 'Seguro viagem' };
      const GH: Record<string, string> = { tr: 'İlgili rehberler', en: 'Related guides', de: 'Passende Ratgeber', es: 'Guías relacionadas', ru: 'Полезные гиды', pt: 'Guias relacionados' };
      const guideNav = code === pass ? '' : `<h2>${esc(GH[lang] || GH.en)}</h2><p>${[...kGuides.map((g) => `<a href="/${lang}/info/${g}">${esc(getGuide(g, lang).title.replace(/\s*\|\s*Vizamigo\s*$/, ''))}</a>`), `<a href="/${lang}/info/insurance">${esc(INS[lang] || INS.en)}</a>`].join(' · ')}</p>`;
      const reg = countryToRegion[code] || '';
      const region = getRegionName(reg, lang);
      const cap = (GEO_DATA as Record<string, { capital?: string }>)[code]?.capital;
      const near = allCodes.filter((c) => c !== code && reg && countryToRegion[c] === reg).slice(0, 12);
      const ld = generateCountryJsonLd({ countryCode: code, language: lang as never, currentPassport: pass, pairPage: passPage });
      // görünür SSS: yapılandırılmış verideki soru-cevaplar sayfada da yazılı olsun (Google kuralı;
      // JavaScript çalıştırmayan yapay zekâ tarayıcıları da bu metni okur)
      const faqNode = ((ld as { '@graph'?: Array<Record<string, unknown>> })['@graph'] || [ld as Record<string, unknown>]).find((x) => x['@type'] === 'FAQPage') as
        | { mainEntity?: Array<{ name: string; acceptedAnswer: { text: string } }> }
        | undefined;
      const faqHtml = faqNode?.mainEntity?.length
        ? `<section class="vzs-faq"><h2>${esc(FAQ_TITLE[lang] || FAQ_TITLE.en)}</h2>${faqNode.mainEntity.map((q) => `<h3>${esc(q.name)}</h3><p>${esc(q.acceptedAnswer.text)}</p>`).join('')}</section>`
        : '';
      // güven satırı: kimin, ne zaman, hangi kaynakla kontrol ettiği (YMYL sayfalarında Google'ın aradığı bilgi)
      const trustHtml = (() => {
        const det = (VISA_INFO as Record<string, { d?: string; h?: string }>)[`${pass}-${code}`];
        const TRM = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
        const mm = det?.d?.trim().match(/^(\p{L}+)\s+(\d{4})$/u);
        const mi = mm ? TRM.indexOf(mm[1].toLocaleLowerCase('tr')) : -1;
        const when = mi >= 0 ? new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(new Date(Number(mm![2]), mi, 1)) : new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(new Date(2026, 10, 1));
        const src = det?.h ? (lang === 'tr' ? det.h : det.h.replace(/\s*\([^)]*\)/g, '').replace(/ ve /g, ' · ').trim()) : '';
        const T = {
          tr: ['Vizamigo editörlüğü tarafından kontrol edildi', 'Son kontrol', 'Kaynak', 'Passport Index ve resmî kaynak kontrolleri', 'Bilgileri nasıl doğruluyoruz', 'Hakkımızda'],
          en: ['Checked by the Vizamigo editorial team', 'Last checked', 'Source', 'Passport Index and official-source checks', 'How we verify information', 'About Vizamigo'],
          de: ['Geprüft von der Vizamigo-Redaktion', 'Zuletzt geprüft', 'Quelle', 'Passport Index und Prüfung amtlicher Quellen', 'So prüfen wir unsere Angaben', 'Über Vizamigo'],
          es: ['Revisado por el equipo editorial de Vizamigo', 'Última revisión', 'Fuente', 'Passport Index y revisión de fuentes oficiales', 'Cómo verificamos la información', 'Sobre Vizamigo'],
          pt: ['Revisado pela equipe editorial da Vizamigo', 'Última revisão', 'Fonte', 'Passport Index e revisão de fontes oficiais', 'Como verificamos as informações', 'Sobre a Vizamigo'],
          ru: ['Проверено редакцией Vizamigo', 'Последняя проверка', 'Источник', 'Passport Index и проверка официальных источников', 'Как мы проверяем информацию', 'О Vizamigo']
        } as Record<string, string[]>;
        const w = T[lang] || T.en;
        if (passPage) {
          const P = getCountryName(pass, lang);
          const PT: Record<string, string> = { tr: `${P} pasaportu için kontrol edildi`, en: `Checked for ${P} passport holders`, de: `Geprüft für Reisende mit Pass aus ${P}`, es: `Revisado para pasaportes de ${P}`, pt: `Revisado para passaportes de ${P}`, ru: `Проверено для паспорта: ${P}` };
          return `<p class="vzs-trust">${esc(PT[lang] || PT.en)} (${esc(when)}) · <a href="/${lang}/info/standards">${esc(w[4])}</a></p>`;
        }
        return `<p class="vzs-trust">${esc(w[0])} · ${esc(w[1])}: ${esc(when)} · ${esc(w[2])}: ${esc(src || w[3])} · <a href="/${lang}/info/standards">${esc(w[4])}</a> · <a href="/${lang}/info/mission">${esc(w[5])}</a></p>`;
      })();
      // pasaporta özel özet: her pasaport–ülke sayfasını gerçekten farklı kılan bilgiler
      const br = getPassportBrief(code, pass, lang, passPage);
      const briefHtml = br
        ? `<section class="vzs-brief"><h2>${esc(br.title)}</h2>${passPage ? '' : `<p>${esc(br.intro)}</p>`}<dl>${br.rows.map((r) => `<dt>${esc(r.k)}</dt><dd>${esc(r.v)}${r.href ? ` · <a href="${esc(r.href)}" rel="noopener">${esc(r.linkText || r.href)}</a>` : ''}</dd>`).join('')}</dl>${!passPage && br.compare.length > 1 ? `<h3>${esc(br.compareTitle)}</h3><ul>${br.compare.map((c) => `<li>${c.current ? `<b>${esc(c.name)}</b>` : `<a href="${c.pass === LANG_PASS[lang as 'en'] ? buildLocalizedPath(lang as never, 'explore', code) : buildPassportPath(lang as never, code, c.pass)}">${esc(c.name)}</a>`}: ${esc(c.label)}</li>`).join('')}</ul>` : ''}</section>`
        : '';
      write(path.join(relPath, 'index.html'), withCountryData(code, lang, build({
        lang,
        canonical: BASE_URL + relPath,
        alts: passPage ? [{ hreflang: lang, href: BASE_URL + relPath }] : getHreflangAlternatesForRoute('explore', code),
        title: meta.title,
        desc: meta.description,
        ogImage: (() => {
          // ülkeye özel paylaşım görseli: fotoğraf + bayrak + bu pasaportla vize durumu
          const it = getPassportItems(pass).find((x) => x.c === code);
          const P = getCountryName(pass, lang);
          const sub = ({ tr: `${P} pasaportuyla · 2026`, en: `With a ${P} passport · 2026`, de: `Mit Pass aus ${P} · 2026`, es: `Con pasaporte de ${P} · 2026`, pt: `Com passaporte de ${P} · 2026`, ru: `Паспорт: ${P} · 2026` } as Record<string, string>)[lang];
          const tone = !it ? 'sea' : it.id || it.cat === 'free' ? 'ok' : it.cat === 'visa' ? 'warn' : 'sun';
          const q = new URLSearchParams({ c: code, t: name, b: getCategoryBadgeLabel(it as never, lang), s: sub, tone, v: '1' });
          return `${BASE_URL}/api/og?${q.toString()}`;
        })(),
        ogAlt: [name, getCountryVisual(code, lang).landmark].filter(Boolean).join(': '),
        head: `<script type="application/ld+json" id="vizamigo-jsonld-schema" data-code="${code}" data-lang="${lang}" data-pass="${pass}">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n    ${PRE.country}\n    <link rel="preload" as="image" fetchpriority="high" imagesrcset="${getOptimizedImageUrl(getCountryVisual(code, lang).image, { width: 480 })} 480w, ${getOptimizedImageUrl(getCountryVisual(code, lang).image, { width: 720 })} 720w" imagesizes="100vw" />`,
        // uygulamanın ülke başlığıyla aynı ölçüde fotoğraflı başlık: ilk boyama erken, kayma yok
        hero: (() => {
          const v = getCountryVisual(code, lang);
          const s480 = getOptimizedImageUrl(v.image, { width: 480 });
          const s720 = getOptimizedImageUrl(v.image, { width: 720 });
          const h1Tail = lang === 'ru'
            ? (meta.h1.startsWith(name) ? meta.h1.slice(name.length).replace(/^[\s:—–-]+|[\s:—–-]+$/g, '') : meta.h1)
            : meta.h1.replace(name, '').replace(/^[\s:—–-]+|[\s:—–-]+$/g, '').replace(/\s+(?:(?:de|para|por|en|em)(?:\s+(?:o|a|os|as|el|la|los|las))?|do|da|dos|das|no|na|nos|nas)$/i, '').trim();
          return `<section class="vzs-chero"><img src="${s720}" srcset="${s480} 480w, ${s720} 720w" sizes="100vw" alt="${esc([name, v.landmark].filter(Boolean).join(': '))}" fetchpriority="high" /><div class="vzs-wrap vzs-chero-in">${eyebrow(lang, [EYEBROW[lang], region])}${h1(name, h1Tail)}${cap ? `<p>${esc(capitalName(code, lang, cap))}</p>` : ''}</div></section>`;
        })(),
        // ikili pasaport sayfası: genel ülke/turizm rehberi yok (düz ülke sayfasında); yalnızca bu ikiliye özgü özet + SSS + genel rehbere tek bağlantı
        nav: navBlock(lang, passPage
          ? `${lead(meta.description)}${trustHtml}${briefHtml}${faqHtml}<p><a href="${buildLocalizedPath(lang as never, 'explore', code)}">${esc(GEN_GUIDE[lang] || GEN_GUIDE.en)}: ${esc(name)}</a></p>${ppNav}<p>${homeLink(lang)} · ${tabLinks(lang)}</p>`
          : `${lead(meta.description)}${trustHtml}${briefHtml}${factsHtml(code, lang)}${festHtml(code, lang)}${wtgHtml(code, lang)}${faqHtml}${guideNav}${ppNav}<p>${homeLink(lang)} · ${tabLinks(lang)}</p>${near.length ? `<h2>${esc(UI[lang].region)}</h2><p>${countryLinks(lang, near)}</p>` : ''}`)
      })));
      n++;
    };
    for (const code of allCodes) {
      renderCountry(code, LANG_PASS[lang as 'en'], false);
      for (const p of PASSPORT_PAGES[lang as 'en']) if (p !== code) renderCountry(code, p, true);
    }

    // araç sayfaları
    for (const tab of TABS) {
      const seo = getTabSeo(tab, lang)!;
      const clean = seo.title.replace(/ \| Vizamigo$/, '');
      const [main, rest = ''] = clean.split(': ');
      write(path.join(buildLocalizedPath(lang as never, tab, null), 'index.html'), build({
        lang,
        canonical: buildAbsoluteLocalizedUrl(lang as never, tab, null),
        alts: getHreflangAlternatesForRoute(tab, null),
        title: seo.title,
        desc: seo.desc,
        head: PRE[tab] || '',
        body: eyebrow(lang, ['Vizamigo']) + h1(main, rest) + lead(seo.desc),
        nav: navBlock(lang, `<p>${homeLink(lang)} · ${tabLinks(lang)}</p>`)
      }));
      n++;
    }

    // güncel konu rehberleri (ETIAS, ETA, ESTA, Yunan adaları): tam metin önceden yazılı
    for (const id of guideIdsFor(lang)) {
      let g = getGuide(id, lang);
      if (id === 'festival_calendar') {
        const names: Record<string, string[]> = {};
        for (const c of Object.keys(FG)) names[c] = (CDATA[lang]?.[c]?.enc?.culture?.festivals as string[]) || [];
        const cal = buildFestivalCalendar(lang, { entries: FG, names });
        g = { ...g, sections: cal.sections, faq: cal.faq };
        write(path.join('data', 'festival-calendar', `${lang}.json`), JSON.stringify({ sections: cal.sections, faq: cal.faq }));
      }
      let wtgList = '';
      if (isWtgId(id)) {
        const m = wtgMonth(id);
        const H = wtgHeads(lang, m);
        const season: Record<string, string> = {};
        for (const c of Object.keys(BEST_MONTHS)) season[c] = (CDATA[lang]?.[c]?.enc?.tourism?.bestSeasons as string) || '';
        const codes = wtgCountries(m).filter((c) => season[c]);
        const countries: [string, string, string][] = codes.map((c) => [c, season[c], (GEO_DATA as Record<string, { capital?: string }>)[c]?.capital ? capitalName(c, 'en', (GEO_DATA as Record<string, { capital?: string }>)[c].capital!) : '']);
        const fest: string[] = [];
        for (const [c, list] of Object.entries(FG)) {
          const names = (CDATA[lang]?.[c]?.enc?.culture?.festivals as string[]) || [];
          for (const e of list) if (names[e.i] && e.m.includes(m)) fest.push(`${names[e.i]} — ${getCountryName(c, lang)}${e.place ? ` (${e.place})` : ''}: ${festivalWhen(e, lang)}`);
        }
        fest.sort((a, b) => a.localeCompare(b, lang));
        const pass = LANG_PASS[lang as 'en'];
        const items = getPassportItems(pass);
        const visaFree = codes.filter((c) => { const it = items.find((x) => x.c === c); return it && (it.cat === 'free' || it.id); });
        const faq = buildWtgFaq(lang, m, season, fest, visaFree, getCountryName(pass, lang));
        write(path.join('data', 'where-to-go', lang, `${m}.json`), JSON.stringify({ m, countries, fest, faq }));
        g = { ...g, sections: [{ h: H.fest, list: fest }], faq };
        wtgList = `<h2>${esc(H.countries)} (${countries.length})</h2><ul>${countries.map(([c, t]) => `<li><a href="${buildLocalizedPath(lang as never, 'explore', c)}">${esc(getCountryName(c, lang))}</a>: ${esc(t)}</li>`).join('')}</ul>`
          + `<p><b>${esc(H.months)}:</b> ${WTG_IDS.filter((o) => o !== id).map((o) => `<a href="/${lang}/info/${o}">${esc(wtgMonthName(wtgMonth(o), lang))}</a>`).join(' · ')}</p>`;
      }
      const gl = GUIDE_META[id].langs || LANGS;
      const meta = GUIDE_META[id];
      const url = `${BASE_URL}/${lang}/info/${id}`;
      const ld = {
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'Article', headline: g.title, description: g.metaDesc, inLanguage: lang, datePublished: '2026-10-29', dateModified: meta.checked, mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Vizamigo', url: BASE_URL }, publisher: { '@type': 'Organization', name: 'Vizamigo', url: BASE_URL } },
          { '@type': 'FAQPage', mainEntity: g.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }
        ]
      };
      const secs = g.sections.map((x) => `<h2>${esc(x.h)}</h2>${(x.p || []).map((t) => `<p>${esc(t)}</p>`).join('')}${x.list ? `<ul>${x.list.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${x.table ? `<table><thead><tr>${x.table.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${x.table.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}`).join('');
      const c = g.checklist;
      const ul = (xs: string[]) => `<ul>${xs.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
      const check = c ? `<h2>${esc(c.title)}</h2><h3>${esc(c.commonTitle)}</h3>${ul(c.common)}${[...c.statuses, ...c.purposes].map((x) => `<h3>${esc(x.label)}</h3>${ul(x.docs)}`).join('')}<p>${esc(c.note)}</p>` : '';
      const faq = `<section class="vzs-faq"><h2>${esc(FAQ_TITLE[lang] || FAQ_TITLE.en)}</h2>${g.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</section>`;
      const src = `<p>${meta.sources.map((x) => `<a href="${esc(x.url)}" rel="noopener">${esc(sourceLabel(x.label, lang))}</a>`).join(' · ')} · ${esc(meta.checked)}</p>`;
      const GL: Record<string, string[]> = { tr: ['Kimlikle gidilebilen ülkeler', 'Vizesiz ülkeler', 'Kapıda vize', 'E-vize', 'Elektronik izin (ETA)'], en: ['ID card accepted', 'Visa-free countries', 'Visa on arrival', 'eVisa', 'Travel authorisation (ETA)'], de: ['Mit Personalausweis', 'Visumfreie Länder', 'Visum bei Ankunft', 'eVisum', 'Reisegenehmigung (ETA)'], es: ['Con DNI', 'Países sin visado', 'Visado a la llegada', 'eVisa', 'Autorización (ETA)'],
      pt: ['Com RG', 'Países sem visto', 'Visto na chegada', 'e-Visa', 'Autorização (ETA)'], ru: ['По ID-карте', 'Без визы', 'Виза по прилёте', 'Электронная виза', 'Разрешение ETA'] };
      const DAY: Record<string, string> = { tr: 'gün', en: 'days', de: 'Tage', es: 'días', pt: 'dias', ru: 'дн.' };
      const gr = guideGroups(id, lang);
      const list = gr ? (['id', 'free', 'voa', 'evisa', 'eta'] as const).filter((k) => GUIDE_META[id].list!.groups.includes(k) && gr[k].length).map((k) => `<h2>${esc((GL[lang] || GL.en)[['id', 'free', 'voa', 'evisa', 'eta'].indexOf(k)])} (${gr[k].length})</h2><ul>${gr[k].map(([c, v]) => `<li><a href="${buildLocalizedPath(lang as never, 'explore', c)}">${esc(getCountryName(c, lang))}</a>${/^\d+$/.test(v) ? ` · ${v} ${DAY[lang] || DAY.en}` : ''}</li>`).join('')}</ul>`).join('') : '';
      const others = guideIdsFor(lang).filter((o) => o !== id && !isWtgId(o)).map((o) => `<a href="/${lang}/info/${o}">${esc(getGuide(o, lang).short)}</a>`).join(' · ');
      write(path.join(lang, 'info', id, 'index.html'), build({
        lang,
        canonical: url,
        alts: [...gl.map((c) => ({ hreflang: c, href: `${BASE_URL}/${c}/info/${id}` })), { hreflang: 'x-default', href: `${BASE_URL}/${gl.includes('en') ? 'en' : gl[0]}/info/${id}` }],
        // başlık ≤ 60, açıklama ≤ 155 (iyi çalışan rehberler hariç)
        title: SEO_PROTECTED.has(`${lang}/info/${id}`) ? `${g.title} | Vizamigo` : seoTitle(g.title),
        desc: SEO_PROTECTED.has(`${lang}/info/${id}`) ? g.metaDesc : seoDesc(g.metaDesc),
        head: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n    ${PRE.info}`,
        body: eyebrow(lang, ['Vizamigo']) + h1(g.title) + lead(g.answer),
        nav: navBlock(lang, `${check}${list}${wtgList}${secs}${faq}${src}<p>${others}</p><p>${homeLink(lang)} · ${tabLinks(lang)}</p>`)
      }));
      n++;
    }

    // turlar sayfası (sosyal medyada paylaşılacak): /tr/turlar, /en/tours …
    {
      const { TOURS, TOURS_SLUG, toursPath, PACKAGES, routeName } = await import('../src/data/tours');
      const ix = ({ tr: 0, en: 1, de: 2, es: 3, ru: 4, pt: 5 } as Record<string, number>)[lang] ?? 1;
      const T = ({ tr: ['Paket turlar ve aktiviteler: Tayland, Balkanlar, Mısır, İtalya, Türkiye', 'Tayland, İstanbul, Kapadokya, Mısır, İtalya, Balkanlar, Dubai ve daha fazlasında tur, müze bileti ve günübirlik geziler. Ücretsiz iptalli turları karşılaştır.'], en: ['Multi-day tours & activities: Thailand, the Balkans, Egypt, Italy, Türkiye', 'Tours, museum tickets and day trips in Thailand, Istanbul, Cappadocia, Egypt, Italy, the Balkans, Dubai and more. Compare tours with free cancellation.'], de: ['Touren & Aktivitäten: Thailand, Istanbul, Ägypten, Italien, Balkan', 'Touren, Museumstickets und Tagesausflüge in Thailand, Istanbul, Kappadokien, Ägypten, Italien, auf dem Balkan, in Dubai und mehr.'], es: ['Tours y actividades: Tailandia, Estambul, Egipto, Italia, los Balcanes', 'Tours, entradas y excursiones en Tailandia, Estambul, Capadocia, Egipto, Italia, los Balcanes, Dubái y más.'],
      pt: ['Tours e atividades: Tailândia, Istambul, Egito, Itália, Bálcãs', 'Tours, ingressos e passeios na Tailândia, em Istambul, na Capadócia, no Egito, na Itália, nos Bálcãs, em Dubai e muito mais.'], ru: ['Экскурсии и туры: Таиланд, Стамбул, Египет, Италия, Балканы', 'Экскурсии, билеты в музеи и однодневные поездки: Таиланд, Стамбул, Каппадокия, Египет, Италия, Балканы, Дубай и другие.'] } as Record<string, [string, string]>)[lang];
      const list = PACKAGES.map((p) => `<section id="${p.id}"><h2>${esc(p.name[ix])} (${p.days})</h2><p>${esc(routeName(p.route, lang))}</p></section>`).join('') + TOURS.map((t) => `<section id="${t.id}"><h2>${esc(t.name[ix])}</h2><p>${esc(t.pitch[ix])}</p></section>`).join('');
      write(path.join(lang, TOURS_SLUG[lang] || 'tours', 'index.html'), build({
        lang,
        canonical: `${BASE_URL}${toursPath(lang)}`,
        alts: [...LANGS.map((c) => ({ hreflang: c, href: `${BASE_URL}${toursPath(c)}` })), { hreflang: 'x-default', href: `${BASE_URL}${toursPath('en')}` }],
        title: `${T[0]} | Vizamigo`.length <= 65 ? `${T[0]} | Vizamigo` : T[0],
        desc: T[1],
        head: `<script type="application/ld+json">${JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: T[0],
          itemListElement: PACKAGES.map((p, k) => ({
            '@type': 'ListItem',
            position: k + 1,
            item: { '@type': 'TouristTrip', name: p.name[ix], description: routeName(p.route, lang), url: `${BASE_URL}${toursPath(lang)}#${p.id}` }
          }))
        }).replace(/</g, '\\u003c')}</script>\n    ${PRE.info}`,
        body: eyebrow(lang, ['Vizamigo']) + h1(T[0]) + lead(T[1]),
        nav: navBlock(lang, `${list}<p>${homeLink(lang)} · ${tabLinks(lang)}</p>`)
      }));
      n++;
    }

    // bilgi sayfaları
    for (const [id, names] of Object.entries(INFO)) {
      const t = names[Math.max(0, ['tr', 'en', 'de', 'es', 'ru', 'pt'].indexOf(lang))];
      const ip = getInfoPage(id, lang);
      write(path.join(lang, 'info', id, 'index.html'), build({
        lang,
        canonical: `${BASE_URL}/${lang}/info/${id}`,
        alts: [...LANGS.map((c) => ({ hreflang: c, href: `${BASE_URL}/${c}/info/${id}` })), { hreflang: 'x-default', href: `${BASE_URL}/en/info/${id}` }],
        title: ip ? (`${ip.title}: ${ip.sub} | Vizamigo`.length <= 60 ? `${ip.title}: ${ip.sub} | Vizamigo` : seoTitle(ip.title)) : seoTitle(t),
        desc: ip ? (() => { const d = `${ip.sub}. ${ip.blocks.map((b) => b.p || (b.li || []).join(' ')).join(' ')}`; return d.length > 155 ? d.slice(0, d.lastIndexOf(' ', 152)) + '…' : d; })() : undefined,
        head: PRE.info,
        body: ip
          ? eyebrow(lang, ['Vizamigo']) + h1(ip.title) + lead(ip.sub) + ip.blocks.map((b) => (b.h ? `<h2>${esc(b.h)}</h2>` : '') + (b.p ? `<p>${esc(b.p)}</p>` : '') + (b.li ? `<ul>${b.li.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '')).join('')
          : eyebrow(lang, ['Vizamigo']) + h1(t),
        nav: navBlock(lang, `<p>${homeLink(lang)} · ${tabLinks(lang)}</p>`)
      }));
      n++;
    }
  }

  // olmayan adresler için; arama motoru dizine almasın
  {
    // Kök sayfa (/) Vite şablonudur; dil ana sayfalarına gerçek bağlantılar ekle
    const rootPath = path.join(DIST, 'index.html');
    let root = fs.readFileSync(rootPath, 'utf8');
    if (!root.includes('class="vzs-langs"')) {
      const links = CORE_SEO_LANGUAGES.map((l: string) => `<a href="/${l}" hreflang="${l}" lang="${l}">${LANG_NATIVE[l] || l}</a>`).join(' · ');
      root = root.replace('<div class="vzs-sea"></div></section>', () => `<div class="vzs-sea"></div></section><nav class="vzs-wrap vzs-links" aria-label="Language"><p class="vzs-langs">${links}</p></nav>`);
      fs.writeFileSync(rootPath, root);
    }
  }
  write('404.html', build({ lang: 'tr', canonical: `${BASE_URL}/`, alts: getHreflangAlternatesForRoute('explore', null), title: 'Sayfa bulunamadı | Vizamigo', noindex: true }));

  // manifest yalnızca derleme içindi; yayına çıkmasın
  try {
    fs.rmSync(path.join(DIST, '.vite'), { recursive: true, force: true });
  } catch {}
  console.log(`[prerender] ${n} sayfa yazıldı`);
}

main().catch((e) => {
  console.warn('[prerender] atlandı:', e instanceof Error ? e.stack : e);
});
