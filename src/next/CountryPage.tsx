import React, { useEffect, useMemo, useState } from 'react';
import { getPassportBrief, getPassportFaq, enArticle } from '../utils/passportBrief';
import { LANG_PASS as BRIEF_LANG_PASS } from '../data/passportPages';
import { getExtraFaq } from '../data/extraFaq';
import type { FestivalCardData } from '../data/festivalGuide';
import { ruIn, ruOf } from '../data/ruCases';
import { useI18n, lText } from '../data/i18n';
import { Icon } from './Icon';
import { AdTag, Btn, Bullets, Card, Chip, Chips, Flag, LinkBtn, List, Row, SecHead, Stat, Tags, Tile, TileGrid, VisaBadge, visaTone, Empty, Field, fmtNum, fmtPair } from './ui';
import { stayDays } from './country';
import { trDat, trLoc } from '../utils/trSuffix';
import type { SupportedLanguage } from '../i18n/types';
import { getPassportItems, dateToDayIndex, dayIndexToDate, getTodayDayIndex } from '../utils/calculator';
import { getStayDurationText, generateDirectAnswerSnippet, getCountryNaturalH1, getCountrySeoMeta } from '../utils/schemaGenerator';
import { CountryCard } from './country';
import { countryToRegion } from '../data/passportData';
import { SeaMap, MapPoint } from './SeaMap';
import { loadCountryBundle, CountryBundle } from './countryData';
import { getCountryName, INFO } from '../data/passportData';
import { PartnerLogo } from './PartnerLogo';
import { ShareMenu } from './ShareMenu';
import { FollowCountry } from './FollowCountry';
import { TripChecklist, buildChecklist } from './TripChecklist';
import { advisoryAgencyName, advisoryLabel } from '../data/officialAdvisoryLabels';
import { OfferCard } from './OfferCard';
import { tpIdFromUrl, stay22 } from '../data/tpPartners';
import { BEST_MONTHS, wtgIdFor, wtgMonthName } from '../data/whereToGo';
import { getCountryVisual, getOptimizedImageUrl } from '../data/countryVisuals';
import { GEO_DATA } from '../data/geoData';
import { capitalName } from '../data/capitalNames';
import { getCountryGeography, GLOBAL_CURRENCIES } from '../data/countryGeography';
import { getConsularEmergencyInfo } from '../data/consularEmergencyData';
import { getCountryConciergePlan } from '../data/travelConciergeEngine';
import { FlightFrom } from './FlightPrice';
import { GUIDE_META, getGuide, guidesForCountry, keyGuidesForCountry } from '../data/guides';
import { ALL_WORLD_HUBS, flagToIso } from '../data/worldHubs';
import { getCrossRate, USD_RATES } from '../data/currencyRates';
import { useLiveFx, useLiveWeather, liveWeatherKey, weatherCodeInfo } from '../utils/liveData';
import { loadStoredRouteStops, saveStoredRouteStops, loadStoredPassport } from '../utils/storage';
import { PASSPORT_PAGES } from '../data/passportPages';
import { BookingHub, TripBar, useTrip } from './BookingHub';
import { NOMAD_HUBS, getLocalizedNomadHub } from '../data/nomadData';

/** Yeni "tek sayfa" düzeni (üstte yolculuk çubuğu, Rezervasyon / Ülke rehberi sekmeleri) açık olan ülkeler. */
export const NEW_LAYOUT = new Set(['TH', 'FR', 'ES', 'US', 'TR', 'IT', 'MX', 'GB', 'DE', 'JP', 'GR', 'SA', 'AT', 'CN', 'AE', 'PT', 'NL', 'CA', 'MY', 'PL', 'HR', 'HU', 'EG', 'MA', 'VN', 'KR', 'ID', 'CH', 'CZ', 'SG', 'IN', 'DK', 'IE', 'BE', 'HK', 'BR', 'PH', 'AU', 'NZ', 'LK', 'MV', 'AR', 'PE', 'CO', 'DO', 'CU', 'JO', 'TN', 'GE', 'ME', 'AL', 'CY', 'NO', 'IS', 'QA', 'ZA', 'SE', 'FI', 'RO', 'BG', 'SI', 'MT', 'EE', 'RS', 'BA', 'UZ', 'KE', 'KH', 'TW', 'OM', 'KZ', 'AZ', 'NP', 'LA', 'TZ', 'BH', 'MU', 'CR', 'PA', 'CL', 'UY', 'JM', 'FJ', 'SC', 'MK', 'SK', 'LV', 'LT', 'LU', 'AM', 'KG', 'MN', 'EC', 'BS', 'NA', 'BO', 'XK', 'MD', 'KW', 'TJ', 'TM', 'PK', 'BD', 'MO', 'AD', 'LI', 'MC', 'SM', 'VA', 'BN', 'BT', 'TL', 'AO', 'BI', 'BJ', 'BW', 'CD', 'CG', 'CI', 'CM', 'CV', 'DJ', 'DZ', 'ER', 'ET', 'GA', 'GH', 'GM', 'GN', 'GQ', 'GW', 'KM', 'LR', 'LS', 'MG', 'MR', 'MW', 'MZ', 'NG', 'RW', 'SL', 'SN', 'ST', 'SZ', 'TG', 'UG', 'ZM', 'ZW', 'BB', 'BZ', 'DM', 'GT', 'HN', 'KN', 'LC', 'NI', 'SV', 'TT', 'VC', 'GY', 'PY', 'SR', 'FM', 'KI', 'MH', 'NR', 'PG', 'PW', 'SB', 'TV', 'VU', 'WS', 'AG', 'GD', 'TO']);
/** Savaş, çok yüksek risk ya da yaptırım nedeniyle rezervasyon bölümü şimdilik kapalı ülkeler.
 *  Durum düzelince kodu buradan NEW_LAYOUT'a taşımak yeterli (görsel ve veriler hazır). */
export const READY_LATER = new Set(['UA', 'RU', 'BY', 'AF', 'SY', 'YE', 'LY', 'SD', 'SS', 'SO', 'IQ', 'IR', 'LB', 'IL', 'PS', 'MM', 'ML', 'BF', 'NE', 'TD', 'CF', 'HT', 'VE', 'KP']);
import { buildPassportPath, buildLocalizedPath } from '../utils/seoRouter';
import { appText } from '../data/appCatalogI18n';
import { readSeoOverride } from '../utils/seoOverride';
import { conciergeText } from '../data/conciergeI18n';

interface Props {
  onOpenCountry: (c: string) => void;
  code: string;
  passport: string;
  onBack: () => void;
  onReport: (code: string, name: string) => void;
  onOpenRoute: () => void;
  onOpenSos: () => void;
  /** /:lang/:ülke/:pasaport sayfasında sabitlenen pasaport */
  pinnedPassport?: string | null;
  onOpenPassport?: () => void;
}

type L3 = { tr: string; en: string; de: string };
const usd = (v: string | number | undefined) => (v === undefined || v === '' ? '—' : /\$/.test(String(v)) ? String(v) : `$${v}`);
const pick3 = (o: (L3 & { es?: string; pt?: string; ru?: string }) | undefined, lang: string) => (o ? (lang === 'tr' ? o.tr : lang === 'de' ? o.de || o.en : (lang === 'es' ? o.es : lang === 'ru' ? o.ru : lang === 'pt' ? o.pt : '') || lText(lang, o.tr, o.en, o.de)) : '');

function useCountryTimeTz(code: string) {
  const geo = GEO_DATA[code];
  return useMemo(() => {
    const hubs = ALL_WORLD_HUBS.filter((h) => (h.iso || flagToIso(h.flag)) === code);
    const hub = hubs.find((h) => geo && (h.city === geo.capital || h.cityTr === geo.capital)) || hubs[0];
    return hub?.tz || null;
  }, [code, geo]);
}

/** Ülke sayfası: başlık ve fotoğraf hemen çizilir; ülkenin ayrıntılı verisi küçük bir dosyadan gelir. */
export const CountryPage: React.FC<Props> = (props) => {
  const { language } = useI18n();
  const [data, setData] = useState<{ key: string; b: CountryBundle } | null>(null);
  const key = `${language}|${props.code}`;
  useEffect(() => {
    let alive = true;
    loadCountryBundle(props.code, language).then((b) => alive && setData({ key, b }));
    return () => {
      alive = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!data || data.key !== key) {
    return (
      <div className="vz-page">
        <CountryHero code={props.code} passport={props.passport} pairPassport={props.pinnedPassport} onBack={props.onBack} />
        <div className="vz-wrap vz-page-body">
          <div className="vz-summary" style={{ marginTop: -44 }}><div className="vz-skel" style={{ height: 124 }} /></div>
          <div className="vz-skel" style={{ height: 160 }} />
          <div className="vz-skel" style={{ height: 420 }} />
        </div>
      </div>
    );
  }
  return <CountryPageInner {...props} data={data.b} />;
};

/** Büyük ekran kapak fotoğrafı (1280/1920) olan ülkeler */
const HERO_HI = new Set(['TH']);
/** Kapak videosu olan ülkeler: /videos/{ad}.mp4, {ad}-720.mp4, {ad}-poster.webp */
const HERO_VIDEO: Record<string, string> = { TH: 'th-hero' };

/** Ülke başlığı: fotoğraf, vize rozeti, bayrak, ad, başkent. Veri beklemeden çizilir. */
const CountryHero: React.FC<{ code: string; passport: string; pairPassport?: string | null; onBack: () => void }> = ({ code, passport, pairPassport, onBack }) => {
  const { l, language } = useI18n();
  const name = getCountryName(code, language);
  const item = useMemo(() => getPassportItems(passport).find((x) => x.c === code) || null, [passport, code]);
  const visual = getCountryVisual(code, language);
  const geog = useMemo(() => getCountryGeography(code, language), [code, language]);
  const days = stayDays(item);
  // ikili pasaport sayfasında H1 pasaport adını taşır (ör. "Spanien für Schweizer: Einreise & Visum 2026")
  const rawH1 = getCountryNaturalH1(name, language as SupportedLanguage, pairPassport && pairPassport !== code ? pairPassport : undefined);
  const h1Rest = rawH1.startsWith(name) ? rawH1.slice(name.length).replace(/^[\s,:—–-]+|[\s,:—–-]+$/g, '') : rawH1;
  // Kapak videosu: hareket azaltma / veri tasarrufu açık değilse, fotoğraf yüklendikten sonra gelir
  const [heroVideo, setHeroVideo] = useState('');
  useEffect(() => {
    setHeroVideo('');
    const v = HERO_VIDEO[code];
    if (!v) return;
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    } catch { /* yok */ }
    const t = window.setTimeout(() => setHeroVideo(`/videos/${v}${window.innerWidth < 820 ? '-720' : ''}.mp4`), 600);
    return () => window.clearTimeout(t);
  }, [code]);
  return (
      <section className="vz-chero">
        <div className="vz-chero-img" aria-hidden="true">
          <img src={getOptimizedImageUrl(visual.image, { width: 720 })} srcSet={`${getOptimizedImageUrl(visual.image, { width: 480 })} 480w, ${getOptimizedImageUrl(visual.image, { width: 720 })} 720w${HERO_HI.has(code) ? `, /images/countries/${code.toLowerCase()}-1280.webp 1280w, /images/countries/${code.toLowerCase()}-1920.webp 1920w` : ''}`} sizes="100vw" alt="" fetchPriority="high" />
          {heroVideo && <video className="vz-chero-video" src={heroVideo} poster={`/videos/${HERO_VIDEO[code]}-poster.webp`} autoPlay muted loop playsInline preload="auto" onPlaying={(e) => e.currentTarget.classList.add('on')} />}
        </div>
        <div className="vz-wrap vz-chero-in">
          <span className="vz-row-flex vz-chero-top">
            <button type="button" className="vz-back" onClick={onBack}>
              <Icon name="back" size={18} duo={false} />
              <span>{l('Keşfet', 'Explore', 'Entdecken', 'Explorar', 'Обзор', 'Explorar')}</span>
            </button>
            {passport === code ? <span className="vz-badge big tone-ok">{l('Kendi ülken', 'Your country', 'Dein Land', 'Tu país', 'Ваша страна', 'Seu país')}</span> : <VisaBadge item={item} big />}
          </span>
          <div className="vz-chero-title">
            <h1><Flag code={code} size="lg" /><span className="vz-h1-main">{readSeoOverride()?.h1 || name}</span>{!readSeoOverride()?.h1 && <span className="sr-only"> — {h1Rest}</span>}</h1>
            <p>{[geog.capital, geog.currencyName, geog.callingCode].filter(Boolean).join(' · ')}</p>
          </div>
          {visual.landmark && <span className="vz-chero-cap">{visual.landmark}</span>}
        </div>
      </section>
  );
};

const CountryPageInner: React.FC<Props & { data: CountryBundle }> = ({ code, passport, pinnedPassport, onBack, onReport, onOpenRoute, onOpenSos, onOpenCountry, onOpenPassport, data }) => {
  const { l, language } = useI18n();
  const isNew = NEW_LAYOUT.has(code);
  const [trip, setTrip] = useTrip(passport);
  const [view, setView] = useState<'book' | 'guide'>(() => {
    try {
      // varsayılan: önce bilgi (rehber). 12 Kasım'da rezervasyon sekmesi varsayılan yapılınca Google sayfayı
      // bilgi sayfası değil rezervasyon sayfası olarak görmeye başladı; rehber metni sekmenin arkasında kalıyordu.
      return (sessionStorage.getItem('vz_cview') as 'book' | 'guide') || 'guide';
    } catch {
      return 'guide';
    }
  });
  const pickView = (v: 'book' | 'guide') => {
    setView(v);
    try {
      sessionStorage.setItem('vz_cview', v);
    } catch {}
  };
  // not memoised: es/ru/pt texts come from a dictionary that loads after the first render
  const nomadHub = NOMAD_HUBS.find((x) => x.countryCode === code);
  const nomad = nomadHub ? getLocalizedNomadHub(nomadHub, language) : null;
  useLiveFx();
  const name = getCountryName(code, language);
  const item = useMemo(() => getPassportItems(passport).find((x) => x.c === code) || null, [passport, code]);
  const visual = getCountryVisual(code, language);
  const geo = GEO_DATA[code];
  const { insights, intel, enc, itin, verified, apps, official } = data;
  const geog = useMemo(() => getCountryGeography(code, language), [code, language]);

  const detail = INFO[`${passport}-${code}`];
  const consular = useMemo(() => getConsularEmergencyInfo(passport, language), [passport, language]);
  const concierge = useMemo(() => getCountryConciergePlan(code, passport), [code, passport]);
  const tz = useCountryTimeTz(code);
  const tr = language === 'tr';
  const days = stayDays(item);

  // canlı saat
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  // pasaport ülkesinin fişi bu ülkenin prizine uyuyor mu?
  const homePlugs = useMemo(() => (data.plugs[passport] || []).map((t) => t.trim().toUpperCase().charAt(0)), [passport, data]);
  const needsAdapter = useMemo(() => {
    const dest = intel.plugs.types.map((t) => t.trim().toUpperCase().charAt(0));
    const euro = ['C', 'E', 'F'];
    return !dest.some((t) => homePlugs.includes(t) || (homePlugs.includes('C') && euro.includes(t)) || (homePlugs.some((h) => h === 'E' || h === 'F') && euro.includes(t)));
  }, [intel, homePlugs]);
  const [itinCopied, setItinCopied] = useState(false);
  const copyItin = async () => {
    const txt = [`${name} · ${itin.routeName}`, ...itin.stops.map((st) => `${st.stopNumber}. ${st.name} (${st.durationBadge || st.recommendedDuration})${st.highlights?.length ? ` — ${st.highlights.join(', ')}` : ''}`), '', `vizamigo.com`].join('\n');
    try {
      await navigator.clipboard.writeText(txt);
      setItinCopied(true);
      setTimeout(() => setItinCopied(false), 1800);
    } catch {}
  };
  const timeStr = tz ? new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : language, { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(now) : '—';

  // canlı hava
  const coords = useMemo(() => (geo ? [{ lat: geo.lat, lng: geo.lng }] : []), [geo]);
  const wx = useLiveWeather(coords);
  const w = geo ? wx[liveWeatherKey(geo.lat, geo.lng)] : undefined;
  const wInfo = w ? (weatherCodeInfo(w.code, w.isDay) as unknown as Record<string, string>) : null;

  // kur
  const homeCur = GLOBAL_CURRENCIES[passport]?.code || 'USD';
  const destCur = GLOBAL_CURRENCIES[code]?.code || geog.currencyCode || 'USD';
  const rate = USD_RATES[homeCur] && USD_RATES[destCur] ? getCrossRate(homeCur, destCur) : 0;
  const rateStr = rate ? fmtNum(rate, language, rate >= 100 ? 0 : rate >= 10 ? 1 : 2) : '—';

  // eylemler
  const [added, setAdded] = useState(false);
  const addToRoute = () => {
    try {
      const stops = loadStoredRouteStops().filter((x) => x.entryDate && x.exitDate);
      if (!stops.some((x) => x.countryCode === code)) {
        const last = stops.reduce((m, x) => (x.exitDate > m ? x.exitDate : m), '');
        const start = last ? dateToDayIndex(last) + 1 : getTodayDayIndex() + 21;
        const n = Math.min(days || 7, 7);
        stops.push({ id: `stop-${Date.now()}`, countryCode: code, entryDate: dayIndexToDate(start), exitDate: dayIndexToDate(start + n - 1) });
        saveStoredRouteStops(stops);
      }
      setAdded(true);
    } catch {}
  };
  const setDest = () => {
    try {
      localStorage.setItem('vz_destination_v1', code);
    } catch {}
  };
  useEffect(setDest, [code]); // ülke sayfasına girilen ülke ana sayfadaki hedef olur
  const [pdfBusy, setPdfBusy] = useState(false);
  const makePdf = async () => {
    setPdfBusy(true);
    try {
      const { downloadCountryPdf } = await import('../utils/countryPdf');
      const P = getCountryName(passport, language);
      const em = insights.safety?.emergencyNumbers || ({} as Record<string, string>);
      const lc = insights.livingCosts;
      await downloadCountryPdf({
        title: name,
        subtitle: l(`${P} pasaportuyla`, `With a ${P} passport`, `Mit Pass aus ${P}`, `Con pasaporte de ${P}`, `Паспорт: ${P}`, `Com passaporte de ${P}`),
        filename: `vizamigo-${code.toLowerCase()}-${passport.toLowerCase()}.pdf`,
        footer: l(`Vizamigo · ${window.location.href} · ${new Date().toLocaleDateString(language)} · Seyahatten önce resmî kaynaktan teyit et.`, `Vizamigo · ${window.location.href} · ${new Date().toLocaleDateString(language)} · Confirm with official sources before travel.`, `Vizamigo · ${window.location.href} · ${new Date().toLocaleDateString(language)} · Vor der Reise offiziell bestätigen.`, `Vizamigo · ${window.location.href} · ${new Date().toLocaleDateString(language)} · Confírmalo con fuentes oficiales.`, `Vizamigo · ${window.location.href} · ${new Date().toLocaleDateString(language)} · Уточните в официальных источниках.`, `Vizamigo · ${window.location.href} · ${new Date().toLocaleDateString(language)} · Confirme nas fontes oficiais.`),
        sections: [
          { h: l('Vize', 'Visa', 'Visum', 'Visado', 'Виза', 'Visto'), text: generateDirectAnswerSnippet(name, P, item?.cat || 'visa', getStayDurationText(item?.v || '', item?.cat || 'visa', language as SupportedLanguage), !!item?.id, language as SupportedLanguage) },
          {
            h: l('Kısaca', 'Quick facts', 'Kurz & knapp', 'Datos rápidos', 'Коротко', 'Resumo rápido'),
            rows: ([
              [l('Başkent', 'Capital', 'Hauptstadt', 'Capital', 'Столица', 'Capital'), geo?.capital ? capitalName(code, language, geo.capital) : ''],
              [l('Para birimi', 'Currency', 'Währung', 'Moneda', 'Валюта', 'Moeda'), insights.currency],
              [l('En iyi zaman', 'Best time', 'Beste Reisezeit', 'Mejor época', 'Лучшее время', 'Melhor época'), insights.bestMonths],
              [l('Priz', 'Plugs', 'Steckdosen', 'Enchufes', 'Розетки', 'Tomadas'), `${intel.plugs.types.join(', ')} · ${intel.plugs.voltage || ''}`],
              [l('Musluk suyu', 'Tap water', 'Leitungswasser', 'Agua del grifo', 'Вода из-под крана', 'Água da torneira'), intel.waterAndHealth?.tapWaterDesc || ''],
              [l('Bahşiş', 'Tipping', 'Trinkgeld', 'Propinas', 'Чаевые', 'Gorjetas'), enc.economy?.tippingCulture || ''],
              [l('Günlük bütçe', 'Daily budget', 'Tagesbudget', 'Presupuesto diario', 'Бюджет в день', 'Orçamento diário'), lc ? `${lc.dailyBudgetBackpackerUsd} / ${lc.dailyBudgetMidrangeUsd}` : '']
            ] as Array<[string, string]>).filter(([, v]) => v)
          },
          {
            h: l('Güvenlik ve acil durum', 'Safety & emergency', 'Sicherheit & Notfall', 'Seguridad y emergencias', 'Безопасность и экстренные службы', 'Segurança e emergências'),
            text: `${insights.safety?.safetyLevel || ''} (${insights.safety?.safetyScore ?? '–'}/100). ${insights.safety?.crimeRateSummary || ''}`,
            rows: ([
              [l('Polis', 'Police', 'Polizei', 'Policía', 'Полиция', 'Polícia'), em.police],
              [l('Ambulans', 'Ambulance', 'Rettung', 'Ambulancia', 'Скорая', 'Ambulância'), em.ambulance],
              ...(official?.items || []).map((a) => [a.agency === 'us' ? 'US' : a.agency === 'uk' ? 'UK' : 'Canada', `${a.level}/4 · ${a.date}`] as [string, string])
            ] as Array<[string, string]>).filter(([, v]) => v)
          },
          { h: `${l('Önerilen rota', 'Suggested itinerary', 'Empfohlene Route', 'Itinerario', 'Маршрут', 'Roteiro')}: ${itin.routeName || ''}`, items: itin.stops.map((st) => `${st.name.replace(/^[^:]{1,20}:\s*/, '')} (${st.durationBadge || st.recommendedDuration})`) },
          { h: l('Mutlaka görülecek yerler', 'Must-see places', 'Sehenswürdigkeiten', 'Imprescindibles', 'Что посмотреть', 'Imperdíveis'), items: (enc.tourism?.mustSeePlaces || []).slice(0, 8) },
          { h: l('Güvende kalmak için', 'Staying safe', 'Sicher bleiben', 'Para estar seguro', 'Как не рисковать', 'Para viajar seguro'), items: (insights.safety?.safeTravelTips || []).slice(0, 5) },
          { h: l('Hazırlık listesi', 'Trip checklist', 'Reise-Checkliste', 'Lista de preparación', 'Чек-лист поездки', 'Checklist da viagem'), items: checklist.map((x) => `☐ ${x.title}${x.sub ? ` – ${x.sub}` : ''}`) }
        ]
      });
    } catch {
      window.print();
    } finally {
      setPdfBusy(false);
    }
  };
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `${name} · Vizamigo`, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {}
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [code]);

  const note = detail ? (language === 'tr' ? detail.n : language === 'de' ? detail.nDe || detail.nEn || detail.n : lText(language, detail.n, detail.nEn || detail.n, detail.nDe)) : '';
  const emergency = {
    police: verified?.emergency.police.value || insights.safety.emergencyNumbers.police,
    ambulance: verified?.emergency.ambulance.value || insights.safety.emergencyNumbers.ambulance,
    fire: verified?.emergency.fire.value || '',
    general: verified?.emergency.general.value || insights.safety.emergencyNumbers.general,
    tourist: verified?.emergency.tourist_police.value || ''
  };
  const scams = [...(insights.safety.commonScams || []), ...intel.touristScams.map((s) => `${s.title}: ${s.desc}`)];

  const NumRow: React.FC<{ label: string; num?: string | null; icon: string }> = ({ label, num, icon }) =>
    num ? <Row icon={icon} title={label} right={<a className="vz-btn vz-btn-soft sm" href={`tel:${num.replace(/[^\d+]/g, '')}`}>{num}</a>} /> : null;

  const checklist = buildChecklist({
    l,
    name,
    nameEn: getCountryName(code, 'en'),
    visaCat: item?.cat,
    idCard: !!item?.id,
    needsAdapter,
    plugs: intel.plugs.types.join(', '),
    currency: insights.currency,
    cashTip: enc.economy?.paymentCulture,
    police: insights.safety?.emergencyNumbers?.police,
    ambulance: insights.safety?.emergencyNumbers?.ambulance,
    advisoryMax: official?.max ?? null,
    tapWaterSafe: intel.waterAndHealth?.tapWaterSafe,
    vaccines: intel.waterAndHealth?.vaccines
  });

  const tiles: Tile[] = [
    {
      id: 'prep', icon: 'check',
      title: l('Hazırlık listesi', 'Trip checklist', 'Reise-Checkliste', 'Lista de preparación', 'Чек-лист поездки', 'Checklist da viagem'),
      desc: l('Vize, sigorta, eSIM, priz, para', 'Visa, insurance, eSIM, plugs, money', 'Visum, Versicherung, eSIM, Stecker', 'Visado, seguro, eSIM, enchufes', 'Виза, страховка, eSIM, розетки', 'Visto, seguro, eSIM, tomadas'),
      render: () => <TripChecklist code={code} passport={passport} items={checklist} />
    },
    {
      id: 'visa', icon: 'shield',
      title: l('Vize & güvenlik', 'Visa & safety', 'Visum & Sicherheit', 'Visado y seguridad', 'Виза и безопасность', 'Visto e segurança'),
      desc: l('Giriş kuralı, riskler, sağlık', 'Entry rule, risks, health', 'Einreise, Risiken, Gesundheit', 'Entrada, riesgos, salud', 'Въезд, риски, здоровье', 'Entrada, riscos, saúde'),
      badge: days ? l(`${days} gün`, `${days} days`, `${days} Tage`, `${days} días`, `${days} дн.`, `${days} dias`) : undefined,
      tabs: [
        {
          id: 'entry', label: l('Giriş kuralı', 'Entry rule', 'Einreise', 'Entrada', 'Въезд', 'Entrada'),
          render: () => (
            <div className="vz-stack">
              <Card tone={visaTone(item) === 'warn' ? 'warn' : visaTone(item) === 'ok' ? 'ok' : 'sea'}>
                <div className="vz-row-flex"><VisaBadge item={item} big />{days && <b>{l(`${days} güne kadar kalış`, `Stay up to ${days} days`, `Bis zu ${days} Tage`, `Hasta ${days} días`, `До ${days} дней`, `Até ${days} dias`)}</b>}</div>
                {note ? <p>{note}</p> : <p>{l(`${getCountryName(passport, language)} pasaportuyla ${name} için giriş türü yukarıdaki gibidir. Yola çıkmadan önce resmî kaynaktan son durumu kontrol et.`, `This is the entry type for ${name} with ${enArticle(getCountryName(passport, 'en'))} ${getCountryName(passport, 'en')} passport. Check the official source before you travel.`, `Einreiseart für ${name}. Vor der Reise offizielle Quelle prüfen.`, `Tipo de entrada para ${name}. Verifica la fuente oficial antes de viajar.`, `Тип въезда ${ruIn(name, 'acc')}. Проверьте официальный источник.`, `Tipo de entrada para ${name}. Confira a fonte oficial antes de viajar.`)}</p>}
                {detail?.u && (
                  <div className="vz-row-flex">
                    <LinkBtn href={detail.u} small>{(detail.h && sourceHost(detail.h, language)) || l('Resmî kaynak', 'Official source', 'Offizielle Quelle', 'Fuente oficial', 'Источник', 'Fonte oficial')}</LinkBtn>
                    {detail.d && <span className="vz-muted" style={{ fontSize: 12.5 }}>{l('Doğrulama', 'Checked', 'Geprüft', 'Verificado', 'Проверено', 'Verificado')}: {checkedLabel(detail.d, language)}</span>}
                  </div>
                )}
              </Card>
              {item && (item.cat === 'visa' || item.cat === 'evisa') && !item.id && (
                <List>
                  <Row lead={<PartnerLogo url="https://www.visahq.com" name="VisaHQ" fallback="passport" />} title={<>{l('Başvurunu VisaHQ hazırlasın', 'Let VisaHQ handle your application', 'Antrag über VisaHQ', 'Tramita con VisaHQ', 'Оформить через VisaHQ', 'Faça o pedido com a VisaHQ')} <AdTag /></>} sub={l('Evrak kontrolü ve takip; hizmet bedeli vize ücretine eklenir', 'Document check and tracking; service fee on top of the visa fee', 'Dokumentenprüfung und Verfolgung; Servicegebühr zusätzlich', 'Revisión de documentos y seguimiento; tarifa de servicio adicional', 'Проверка документов и сопровождение; сервисный сбор сверх консульского', 'Revisão de documentos e acompanhamento; taxa de serviço adicional')} href="https://vizamigo.visahq.net/" />
                </List>
              )}
              <div className="vz-actions">
                <Btn variant="ghost" small icon="flag" onClick={() => onReport(code, name)}>{l('Bu bilgi yanlış mı? Bildir', 'Wrong info? Report it', 'Falsch? Melden', '¿Error? Repórtalo', 'Ошибка? Сообщите', 'Viu um erro? Avise a gente')}</Btn>
              </div>
            </div>
          )
        },
        {
          id: 'safety', label: l('Güvenlik', 'Safety', 'Sicherheit', 'Seguridad', 'Безопасность', 'Segurança'),
          render: () => (
            <div className="vz-stack">
              <div className="vz-stats">
                <Stat value={`${insights.safety.safetyScore}/100`} label={insights.safety.safetyLevel} icon="shield" tone={insights.safety.safetyScore >= 70 ? 'ok' : insights.safety.safetyScore >= 45 ? 'sun' : 'warn'} />
                {official?.max != null && <Stat value={`${official.max}/4`} label={l('Resmî uyarı (en temkinli)', 'Official advisory (strictest)', 'Reisewarnung (strengste)', 'Alerta oficial (más estricta)', 'Офиц. предупреждение (макс.)', 'Alerta oficial (mais rigoroso)')} icon="alert" tone={official.max >= 3 ? 'warn' : 'sea'} />}
              </div>
              {official && official.items.length > 0 && (
                <Card title={l('Resmî seyahat uyarıları', 'Official travel advisories', 'Offizielle Reisehinweise', 'Avisos oficiales de viaje', 'Официальные рекомендации для туристов', 'Alertas oficiais de viagem')} icon="shield" tone={official.max != null && official.max >= 3 ? 'warn' : 'plain'}>
                  <List>
                    {official.items.map((a) => (
                      <Row key={a.agency} lead={<span className={`vz-advlv lv${a.level}`}>{a.level}/4</span>} title={advisoryLabel(a, language)} sub={`${advisoryAgencyName(a.agency, language)}${a.date ? ` · ${l('güncelleme', 'updated', 'aktualisiert', 'actualizado', 'обновлено', 'atualizado')} ${a.date}` : ''}`} href={a.url} />
                    ))}
                  </List>
                  <p className="vz-muted"><small>{l(`Kaynak: kurumların resmî açık verisi, ${official.fetched} tarihinde alındı. Seyahatten önce bağlantıdan güncel uyarıyı kontrol edin.`, `Source: official open data of each agency, retrieved ${official.fetched}. Check the latest advisory via the link before you travel.`, `Quelle: offizielle offene Daten der Behörden, abgerufen am ${official.fetched}. Vor der Reise den aktuellen Hinweis über den Link prüfen.`, `Fuente: datos abiertos oficiales de cada organismo, consultados el ${official.fetched}. Revise el aviso actual en el enlace antes de viajar.`, `Источник: официальные открытые данные ведомств, получены ${official.fetched}. Перед поездкой проверьте актуальную версию по ссылке.`, `Fonte: dados abertos oficiais de cada órgão, consultados em ${official.fetched}. Confira o alerta atual no link antes de viajar.`)}</small></p>
                </Card>
              )}
              <p>{insights.safety.crimeRateSummary}</p>
              {verified && verified.advisory.regional_warnings.length > 0 && (
                <Card title={l('Dikkat edilecek bölgeler', 'Areas to avoid', 'Gebiete meiden', 'Zonas a evitar', 'Опасные районы', 'Áreas a evitar')} icon="alert" tone="warn">
                  <Bullets tone="warn" items={verified.advisory.regional_warnings.map((r) => `${r.area}: ${r.reason}`)} />
                </Card>
              )}
              {scams.length > 0 && <Card title={l('Bilinen dolandırıcılıklar', 'Known scams', 'Bekannte Maschen', 'Estafas comunes', 'Мошенничество', 'Golpes comuns')} icon="alert"><Bullets tone="warn" items={scams.slice(0, 8)} /></Card>}
              {insights.safety.safeTravelTips?.length > 0 && <Card title={l('Güvende kalmak için', 'Staying safe', 'Sicher bleiben', 'Para estar seguro', 'Как не рисковать', 'Para viajar seguro')} icon="check"><Bullets tone="ok" items={insights.safety.safeTravelTips} /></Card>}
            </div>
          )
        },
        {
          id: 'health', label: l('Sağlık', 'Health', 'Gesundheit', 'Salud', 'Здоровье', 'Saúde'),
          render: () => (
            <div className="vz-stack">
              <div className="vz-stats">
                <Stat value={intel.waterAndHealth.tapWaterSafe ? l('İçilir', 'Safe', 'Trinkbar', 'Potable', 'Можно', 'Potável') : l('İçilmez', 'Not safe', 'Nicht trinkbar', 'No potable', 'Нельзя', 'Não potável')} label={l('Musluk suyu', 'Tap water', 'Leitungswasser', 'Agua del grifo', 'Вода из-под крана', 'Água da torneira')} icon="drop" tone={intel.waterAndHealth.tapWaterSafe ? 'ok' : 'warn'} />
                <Stat value={intel.waterAndHealth.insuranceRequired ? l('Zorunlu', 'Required', 'Pflicht', 'Obligatorio', 'Обязательна', 'Obrigatório') : l('Önerilir', 'Advised', 'Empfohlen', 'Recomendado', 'Рекомендуется', 'Recomendado')} label={l('Seyahat sigortası', 'Travel insurance', 'Reiseversicherung', 'Seguro de viaje', 'Страховка', 'Seguro viagem')} icon="heart" />
              </div>
              <p>{intel.waterAndHealth.tapWaterDesc}</p>
              {intel.waterAndHealth.vaccines.length > 0 && <Card title={l('Önerilen aşılar', 'Recommended vaccines', 'Empfohlene Impfungen', 'Vacunas recomendadas', 'Прививки', 'Vacinas recomendadas')} icon="shield"><Tags items={intel.waterAndHealth.vaccines} /></Card>}
            </div>
          )
        }
      ]
    },
    {
      id: 'itinerary', icon: 'route',
      title: l('Gezi planı', 'Itinerary', 'Reiseplan', 'Itinerario', 'Маршрут', 'Roteiro'),
      desc: itin.idealDurationText || l('Gün gün öneri rota', 'Day-by-day route', 'Route Tag für Tag', 'Ruta día a día', 'По дням', 'Roteiro dia a dia'),
      render: () => (
        <div className="vz-stack">
          <Card tone="sea" eyebrow={itin.idealDurationText} title={itin.routeName}>
            <p>{itin.routeSummary}</p>
            <Tags items={[`${itin.totalDays} ${l('gün', 'days', 'Tage', 'días', 'дн.', 'dias')}`, itin.paceLevel, itin.transportMode, itin.bestSeason]} />
          </Card>
          <div className="vz-steps">
            {itin.stops.map((s) => (
              <div className="vz-step" key={s.stopNumber}>
                <span className="vz-step-n">{s.stopNumber}</span>
                <div className="vz-step-b">
                  <h4>{s.name}</h4>
                  <span className="vz-badge tone-sea" style={{ alignSelf: 'flex-start' }}>{s.durationBadge || s.recommendedDuration}</span>
                  {s.highlights?.length > 0 && <Tags items={s.highlights} />}
                  {s.activities?.length > 0 && <Bullets items={s.activities} />}
                  {s.criticalTips?.length > 0 && <div className="vz-note"><Icon name="info" size={18} duo={false} /><span>{s.criticalTips.join(' · ')}</span></div>}
                  {s.mapsQuery && <LinkBtn small href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.mapsQuery)}`} icon="map">{l('Haritada aç', 'Open in Maps', 'In Karten öffnen', 'Abrir en Maps', 'Открыть карту', 'Abrir no Maps')}</LinkBtn>}
                </div>
              </div>
            ))}
          </div>
          {enc.tourism?.travelStyleTip && <div className="vz-note"><Icon name="spark" size={18} duo={false} /><span>{enc.tourism.travelStyleTip}</span></div>}
          <div className="vz-actions">
            <Btn icon="plus" onClick={() => { addToRoute(); onOpenRoute(); }}>{l('Rotama ekle', 'Add to my route', 'Zur Route', 'Añadir a mi ruta', 'В маршрут', 'Adicionar ao meu roteiro')}</Btn>
            <Btn variant="soft" icon="doc" onClick={copyItin}>{itinCopied ? l('Kopyalandı', 'Copied', 'Kopiert', 'Copiado', 'Скопировано', 'Copiado') : l('Güzergâhı kopyala', 'Copy itinerary', 'Route kopieren', 'Copiar itinerario', 'Копировать', 'Copiar roteiro')}</Btn>
            {itin.stops.length > 1 && (
              <LinkBtn variant="ghost" icon="map" href={`https://www.google.com/maps/dir/${itin.stops.map((st) => encodeURIComponent(st.mapsQuery || `${st.name} ${getCountryName(code, 'en')}`)).join('/')}`}>
                {l('Hepsini Google Haritalar’da yol tarifi', 'All stops in Google Maps', 'Alle Stopps in Google Maps', 'Todas las paradas en Google Maps', 'Все точки в Google Maps', 'Todas as paradas no Google Maps')}
              </LinkBtn>
            )}
          </div>
        </div>
      )
    },
    {
      id: 'easy', icon: 'sun',
      title: l('Kolay tatil', 'Easy trip', 'Einfache Reise', 'Viaje fácil', 'Лёгкая поездка', 'Viagem sem complicação'),
      desc: l('Uçuş, otel, transfer, tur, eSIM', 'Flights, stay, transfer, cover', 'Flug, Hotel, Transfer', 'Vuelo, hotel, traslado', 'Перелёт, отель, трансфер', 'Voo, hotel, transfer'),
      render: () => <EasyStages stages={concierge.stages} tr={tr} country={code} from={(GEO_DATA[passport]?.mainHub || '').split('/')[0]} to={(GEO_DATA[code]?.mainHub || '').split('/')[0]} />
    },
    {
      id: 'transport', icon: 'transit',
      title: l('Ulaşım & internet', 'Transport & internet', 'Verkehr & Internet', 'Transporte e internet', 'Транспорт и интернет', 'Transporte e internet'),
      desc: l('Taksi, eSIM, priz', 'Taxis, eSIM, plugs', 'Taxi, eSIM, Stecker', 'Taxi, eSIM, enchufes', 'Такси, eSIM, розетки', 'Táxi, eSIM, tomadas'),
      tabs: [
        {
          id: 'move', label: l('Ulaşım', 'Getting around', 'Unterwegs', 'Moverse', 'Транспорт', 'Como se locomover'),
          render: () => (
            <div className="vz-stack">
              <div className="vz-stats">
                <Stat value={usd(insights.transport.singleTicketUsd)} label={l('Tek biniş', 'Single ticket', 'Einzelticket', 'Billete sencillo', 'Разовый билет', 'Passagem unitária')} icon="ticket" />
                <Stat value={usd(insights.transport.dailyPassUsd)} label={l('Günlük kart', 'Day pass', 'Tageskarte', 'Pase diario', 'Дневной', 'Passe diário')} icon="cal" />
                <Stat value={insights.transport.transportQuality} label={l('Toplu taşıma', 'Public transport', 'ÖPNV', 'Transporte público', 'Транспорт', 'Transporte público')} icon="transit" />
              </div>
              {insights.transport.popularRideApps?.length > 0 && <Card title={l('Taksi uygulamaları', 'Ride apps', 'Fahrdienste', 'Apps de taxi', 'Такси', 'Apps de táxi')} icon="car"><Tags items={insights.transport.popularRideApps} /></Card>}
              <div className="vz-note"><Icon name="info" size={18} duo={false} /><span>{insights.transport.taxiAdvice}</span></div>
            </div>
          )
        },
        {
          id: 'net', label: l('İnternet', 'Internet', 'Internet', 'Internet', 'Интернет', 'Internet'),
          render: () => (
            <div className="vz-stack">
              <div className="vz-stats">
                <Stat value={`${insights.internet.mobileSpeedMbps} Mbps`} label={l('Mobil hız', 'Mobile speed', 'Mobil', 'Móvil', 'Мобильный', 'Celular')} icon="wifi" />
                <Stat value={`${insights.internet.broadbandSpeedMbps} Mbps`} label={l('Ev/ofis internet', 'Broadband', 'Festnetz', 'Fibra', 'Домашний', 'Fibra')} icon="laptop" />
                <Stat value={usd(insights.internet.costPerGbUsd)} label={l('1 GB fiyatı', 'Price per GB', 'Preis pro GB', 'Precio por GB', 'Цена за ГБ', 'Preço por GB')} icon="coin" />
              </div>
              <p>{insights.internet.esimAvailability}</p>
              {insights.internet.bestCarriers?.length > 0 && <Card title={l('Operatörler', 'Carriers', 'Anbieter', 'Operadores', 'Операторы', 'Operadoras')} icon="phone"><Tags items={insights.internet.bestCarriers} /></Card>}
              {insights.internet.vpnRequired && <div className="vz-note"><Icon name="lock" size={18} duo={false} /><span>{insights.internet.vpnNote || l('Bazı sitelere erişim için VPN gerekebilir.', 'A VPN may be needed for some sites.', 'VPN kann nötig sein.', 'Puede necesitarse VPN.', 'Может понадобиться VPN.', 'Pode ser preciso usar VPN.')}</span></div>}
              {intel.connectivity.airportSimTrapWarning && <div className="vz-note"><Icon name="alert" size={18} duo={false} /><span>{intel.connectivity.airportSimTrapWarning}</span></div>}
            </div>
          )
        },
        {
          id: 'plug', label: l('Priz', 'Plugs', 'Stecker', 'Enchufes', 'Розетки', 'Tomadas'),
          render: () => (
            <div className="vz-stack">
              <div className="vz-stats">
                <Stat value={intel.plugs.types.join(', ')} label={l('Fiş tipi', 'Plug type', 'Steckertyp', 'Tipo de enchufe', 'Тип розетки', 'Tipo de tomada')} icon="plug" />
                <Stat value={`${intel.plugs.voltage} · ${intel.plugs.frequency}`} label={l('Voltaj', 'Voltage', 'Spannung', 'Voltaje', 'Напряжение', 'Voltagem')} icon="spark" />
                <Stat value={needsAdapter ? l('Gerekli', 'Needed', 'Nötig', 'Necesario', 'Нужен', 'Necessário') : l('Gerekmez', 'Not needed', 'Nicht nötig', 'No necesario', 'Не нужен', 'Não é necessário')} label={l(`${getCountryName(passport, language)} fişine adaptör (${homePlugs.join(', ')})`, `Adapter for ${getCountryName(passport, language)} plugs (${homePlugs.join(', ')})`, `Adapter (${homePlugs.join(', ')})`, `Adaptador (${homePlugs.join(', ')})`, `Адаптер (${homePlugs.join(', ')})`, `Adaptador (${homePlugs.join(', ')})`)} icon="plug" tone={needsAdapter ? 'warn' : 'ok'} />
              </div>
              <p>{intel.plugs.socketDesc}</p>
            </div>
          )
        }
      ]
    },
    {
      id: 'prices', icon: 'coin',
      title: l('Fiyatlar', 'Prices', 'Preise', 'Precios', 'Цены', 'Preços'),
      desc: l('Yemek, konaklama, bahşiş', 'Food, stays, tipping', 'Essen, Hotel, Trinkgeld', 'Comida, hotel, propina', 'Еда, жильё, чаевые', 'Comida, hotel, gorjeta'),
      render: () => (
        <div className="vz-stack">
          <div className="vz-stats">
            <Stat value={usd(insights.livingCosts.dailyBudgetBackpackerUsd)} label={l('Günlük bütçe (ekonomik)', 'Daily budget (budget)', 'Tagesbudget (günstig)', 'Presupuesto diario (bajo)', 'Бюджет в день (эконом)', 'Orçamento diário (econômico)')} icon="wallet" />
            <Stat value={usd(insights.livingCosts.dailyBudgetMidrangeUsd)} label={l('Günlük bütçe (orta)', 'Daily budget (mid)', 'Tagesbudget (mittel)', 'Presupuesto diario (medio)', 'Бюджет в день (средний)', 'Orçamento diário (médio)')} icon="wallet" />
            <Stat value={usd(insights.livingCosts.budgetMealUsd)} label={l('Ucuz bir öğün', 'Budget meal', 'Günstiges Essen', 'Comida económica', 'Обед', 'Refeição barata')} icon="food" />
            <Stat value={usd(insights.livingCosts.coffeeUsd)} label={l('Kahve', 'Coffee', 'Kaffee', 'Café', 'Кофе', 'Café')} icon="food" />
            <Stat value={usd(insights.livingCosts.hostelDormUsd)} label={l('Hostel (gece)', 'Hostel (night)', 'Hostel (Nacht)', 'Hostal (noche)', 'Хостел', 'Hostel (diária)')} icon="bed" />
            <Stat value={`$${insights.livingCosts.hotel3StarUsd}`} label={l('3 yıldızlı otel', '3-star hotel', '3-Sterne-Hotel', 'Hotel 3*', 'Отель 3*', 'Hotel 3*')} icon="bed" />
          </div>
          <MultiFx destCur={destCur} homeCur={homeCur} />
          <Card title={l('Bahşiş', 'Tipping', 'Trinkgeld', 'Propina', 'Чаевые', 'Gorjeta')} icon="receipt">
            <p>{intel.tipping.custom}{intel.tipping.standardPercent ? ` (%${intel.tipping.standardPercent})` : ''}</p>
            {intel.tipping.note && <p className="vz-muted">{intel.tipping.note}</p>}
          </Card>
          <Card title={l('Ödeme alışkanlığı', 'How people pay', 'Bezahlen', 'Cómo se paga', 'Оплата', 'Formas de pagamento')} icon="card"><p>{enc.economy.paymentCulture}</p></Card>
          {intel.taxFree.vatRefundPercent && <Card title={l('Vergi iadesi (tax free)', 'Tax-free shopping', 'Tax-free', 'Tax free', 'Tax free', 'Tax free')} icon="receipt"><p>{intel.taxFree.vatRefundPercent} · {intel.taxFree.minSpend}</p><p className="vz-muted">{intel.taxFree.customsNote}</p></Card>}
          <div className="vz-note"><Icon name="plane" size={18} duo={false} /><span>{insights.livingCosts.flightTip}</span></div>
        </div>
      )
    },
    {
      id: 'culture', icon: 'landmark',
      title: l('Kültür & gezilecek yerler', 'Culture & sights', 'Kultur & Sehenswertes', 'Cultura y lugares', 'Культура и места', 'Cultura e atrações'),
      desc: l('Şehirler, bölgeler, görgü', 'Cities, regions, etiquette', 'Städte, Regionen, Etikette', 'Ciudades, regiones', 'Города, регионы', 'Cidades, regiões'),
      tabs: [
        {
          id: 'see', label: l('Gezilecek yerler', 'Must-see', 'Sehenswert', 'Imprescindibles', 'Что посмотреть', 'Imperdíveis'),
          render: () => (
            <div className="vz-stack">
              <Bullets items={enc.tourism.mustSeePlaces} />
              <div className="vz-grid two">
                <Card title={l('Büyük şehirler', 'Major cities', 'Großstädte', 'Ciudades', 'Города', 'Cidades')} icon="landmark"><Tags items={[geog.capital, ...geog.majorCities].filter((x, i, a) => x && a.indexOf(x) === i)} /></Card>
                {geog.touristRegions.length > 0 && <Card title={l('Turistik bölgeler', 'Tourist regions', 'Regionen', 'Regiones', 'Регионы', 'Regiões')} icon="map"><Tags items={geog.touristRegions} /></Card>}
              </div>
              <Card tone="sea" title={l('Ne zaman gidilir?', 'When to go', 'Beste Reisezeit', 'Cuándo ir', 'Когда ехать', 'Quando ir')} icon="sun"><p>{enc.tourism.bestSeasons}</p><p className="vz-muted">{enc.tourism.travelStyleTip}</p>{BEST_MONTHS[code]?.length ? <nav className="vz-wtg-months sm" aria-label={l('Bu ülkenin en iyi ayları', 'Best months for this country', 'Beste Monate', 'Mejores meses', 'Лучшие месяцы', 'Melhores meses')}><span className="vz-muted">{l('Bu aylarda başka nereye gidilir?', 'Where else to go in these months:', 'Wohin sonst in diesen Monaten?', '¿Dónde más en estos meses?', 'Куда ещё в эти месяцы:', 'Para onde mais ir nesses meses?')}</span>{BEST_MONTHS[code].map((m) => <a key={m} href={`/${language}/info/${wtgIdFor(m)}`}>{wtgMonthName(m, language)}</a>)}</nav> : null}</Card>
            </div>
          )
        },
        {
          id: 'etiquette', label: l('Görgü kuralları', 'Etiquette', 'Etikette', 'Etiqueta', 'Этикет', 'Etiqueta'),
          render: () => (
            <div className="vz-stack">
              <Bullets items={enc.culture.etiquette} />
              <p>{enc.culture.lifestyle}</p>
              <Card title={l('Din ve kutsal yerler', 'Religion & sacred sites', 'Religion', 'Religión', 'Религия', 'Religião')} icon="landmark"><p>{enc.religion.primaryReligions}</p><p className="vz-muted">{enc.religion.respectNorms}</p></Card>
            </div>
          )
        },
        {
          id: 'fest', label: l('Festivaller', 'Festivals', 'Feste', 'Festivales', 'Праздники', 'Festivais'),
          render: () => {
            const fc = enc.culture as typeof enc.culture & { festivalCards?: FestivalCardData[]; festivalRest?: string[] };
            const fg = { cards: fc.festivalCards || [], rest: fc.festivalRest || [] };
            if (!fg.cards.length) return <Bullets items={enc.culture.festivals} />;
            return (
              <div className="vz-stack vz-fest">
                {fg.cards.map((f) => (
                  <div className="vz-fest-item" key={f.name}>
                    <div className="vz-fest-head"><b>{f.name}</b><span className="vz-fest-when"><Icon name="cal" size={15} duo={false} />{f.when}{f.place ? ` · ${f.place}` : ''}</span></div>
                    <p>{f.about}</p>
                    <div className="vz-note"><Icon name="info" size={18} duo={false} /><span>{f.tip}</span></div>
                    <a className="vz-fest-hotel" href={stay22('booking', { address: `${(f.place || '').split(' / ')[0] || capitalName(code, 'en', GEO_DATA[code]?.capital || '')}, ${getCountryName(code, 'en')}`, checkin: f.d1, checkout: f.d2, campaign: `fest_${code.toLowerCase()}` })} target="_blank" rel="noopener noreferrer sponsored">
                      <Icon name="bed" size={16} duo={false} />{f.d1 ? l('Bu tarihler için otel bul', 'Find hotels for these dates', 'Hotels für diese Tage finden', 'Buscar hoteles para estas fechas', 'Найти отели на эти даты', 'Buscar hotéis para estas datas') : l('Yakındaki otelleri gör', 'See hotels nearby', 'Hotels in der Nähe ansehen', 'Ver hoteles cerca', 'Отели поблизости', 'Ver hotéis próximos')}
                    </a>
                  </div>
                ))}
                {fg.rest.length > 0 && <Bullets items={fg.rest} />}
              </div>
            );
          }
        }
      ]
    },
    {
      id: 'food', icon: 'food',
      title: l('Yemek & içecek', 'Food & drink', 'Essen & Trinken', 'Comida y bebida', 'Еда и напитки', 'Comida e bebida'),
      desc: l('Ne yenir, ne içilir', 'What to eat and drink', 'Was essen', 'Qué comer', 'Что попробовать', 'O que comer'),
      render: () => (
        <div className="vz-stack">
          <div className="vz-grid">
            <Card title={l('Meşhur yemekler', 'Famous dishes', 'Berühmte Gerichte', 'Platos', 'Блюда', 'Pratos')} icon="food"><Bullets items={enc.gastronomy.famousDishes} /></Card>
            <Card title={l('Sokak lezzetleri & tatlılar', 'Street food & desserts', 'Streetfood & Desserts', 'Comida callejera', 'Уличная еда', 'Comida de rua')} icon="star"><Bullets items={enc.gastronomy.streetFoodAndDesserts} /></Card>
            <Card title={l('İçecekler', 'Drinks', 'Getränke', 'Bebidas', 'Напитки', 'Bebidas')} icon="drop"><Bullets items={enc.gastronomy.traditionalDrinks} /></Card>
          </div>
          {itin.signatureGastronomy?.diningAdvice && <div className="vz-note"><Icon name="info" size={18} duo={false} /><span>{itin.signatureGastronomy.diningAdvice}</span></div>}
        </div>
      )
    },
    {
      id: 'lang', icon: 'book',
      title: l('Dil & tarih', 'Language & history', 'Sprache & Geschichte', 'Idioma e historia', 'Язык и история', 'Idioma e história'),
      desc: l('İşe yarar kelimeler', 'Useful phrases', 'Nützliche Sätze', 'Frases útiles', 'Полезные фразы', 'Frases úteis'),
      tabs: [
        {
          id: 'phr', label: l('Kelimeler', 'Phrases', 'Sätze', 'Frases', 'Фразы', 'Frases'),
          render: () => (
            <div className="vz-stack">
              <div className="vz-stats">
                <Stat value={enc.language.officialLanguages} label={l('Resmî dil', 'Official language', 'Amtssprache', 'Idioma oficial', 'Язык', 'Idioma oficial')} icon="lang" />
                <Stat value={enc.language.englishProficiency} label={l('İngilizce bilinirliği', 'English level', 'Englisch', 'Nivel de inglés', 'Английский', 'Nível de inglês')} icon="people" />
              </div>
              {enc.language.phrases.length > 0 ? (
                <div className="vz-list">
                  {enc.language.phrases.map((ph, i) => (
                    <div className="vz-phrase" key={i}>
                      <div className="vz-stack" style={{ gap: 2 }}>
                        <b>{ph.phrase}</b>
                        {ph.pronunciation && <span>{ph.pronunciation}</span>}
                      </div>
                      <span style={{ textAlign: 'right' }}>{ph.translation || ph.meaning}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty icon="book" title={l('Bu ülke için kelime listesi hazırlanıyor', 'Phrase list coming soon', 'Bald verfügbar', 'Próximamente', 'Скоро', 'Em breve')} />
              )}
            </div>
          )
        },
        {
          id: 'hist', label: l('Kısa tarih', 'History', 'Geschichte', 'Historia', 'История', 'História'),
          render: () => (
            <div className="vz-stack">
              <p>{enc.history.conciseHistory}</p>
              <Bullets items={enc.history.milestones} />
            </div>
          )
        }
      ]
    },
    nomad
      ? {
          id: 'work', icon: 'laptop',
          title: l('Dijital göçebe', 'Digital nomads', 'Digitale Nomaden', 'Nómadas digitales', 'Цифровые кочевники', 'Nômades digitais'),
          desc: l('Uzun kalış vizesi, maliyet, internet', 'Long-stay visa, costs, internet', 'Langzeitvisum, Kosten, Internet', 'Visado largo, costes, internet', 'Долгая виза, расходы, интернет', 'Visto de longa duração, custos, internet'),
          tabs: [
            { id: 'stay', label: l('Uzun kalış', 'Long stay', 'Langer Aufenthalt', 'Estancia larga', 'Долгое пребывание', 'Estadia longa'), render: () => <NomadInfo hub={nomad} /> },
            { id: 'hours', label: l('Çalışma saati', 'Work hours', 'Arbeitszeit', 'Horario', 'Рабочие часы', 'Horário'), render: () => <WorkSim tz={tz} city={geog.capital || name} /> }
          ]
        }
      : {
          id: 'work', icon: 'laptop',
          title: l('Uzaktan çalışma saati', 'Remote work hours', 'Remote-Arbeitszeit', 'Horario remoto', 'Удалённая работа', 'Horário remoto'),
          desc: l('Şirketinin mesaisi orada kaçta?', 'Your company hours, local time', 'Firmenzeit vor Ort', 'Tu horario allí', 'Рабочие часы там', 'Seu horário por lá'),
          render: () => <WorkSim tz={tz} city={geog.capital || name} />
        },
    {
      id: 'economy', icon: 'chart',
      title: l('Ekonomi & ünlüler', 'Economy & people', 'Wirtschaft & Persönlichkeiten', 'Economía y personas', 'Экономика и люди', 'Economia e pessoas'),
      desc: l('Ülkeyi tanı', 'Get to know it', 'Land kennenlernen', 'Conoce el país', 'О стране', 'Conheça o país'),
      render: () => (
        <div className="vz-stack">
          <p>{enc.economy.economicPillars}</p>
          <div className="vz-grid two">
            <Card title={l('Güçlü olduğu alanlar', 'Strong sectors', 'Starke Branchen', 'Sectores fuertes', 'Сильные отрасли', 'Setores fortes')} icon="chart"><Tags items={enc.achievements.strongSectors} /></Card>
            <Card title={l('Dünyaca ünlüleri', 'Famous people', 'Berühmtheiten', 'Personajes', 'Знаменитости', 'Personalidades')} icon="star"><Bullets items={enc.achievements.famousFigures} /></Card>
          </div>
        </div>
      )
    },
    {
      id: 'sos', icon: 'sos',
      title: l('Acil numaralar', 'Emergency numbers', 'Notrufnummern', 'Emergencias', 'Экстренные номера', 'Emergências'),
      desc: l('Polis, ambulans, konsolosluk', 'Police, ambulance, consulate', 'Polizei, Rettung, Konsulat', 'Policía, ambulancia', 'Полиция, скорая', 'Polícia, ambulância'),
      badge: emergency.general || emergency.police || undefined,
      render: () => (
        <div className="vz-stack">
          <List>
            <NumRow label={l('Genel acil', 'General emergency', 'Allgemeiner Notruf', 'Emergencia general', 'Общий номер', 'Emergência geral')} num={emergency.general} icon="sos" />
            <NumRow label={l('Polis', 'Police', 'Polizei', 'Policía', 'Полиция', 'Polícia')} num={emergency.police} icon="shield" />
            <NumRow label={l('Ambulans', 'Ambulance', 'Rettung', 'Ambulancia', 'Скорая', 'Ambulância')} num={emergency.ambulance} icon="heart" />
            <NumRow label={l('İtfaiye', 'Fire', 'Feuerwehr', 'Bomberos', 'Пожарные', 'Bombeiros')} num={emergency.fire} icon="alert" />
            <NumRow label={l('Turist polisi', 'Tourist police', 'Touristenpolizei', 'Policía turística', 'Туристическая полиция', 'Polícia turística')} num={emergency.tourist} icon="people" />
          </List>
          <Card tone="sea" icon="phone" eyebrow={pick3(consular.ministryName, language)} title={pick3(consular.crisisCenterTitle, language)}>
            <div className="vz-actions">
              {consular.hotline247 && <a className="vz-btn vz-btn-primary sm" href={`tel:${consular.hotline247.replace(/[^\d+]/g, '')}`}>{l('7/24 hat', '24/7 line', '24/7', '24/7', '24/7', '24/7')}: {consular.hotline247}</a>}
              {consular.officialPortalUrl && <LinkBtn small href={consular.officialPortalUrl}>{consular.officialPortalName || l('Resmî site', 'Official site', 'Offizielle Seite', 'Sitio oficial', 'Сайт', 'Site oficial')}</LinkBtn>}
            </div>
            <p className="vz-muted">{l('Pasaportunu kaybedersen:', 'If you lose your passport:', 'Bei Passverlust:', 'Si pierdes el pasaporte:', 'При утере паспорта:', 'Se você perder o passaporte:')} {pick3(consular.emergencyDocName, language)} ({pick3(consular.emergencyDocValidity, language)})</p>
          </Card>
          <Btn variant="soft" icon="sos" onClick={onOpenSos}>{l('Acil durum rehberinin tamamı', 'Full emergency guide', 'Kompletter Notfallguide', 'Guía completa', 'Полный гид', 'Guia completo')}</Btn>
        </div>
      )
    },
    {
      id: 'apps', icon: 'phone', isNew: true,
      title: l('Faydalı uygulamalar', 'Useful apps', 'Nützliche Apps', 'Apps útiles', 'Полезные приложения', 'Apps úteis'),
      desc: l('Çeviri, taksi, ödeme, harita', 'Translate, taxi, pay, maps', 'Übersetzen, Taxi, Zahlen', 'Traducir, taxi, pagar', 'Перевод, такси, оплата', 'Traduzir, táxi, pagar'),
      render: () => {
        const local = verified?.local_apps.filter((a) => a.available_in_country) || [];
        return (
          <div className="vz-stack">
            {local.length > 0 && (
              <Card title={l(`${name}'da yerel olarak kullanılanlar`, `Used locally in ${name}`, `Lokal genutzt in ${name}`, `Usadas en ${name}`, `Местные ${ruIn(name, 'loc')}`, `Usados em ${name}`)} icon="check" tone="sea">
                <Tags items={local.map((a) => a.name)} />
              </Card>
            )}
            <div className="vz-grid">
              {apps.map((a) => (
                <a key={(a.id || a.name) + a.category} className="vz-app-card" href={a.url} target="_blank" rel={tpIdFromUrl(a.url) ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}>
                  <PartnerLogo url={a.url} size={44} name={a.name} fallback="phone" />
                  <span className="vz-stack" style={{ gap: 2 }}>
                    <small>{appText(language, a.categoryLabelTr, a.categoryLabelEn)}</small>
                    <b>{a.name}</b>
                    <p>{appText(language, a.recommendedReasonTr || a.taglineTr, a.recommendedReasonEn || a.taglineEn)}</p>
                  </span>
                </a>
              ))}
            </div>
          </div>
        );
      }
    },
    {
      id: 'partners', icon: 'bed', isNew: true,
      title: l('Uçuş, otel, tur, eSIM', 'Flights, hotels, tours, eSIM', 'Flüge, Hotels, Touren, eSIM', 'Vuelos, hoteles, tours, eSIM', 'Авиа, отели, туры, eSIM', 'Voos, hotéis, passeios, eSIM'),
      desc: l('Güvenilir iş ortakları', 'Trusted partners', 'Partner', 'Socios', 'Партнёры', 'Parceiros'),
      render: () => (
        <div className="vz-stack">
          <div className="vz-grid">
            {concierge.stages.flatMap((s) => s.partners.slice(0, 2)).map((pn) => (
              <Card key={pn.stage + pn.id} eyebrow={conciergeText(language, code, pn.badgeTr, pn.badgeEn)} title={pn.brand} lead={<PartnerLogo id={pn.id} url={pn.url} size={40} />}>
                <p className="vz-muted">{conciergeText(language, code, pn.taglineTr, pn.taglineEn)}</p>
                <LinkBtn href={pn.url} small variant="primary">{conciergeText(language, code, pn.ctaTr, pn.ctaEn)}</LinkBtn>
              </Card>
            ))}
          </div>
          <p className="vz-muted" style={{ fontSize: 12 }}>{l('Bu bağlantılar iş ortağı bağlantısıdır; senin için fiyat değişmez, Vizamigo’nun ücretsiz kalmasına yardım eder.', 'These are partner links; your price stays the same and it keeps Vizamigo free.', 'Partnerlinks; der Preis bleibt gleich.', 'Enlaces de socios; el precio no cambia.', 'Партнёрские ссылки; цена не меняется.', 'Links de parceiros; o preço não muda.')}</p>
        </div>
      )
    }
  ];

  const lang = language as SupportedLanguage;
  const passName = getCountryName(passport, language);
  const stayText = getStayDurationText(item?.v || 'v', item?.cat || 'visa', lang);
  const answer = generateDirectAnswerSnippet(name, passName, item?.cat || 'visa', stayText, !!item?.id, lang);
  // ikili pasaport sayfası (/:dil/:ülke/:pasaport): yalnızca bu ikiliye özgü içerik; genel ülke rehberi düz ülke sayfasında
  const pair = !!pinnedPassport && pinnedPassport !== code;
  const rawH1 = getCountryNaturalH1(name, lang, pair ? pinnedPassport! : undefined);
  const h1Rest = rawH1.startsWith(name) ? rawH1.slice(name.length).replace(/^[\s,:—–-]+|[\s,:—–-]+$/g, '') : rawH1;
  const published = readSeoOverride();
  const faqFixed: { q: string; a: string }[] = [
    { q: l(`${passName} vatandaşları ${trDat(name)} vizesiz gidebilir mi?`, `Do ${passName} citizens need a visa for ${name}?`, `Brauchen Staatsbürger aus ${passName} ein Visum für ${name}?`, `¿Necesitan visado los ciudadanos de ${passName} para ${name}?`, `Нужна ли виза ${ruIn(name, 'acc')} гражданам ${ruOf(passName)}?`, `Cidadãos de ${passName} precisam de visto para ${name}?`), a: answer },
    { q: l(`${trLoc(name)} ne kadar kalabilirim?`, `How long can I stay in ${name}?`, `Wie lange darf ich in ${name} bleiben?`, `¿Cuánto tiempo puedo quedarme en ${name}?`, `Сколько можно находиться ${ruIn(name, 'loc')}?`, `Quanto tempo posso ficar em ${name}?`), a: days ? l(`${passName} pasaportuyla tek seferde ${stayText} kalabilirsin.`, `With ${enArticle(passName)} ${passName} passport you can stay ${stayText} per visit.`, `Mit diesem Pass bis zu ${stayText} pro Aufenthalt.`, `Con este pasaporte hasta ${stayText} por visita.`, `С этим паспортом до ${stayText} за визит.`, `Com este passaporte, até ${stayText} por visita.`) : stayText },
    { q: l(`${trDat(name)} gitmek için en iyi zaman ne?`, `When is the best time to visit ${name}?`, `Wann ist die beste Reisezeit für ${name}?`, `¿Cuándo es mejor visitar ${name}?`, `Когда лучше ехать ${ruIn(name, 'acc')}?`, `Qual a melhor época para visitar ${name}?`), a: enc.tourism.bestSeasons || insights.bestMonths },
    { q: l(`${trLoc(name)} hangi priz kullanılıyor?`, `Which plug type does ${name} use?`, `Welcher Steckertyp gilt in ${name}?`, `¿Qué enchufe se usa en ${name}?`, `Какие розетки ${ruIn(name, 'loc')}?`, `Qual é o tipo de tomada em ${name}?`), a: `${intel.plugs.types.join(', ')} · ${intel.plugs.voltage} ${intel.plugs.frequency}. ${intel.plugs.socketDesc}` },
    { q: l(`${trLoc(name)} acil durum numarası kaç?`, `What is the emergency number in ${name}?`, `Wie lautet die Notrufnummer in ${name}?`, `¿Cuál es el número de emergencias en ${name}?`, `Какой номер экстренных служб ${ruIn(name, 'loc')}?`, `Qual é o número de emergência em ${name}?`), a: [emergency.general && `${l('Genel', 'General', 'Allgemein', 'General', 'Общий', 'Geral')}: ${emergency.general}`, emergency.police && `${l('Polis', 'Police', 'Polizei', 'Policía', 'Полиция', 'Polícia')}: ${emergency.police}`, emergency.ambulance && `${l('Ambulans', 'Ambulance', 'Rettung', 'Ambulancia', 'Скорая', 'Ambulância')}: ${emergency.ambulance}`].filter(Boolean).join(' · ') },
    { q: l(`${trLoc(name)} musluk suyu içilir mi?`, `Is tap water safe to drink in ${name}?`, `Ist Leitungswasser in ${name} trinkbar?`, `¿Se puede beber agua del grifo en ${name}?`, `Можно ли пить воду из-под крана ${ruIn(name, 'loc')}?`, `Dá para beber água da torneira em ${name}?`), a: intel.waterAndHealth.tapWaterDesc },
    { q: l(`${trLoc(name)} bahşiş veriliyor mu?`, `Should I tip in ${name}?`, `Gibt man in ${name} Trinkgeld?`, `¿Se deja propina en ${name}?`, `Принято ли оставлять чаевые ${ruIn(name, 'loc')}?`, `É costume dar gorjeta em ${name}?`), a: `${intel.tipping.custom}${intel.tipping.note ? ' ' + intel.tipping.note : ''}` }
  ];
  const faq: { q: string; a: string }[] = [
    // ikili sayfada genel sorular yok; vize/kalış cevabı zaten üstteki kısa cevapta (yapılandırılmış veri de aynı kuralı izler)
    ...(pair ? [] : faqFixed),
    ...getExtraFaq(code, language, passport, pair).map((f) => ({ q: f.q, a: f.h ? `${f.a} (${l('Kaynak', 'Source', 'Quelle', 'Fuente', 'Источник', 'Fonte')}: ${f.h})` : f.a })),
    ...getPassportFaq(code, passport, language, pair),
    ...(published?.faqs || [])
  ].filter((f) => f.a);
  const similar = useMemo(() => {
    const reg = countryToRegion[code];
    const all = getPassportItems(passport);
    const rank = (x: (typeof all)[number]) => (x.id ? 3 : x.cat === 'free' ? 2 : x.cat === 'evisa' || x.cat === 'eta' || x.cat === 'voa' ? 1 : 0);
    return all.filter((x) => x.c !== code && countryToRegion[x.c] === reg && GEO_DATA[x.c]).sort((a, b) => rank(b) - rank(a) || (stayDays(b) || 0) - (stayDays(a) || 0)).slice(0, 4);
  }, [code, passport]);

  return (
    <div className="vz-page">
      {/* yalnızca yazdırırken görünür: tek sayfalık seyahat dosyası */}
      <div className="vz-print" aria-hidden="true">
        <p className="vz-print-h">{name} · {l('Seyahat dosyası', 'Travel brief', 'Reiseübersicht', 'Dossier de viaje', 'Памятка', 'Dossiê de viagem')}</p>
        <p><b>{getCountryName(passport, language)}:</b> {answer}</p>
        <table>
          <tbody>
            <tr><th>{l('Başkent', 'Capital', 'Hauptstadt', 'Capital', 'Столица', 'Capital')}</th><td>{geog.capital}</td><th>{l('Para birimi', 'Currency', 'Währung', 'Moneda', 'Валюта', 'Moeda')}</th><td>{destCur}</td></tr>
            <tr><th>{l('Priz', 'Plugs', 'Stecker', 'Enchufes', 'Розетки', 'Tomadas')}</th><td>{intel.plugs.types.join(', ')} · {intel.plugs.voltage}</td><th>{l('En iyi aylar', 'Best months', 'Beste Monate', 'Mejores meses', 'Лучшие месяцы', 'Melhores meses')}</th><td>{insights.bestMonths}</td></tr>
            <tr><th>{l('Polis', 'Police', 'Polizei', 'Policía', 'Полиция', 'Polícia')}</th><td>{emergency.police}</td><th>{l('Ambulans', 'Ambulance', 'Rettung', 'Ambulancia', 'Скорая', 'Ambulância')}</th><td>{emergency.ambulance}</td></tr>
            <tr><th>{l('Günlük bütçe', 'Daily budget', 'Tagesbudget', 'Presupuesto', 'Бюджет', 'Orçamento')}</th><td>{usd(insights.livingCosts.dailyBudgetBackpackerUsd)} – {usd(insights.livingCosts.dailyBudgetMidrangeUsd)}</td><th>{l('Mobil internet', 'Mobile data', 'Mobil', 'Móvil', 'Интернет', 'Celular')}</th><td>{insights.internet.mobileSpeedMbps} Mbps</td></tr>
          </tbody>
        </table>
        {!pair && <h2>{itin.routeName}</h2>}
        {!pair && <ol>{itin.stops.map((st) => <li key={st.stopNumber}><b>{st.name}</b> ({st.durationBadge || st.recommendedDuration}){st.highlights?.length ? ` — ${st.highlights.join(', ')}` : ''}</li>)}</ol>}
        <p style={{ fontSize: 11 }}>vizamigo.com · {new Date().toLocaleDateString(language)}</p>
      </div>
      <CountryHero code={code} passport={passport} pairPassport={pinnedPassport} onBack={onBack} />

      <div className="vz-wrap vz-page-body">
        {!pair && <div className="vz-summary" style={{ marginTop: -44 }}>
          <div className="vz-cfacts">
            <Stat value={timeStr} label={l(`${geog.capital || name} saati`, `Time in ${geog.capital || name}`, `Uhrzeit ${geog.capital || name}`, `Hora en ${geog.capital || name}`, `Время: ${geog.capital || name}`, `Hora em ${geog.capital || name}`)} icon="clock" />
            <Stat value={w ? `${w.tempC}°` : '—'} label={wInfo ? `${wInfo[language] || wInfo.en} · ${l('hissedilen', 'feels', 'gefühlt', 'sensación', 'ощущ.', 'sensação')} ${w?.feelsLikeC}°` : l('Hava durumu', 'Weather', 'Wetter', 'Tiempo', 'Погода', 'Clima')} icon="sun" tone="sun" />
            <Stat value={fmtPair(GLOBAL_CURRENCIES[passport]?.symbol || homeCur, GLOBAL_CURRENCIES[code]?.symbol || destCur, rate, language)} label={`${homeCur} → ${destCur}`} icon="fx" />
            <Stat value={(isNew ? (insights.bestMonths || '').split(/[(;·]/)[0].trim() : insights.bestMonths) || '—'} label={l('En iyi aylar', 'Best months', 'Beste Monate', 'Mejores meses', 'Лучшие месяцы', 'Melhores meses')} icon="cal" tone="ok" />
          </div>
        </div>}
        <section className="vz-tldr" aria-label={l('Kısa cevap', 'Quick answer', 'Kurzantwort', 'Respuesta rápida', 'Коротко', 'Resposta rápida')}>
          <span className={`vz-ic tone-${passport === code ? 'ok' : visaTone(item)}`}><Icon name={passport !== code && visaTone(item) === 'warn' ? 'doc' : 'check'} size={22} /></span>
          <div className="vz-stack" style={{ gap: 6 }}>
            <b>{l(`${getCountryName(passport, language)} pasaportuyla ${name}`, `${name} with ${enArticle(getCountryName(passport, language))} ${getCountryName(passport, language)} passport`, `${name} mit Pass: ${getCountryName(passport, language)}`, `${name} con pasaporte de ${getCountryName(passport, language)}`, `${name}: паспорт ${getCountryName(passport, language)}`, `${name} com passaporte de ${getCountryName(passport, language)}`)}</b>
            <p>{passport === code ? l('Bu senin kendi ülken: vize gerekmez, kimlik kartın ya da pasaportunla girersin.', 'This is your own country: no visa needed, you enter with your ID card or passport.', 'Das ist dein eigenes Land: kein Visum nötig, Einreise mit Ausweis oder Pass.', 'Es tu propio país: no necesitas visado, entras con tu documento de identidad o pasaporte.', 'Это ваша страна: виза не нужна, въезд по удостоверению личности или паспорту.', 'É o seu próprio país: você não precisa de visto e entra com seu documento de identidade ou passaporte.') : pair ? getCountrySeoMeta(code, language, passport, true).description : answer}</p>
            {passport !== code && (() => {
              const kg = keyGuidesForCountry(code, language, passport, item?.cat).slice(0, 3);
              return (
                <span className="vz-tldr-guides" style={{ fontSize: 13.5 }}>
                  {kg.map((g) => <span key={g}><a href={`/${language}/info/${g}`}>{getGuide(g, language).title.split(/[:|(]/)[0].trim()}</a> · </span>)}
                  <a href={`/${language}/info/insurance`}>{l('Seyahat sağlık sigortası', 'Travel insurance', 'Reisekrankenversicherung', 'Seguro de viaje', 'Страховка для поездки', 'Seguro viagem')}</a>
                </span>
              );
            })()}
            {passport !== code && !pair && <span className="vz-muted" style={{ fontSize: 12.5 }}>{l('Vizamigo editörlüğü tarafından kontrol edildi', 'Checked by the Vizamigo editorial team', 'Geprüft von der Vizamigo-Redaktion', 'Revisado por el equipo editorial de Vizamigo', 'Проверено редакцией Vizamigo', 'Revisado pela equipe editorial da Vizamigo')} · <a href={`/${language}/info/standards`}>{l('Bilgileri nasıl doğruluyoruz', 'How we verify', 'So prüfen wir', 'Cómo verificamos', 'Как мы проверяем', 'Como verificamos')}</a> · <a href={`/${language}/info/mission`}>{l('Hakkımızda', 'About us', 'Über uns', 'Sobre nosotros', 'О нас', 'Quem somos')}</a></span>}
            {pair && <span className="vz-muted" style={{ fontSize: 12.5 }}>{l(`${getCountryName(passport, language)} pasaportu için kontrol edildi`, `Checked for ${getCountryName(passport, language)} passport holders`, `Geprüft für Reisende mit Pass aus ${getCountryName(passport, language)}`, `Revisado para pasaportes de ${getCountryName(passport, language)}`, `Проверено для паспорта: ${getCountryName(passport, language)}`, `Revisado para passaporte de ${getCountryName(passport, language)}`)}{detail?.d ? ` (${checkedLabel(detail.d, language)})` : ''} · <a href={`/${language}/info/standards`}>{l('Yöntem', 'Method', 'Methode', 'Método', 'Метод', 'Método')}</a></span>}
            {passport !== code && !pair && (detail?.d ? (
              <span className="vz-muted" style={{ fontSize: 12.5 }}>{l('Son kontrol', 'Last checked', 'Zuletzt geprüft', 'Última revisión', 'Проверено', 'Última revisão')}: {checkedLabel(detail.d, language)}{detail.h ? ` · ${sourceHost(detail.h, language)}` : ''}</span>
            ) : (
              <span className="vz-muted" style={{ fontSize: 12.5 }}>{l('Veri: Passport Index (Mart 2026) ve resmî kaynak kontrolleri (Kasım 2026). Vizamigo resmî bir kurum değildir; seyahatten önce resmî kaynaktan teyit et.', 'Data: Passport Index (March 2026) plus official-source checks (November 2026). Vizamigo is not a government site; confirm with the official source before travel.', 'Daten: Passport Index (März 2026) und Prüfung amtlicher Quellen (November 2026). Vor der Reise offiziell bestätigen.', 'Datos: Passport Index (marzo 2026) y revisión de fuentes oficiales (noviembre 2026). Confírmalo antes de viajar.', 'Данные: Passport Index (март 2026) и проверка официальных источников (ноябрь 2026). Уточните перед поездкой.', 'Dados: Passport Index (março de 2026) e revisão de fontes oficiais (novembro de 2026). Confirme antes de viajar.')}</span>
            ))}
          </div>
        </section>
        {isNew && <TripBar passport={passport} trip={trip} setTrip={setTrip} onOpenPassport={onOpenPassport} />}
        {(() => {
          const br = getPassportBrief(code, passport, language, pair);
          if (!br) return null;
          const lg = language as SupportedLanguage;
          return (
            <section className="vz-home-sec vz-pbrief" aria-labelledby="vz-pbrief-h">
              <h2 id="vz-pbrief-h" className="vz-pbrief-h">{br.title}</h2>
              {!pair && <p className="vz-muted vz-pbrief-i">{br.intro}</p>}
              <dl className="vz-pbrief-dl">
                {br.rows.map((r) => (
                  <div key={r.k}>
                    <dt>{r.k}</dt>
                    <dd>{r.v}{r.href && <> · <a href={r.href} target="_blank" rel="noopener">{r.linkText || r.href}</a></>}</dd>
                  </div>
                ))}
              </dl>
              {!pair && br.compare.length > 1 && (
                <>
                  <h3 className="vz-pbrief-h3">{br.compareTitle}</h3>
                  <ul className="vz-pbrief-cmp">
                    {br.compare.map((c) => (
                      <li key={c.pass} className={c.current ? 'on' : ''}>
                        <Flag code={c.pass} />{' '}
                        {c.current ? <b>{c.name}</b> : <a href={c.pass === BRIEF_LANG_PASS[lg] ? buildLocalizedPath(lg, 'explore', code) : buildPassportPath(lg, code, c.pass)}>{c.name}</a>}
                        <span>{c.label}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          );
        })()}
        {isNew && (
          <div className="vz-cview" role="tablist" aria-label={name}>
            <button type="button" role="tab" aria-selected={view === 'guide'} className={view === 'guide' ? 'on' : ''} onClick={() => pickView('guide')}><Icon name="book" size={18} duo={false} />{l('Ülke rehberi', 'Country guide', 'Länderguide', 'Guía del país', 'Гид по стране', 'Guia do país')}</button>
            <button type="button" role="tab" aria-selected={view === 'book'} className={view === 'book' ? 'on' : ''} onClick={() => pickView('book')}><Icon name="bed" size={18} duo={false} />{l('Rezervasyon', 'Book your trip', 'Buchen', 'Reservar', 'Бронирование', 'Reservar')}</button>
          </div>
        )}
        {isNew && view === 'book' && <BookingHub code={code} trip={trip} setTrip={setTrip} mustSee={enc.tourism?.mustSeePlaces || []} />}
        {(!isNew || view === 'guide') && (
          <>
        {(() => {
          const lg = language as SupportedLanguage;
          const others = PASSPORT_PAGES[lg].filter((p) => p !== code && p !== passport);
          const mine = pinnedPassport ? loadStoredPassport() : '';
          if (!others.length && !pinnedPassport) return null;
          return (
            <nav className="vz-pp-links" aria-label={l('Diğer pasaportlar', 'Other passports', 'Andere Pässe', 'Otros pasaportes', 'Другие паспорта', 'Outros passaportes')}>
              {pinnedPassport && mine && mine !== pinnedPassport && mine !== code && (
                <a className="vz-pp-mine" href={buildLocalizedPath(lg, 'explore', code)} onClick={(e) => { e.preventDefault(); onOpenCountry(code); }}>
                  {l(`Bu sayfa ${getCountryName(pinnedPassport, language)} pasaportu için. Kendi pasaportunla (${getCountryName(mine, language)}) gör ›`, `This page is for ${getCountryName(pinnedPassport, language)} passports. See it for your passport (${getCountryName(mine, language)}) ›`, `Diese Seite gilt für Pässe aus ${getCountryName(pinnedPassport, language)}. Für deinen Pass (${getCountryName(mine, language)}) ansehen ›`, `Esta página es para pasaportes de ${getCountryName(pinnedPassport, language)}. Ver con tu pasaporte (${getCountryName(mine, language)}) ›`, `Эта страница для паспорта ${getCountryName(pinnedPassport, language)}. Посмотреть для вашего (${getCountryName(mine, language)}) ›`, `Esta página é para passaportes de ${getCountryName(pinnedPassport, language)}. Ver com o seu passaporte (${getCountryName(mine, language)}) ›`)}
                </a>
              )}
              {others.length > 0 && <span className="vz-muted">{l(`${name} giriş kuralları, diğer pasaportlar:`, `${name} entry rules for other passports:`, `${name}: Einreise für andere Pässe:`, `${name} con otros pasaportes:`, `${name} для других паспортов:`, `${name} com outros passaportes:`)}</span>}
              {others.map((p) => (
                <a key={p} href={buildPassportPath(lg, code, p)}>
                  <Flag code={p} /> {getCountryName(p, language)}
                </a>
              ))}
            </nav>
          );
        })()}

        {!pair && guidesForCountry(code, language, passport).filter((g) => (g !== 'greek_islands_visa' || passport === 'TR') && (g !== 'schengen_documents' || item?.cat === 'visa') && (g !== 'etias' || item?.cat !== 'visa') && (g !== 'us_visa' || item?.cat === 'visa') && (g !== 'esta' || item?.cat !== 'visa') && (g !== 'uk_eta' || item?.cat !== 'visa')).length > 0 && (
          <List>
            {guidesForCountry(code, language, passport).filter((g) => (g !== 'greek_islands_visa' || passport === 'TR') && (g !== 'schengen_documents' || item?.cat === 'visa') && (g !== 'etias' || item?.cat !== 'visa') && (g !== 'us_visa' || item?.cat === 'visa') && (g !== 'esta' || item?.cat !== 'visa') && (g !== 'uk_eta' || item?.cat !== 'visa')).map((g) => (
              <a key={g} className="vz-row link" href={`/${language}/info/${g}`}>
                <span className="vz-ic sm"><Icon name={GUIDE_META[g].icon as never} size={18} /></span>
                <span className="vz-row-b"><span className="vz-row-t">{getGuide(g, language).title}</span><span className="vz-row-s">{l('Güncel rehber', 'Up-to-date guide', 'Aktueller Ratgeber', 'Guía actualizada', 'Актуальный гид', 'Guia atualizado')}</span></span>
                <Icon name="next" size={18} duo={false} className="vz-row-go" />
              </a>
            ))}
          </List>
        )}

        <div className="vz-actions">
          <Btn icon={added ? 'check' : 'plus'} onClick={addToRoute}>{added ? l('Rotana eklendi', 'Added to route', 'Zur Route hinzugefügt', 'Añadido', 'Добавлено', 'Adicionado') : l('Rotama ekle', 'Add to my route', 'Zur Route', 'Añadir a mi ruta', 'В маршрут', 'Adicionar ao meu roteiro')}</Btn>
          <ShareMenu title={`${name} · Vizamigo`} text={`${name}: ${generateDirectAnswerSnippet(name, getCountryName(passport, language), item?.cat || 'visa', getStayDurationText(item?.v || '', item?.cat || 'visa', language as SupportedLanguage), !!item?.id, language as SupportedLanguage).split('. ')[0]}.`} />
          <Btn variant="soft" icon="doc" onClick={() => window.print()}>{l('Yazdır', 'Print', 'Drucken', 'Imprimir', 'Печать', 'Imprimir')}</Btn>
          <Btn variant="soft" icon="download" onClick={makePdf} disabled={pdfBusy}>{pdfBusy ? l('PDF hazırlanıyor…', 'Preparing PDF…', 'PDF wird erstellt…', 'Preparando PDF…', 'Готовим PDF…', 'Preparando o PDF…') : l('PDF indir', 'Download PDF', 'PDF herunterladen', 'Descargar PDF', 'Скачать PDF', 'Baixar PDF')}</Btn>
          <Btn variant="ghost" icon="flag" onClick={() => onReport(code, name)}>{l('Hata bildir', 'Report an error', 'Fehler melden', 'Reportar', 'Сообщить', 'Reportar')}</Btn>
        </div>
        <FollowCountry code={code} name={name} passport={passport} />

        {pair ? (
          <section className="vz-home-sec vz-general-link">
            <p>
              <a href={buildLocalizedPath(language as SupportedLanguage, 'explore', code)} onClick={(e) => { e.preventDefault(); onOpenCountry(code); }}>
                {l('Genel ülke rehberi', 'General country guide', 'Allgemeiner Reiseführer', 'Guía general del país', 'Общий гид по стране', 'Guia geral do país')}: {name} ›
              </a>
            </p>
            <p className="vz-muted">{l('Gezilecek yerler, rota, yemek, priz, bütçe ve harita genel ülke sayfasında.', 'Places to see, itinerary, food, plugs, budget and map are on the general country page.', 'Sehenswürdigkeiten, Route, Essen, Stecker, Budget und Karte findest du auf der allgemeinen Länderseite.', 'Lugares, ruta, comida, enchufes, presupuesto y mapa están en la página general del país.', 'Достопримечательности, маршрут, еда, розетки, бюджет и карта — на общей странице страны.', 'Lugares, roteiro, comida, tomadas, orçamento e mapa estão na página geral do país.')}</p>
          </section>
        ) : (
          <>
        <section className="vz-home-sec">
          <SecHead
            eyebrow={name}
            title={l('Bu ülke hakkında her şey', 'Everything about this country', 'Alles über dieses Land', 'Todo sobre este país', 'Всё о стране', 'Tudo sobre este país')}
            sub={l('Kutucuğa dokun, içeriği hemen altında açılsın.', 'Tap a tile and it opens right below.', 'Kachel antippen, sie öffnet sich darunter.', 'Toca una tarjeta y se abre debajo.', 'Нажмите — откроется ниже.', 'Toque em um cartão para abri-lo logo abaixo.')}
          />
          <TileGrid key={code} tiles={tiles} label={name} defaultOpen="visa" />
        </section>

        <section className="vz-home-sec vz-cmap-sec" aria-label={l('Harita', 'Map', 'Karte', 'Mapa', 'Карта', 'Mapa')}>
          <SecHead eyebrow={l('Harita', 'Map', 'Karte', 'Mapa', 'Карта', 'Mapa')} title={l(`${name} dünyanın neresinde?`, `Where is ${name}?`, `Wo liegt ${name}?`, `¿Dónde está ${name}?`, `Где находится ${name}?`, `Onde fica ${name}?`)} />
          <div className="vz-cmap">
            <CountryMap code={code} home={passport} />
            <div className="vz-stack" style={{ gap: 10 }}>
              <div className="vz-tags">{[geog.capital, ...geog.majorCities].filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 6).map((c) => <span key={c}>{c}</span>)}</div>
              {geo && <LinkBtn href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(getCountryName(code, 'en'))}`} small icon="map">{l('Google Haritalar’da aç', 'Open in Google Maps', 'In Google Maps öffnen', 'Abrir en Google Maps', 'Открыть в Google Maps', 'Abrir no Google Maps')}</LinkBtn>}
            </div>
          </div>
        </section>
          </>
        )}


          </>
        )}
        <section className="vz-home-sec" aria-labelledby="vz-faq-h">
          <SecHead eyebrow={l('Sık sorulanlar', 'FAQ', 'FAQ', 'Preguntas', 'Вопросы', 'Perguntas')} title={l(`${name} hakkında sık sorulan sorular`, `${name}: frequently asked questions`, `Häufige Fragen zu ${name}`, `Preguntas frecuentes sobre ${name}`, `Частые вопросы о ${name}`, `Perguntas frequentes sobre ${name}`)} />
          <div className="vz-faq" id="vz-faq-h">
            {faq.map((f, i) => (
              <details key={i} open={i === 0}>
                <summary>{f.q}<Icon name="down" size={18} duo={false} /></summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>
        {!pair && similar.length > 0 && (
          <section className="vz-home-sec">
            <SecHead eyebrow={l('İlham', 'Inspiration', 'Inspiration', 'Inspiración', 'Идеи', 'Inspiração')} title={l('Bunları da sevebilirsin', 'You might also like', 'Das könnte dir auch gefallen', 'También te puede gustar', 'Вам может понравиться', 'Você também pode gostar')} />
            <div className="vz-cgrid">
              {similar.map((c) => <CountryCard key={c.c} code={c.c} item={c} onOpen={onOpenCountry} />)}
            </div>
          </section>
        )}
      </div>
      {!isNew && <OfferCard code={code} passport={passport} />}
    </div>
  );
};

/** Ülkenin dünyadaki yeri: gerçek harita (Google), pasaport ülkesinden kesik çizgi; açılmazsa nokta harita. */
const TR_MONTHS = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
/** "Ekim 2026" gibi Türkçe ay-yıl etiketini sayfa diline çevirir. */
function checkedLabel(d: string, lang: string): string {
  if (!d || lang === 'tr') return d;
  const m = d.trim().match(/^(\p{L}+)\s+(\d{4})$/u);
  const i = m ? TR_MONTHS.indexOf(m[1].toLocaleLowerCase('tr')) : -1;
  if (i < 0) return d;
  return new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(new Date(Number(m![2]), i, 1));
}
/** Kaynak etiketindeki Türkçe açıklamayı (parantez içi) diğer dillerde gösterme: alan adı yeterli. */
function sourceHost(h: string, lang: string): string {
  if (lang === 'tr') return h;
  return h.replace(/\s*\([^)]*\)/g, '').replace(/ ve /g, ' · ').trim();
}

const CountryMap: React.FC<{ code: string; home: string }> = ({ code, home }) => {
  const { l, language } = useI18n();
  const g = GEO_DATA[code];
  const h = GEO_DATA[home];
  const points = React.useMemo<MapPoint[]>(() => {
    if (!g) return [];
    const p: MapPoint[] = [{ id: code, lat: g.lat, lng: g.lng, color: '#D9534F', big: true, title: `${getCountryName(code, language)} · ${capitalName(code, language, g.capital)}`, tag: capitalName(code, language, g.capital) }];
    if (h && home !== code) p.unshift({ id: `home-${home}`, lat: h.lat, lng: h.lng, color: '#1095AE', title: getCountryName(home, language), tag: getCountryName(home, language) });
    return p;
  }, [code, home, language]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!g) return null;
  const path = h && home !== code ? [{ lat: h.lat, lng: h.lng }, { lat: g.lat, lng: g.lng }] : undefined;
  return (
    <SeaMap
      points={points}
      path={path}
      height={340}
      zoom={4}
      selectedId={code}
      ariaLabel={l(`${getCountryName(code, language)} haritada`, `${getCountryName(code, language)} on the map`, 'Karte', 'Mapa', 'Карта', 'Mapa')}
    />
  );
};


/** Bu ülkenin parası karşısında birkaç büyük para birimi ve seçilen bir birim. */
const MultiFx: React.FC<{ destCur: string; homeCur: string }> = ({ destCur, homeCur }) => {
  const { l, language } = useI18n();
  useLiveFx();
  const [pick, setPick] = useState('JPY');
  const list = Array.from(new Set([homeCur, 'USD', 'EUR', 'GBP', pick])).filter((c) => c !== destCur && USD_RATES[c] && USD_RATES[destCur]);
  const fmt = (x: number) => new Intl.NumberFormat(language, { maximumFractionDigits: x >= 100 ? 0 : x >= 1 ? 2 : 4 }).format(x);
  if (!USD_RATES[destCur]) return null;
  return (
    <Card title={l(`Kurlar (${destCur})`, `Exchange rates (${destCur})`, `Wechselkurse (${destCur})`, `Tipos de cambio (${destCur})`, `Курсы (${destCur})`, `Câmbio (${destCur})`)} icon="fx">
      <List>
        {list.map((c) => (
          <Row key={c} icon="coin" title={`1 ${c}`} right={<b>{fmt(getCrossRate(c, destCur))} {destCur}</b>} sub={`1 ${destCur} = ${fmt(getCrossRate(destCur, c))} ${c}`} />
        ))}
      </List>
      <label className="vz-muted" htmlFor="vz-mfx" style={{ fontSize: 13 }}>{l('Başka bir para birimi ekle', 'Add another currency', 'Weitere Währung', 'Otra moneda', 'Другая валюта', 'Outra moeda')}</label>
      <select id="vz-mfx" className="vz-select" value={pick} onChange={(e) => setPick(e.target.value)}>
        {Object.keys(USD_RATES).sort().map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
    </Card>
  );
};

const WORK_HUBS: { id: string; tz: string; tr: string; en: string }[] = [
  { id: 'ist', tz: 'Europe/Istanbul', tr: 'İstanbul', en: 'Istanbul' },
  { id: 'lon', tz: 'Europe/London', tr: 'Londra', en: 'London' },
  { id: 'ber', tz: 'Europe/Berlin', tr: 'Berlin', en: 'Berlin' },
  { id: 'nyc', tz: 'America/New_York', tr: 'New York', en: 'New York' },
  { id: 'sf', tz: 'America/Los_Angeles', tr: 'San Francisco', en: 'San Francisco' },
  { id: 'dxb', tz: 'Asia/Dubai', tr: 'Dubai', en: 'Dubai' },
  { id: 'sgp', tz: 'Asia/Singapore', tr: 'Singapur', en: 'Singapore' },
  { id: 'tyo', tz: 'Asia/Tokyo', tr: 'Tokyo', en: 'Tokyo' }
];
/** Saat dilimi farkını o anki tarihe göre (yaz saati dahil) dakika olarak verir. */
const tzOffsetMin = (tz: string, at = new Date()) => {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(at);
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
  const asUtc = Date.UTC(g('year'), g('month') - 1, g('day'), g('hour') % 24, g('minute'));
  return Math.round((asUtc - at.getTime()) / 60000);
};
const hhmm = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** Şirketin mesai saatleri bu ülkede kaça denk geliyor; kaydırıcıyla farklı saat dene. */
const WorkSim: React.FC<{ tz: string | null; city: string }> = ({ tz, city }) => {
  const { l, language } = useI18n();
  const [hub, setHub] = useState('ist');
  const [start, setStart] = useState(9);
  const [len, setLen] = useState(8);
  if (!tz) return <Empty icon="clock" title={l('Bu ülke için saat dilimi bulunamadı', 'No time zone found for this country', 'Keine Zeitzone', 'Sin zona horaria', 'Нет часового пояса', 'Sem fuso horário')} />;
  const h = WORK_HUBS.find((x) => x.id === hub)!;
  const diff = tzOffsetMin(tz) - tzOffsetMin(h.tz);
  const a = start * 60 + diff;
  const b = (start + len) * 60 + diff;
  const startLocal = ((a % 1440) + 1440) % 1440;
  const endLocal = ((b % 1440) + 1440) % 1440;
  const sleepy = (m: number) => m < 7 * 60 || m >= 23 * 60;
  const bad = sleepy(startLocal) || sleepy(endLocal === 0 ? 1439 : endLocal - 1) || (startLocal > endLocal && endLocal > 0);
  return (
    <div className="vz-stack">
      <div className="vz-formgrid">
        <Field label={l('Şirketin olduğu yer', 'Where your company is', 'Firmensitz', 'Dónde está tu empresa', 'Где компания', 'Onde fica sua empresa')} htmlFor="vz-ws-h">
          <select id="vz-ws-h" className="vz-select" value={hub} onChange={(e) => setHub(e.target.value)}>
            {WORK_HUBS.map((x) => <option key={x.id} value={x.id}>{language === 'tr' ? x.tr : x.en}</option>)}
          </select>
        </Field>
        <Field label={l(`Mesai başlangıcı: ${String(start).padStart(2, '0')}:00`, `Start: ${String(start).padStart(2, '0')}:00`, `Beginn: ${start}:00`, `Inicio: ${start}:00`, `Начало: ${start}:00`, `Início: ${start}:00`)} htmlFor="vz-ws-s">
          <input id="vz-ws-s" type="range" min={0} max={23} value={start} onChange={(e) => setStart(Number(e.target.value))} />
        </Field>
        <Field label={l(`Süre: ${len} saat`, `Length: ${len} h`, `Dauer: ${len} Std.`, `Duración: ${len} h`, `Длительность: ${len} ч`, `Duração: ${len} h`)} htmlFor="vz-ws-l">
          <input id="vz-ws-l" type="range" min={1} max={12} value={len} onChange={(e) => setLen(Number(e.target.value))} />
        </Field>
      </div>
      <Card tone={bad ? 'warn' : 'ok'} icon={bad ? 'alert' : 'check'} title={l(`${city}: ${hhmm(a)} – ${hhmm(b)}`, `${city}: ${hhmm(a)} – ${hhmm(b)}`, `${city}: ${hhmm(a)} – ${hhmm(b)}`, `${city}: ${hhmm(a)} – ${hhmm(b)}`, `${city}: ${hhmm(a)} – ${hhmm(b)}`, `${city}: ${hhmm(a)} – ${hhmm(b)}`)}>
        <p>
          {diff === 0
            ? l('Aynı saat dilimi.', 'Same time zone.', 'Gleiche Zeitzone.', 'Misma zona horaria.', 'Тот же пояс.', 'Mesmo fuso horário.')
            : l(`${language === 'tr' ? h.tr : h.en} ile fark ${diff > 0 ? '+' : '−'}${Math.abs(diff / 60)} saat (bugünkü yaz/kış saatine göre).`, `${Math.abs(diff / 60)} h ${diff > 0 ? 'ahead of' : 'behind'} ${h.en} (today, daylight saving included).`, `${diff > 0 ? '+' : '−'}${Math.abs(diff / 60)} Std. zu ${h.en}.`, `${diff > 0 ? '+' : '−'}${Math.abs(diff / 60)} h respecto a ${h.en}.`, `${diff > 0 ? '+' : '−'}${Math.abs(diff / 60)} ч к ${h.en}.`, `${diff > 0 ? '+' : '−'}${Math.abs(diff / 60)} h em relação a ${h.en}.`)}
        </p>
        <p className="vz-muted">{bad ? l('Mesainin bir kısmı gece saatlerine denk geliyor.', 'Part of your workday falls at night here.', 'Teilweise nachts.', 'Parte cae de noche.', 'Часть ночью.', 'Parte cai de madrugada.') : l('Mesai burada makul saatlere denk geliyor.', 'Your workday lands at reasonable hours here.', 'Zu angenehmen Zeiten.', 'Horario razonable.', 'Удобное время.', 'Horário tranquilo.')}</p>
      </Card>
      <div className="vz-hours" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => {
          const m = i * 60;
          const inWork = startLocal <= endLocal ? m >= startLocal && m < endLocal : m >= startLocal || m < endLocal;
          return <i key={i} className={`${inWork ? 'w' : ''}${sleepy(m) ? ' n' : ''}`} title={`${String(i).padStart(2, '0')}:00`}>{i % 6 === 0 ? i : ''}</i>;
        })}
      </div>
    </div>
  );
};

type Stage = ReturnType<typeof getCountryConciergePlan>['stages'][number];
/** Kolay tatil: aşamaya göre süz (uçuş, konaklama, ulaşım, güvence), tüm ortakları göster. */
const EasyStages: React.FC<{ stages: Stage[]; tr: boolean; from?: string; to?: string; country?: string }> = ({ stages, tr, from, to, country }) => {
  const { l, language } = useI18n();
  const code = country || '';
  const [st, setSt] = useState<string>('');
  const [all, setAll] = useState(false);
  const list = stages.filter((s) => !st || s.stage === st);
  return (
    <div className="vz-stack">
      <Chips scroll>
        <Chip on={!st} onClick={() => setSt('')}>{l('Hepsi', 'All', 'Alle', 'Todo', 'Все', 'Tudo')}</Chip>
        {stages.map((s) => <Chip key={s.stage} on={st === s.stage} onClick={() => setSt(s.stage)}>{conciergeText(language, code, s.titleTr, s.titleEn)}</Chip>)}
      </Chips>
      <div className="vz-steps">
        {list.map((s, i) => (
          <div className="vz-step" key={s.stage}>
            <span className="vz-step-n">{stages.indexOf(s) + 1 || i + 1}</span>
            <div className="vz-step-b">
              <h4>{conciergeText(language, code, s.titleTr, s.titleEn)}{s.stage === 'flights' && <FlightFrom from={from} to={to} />}</h4>
              <p className="vz-muted" style={{ fontSize: 14 }}>{conciergeText(language, code, s.subtitleTr, s.subtitleEn)}</p>
              <List>
                {s.partners.slice(0, all || st ? 99 : 3).map((pn) => (
                  <Row key={pn.id} lead={<PartnerLogo id={pn.id} url={pn.url} fallback={s.stage === 'flights' ? 'plane' : s.stage === 'accommodation' ? 'bed' : s.stage === 'transit' ? 'car' : s.stage === 'activities' ? 'ticket' : 'shield'} />} title={pn.brand} sub={conciergeText(language, code, pn.taglineTr, pn.taglineEn)} href={pn.url} />
                ))}
              </List>
            </div>
          </div>
        ))}
      </div>
      {!st && stages.some((s) => s.partners.length > 3) && <Btn variant="ghost" small onClick={() => setAll(!all)}>{all ? l('Daha az göster', 'Show fewer', 'Weniger', 'Menos', 'Меньше', 'Menos') : l('Bütün seçenekleri göster', 'Show all options', 'Alle Optionen', 'Ver todas', 'Все варианты', 'Ver todas')}</Btn>}
    </div>
  );
};

/** Dijital göçebe: uzun kalış vizesi, gelir şartı, aylık maliyet, internet ve merkezler. */
const NomadInfo: React.FC<{ hub: NonNullable<ReturnType<typeof getLocalizedNomadHub>> }> = ({ hub }) => {
  const { l } = useI18n();
  const cb = hub.costBreakdown;
  return (
    <div className="vz-stack">
      <Card tone="sea" eyebrow={l('Uzun kalış vizesi', 'Long-stay visa', 'Langzeitvisum', 'Visado de larga estancia', 'Долгосрочная виза', 'Visto de longa duração')} title={hub.visaName}>
        <p>{hub.duration}</p>
        <p className="vz-muted">{hub.incomeRequired}</p>
        {hub.officialUrl && <LinkBtn small href={hub.officialUrl}>{l('Resmî başvuru sitesi', 'Official application site', 'Offizielle Antragsseite', 'Web oficial', 'Официальный сайт', 'Site oficial')}</LinkBtn>}
      </Card>
      <div className="vz-stats">
        <Stat value={hub.monthlyLivingCost.split('(')[0].trim()} label={l('Aylık yaşam maliyeti', 'Monthly living cost', 'Monatliche Kosten', 'Coste mensual', 'Расходы в месяц', 'Custo mensal')} icon="wallet" />
        <Stat value={hub.processingTime.split('(')[0].trim()} label={l('Başvuru süresi', 'Processing time', 'Bearbeitungszeit', 'Tramitación', 'Срок оформления', 'Prazo de processamento')} icon="cal" />
      </div>
      {cb && (
        <List>
          <Row icon="bed" title={l('Kira (1+1)', 'Rent (1-bed)', 'Miete (1 Zi.)', 'Alquiler (1 hab.)', 'Аренда (1-комн.)', 'Aluguel (1 quarto)')} right={<b>{cb.rent1Bed.split('(')[0].trim()}</b>} />
          <Row icon="food" title={l('Yemek', 'Food', 'Essen', 'Comida', 'Еда', 'Comida')} right={<b>{cb.foodDining.split('(')[0].trim()}</b>} />
          <Row icon="laptop" title={l('Ortak çalışma alanı', 'Coworking', 'Coworking', 'Coworking', 'Коворкинг', 'Coworking')} right={<b>{cb.coworking.split('(')[0].trim()}</b>} />
          <Row icon="phone" title={l('Mobil hat', 'Mobile plan', 'Mobilfunk', 'Móvil', 'Связь', 'Celular')} right={<b>{cb.mobileSim.split('(')[0].trim()}</b>} />
          <Row icon="transit" title={l('Ulaşım', 'Transport', 'Verkehr', 'Transporte', 'Транспорт', 'Transporte')} right={<b>{cb.localTransit.split('(')[0].trim()}</b>} />
        </List>
      )}
      <Card title={l('İnternet ve ortak çalışma', 'Internet & coworking', 'Internet & Coworking', 'Internet y coworking', 'Интернет и коворкинг', 'Internet e coworking')} icon="wifi"><p>{hub.internetAndCoworking}</p></Card>
      <Card title={l('Popüler merkezler', 'Popular hubs', 'Beliebte Orte', 'Lugares populares', 'Популярные места', 'Lugares populares')} icon="map"><Tags items={hub.popularHubs} /></Card>
      {hub.keyRequirements?.length > 0 && <Card title={l('Başvuruda istenenler', 'What you need', 'Voraussetzungen', 'Requisitos', 'Что нужно', 'Requisitos')} icon="check"><Bullets items={hub.keyRequirements} /></Card>}
      <p className="vz-muted" style={{ fontSize: 12.5 }}>{hub.taxRegime}</p>
    </div>
  );
};
