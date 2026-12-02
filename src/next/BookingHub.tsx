import React, { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../data/i18n';
import { Icon } from './Icon';
import { AdTag, Flag } from './ui';
import { Picks, type PickItem } from './Picks';
import { LiveTours } from './LiveTours';
import { FareCalendar } from './FareCalendar';
import { GEO_DATA } from '../data/geoData';
import { getCountryName } from '../data/passportData';
import { getCountryGeography } from '../data/countryGeography';
import { capitalName } from '../data/capitalNames';
import { getCrossRate } from '../data/currencyRates';
import { tpLinks, tpLogo, stay22, s22Flights, s22Cars, gygLink, STAY22_AID, TWELVEGO_AGENT, discovercarsLink, ferryhopperLink, FERRY_COUNTRIES, ITALIARAIL_COUNTRIES, FEVER_COUNTRIES, SANATORIUM_COUNTRIES, DAYTRIP_COUNTRIES, type TpId } from '../data/tpPartners';
import { TOURS, PACKAGES, LIVE } from '../data/tours';
import ESIM from '../data/esimPrices.json';
import { TRANSFER_ROUTES, kiwiRouteUrl, scooterUrl, BIKESBOOKING, bikesBookingUrl } from '../data/transferRoutes';
import { routeName } from '../data/routeNames';
import { CITY_RU } from '../data/cityRu';
import { PLACES, findPlace } from '../data/countryPlaces';
import { CITIES, PRICES_CHECKED, SAFETYWING_4W_USD, carCityUrl, type CarClass } from '../data/cityPrices';
import { thirdPartyAllowed } from '../utils/consent';

/* ---------- Yolculuk bilgisi: nereden, tarihler, kişi (cihazda saklanır, tüm ülke sayfalarında ortak) ---------- */

export type Trip = { from: string; d1: string; d2: string; n: number; c?: number };
/** Aviasales yolcu kodu: yetişkin + çocuk (ör. 2 yetişkin 1 çocuk = "21") */
const pax = (t: Trip) => `${t.n}${t.c ? t.c : ''}`;
const people = (t: Trip) => t.n + (t.c || 0);
const TRIP_KEY = 'vz_trip_v1';
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const plusDays = (s: string, n: number) => {
  const d = new Date(`${s}T12:00:00`);
  d.setDate(d.getDate() + n);
  return iso(d);
};
const nightsOf = (t: Trip) => Math.max(1, Math.round((Date.parse(t.d2) - Date.parse(t.d1)) / 86400000));

export function useTrip(passport: string): [Trip, (p: Partial<Trip>) => void] {
  const today = iso(new Date());
  const def: Trip = { from: GEO_DATA[passport] ? passport : 'TR', d1: plusDays(today, 21), d2: plusDays(today, 28), n: 2 };
  const [trip, setTrip] = useState<Trip>(() => {
    try {
      const s = JSON.parse(localStorage.getItem(TRIP_KEY) || 'null') as Trip | null;
      if (s && s.d1 > today && s.d2 > s.d1 && GEO_DATA[s.from]) return s;
    } catch {}
    return def;
  });
  const update = (p: Partial<Trip>) =>
    setTrip((t) => {
      const n = { ...t, ...p };
      if (n.d2 <= n.d1) n.d2 = plusDays(n.d1, 7);
      try {
        localStorage.setItem(TRIP_KEY, JSON.stringify(n));
      } catch {}
      return n;
    });
  return [trip, update];
}

/** Sayfanın üstündeki tek çubuk: pasaport, nereden, tarihler, kişi. Bir kere seçilir, her şey buna göre değişir. */
export const TripBar: React.FC<{ passport: string; trip: Trip; setTrip: (p: Partial<Trip>) => void; onOpenPassport?: () => void }> = ({ passport, trip, setTrip, onOpenPassport }) => {
  const { l, language } = useI18n();
  const today = iso(new Date());
  const opts = useMemo(() => Object.keys(GEO_DATA).map((c) => ({ c, n: getCountryName(c, language) })).sort((a, b) => a.n.localeCompare(b.n, language)), [language]);
  return (
    <div className="vz-tripbar" role="group" aria-label={l('Yolculuğun', 'Your trip', 'Deine Reise', 'Tu viaje', 'Ваша поездка', 'Sua viagem')}>
      <button type="button" className="vz-tb-f" onClick={onOpenPassport} disabled={!onOpenPassport}>
        <small>{l('Pasaportum', 'My passport', 'Mein Pass', 'Mi pasaporte', 'Мой паспорт', 'Meu passaporte')}</small>
        <b><Flag code={passport} size="sm" /> {getCountryName(passport, language)}</b>
      </button>
      <label className="vz-tb-f">
        <small>{l('Nereden', 'From', 'Von', 'Desde', 'Откуда', 'De')}</small>
        <select value={trip.from} onChange={(e) => setTrip({ from: e.target.value })}>
          {opts.map((o) => <option key={o.c} value={o.c}>{o.n}</option>)}
        </select>
      </label>
      <label className="vz-tb-f">
        <small>{l('Gidiş', 'Depart', 'Hinreise', 'Ida', 'Туда', 'Ida')}</small>
        <input type="date" min={plusDays(today, 1)} value={trip.d1} onChange={(e) => e.target.value && setTrip({ d1: e.target.value })} />
      </label>
      <label className="vz-tb-f">
        <small>{l('Dönüş', 'Return', 'Rückreise', 'Vuelta', 'Обратно', 'Volta')}</small>
        <input type="date" min={plusDays(trip.d1, 1)} value={trip.d2} onChange={(e) => e.target.value && setTrip({ d2: e.target.value })} />
      </label>
      <label className="vz-tb-f sm">
        <small>{l('Yetişkin', 'Adults', 'Erwachsene', 'Adultos', 'Взрослые', 'Adultos')}</small>
        <select value={trip.n} onChange={(e) => setTrip({ n: Number(e.target.value) })}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </label>
      <label className="vz-tb-f sm">
        <small>{l('Çocuk', 'Children', 'Kinder', 'Niños', 'Дети', 'Crianças')}</small>
        <select value={trip.c || 0} onChange={(e) => setTrip({ c: Number(e.target.value) })}>
          {[0, 1, 2, 3, 4].map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </label>
      <p className="vz-tb-note">{l('Pasaportu değiştirince vize, belgeler ve kalış süresi; tarihleri değiştirince fiyatlar güncellenir.', 'Change the passport to update visa rules; change dates to update prices.', 'Pass ändern aktualisiert die Einreiseregeln, Daten ändern die Preise.', 'Cambia el pasaporte para actualizar el visado y las fechas para los precios.', 'Смена паспорта обновит визовые правила, смена дат — цены.', 'Troque o passaporte para atualizar o visto, e as datas para ver os preços.')}</p>
    </div>
  );
};

/* ---------- Rezervasyon bölümü ---------- */

type Fl = { price: number; dep: string; ret: string | null; transfers: number | null; airline?: string | null; link: string | null };
/** Sık görülen havayolları (IATA → ad); listede olmayanlar kodla gösterilir */
const AIRLINES: Record<string, string> = {
  TK: 'Turkish Airlines', PC: 'Pegasus', XQ: 'SunExpress', AJ: 'AJet', VF: 'AJet', EK: 'Emirates', QR: 'Qatar Airways', EY: 'Etihad', FZ: 'flydubai', G9: 'Air Arabia',
  SV: 'Saudia', GF: 'Gulf Air', WY: 'Oman Air', MS: 'EgyptAir', TG: 'Thai Airways', FD: 'Thai AirAsia', WE: 'Thai Smile', DD: 'Nok Air', SL: 'Thai Lion Air', PG: 'Bangkok Airways',
  SQ: 'Singapore Airlines', TR: 'Scoot', MH: 'Malaysia Airlines', AK: 'AirAsia', CX: 'Cathay Pacific', CA: 'Air China', MU: 'China Eastern', CZ: 'China Southern', AI: 'Air India', '6E': 'IndiGo',
  UL: 'SriLankan', KC: 'Air Astana', HY: 'Uzbekistan Airways', J2: 'AZAL', LH: 'Lufthansa', LX: 'Swiss', OS: 'Austrian', AF: 'Air France', KL: 'KLM', BA: 'British Airways', IB: 'Iberia',
  AZ: 'ITA Airways', LO: 'LOT', A3: 'Aegean', FR: 'Ryanair', W6: 'Wizz Air', U2: 'easyJet', VY: 'Vueling', SU: 'Aeroflot', ET: 'Ethiopian', KQ: 'Kenya Airways', RJ: 'Royal Jordanian', ME: 'MEA',
  D7: 'AirAsia X', J9: 'Jazeera Airways', XY: 'flynas', KU: 'Kuwait Airways', OD: 'Batik Air Malaysia', ID: 'Batik Air', VZ: 'Thai VietJet', VJ: 'VietJet Air', '3U': 'Sichuan Airlines', HU: 'Hainan Airlines', BR: 'EVA Air', CI: 'China Airlines', KE: 'Korean Air', OZ: 'Asiana', JL: 'Japan Airlines', NH: 'ANA', PR: 'Philippine Airlines', GA: 'Garuda', VN: 'Vietnam Airlines', BG: 'Biman', PK: 'PIA', IX: 'Air India Express', QZ: 'Indonesia AirAsia', Z2: 'AirAsia Philippines', '8M': 'Myanmar Airways'
};
type Pkg = [number, number, number, string];
const LOC: Record<string, string> = { tr: 'tr-TR', en: 'en-GB', de: 'de-DE', es: 'es-ES', ru: 'ru-RU', pt: 'pt-BR' };
const EU = new Set(['AT', 'BE', 'CH', 'CZ', 'DE', 'DK', 'ES', 'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IS', 'IT', 'NL', 'NO', 'PL', 'PT', 'SE', 'SI', 'SK', 'MT', 'CY', 'RO', 'BG', 'EE', 'SK', 'LV', 'LT', 'LU']);
const inTurkey = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Istanbul';
  } catch {
    return false;
  }
};

/** Bölüm içi yer arama: ülkedeki her il / ada yazılabilir (ana şehir listesindeki önerilerle) */
const PlaceQ: React.FC<{ code: string; id: string; onPick: (v: string) => void }> = ({ code, id, onPick }) => {
  const { l } = useI18n();
  const [v, setV] = useState('');
  return (
    <form className="vz-bk-cityq sm" onSubmit={(e) => { e.preventDefault(); const q = v.trim(); if (q) { onPick(findPlace(code, q)?.en || q); setV(''); } }}>
      <input list={`vz-cities-${code}`} id={id} value={v} onChange={(e) => setV(e.target.value)} placeholder={l('Başka şehir ya da ada yaz…', 'Type another city or island…', 'Andere Stadt oder Insel…', 'Otra ciudad o isla…', 'Другой город или остров…', 'Outra cidade ou ilha…')} aria-label={l('Şehir ara', 'Search city', 'Stadt suchen', 'Buscar ciudad', 'Поиск города', 'Buscar cidade')} />
      <button type="submit">{l('Göster', 'Show', 'Zeigen', 'Mostrar', 'Показать', 'Mostrar')}</button>
    </form>
  );
};

/** Ulaşım türü rozeti: her türün kendi rengi (tren kırmızı, otobüs mavi, feribot turkuaz…) */
const MODE_PATH: Record<string, string> = {
  train: 'M7 3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM4 11h16M8 21l-2-3M16 21l2-3',
  bus: 'M6 4h12a2 2 0 0 1 2 2v11H4V6a2 2 0 0 1 2-2zM4 11h16M7 20v-3M17 20v-3',
  ferry: 'M3 18c2 1.5 4 1.5 6 0 2 1.5 4 1.5 6 0 2 1.5 4 1.5 6 0M5 15l-1-4h16l-1 4M8 11V7h8v4M12 4v3',
  van: 'M3 16V7h12l5 5v4h-2M15 7v5h5M9 16.5h5M5 16.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 16.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  charter: 'M5 16H3v-4l2-5h14l2 5v4h-2M10 7V4h4v3M3 12h18M9.5 16.5h5M5.5 16.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14.5 16.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  avia: 'M2 16l20-8-3 9-6-2-3 4v-5l9-6-11 5z',
  car: 'M5 16H3v-4l2-5h14l2 5v4h-2M3 12h18M9.5 16.5h5M5.5 16.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14.5 16.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  scooter: 'M5 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M15 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M10 17h5l2-7h-3M14 7h3M7.5 14.5 10 10h4'
};
const ModeBadge: React.FC<{ k: string; title?: string }> = ({ k, title }) => (
  <span className={`vz-gm k-${k}`} title={title} aria-hidden={title ? undefined : true}>
    <svg viewBox="0 0 24 24"><path d={MODE_PATH[k] || MODE_PATH.bus} /></svg>
  </span>
);

/** Bölüm başlık görselleri: /images/bk/{ad}-480|960.webp */
const SEC_IMG: Record<string, string> = { 'bk-sea': 'ground', 'bk-flight': 'flight', 'bk-hotel': 'hotel', 'bk-tours': 'tours', 'bk-transfer': 'transfer', 'bk-ground': 'ground', 'bk-esim': 'esim', 'bk-car': 'car', 'bk-ins': 'ins' };
/** Ülkeye özel tur görseli olan ülkeler (/images/bk/tours-{kod}-480|960.webp) */
const TOUR_IMG = new Set(['FR', 'ES', 'US', 'TR', 'IT', 'MX', 'GB', 'DE', 'JP', 'GR', 'SA', 'AT', 'CN', 'AE', 'PT', 'IN', 'MY', 'CZ', 'BE', 'NL', 'IE', 'ID', 'SG', 'CA', 'BR', 'HU', 'MA', 'HK', 'KR', 'VN', 'CH', 'EG', 'AL', 'AR', 'AU', 'CO', 'CU', 'CY', 'DK', 'DO', 'GE', 'HR', 'IS', 'JO', 'LK', 'ME', 'MV', 'NO', 'NZ', 'PE', 'PH', 'PL', 'QA', 'TN', 'ZA', 'SE', 'FI', 'RO', 'BG', 'SI', 'MT', 'EE', 'RS', 'BA', 'UZ', 'KE', 'KH', 'TW', 'OM', 'KZ', 'AZ', 'NP', 'LA', 'TZ', 'BH', 'MU', 'CR', 'PA', 'CL', 'UY', 'JM', 'FJ', 'SC', 'MK', 'SK', 'LV', 'LT', 'LU', 'AM', 'KG', 'MN', 'EC', 'BS', 'NA', 'BO', 'ZM', 'GH', 'UG', 'ZW', 'TJ', 'BW', 'BB', 'MG', 'LC', 'CV', 'DZ', 'BN', 'BT', 'MD', 'RW', 'GT', 'XK', 'KW', 'DJ', 'ET', 'BZ', 'CM', 'SM', 'CD', 'VA', 'BJ', 'MC', 'BI', 'ER', 'AO', 'CI', 'TM', 'LI', 'AD', 'TL', 'MO', 'CG', 'PK', 'LR', 'NI', 'GN', 'MR', 'GQ', 'MZ', 'KM', 'GW', 'SL', 'NG', 'LS', 'KN', 'TG', 'GA', 'GM', 'DM', 'MW', 'ST', 'PW', 'HN', 'SZ', 'GY', 'FM', 'MH', 'SB', 'PY', 'SV', 'WS', 'NR', 'SR', 'VC', 'KI', 'TV', 'TT', 'VU', 'PG', 'BD', 'SN', 'AG', 'GD', 'TO', 'BY', 'YE', 'SY', 'SS', 'IR', 'LY', 'IQ', 'UA', 'AF', 'SD', 'HT', 'RU', 'SO', 'KP', 'NE', 'LB', 'ML', 'TD', 'VE', 'MM', 'IL', 'PS', 'CF', 'BF']);
/** Feribot görseli Güneydoğu Asya ve adalar için; diğer ülkelerde tren/otobüs görseli */
const FERRY_IMG = new Set(['TH', 'VN', 'KH', 'LA', 'MY', 'ID', 'PH', 'MM', 'SG', 'LK', 'MV', 'FJ', 'HR', 'GR', 'ME', 'MT', 'SC', 'BS', 'PA', 'MU']);
const secImg = (id: string, code: string) =>
  id === 'bk-tours' && TOUR_IMG.has(code) ? `tours-${code.toLowerCase()}` : id === 'bk-ground' && !FERRY_IMG.has(code) ? 'ground-land' : SEC_IMG[id];
/** Onaylı ortak için tek kart (logo, ad, kısa açıklama, düğme) */
const PCard: React.FC<{ id: TpId; name: string; sub: string; href: string; cta: string }> = ({ id, name, sub, href, cta }) => (
  <a className="vz-hq-card" href={href} target="_blank" rel="noopener noreferrer sponsored">
    <img src={tpLogo(id)} alt="" width={28} height={28} loading="lazy" />
    <span><b>{name}</b><small>{sub}</small></span>
    <em>{cta} ›</em>
  </a>
);
const Sec: React.FC<{ id: string; icon: string; title: string; note?: string; code?: string; children: React.ReactNode }> = ({ id, icon, title, note, code = '', children }) => (
  <section id={id} className={`vz-bk-sec${SEC_IMG[id] ? ' has-img' : ''}`}>
    {SEC_IMG[id] ? (
      <div className="vz-bk-banner">
        <img src={`/images/bk/${secImg(id, code)}-480.webp`} srcSet={`/images/bk/${secImg(id, code)}-480.webp 480w, /images/bk/${secImg(id, code)}-960.webp 960w`} sizes="(min-width: 900px) 560px, 100vw" alt="" loading="lazy" decoding="async" />
        <h2 className="vz-bk-h"><span className="vz-ic sm"><Icon name={icon as never} size={18} /></span>{title}</h2>
      </div>
    ) : (
      <h2 className="vz-bk-h"><span className="vz-ic sm"><Icon name={icon as never} size={18} /></span>{title}</h2>
    )}
    {children}
    {note && <p className="vz-bk-note">{note}</p>}
  </section>
);

export const BookingHub: React.FC<{ code: string; trip: Trip; mustSee?: string[]; setTrip?: (p: Partial<Trip>) => void }> = ({ code, trip, mustSee = [], setTrip }) => {
  const { l, language } = useI18n();
  const cur = language === 'tr' ? 'TRY' : language === 'ru' ? 'RUB' : 'EUR';
  const loc = LOC[language] || 'en-GB';
  const money = (v: number, c = cur) => {
    try {
      return new Intl.NumberFormat(loc, { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(Math.round(v));
    } catch {
      return `${Math.round(v)} ${c}`;
    }
  };
  const fmtDay = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'short', weekday: 'short' });
  const nights = nightsOf(trip);
  const fromIata = (GEO_DATA[trip.from]?.mainHub || '').split('/')[0];
  // Şehir seçici: seçilen şehir uçuş, otel, tur, transfer, araç ve scooter bölümlerini birlikte değiştirir
  const cities = CITIES[code] || [];
  const [cityId, setCityId] = useState('');
  const [cityQ, setCityQ] = useState('');
  useEffect(() => {
    // Ana sayfa kutusundan şehir seçilip gelindiyse o şehri seçili aç
    let pre = '';
    try {
      const k = `vz_bk_city_${code}`;
      const v = sessionStorage.getItem(k);
      if (v) {
        sessionStorage.removeItem(k);
        const hit = (CITIES[code] || []).find((c) => c.en.toLowerCase() === v.toLowerCase());
        pre = hit ? hit.id : `q:${v}`;
      }
    } catch {}
    setCityId(pre);
    setCityQ('');
    // Ana sayfadaki sekmeden (Otel, Tur, eSIM…) gelindiyse o bölüme kaydır
    let jump = '';
    try {
      jump = sessionStorage.getItem('vz_bk_jump') || '';
      if (jump) sessionStorage.removeItem('vz_bk_jump');
    } catch {}
    if (jump && jump !== 'bk-flight') {
      let n = 0;
      const t = window.setInterval(() => {
        const el = document.getElementById(jump);
        if (el || ++n > 20) {
          window.clearInterval(t);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150);
      return () => window.clearInterval(t);
    }
  }, [code]);
  const custom = cityId.startsWith('q:') ? cityId.slice(2) : '';
  const city = custom ? { id: cityId, en: custom, iata: findPlace(code, custom)?.iata } : cities.find((c) => c.id === cityId) || cities[0];
  const toIata = city?.iata || (GEO_DATA[code]?.mainHub || '').split('/')[0];
  const countryEn = getCountryName(code, 'en');
  const geoEn = useMemo(() => getCountryGeography(code, 'en'), [code]);
  const geoLoc = useMemo(() => getCountryGeography(code, language), [code, language]);
  const cityEn = GEO_DATA[code]?.capital ? capitalName(code, 'en', GEO_DATA[code].capital) : countryEn;
  const inTR = inTurkey();

  // Uçuş: seçilen tarihlere en yakın gerçek fiyatlar (Aviasales önbelleği, sunucuda saatlerce önbelleklenir)
  const [fl, setFl] = useState<{ cur: string; res: Fl[] } | null>(null);
  const [directOnly, setDirectOnly] = useState(false);
  const [calOpen, setCalOpen] = useState(false);
  const [calPicked, setCalPicked] = useState(false);
  /** rt: gidiş-dönüş (kalış süresine göre), any: süre esnek, ow: sadece gidiş, ret: sadece dönüş */
  const [fmode, setFmode] = useState<'rt' | 'any' | 'ow' | 'ret'>('rt');
  const fA = fmode === 'ret' ? toIata : fromIata;
  const fB = fmode === 'ret' ? fromIata : toIata;
  const fDay = fmode === 'ret' ? trip.d2 : trip.d1;
  useEffect(() => {
    setFl(null);
    if (!fromIata || !toIata || fromIata === toIata || trip.from === code) return;
    let alive = true;
    const win = fmode === 'any' ? 7 : 3;
    const lenQ = fmode === 'rt' ? String(Math.min(30, nights)) : fmode === 'any' ? 'any' : '0';
    const t = setTimeout(() => {
      fetch(`/api/cheap-flights?from=${fA}&to=${fB}&start=${plusDays(fDay, -win)}&end=${plusDays(fDay, win)}&len=${lenQ}&cur=${cur.toLowerCase()}${directOnly ? '&direct=1' : ''}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => alive && setFl({ cur: j?.currency || cur, res: Array.isArray(j?.results) ? j.results.slice(0, 3) : [] }))
        .catch(() => alive && setFl({ cur, res: [] }));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [fromIata, toIata, fA, fB, fDay, fmode, nights, cur, code, trip.from, directOnly]);
  const ddmm = (s: string) => `${s.slice(8, 10)}${s.slice(5, 7)}`;
  const aviaLink =
    fmode === 'ow' || fmode === 'ret'
      ? `https://www.aviasales.com/search/${fA}${ddmm(fDay)}${fB}${pax(trip)}`
      : `https://www.aviasales.com/search/${fromIata}${ddmm(trip.d1)}${toIata}${ddmm(trip.d2)}${pax(trip)}`;
  const oneWay = fmode === 'ow' || fmode === 'ret';
  const s22f = s22Flights(fA, fB, fDay, oneWay ? '' : trip.d2, trip.n, `cp_${code.toLowerCase()}`);
  const flightPicks: PickItem[] = [
    { id: 'aviasales', url: aviaLink },
    { id: 'kayak', url: s22f.kayak },
    { id: 'expedia', url: s22f.expedia }
  ];

  // Otel: başkent + büyük şehirler + turistik bölgeler
  const areas = useMemo(() => {
    if ((CITIES[code] || []).length > 1) return (CITIES[code] || []).map((c) => ({ en: c.en, name: (language === 'tr' && c.tr) || c.en }));
    const en = [geoEn.capital, ...geoEn.majorCities, ...geoEn.touristRegions];
    const lc = [geoLoc.capital, ...geoLoc.majorCities, ...geoLoc.touristRegions];
    const out: { en: string; name: string }[] = [];
    en.forEach((e, i) => {
      if (e && !out.some((o) => o.en === e) && out.length < 4) out.push({ en: e, name: lc[i] || e });
    });
    return out;
  }, [geoEn, geoLoc, code]);
  const hq = (place: string) => ({ address: `${place}, ${countryEn}`, checkin: trip.d1, checkout: trip.d2, adults: trip.n, campaign: `cp_${code.toLowerCase()}` });
  const hotelPicks: PickItem[] = [
    { id: 'booking', url: stay22('booking', hq(cityEn)) },
    { id: 'agoda', url: stay22('agoda', hq(cityEn)) },
    { id: 'expedia', url: stay22('expedia', hq(cityEn)) },
    { id: 'hotelscom', url: stay22('hotelscom', hq(cityEn)) }
  ];

  // Turlar: ülkedeki görülecek yerler + canlı paket turlar
  const tourDest = TOURS.find((t) => t.code === code);
  const pkg = PACKAGES.find((p) => p.code === code && LIVE[p.id]);
  const sights = mustSee.map((s) => s.split(/[:(–—-]\s/)[0].trim()).filter((s, i, a) => s && s.length < 48 && a.indexOf(s) === i).slice(0, 6);
  const gyg = (q: string) => stay22('getyourguide', { address: `${q}, ${countryEn}`, campaign: `cp_${code.toLowerCase()}_tour` });
  const tourPicks: PickItem[] = [
    { id: 'getyourguide', url: tourDest ? gygLink(tourDest.gyg, `cp_${code.toLowerCase()}`) : gyg(cityEn) },
    { id: 'klook', url: tpLinks.tours(tourDest?.search || cityEn) },
    ...(FEVER_COUNTRIES.has(code) ? [{ id: 'feverup' as TpId, url: tpLinks.feverup() }] : []),
    { id: 'tiqets', url: tpLinks.tiqets() },
    { id: 'wegotrip', url: tpLinks.wegotrip() }
  ];

  // eSIM: gerçek paket fiyatları (günlük güncellenen liste)
  const esim = useMemo(() => {
    const all = ((ESIM as unknown as { p: Record<string, Pkg[]> }).p[code] || []).filter((x) => x[0] === 0 || x[0] >= 1);
    const pick = (d: number) => all.filter((x) => x[1] >= d && x[1] <= d * 2 + 2).sort((a, b) => a[2] - b[2])[0];
    const want = nights <= 8 ? [7, 15, 30] : nights <= 16 ? [15, 30, 7] : [30, 15, 7];
    return want.map(pick).filter((x, i, arr): x is Pkg => !!x && arr.findIndex((y) => y && y[3] === x[3]) === i);
  }, [code, nights]);
  const usdTo = (v: number) => money(v * getCrossRate('USD', cur));
  // FlexiRoam eSIM paketleri (Daisycon ürün verisi; ayrı parça olarak yalnızca gerekince yüklenir)
  const [flexi, setFlexi] = useState<[number, number, number, string][]>([]);
  useEffect(() => {
    let alive = true;
    import('../data/esimFlexi.json').then((m) => alive && setFlexi(((m.default as unknown as { p: Record<string, [number, number, number, string][]> }).p[code]) || [])).catch(() => {});
    return () => {
      alive = false;
    };
  }, [code]);
  // Yesim: resmî ülke sayfasındaki 30 günlük paketler (haftalık güncellenir)
  const [yesim, setYesim] = useState<{ slug: string; p: [number, number, number][] } | null>(null);
  useEffect(() => {
    let alive = true;
    import('../data/esimMore.json').then((m) => alive && setYesim(((m.default as unknown as { yesim: Record<string, { slug: string; p: [number, number, number][] }> }).yesim[code]) || null)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [code]);
  const esimMin = Math.min(...(inTR ? [] : esim.map((p) => p[2])), ...flexi.map((p) => p[2]), ...(yesim?.p || []).map((p) => p[2]));
  // Sadece komisyon getiren eSIM ortakları; Airalo Türkiye'de erişime kapalı olduğu için orada gösterilmez
  const esimPicks: PickItem[] = [
    { id: 'nomad', url: tpLinks.nomad() },
    { id: 'flexiroam', url: tpLinks.flexiroam() },
    { id: 'zetsim', url: tpLinks.zetsim() },
    { id: 'simvito', url: tpLinks.simvito() },
    { id: 'simbye', url: tpLinks.simbye() },
    // Unlimit Mobile: yalnızca ABD, Kanada ve Birleşik Krallık hatları
    ...(['US', 'CA', 'GB'].includes(code) ? [{ id: 'unlimit' as const, url: tpLinks.unlimit() }] : []),
    // USIMS: yalnızca ABD
    ...(code === 'US' ? [{ id: 'usims' as const, url: tpLinks.usims() }] : []),
    { id: 'yesim', url: yesim ? `https://yesim.app/country/${yesim.slug}/` : tpLinks.yesim() },
    { id: 'gigsky', url: tpLinks.gigsky() },
    ...(inTR ? [] : [{ id: 'airalo', url: esim[0] ? `https://www.airalo.com/${esim[0][3].split('/')[0]}` : 'https://www.airalo.com/' }])
  ];


  const s22c = s22Cars(cityEn, trip.d1, trip.d2, `cp_${code.toLowerCase()}_cars`);
  const carPicks: PickItem[] = [
    { id: 'discovercars', url: discovercarsLink() },
    { id: 'carla', url: tpLinks.carla(`bk_${code.toLowerCase()}`) },
    { id: 'localrent', url: tpLinks.localrent() },
    { id: 'economybookings', url: tpLinks.economybookings() },
    { id: 'bookingcars', url: s22c.booking },
    { id: 'qeeq', url: tpLinks.qeeq() },
    ...(EU.has(code) ? [{ id: 'autoeurope', url: tpLinks.autoeurope() }] : [])
  ];
  const transferPicks: PickItem[] = [
    ...(DAYTRIP_COUNTRIES.has(code) ? [{ id: 'daytrip' as const, url: tpLinks.daytrip(`bk_${code.toLowerCase()}`) }] : []),
    { id: 'kiwitaxi', url: tpLinks.kiwitaxi() },
    ...(EU.has(code) ? [{ id: 'welcomepickups', url: tpLinks.welcomePickups() }] : []),
    { id: 'gettransfer', url: tpLinks.gettransfer() },
    { id: 'intui', url: 'https://intui.travel/' }
  ];
  const insPicks: PickItem[] = [
    { id: 'safetywing', url: tpLinks.safetywing() }
  ];
  const short = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'short' });
  const dates = `${short(trip.d1)} – ${short(trip.d2)}`;
  const hasSea = ITALIARAIL_COUNTRIES.has(code) || FERRY_COUNTRIES.has(code);
  const jump = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const id = e.currentTarget.getAttribute('href')?.slice(1) || '';
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const [hotelView, setHotelView] = useState<'listview' | 'map'>('listview');
  const [hotelLive, setHotelLive] = useState(false);
  // Otel listesi (Stay22: Booking, Agoda, Expedia, Hotels.com fiyatlarıyla) bölüm ekrana yaklaşınca kendiliğinden açılır
  useEffect(() => {
    if (hotelLive) return;
    const el = document.getElementById('bk-hotel');
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setHotelLive(true); io.disconnect(); } }, { rootMargin: '400px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [hotelLive, code]);
  const [hotelPreset, setHotelPreset] = useState<'all' | 'budget' | 'rated' | 'stars'>('all');
  const [priceTotal, setPriceTotal] = useState(false);
  const budgetMax = language === 'tr' ? 3500 : 80;
  const hotelExtra: Record<string, string> = {
    priceper: priceTotal ? 'total' : 'nightly',
    ...(hotelPreset === 'budget' ? { max: String(priceTotal ? budgetMax * nightsOf(trip) : budgetMax) } : {}),
    ...(hotelPreset === 'rated' ? { minguestrating: '8' } : {}),
    ...(hotelPreset === 'stars' ? { minstarrating: '4' } : {})
  };
  // Turlar seçilen şehre göre; paket turların altında aynı tarihlerin en ucuz uçağı
  const tCity = city?.en || cityEn;
  const pkgFl = fl && fl.res.length ? [...fl.res].sort((x, y) => x.price - y.price)[0] : null;
  const [rentTab, setRentTab] = useState<'car' | 'moto'>('car');
  // İki tekerlek: Rentalmotorbike (moto) + BikesBooking (scooter, bisiklet)
  const bbCities = cities.filter((c) => BIKESBOOKING[c.id]);
  const hasTwo = cities.some((c) => c.moto) || bbCities.length > 0;
  const hasBicycle = bbCities.some((c) => BIKESBOOKING[c.id].b);
  const [hotelArea, setHotelArea] = useState('');
  const [tourArea, setTourArea] = useState('');
  // Tur türü: tekne/gemi turları, bisiklet, müze ve bilet (Viator araması bu kelimeyle daralır)
  const [tourKind, setTourKind] = useState<TourKind>('');
  useEffect(() => {
    setHotelArea('');
    setTourArea('');
  }, [code]);
  const pickCity = (id: string) => {
    const c = cities.find((x) => x.id === id);
    setCityId(id);
    if (c) {
      setHotelArea(c.en);
      setTourArea(c.en);
    }
  };
  // Listede olmayan bir şehir/bölge: otel, tur ve haritalar o yere göre açılır
  const citySuggest = useMemo(() => {
    const g = getCountryGeography(code, 'en');
    return [...cities.map((c) => c.en), ...(PLACES[code] || []).map((p) => p.en), g.capital, ...g.majorCities, ...g.touristRegions].filter((x, i, a) => x && a.indexOf(x) === i);
  }, [code, cities]);
  const searchCity = (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    const hit = cities.find((c) => c.en.toLowerCase() === q.toLowerCase() || c.id === q.toLowerCase());
    if (hit) return pickCity(hit.id);
    const name = findPlace(code, q)?.en || q;
    setCityId(`q:${name}`);
    setHotelArea(name);
    setTourArea(name);
  };
  const routes = (TRANSFER_ROUTES[code] || []).filter((r) => !cityId || custom || !r.city || r.city === cityId);
  const shownRoutes = routes.length ? routes : TRANSFER_ROUTES[code] || [];
  // Şehirler arası tren / otobüs / feribot: 12Go'nun herkese açık şehir verisi (en ucuz "x'ten başlayan" fiyat)
  type Ground = { to: string; slug: string; from: string; usd: number; modes: string[] };
  const groundCity = (city?.en || cityEn || '').trim();
  const [ground, setGround] = useState<Ground[]>([]);
  useEffect(() => {
    let off = false;
    setGround([]);
    if (!groundCity) return;
    const key = `vz12go:${groundCity.toLowerCase()}`;
    // Yalnızca uçakla gidilen güzergâhlar bu bölümde gösterilmez (uçuşlar kendi bölümünde); kara/deniz yolu yoksa bölüm gizlenir
    const use = (list: Ground[]) => {
      if (!off) setGround(list.filter((d) => d.modes.some((m) => !m.includes('✈'))));
    };
    try {
      const c = sessionStorage.getItem(key);
      if (c) {
        use(JSON.parse(c));
        return;
      }
    } catch { /* yok */ }
    fetch(`/api/ground?city=${encodeURIComponent(groundCity)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { list?: Ground[] } | null) => {
        const list = j?.list || [];
        if (list.length) {
          try { sessionStorage.setItem(key, JSON.stringify(list)); } catch { /* yok */ }
        }
        use(list);
      })
      .catch(() => use([]));
    return () => { off = true; };
  }, [groundCity]);
  // 12Go ulaşım türleri: veri emojiyle gelir, sonuç sayfası vehclasses_tab ile o türe açılır
  const GMODES: { k: string; e: string; t: string }[] = [
    { k: 'train', e: '🚆', t: l('Tren', 'Train', 'Zug', 'Tren', 'Поезд', 'Trem') },
    { k: 'bus', e: '🚌', t: l('Otobüs', 'Bus', 'Bus', 'Autobús', 'Автобус', 'Ônibus') },
    { k: 'ferry', e: '🚢', t: l('Feribot', 'Ferry', 'Fähre', 'Ferry', 'Паром', 'Balsa') },
    { k: 'van', e: '🚐', t: l('Minibüs', 'Minivan', 'Minivan', 'Minibús', 'Минивэн', 'Van') },
    { k: 'charter', e: '🚕', t: l('Özel araç / taksi', 'Private car / taxi', 'Privatwagen / Taxi', 'Coche privado / taxi', 'Такси / частный трансфер', 'Carro particular / táxi') },
    { k: 'avia', e: '✈️', t: l('Uçak', 'Flight', 'Flug', 'Vuelo', 'Самолёт', 'Voo') }
  ];
  const modeOf = (emoji: string) => GMODES.find((m) => m.e.replace(/️/g, '') === emoji.replace(/️/g, ''));
  const [gMode, setGMode] = useState('');
  const [gTo, setGTo] = useState('');
  useEffect(() => {
    setGMode('');
    setGTo('');
  }, [groundCity]);
  // Seçilen rota için 12Go sefer saatleri (resmî Timetable aracı): tür başına fiyat aralığı, süre ve kalkış saatleri
  type TT = { mode: string; title: string; url: string; min: number; max: number; dur: string; classes: { n: string; t: string[] }[] };
  const [gSel, setGSel] = useState<{ to: string; slug: string; from: string } | null>(null);
  const [tt, setTt] = useState<TT[] | null>(null);
  useEffect(() => {
    setGSel(null);
  }, [groundCity]);
  useEffect(() => {
    let off = false;
    setTt(null);
    if (!gSel) return;
    fetch(`/api/timetable?cc=${code}&from=${encodeURIComponent(gSel.from)}&to=${encodeURIComponent(gSel.slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { routes?: TT[] } | null) => { if (!off) setTt(j?.routes || []); })
      .catch(() => { if (!off) setTt([]); });
    return () => { off = true; };
  }, [gSel, code]);
  const ttLink = (u: string) => `${u}${u.includes('?') ? '&' : '?'}sub_id=vz_${code.toLowerCase()}&date=${trip.d1}&people=${people(trip)}`;
  const pickGround = (sel: { to: string; slug: string; from: string }) => {
    setGSel(sel);
    window.setTimeout(() => document.getElementById('vz-gr-tt')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
  };
  const gSlug = (v: string) => v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const gLink = (from: string, to: string, mode = gMode) => `https://12go.asia/en/travel/${from}/${to}?z=${TWELVEGO_AGENT}&sub_id=vz_${code.toLowerCase()}&date=${trip.d1}&people=${people(trip)}${mode ? `&vehclasses_tab=${mode}` : ''}`;
  const gModesHere = GMODES.filter((m) => ground.some((g) => g.modes.some((x) => modeOf(x)?.k === m.k)));
  const gShown = gMode ? ground.filter((g) => g.modes.some((x) => modeOf(x)?.k === gMode)) : ground;
  const gSuggest = Array.from(new Set([...ground.map((g) => g.to), ...cities.map((c) => c.en)])).filter((x) => x.toLowerCase() !== groundCity.toLowerCase());
  const eurTo = (v: number) => money(v * getCrossRate('EUR', cur));
  const checked = new Date(`${PRICES_CHECKED}T12:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'short' });
  const insDays = nights + 1;
  const insUsd = Math.round(((SAFETYWING_4W_USD / 28) * Math.max(7, insDays)) * people(trip) * 100) / 100;
  const carLabel: Record<CarClass, string> = {
    mini: l('Mini', 'Mini', 'Mini', 'Mini', 'Мини', 'Mini'),
    economy: l('Ekonomik', 'Economy', 'Economy', 'Económico', 'Эконом', 'Econômico'),
    compact: l('Kompakt', 'Compact', 'Kompakt', 'Compacto', 'Компакт', 'Compacto'),
    intermediate: l('Orta sınıf', 'Intermediate', 'Mittelklasse', 'Intermedio', 'Средний', 'Intermediário'),
    standard: l('Standart / SUV', 'Standard / SUV', 'Standard / SUV', 'Estándar / SUV', 'Стандарт / SUV', 'Padrão / SUV')
  };

  return (
    <div className="vz-bk">
      {(
        <div className="vz-bk-city">
          <b><Flag code={code} size="sm" /> {l(`${getCountryName(code, language)}'da nereye gidiyorsun?`, `Where in ${getCountryName(code, 'en')} are you going?`, `Wohin in ${getCountryName(code, language)}?`, `¿A dónde en ${getCountryName(code, language)}?`, `Куда в ${getCountryName(code, language)}?`, `Para onde em ${getCountryName(code, language)}?`)}</b>
          <form className="vz-bk-cityq" onSubmit={(e) => { e.preventDefault(); searchCity(cityQ); }}>
            <input list={`vz-cities-${code}`} value={cityQ} onChange={(e) => setCityQ(e.target.value)} placeholder={l('Şehir, ada ya da bölge yaz (ör. Koh Phangan)', 'Type a city, island or region', 'Stadt, Insel oder Region', 'Ciudad, isla o región', 'Город, остров или регион', 'Cidade, ilha ou região')} aria-label={l('Şehir ara', 'Search city', 'Stadt suchen', 'Buscar ciudad', 'Поиск города', 'Buscar cidade')} />
            <datalist id={`vz-cities-${code}`}>{citySuggest.map((c) => <option key={c} value={c} />)}</datalist>
            <button type="submit">{l('Göster', 'Show', 'Zeigen', 'Mostrar', 'Показать', 'Mostrar')}</button>
          </form>
          <div className="vz-bk-chips" role="tablist" aria-label={l('Şehir', 'City', 'Stadt', 'Ciudad', 'Город', 'Cidade')}>
            {custom && <button type="button" role="tab" aria-selected className="on">{custom}</button>}
            {cities.map((c) => (
              <button key={c.id} type="button" role="tab" aria-selected={city?.id === c.id} className={city?.id === c.id ? 'on' : ''} onClick={() => { setCityQ(''); pickCity(c.id); }}>{(language === 'tr' && c.tr) || (language === 'ru' && CITY_RU[c.en]) || c.en}</button>
            ))}
          </div>
          <small>{l('Uçuş, otel, tur, transfer, araç ve motor fiyatları seçtiğin şehre göre değişir.', 'Flights, hotels, tours, transfers, cars and bikes follow the city you pick.', 'Flüge, Hotels, Touren, Transfers, Autos und Roller richten sich nach der Stadt.', 'Vuelos, hoteles, tours, traslados, coches y motos según la ciudad.', 'Рейсы, отели, туры, трансферы, авто и байки — по выбранному городу.', 'Voos, hotéis, passeios, traslados, carros e motos de acordo com a cidade.')}</small>
        </div>
      )}

      <nav className="vz-bk-jump" aria-label={l('Kategoriler', 'Categories', 'Kategorien', 'Categorías', 'Категории', 'Categorias')}>
        <a href="#bk-flight" onClick={jump}>{l('Uçak', 'Flights', 'Flüge', 'Vuelos', 'Авиа', 'Voos')}</a>
        <a href="#bk-hotel" onClick={jump}>{l('Otel', 'Hotels', 'Hotels', 'Hoteles', 'Отели', 'Hotéis')}</a>
        <a href="#bk-tours" onClick={jump}>{l('Turlar', 'Tours', 'Touren', 'Tours', 'Туры', 'Passeios')}</a>
        <a href="#bk-transfer" onClick={jump}>{l('Transfer', 'Transfer', 'Transfer', 'Traslado', 'Трансфер', 'Traslado')}</a>
        {ground.length > 0 && <a href="#bk-ground" onClick={jump}>{l('Tren · Otobüs · Feribot', 'Train · Bus · Ferry', 'Zug · Bus · Fähre', 'Tren · Bus · Ferry', 'Поезд · Автобус · Паром', 'Trem · Ônibus · Balsa')}</a>}
        {hasSea && <a href="#bk-sea" onClick={jump}>{ITALIARAIL_COUNTRIES.has(code) ? l('Tren · Feribot', 'Train · Ferry', 'Zug · Fähre', 'Tren · Ferry', 'Поезд · Паром', 'Trem · Balsa') : l('Feribot', 'Ferry', 'Fähre', 'Ferry', 'Паром', 'Balsa')}</a>}
        <a href="#bk-esim" onClick={jump}>eSIM</a>
        <a href="#bk-car" onClick={jump}>{l('Araç', 'Car', 'Mietwagen', 'Coche', 'Авто', 'Carro')}</a>
        <a href="#bk-ins" onClick={jump}>{l('Sigorta', 'Insurance', 'Versicherung', 'Seguro', 'Страховка', 'Seguro')}</a>
      </nav>


      {trip.from !== code && fromIata && toIata && (
        <Sec id="bk-flight" icon="plane" title={l(`${getCountryName(trip.from, language)} → ${getCountryName(code, language)} uçuşları`, `Flights ${getCountryName(trip.from, 'en')} → ${getCountryName(code, 'en')}`, `Flüge ${getCountryName(trip.from, language)} → ${getCountryName(code, language)}`, `Vuelos ${getCountryName(trip.from, language)} → ${getCountryName(code, language)}`, `Перелёт ${getCountryName(trip.from, language)} → ${getCountryName(code, language)}`, `Voos ${getCountryName(trip.from, language)} → ${getCountryName(code, language)}`)} note={l('Fiyatlar Aviasales’te son günlerde bulunan en düşük fiyatlar, kişi başı; birkaç saatte bir yenilenir. Kesin fiyat ödeme sayfasında.', 'Lowest fares seen on Aviasales recently, per person; refreshed every few hours. Final price at checkout.', 'Niedrigste kürzlich gesehene Preise auf Aviasales, pro Person; alle paar Stunden aktualisiert.', 'Tarifas más bajas vistas en Aviasales, por persona; se actualizan cada pocas horas.', 'Минимальные цены Aviasales, на человека; обновляются каждые несколько часов.', 'Tarifas mais baixas encontradas no Aviasales, por pessoa; atualizadas a cada poucas horas.')}>
          <div className="vz-bk-seg vz-fl-mode" role="group" aria-label={l('Uçuş türü', 'Trip type', 'Reiseart', 'Tipo de viaje', 'Тип поездки', 'Tipo de viagem')}>
            {([
              ['rt', l('Gidiş-dönüş', 'Round trip', 'Hin & zurück', 'Ida y vuelta', 'Туда-обратно', 'Ida e volta')],
              ['any', l('Süre esnek', 'Any length', 'Flexibel', 'Flexible', 'Любой срок', 'Flexível')],
              ['ow', l('Sadece gidiş', 'One way', 'Nur Hinflug', 'Solo ida', 'Только туда', 'Só ida')],
              ['ret', l('Sadece dönüş', 'Return only', 'Nur Rückflug', 'Solo vuelta', 'Только обратно', 'Só volta')]
            ] as const).map(([k, t]) => (
              <button key={k} type="button" aria-pressed={fmode === k} className={fmode === k ? 'on' : ''} onClick={() => setFmode(k)}>{t}</button>
            ))}
          </div>
          <div className="vz-fl-tools">
          <button type="button" className={`vz-fl-cal${calOpen ? ' on' : ''}`} aria-expanded={calOpen} onClick={() => setCalOpen((v) => !v)}>
            <Icon name="cal" size={16} duo={false} />{l('Fiyat takvimi: en ucuz günler', 'Price calendar: cheapest days', 'Preiskalender: günstigste Tage', 'Calendario de precios', 'Календарь цен', 'Calendário de preços')}
          </button>
          <label className="vz-bk-toggle">
            <input type="checkbox" checked={directOnly} onChange={(e) => setDirectOnly(e.target.checked)} />
            <span>{l('Sadece aktarmasız uçuşlar', 'Direct flights only', 'Nur Direktflüge', 'Solo vuelos directos', 'Только прямые рейсы', 'Só voos diretos')}</span>
          </label>
          </div>
          {calOpen && (
            <div className="vz-fl-calbox">
              <FareCalendar
                key={fmode}
                from={fA}
                to={fB}
                nights={nights}
                cur={cur.toLowerCase()}
                dep={fDay}
                money={money}
                mode={fmode === 'rt' ? 'rt' : fmode === 'any' ? 'any' : 'ow'}
                onPick={(a, b) => {
                  if (fmode === 'ret') setTrip?.({ d2: a });
                  else if (fmode === 'ow') setTrip?.({ d1: a, d2: plusDays(a, nights) });
                  else setTrip?.({ d1: a, d2: b });
                  setCalOpen(false);
                  setCalPicked(true);
                }}
              />
            </div>
          )}
          {calPicked && !calOpen && (
            <p className="vz-fl-picked" role="status">
              <Icon name="check" size={16} duo={false} />
              <span>{l(`Tarihler en ucuz güne göre ayarlandı: ${dates}. Otel, tur ve araç fiyatları da bu tarihlerle açılır.`, `Dates set to the cheapest days: ${dates}. Hotels, tours and cars now open with these dates.`, `Daten auf die günstigsten Tage gesetzt: ${dates}. Hotels, Touren und Autos öffnen mit diesen Daten.`, `Fechas ajustadas a los días más baratos: ${dates}. Hoteles, tours y coches se abren con estas fechas.`, `Даты установлены на самые дешёвые дни: ${dates}. Отели, туры и авто открываются с этими датами.`, `Datas ajustadas para os dias mais baratos: ${dates}. Hotéis, passeios e carros abrem com essas datas.`)}</span>
              <a href="#bk-hotel" onClick={jump}>{l('Bu tarihlerde otellere bak', 'See hotels for these dates', 'Hotels für diese Daten', 'Ver hoteles en estas fechas', 'Отели на эти даты', 'Ver hotéis nessas datas')} ›</a>
            </p>
          )}
          {fl === null ? (
            <div className="vz-live-skel" aria-hidden="true"><i /><i /><i /></div>
          ) : fl.res.length > 0 ? (
            <div className="vz-bk-fares">
              {fl.res.map((f, i) => (
                <a key={`${f.dep}${f.ret}`} className={`vz-qd-fare${i === 0 ? ' best' : ''}`} href={f.link || aviaLink} target="_blank" rel="noopener noreferrer sponsored">
                  {i === 0 && <em>{l('En ucuz', 'Cheapest', 'Am günstigsten', 'Más barato', 'Дешевле всего', 'Mais barato')}</em>}
                  <b>{money(f.price, fl.cur)}</b>
                  {f.airline && (
                    <i className="vz-fl-air"><img src={`https://pics.avs.io/40/40/${f.airline}.png`} alt="" width={20} height={20} loading="lazy" />{AIRLINES[f.airline] || f.airline}</i>
                  )}
                  <span>{fmtDay(f.dep)}{f.ret ? ` → ${fmtDay(f.ret)}` : ''}{f.ret && fmode === 'any' ? ` · ${Math.round((Date.parse(f.ret) - Date.parse(f.dep)) / 864e5)} ${l('gece', 'nights', 'Nächte', 'noches', 'ноч.', 'noites')}` : ''}</span>
                  <small>{f.transfers === 0 ? l('Direkt', 'Direct', 'Direkt', 'Directo', 'Прямой', 'Direto') : l(`${f.transfers ?? '?'} aktarma`, `${f.transfers ?? '?'} stop(s)`, `${f.transfers ?? '?'} Umstieg`, `${f.transfers ?? '?'} escala`, `пересадок: ${f.transfers ?? '?'}`, `${f.transfers ?? '?'} escala`)} · {l('Bileti al', 'Book', 'Buchen', 'Reservar', 'Купить', 'Reservar')} ›</small>
                </a>
              ))}
            </div>
          ) : (
            <>
            {directOnly && <p className="vz-bk-op">{l('Bu tarihlerde aktarmasız uçuş fiyatı bulunamadı.', 'No direct-flight fares found for these dates.', 'Keine Direktflug-Preise für diese Daten.', 'Sin tarifas directas para estas fechas.', 'Прямых рейсов на эти даты не найдено.', 'Sem tarifas diretas para essas datas.')}</p>}
            <a className="vz-bk-cta" href={aviaLink} target="_blank" rel="noopener noreferrer sponsored">{l(`${dates} için uçuşları canlı ara`, `Search live flights for ${dates}`, `Flüge für ${dates} live suchen`, `Buscar vuelos para ${dates}`, `Искать рейсы на ${dates}`, `Buscar voos para ${dates}`)} <AdTag /></a>
            </>
          )}
          <Picks label={l('Diğer sitelerde karşılaştır:', 'Compare on other sites:', 'Woanders vergleichen:', 'Comparar en otros sitios:', 'Сравнить:', 'Comparar em outros sites:')} items={flightPicks} k={`f${code}${trip.d1}${trip.d2}`} />
        </Sec>
      )}

      <Sec id="bk-hotel" icon="bed" title={l('Nerede kalınır?', 'Where to stay', 'Wo übernachten?', 'Dónde alojarse', 'Где остановиться', 'Onde ficar')} note={l(`${nights} gece · ${trip.n} kişi. Fiyatlar seçtiğin tarihlerle ortak sitede açılır.`, `${nights} nights · ${trip.n} guests. Prices open with your dates on the partner site.`, `${nights} Nächte · ${trip.n} Personen. Preise mit deinen Daten beim Partner.`, `${nights} noches · ${trip.n} personas. Precios con tus fechas en el sitio del socio.`, `${nights} ноч. · ${trip.n} гост. Цены на ваши даты на сайте партнёра.`, `${nights} noites · ${trip.n} pessoas. Preços com as suas datas no site do parceiro.`)}>
        <div className="vz-bk-chips" role="tablist" aria-label={l('Bölge', 'Area', 'Gegend', 'Zona', 'Район', 'Região')}>
          {hotelArea && !areas.some((a) => a.en === hotelArea) && <button type="button" role="tab" aria-selected className="on">{hotelArea}</button>}
          {areas.map((a) => (
            <button key={a.en} type="button" role="tab" aria-selected={(hotelArea || areas[0]?.en) === a.en} className={(hotelArea || areas[0]?.en) === a.en ? 'on' : ''} onClick={() => setHotelArea(a.en)}>{a.name}</button>
          ))}
        </div>
        <PlaceQ code={code} id={`vz-hq-${code}`} onPick={setHotelArea} />
        {trip.from !== code && fromIata && toIata && !calPicked && (
          <button
            type="button"
            className="vz-hq-cheap"
            onClick={() => {
              setCalOpen(true);
              document.getElementById('bk-flight')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            <Icon name="cal" size={16} duo={false} />
            {l('Tarihin esnek mi? Uçuşun en ucuz olduğu günleri seç, otel o tarihlerle açılsın', 'Flexible dates? Pick the cheapest flight days and hotels will open with them', 'Flexibel? Wähle die günstigsten Flugtage, Hotels öffnen mit diesen Daten', '¿Fechas flexibles? Elige los días de vuelo más baratos y los hoteles se abrirán con ellas', 'Гибкие даты? Выберите самые дешёвые дни перелёта — отели откроются на них', 'Datas flexíveis? Escolha os dias de voo mais baratos e os hotéis vão abrir com elas')}
          </button>
        )}
        {!hotelLive ? (
          <>
            <div className="vz-hq">
              {(['booking', 'agoda', 'expedia', 'hotelscom'] as const).map((id) => (
                <a key={id} className="vz-hq-card" href={stay22(id, hq((hotelArea || areas[0]?.en || cityEn)))} target="_blank" rel="noopener noreferrer sponsored">
                  <img src={tpLogo(id)} alt="" width={28} height={28} loading="lazy" />
                  <span><b>{({ booking: 'Booking.com', agoda: 'Agoda', expedia: 'Expedia', hotelscom: 'Hotels.com' } as const)[id]}</b><small>{(areas.find((x) => x.en === (hotelArea || areas[0]?.en))?.name || hotelArea || cityEn)} · {dates} · {trip.n} {l('kişi', 'guests', 'Pers.', 'pers.', 'чел.', 'pess.')}</small></span>
                  <em>{l('Fiyatları gör', 'See prices', 'Preise ansehen', 'Ver precios', 'Цены', 'Ver preços')} ›</em>
                </a>
              ))}
            </div>
            <button type="button" className="vz-bk-cta vz-hq-live" onClick={() => setHotelLive(true)}><Icon name="map" size={16} duo={false} />{l('Haritada otelleri ve canlı fiyatları göster', 'Show hotels and live prices on the map', 'Hotels und Live-Preise auf der Karte', 'Ver hoteles y precios en el mapa', 'Отели и цены на карте', 'Ver hotéis e preços no mapa')}</button>
          </>
        ) : (
          <>
        <div className="vz-bk-seg" role="group" aria-label={l('Görünüm', 'View', 'Ansicht', 'Vista', 'Вид', 'Visualização')}>
          <button type="button" aria-pressed={hotelView === 'listview'} className={hotelView === 'listview' ? 'on' : ''} onClick={() => setHotelView('listview')}><Icon name="doc" size={16} duo={false} />{l('Liste', 'List', 'Liste', 'Lista', 'Список', 'Lista')}</button>
          <button type="button" aria-pressed={hotelView === 'map'} className={hotelView === 'map' ? 'on' : ''} onClick={() => setHotelView('map')}><Icon name="map" size={16} duo={false} />{l('Harita', 'Map', 'Karte', 'Mapa', 'Карта', 'Mapa')}</button>
        </div>
        <div className="vz-bk-filters">
          <div className="vz-bk-chips sm" role="group" aria-label={l('Hızlı seçim', 'Quick picks', 'Schnellauswahl', 'Selección rápida', 'Быстрый выбор', 'Seleção rápida')}>
            {([
              ['all', l('Tümü', 'All', 'Alle', 'Todos', 'Все', 'Todos')],
              ['budget', l(`Ekonomik (gecelik ${budgetMax.toLocaleString('tr-TR')} ₺ altı)`, `Budget (under ${budgetMax} €/night)`, `Günstig (unter ${budgetMax} €/Nacht)`, `Económico (menos de ${budgetMax} €/noche)`, `Эконом (до ${budgetMax} $/ночь)`, `Econômico (menos de ${budgetMax} €/noite)`)],
              ['rated', l('Misafir puanı 8+', 'Guest rating 8+', 'Gästebewertung 8+', 'Nota 8+', 'Оценка 8+', 'Nota 8+')],
              ['stars', l('4–5 yıldız', '4–5 stars', '4–5 Sterne', '4–5 estrellas', '4–5 звёзд', '4–5 estrelas')]
            ] as const).map(([k, t]) => (
              <button key={k} type="button" aria-pressed={hotelPreset === k} className={hotelPreset === k ? 'on' : ''} onClick={() => setHotelPreset(k)}>{t}</button>
            ))}
          </div>
          <label className="vz-bk-toggle">
            <input type="checkbox" checked={priceTotal} onChange={(e) => setPriceTotal(e.target.checked)} />
            <span>{l(`Toplam fiyatı göster (${nights} gece, vergiler dahil)`, `Show total price (${nights} nights, taxes incl.)`, `Gesamtpreis zeigen (${nights} Nächte, inkl. Steuern)`, `Precio total (${nights} noches, impuestos incl.)`, `Итоговая цена (${nights} ноч., с налогами)`, `Preço total (${nights} noites, impostos incl.)`)}</span>
          </label>
        </div>
        <Stay22Frame view={hotelView} extra={hotelExtra} mode="accommodation" address={`${hotelArea || areas[0]?.en || cityEn}, ${countryEn}`} trip={trip} campaign={`cp_${code.toLowerCase()}_map`} title={l('Otel haritası ve fiyatlar', 'Hotel map and prices', 'Hotelkarte und Preise', 'Mapa de hoteles y precios', 'Карта отелей и цены', 'Mapa de hotéis e preços')} />
          </>
        )}
        {SANATORIUM_COUNTRIES.has(code) && (
          <div className="vz-hq vz-pc">
            <PCard id="sanatoriums" name="Sanatoriums" sub={l('Sanatoryum, kaplıca ve tedavi tatilleri', 'Sanatoriums, spa and wellness resorts', 'Sanatorien, Kur- und Wellnessresorts', 'Sanatorios, balnearios y spa', 'Санатории, курорты и лечебный отдых', 'Sanatórios, estâncias termais e spa')} href={tpLinks.sanatoriums()} cta={l('Seçenekleri gör', 'See options', 'Angebote ansehen', 'Ver opciones', 'Смотреть', 'Ver opções')} />
          </div>
        )}
        {hotelLive && <Picks label={l('Otel sitesini seç:', 'Choose a hotel site:', 'Hotelseite wählen:', 'Elige un sitio:', 'Выберите сайт:', 'Escolha um site:')} items={hotelPicks} k={`h${code}${trip.d1}${trip.d2}${trip.n}`} />}
      </Sec>

      <Sec id="bk-tours" code={code} icon="ticket" title={l('Turlar ve aktiviteler', 'Tours & activities', 'Touren & Aktivitäten', 'Tours y actividades', 'Экскурсии и развлечения', 'Passeios e atividades')}>
        <div className="vz-bk-chips" role="tablist" aria-label={l('Yer', 'Place', 'Ort', 'Lugar', 'Место', 'Local')}>
          {[...(tourArea && tourArea !== tCity ? [tourArea] : []), tCity, ...sights].filter((x, i, a) => a.indexOf(x) === i).map((s) => (
            <button key={s} type="button" role="tab" aria-selected={(tourArea || tCity) === s} className={(tourArea || tCity) === s ? 'on' : ''} onClick={() => setTourArea(s)}>{s === cityEn ? (GEO_DATA[code]?.capital ? capitalName(code, language, GEO_DATA[code].capital) : s) : s}</button>
          ))}
        </div>
        <PlaceQ code={code} id={`vz-tq-${code}`} onPick={setTourArea} />
        <div className="vz-bk-chips vz-bk-kinds" role="tablist" aria-label={l('Tur türü', 'Tour type', 'Tourart', 'Tipo de tour', 'Тип экскурсии', 'Tipo de passeio')}>
          {([['', l('Hepsi', 'All', 'Alle', 'Todo', 'Все', 'Tudo')], ['cruise', l('🚢 Tekne ve gemi turları', '🚢 Boat & cruises', '🚢 Boote & Kreuzfahrten', '🚢 Barcos y cruceros', '🚢 Круизы и лодки', '🚢 Barcos e cruzeiros')], ['bike', l('🚲 Bisiklet turları', '🚲 Bike tours', '🚲 Radtouren', '🚲 Tours en bici', '🚲 Велотуры', '🚲 Passeios de bike')], ['tickets', l('🎟️ Müze ve bilet', '🎟️ Museums & tickets', '🎟️ Museen & Tickets', '🎟️ Museos y entradas', '🎟️ Музеи и билеты', '🎟️ Museus e ingressos')]] as const).map(([k, t]) => (
            <button key={k || 'all'} type="button" role="tab" aria-selected={tourKind === k} className={tourKind === k ? 'on' : ''} onClick={() => setTourKind(k)}>{t}</button>
          ))}
        </div>
        <TourShowcase q={tourArea || tCity} kind={tourKind} place={countryEn} country={countryEn} money={(v: number, c: string) => money(v * getCrossRate(c, cur))} fallback={tourKind ? <p className="vz-bk-note">{l(`${tourArea || tCity} için bu türde tur bulamadık.`, `No tours of this type found for ${tourArea || tCity}.`, `Keine Touren dieser Art für ${tourArea || tCity}.`, `No hay tours de este tipo en ${tourArea || tCity}.`, `Нет экскурсий этого типа: ${tourArea || tCity}.`, `Não há passeios desse tipo em ${tourArea || tCity}.`)} <button type="button" className="vz-linkbtn" onClick={() => setTourKind('')}>{l('Tüm turları göster', 'Show all tours', 'Alle Touren', 'Ver todos', 'Все экскурсии', 'Ver todos')}</button></p> : <Stay22Frame mode="experience" address={`${tourArea || tCity}, ${countryEn}`} trip={trip} campaign={`cp_${code.toLowerCase()}_exp`} title={l('Turlar, biletler ve fiyatlar', 'Tours, tickets and prices', 'Touren, Tickets und Preise', 'Tours, entradas y precios', 'Экскурсии, билеты и цены', 'Passeios, ingressos e preços')} />} />
        {pkg && (
          <div className="vz-bk-pkg">
            <b>{l('Hazır paket turlar', 'Package tours', 'Pauschalrundreisen', 'Circuitos', 'Пакетные туры', 'Pacotes de viagem')} · {routeName(pkg.route, language)}</b>
            <LiveTours pkg={pkg.id} />
            {pkgFl && (
              <a className="vz-pkg-fl" href={aviaLink} target="_blank" rel="noopener noreferrer sponsored">
                <Icon name="plane" size={16} duo={false} />
                <span>{l(`Aynı tarihlerde uçak: ${fromIata} → ${toIata}, ${dates}`, `Flights for these dates: ${fromIata} → ${toIata}, ${dates}`, `Flüge zu diesen Daten: ${fromIata} → ${toIata}, ${dates}`, `Vuelos en estas fechas: ${fromIata} → ${toIata}, ${dates}`, `Перелёт на эти даты: ${fromIata} → ${toIata}, ${dates}`, `Voos nessas datas: ${fromIata} → ${toIata}, ${dates}`)}</span>
                <b>~{money(pkgFl.price, fl!.cur)}</b>
                <small>{l('kişi başı · Aviasales', 'per person · Aviasales', 'pro Person · Aviasales', 'por persona · Aviasales', 'на человека · Aviasales', 'por pessoa · Aviasales')} ›</small>
              </a>
            )}
          </div>
        )}
        {FEVER_COUNTRIES.has(code) && (
          <div className="vz-hq vz-pc">
            <PCard id="feverup" name="Fever" sub={l(`${getCountryName(code, language)}: konser, Candlelight, sergi ve etkinlik biletleri`, `${getCountryName(code, 'en')}: concerts, Candlelight, exhibitions and events`, `${getCountryName(code, language)}: Konzerte, Candlelight, Ausstellungen, Events`, `${getCountryName(code, language)}: conciertos, Candlelight, exposiciones y eventos`, `${getCountryName(code, language)}: концерты, Candlelight, выставки и события`, `${getCountryName(code, language)}: shows, Candlelight, exposições e eventos`)} href={tpLinks.feverup()} cta={l('Etkinlikleri gör', 'See events', 'Events ansehen', 'Ver eventos', 'События', 'Ver eventos')} />
          </div>
        )}
        <Picks label={l('Tur sitesini seç:', 'Choose a tour site:', 'Tourseite wählen:', 'Elige un sitio:', 'Выберите сайт:', 'Escolha um site:')} items={tourPicks} k={`t${code}`} />
      </Sec>

      <Sec id="bk-transfer" icon="car" title={l(`Havalimanı transferi${toIata ? ` (${toIata})` : ''}`, `Airport transfer${toIata ? ` (${toIata})` : ''}`, `Flughafentransfer${toIata ? ` (${toIata})` : ''}`, `Traslado al aeropuerto${toIata ? ` (${toIata})` : ''}`, `Трансфер из аэропорта${toIata ? ` (${toIata})` : ''}`, `Traslado do aeroporto${toIata ? ` (${toIata})` : ''}`)}>
        {shownRoutes.length > 0 && (
          <>
            <b className="vz-bk-op">Kiwitaxi</b>
            <div className="vz-bk-fares">
              {shownRoutes.map((r) => (
                <a key={r.slug} className="vz-qd-fare" href={kiwiRouteUrl(code, r.slug, language)} target="_blank" rel="noopener noreferrer sponsored">
                  <b>~{r.cur === 'EUR' ? eurTo(r.usd) : usdTo(r.usd)}</b>
                  <span>{routeName(r.from, language)} ({r.iata}) → {routeName(r.to, language)}</span>
                  <small>{l('araç başı, sabit fiyat', 'per car, fixed price', 'pro Auto, Festpreis', 'por coche, precio fijo', 'за авто, фикс. цена', 'por carro, preço fixo')} ›</small>
                </a>
              ))}
            </div>
          </>
        )}
        <Picks label={l('Karşılamalı, sabit fiyatlı transfer:', 'Meet & greet, fixed price:', 'Mit Abholung, Festpreis:', 'Con recogida, precio fijo:', 'С встречей, фиксированная цена:', 'Com recepção, preço fixo:')} items={transferPicks} k={`tr${code}`} />
      </Sec>

      {ground.length > 0 && (
        <Sec id="bk-ground" code={code} icon="transit" title={l(`${groundCity} çıkışlı tren, otobüs ve feribot`, `Trains, buses & ferries from ${groundCity}`, `Zug, Bus & Fähre ab ${groundCity}`, `Trenes, buses y ferris desde ${groundCity}`, `Поезда, автобусы и паромы из ${groundCity}`, `Trens, ônibus e balsas saindo de ${groundCity}`)} note={l('"’den" fiyatı, o rotadaki en ucuz seçeneğin (tür fark etmeksizin) kişi başı başlangıç fiyatıdır (12Go). Bir rotaya dokununca tren, otobüs, feribot ve uçağın ayrı fiyatları ve kalkış saatleri açılır.', 'Lowest "from" prices via 12Go, per person. Times and final price open on 12Go with your date.', 'Ab-Preise über 12Go, pro Person. Zeiten und Endpreis mit deinem Datum auf 12Go.', 'Precios "desde" de 12Go, por persona. Horarios y precio final en 12Go con tu fecha.', 'Цены «от» через 12Go, за человека. Расписание и итоговая цена — на 12Go на вашу дату.', 'Preços "a partir de" da 12Go, por pessoa. Horários e preço final na 12Go com a sua data.')}>
          <div className="vz-bk-chips sm" role="tablist" aria-label={l('Ulaşım türü', 'Transport type', 'Verkehrsmittel', 'Tipo de transporte', 'Тип транспорта', 'Tipo de transporte')}>
            <button type="button" role="tab" aria-selected={!gMode} className={!gMode ? 'on' : ''} onClick={() => setGMode('')}>{l('Hepsi', 'All', 'Alle', 'Todos', 'Все', 'Todos')}</button>
            {gModesHere.map((m) => (
              <button key={m.k} type="button" role="tab" aria-selected={gMode === m.k} className={gMode === m.k ? 'on' : ''} onClick={() => setGMode(m.k)}>
                <ModeBadge k={m.k} /> {m.t}
              </button>
            ))}
          </div>
          <form className="vz-bk-cityq vz-gr-q" onSubmit={(e) => { e.preventDefault(); const hit = ground.find((g) => g.to.toLowerCase() === gTo.trim().toLowerCase()); const to = hit?.slug || gSlug(gTo); if (to) pickGround({ to: hit?.to || gTo.trim(), slug: to, from: ground[0]?.from || gSlug(groundCity) }); }}>
            <input list={`vz-gr-${code}`} value={gTo} onChange={(e) => setGTo(e.target.value)} placeholder={l(`${groundCity} → nereye? (ör. Krabi)`, `${groundCity} → where to? (e.g. Krabi)`, `${groundCity} → wohin? (z. B. Krabi)`, `${groundCity} → ¿a dónde? (p. ej. Krabi)`, `${groundCity} → куда? (напр. Krabi)`, `${groundCity} → para onde? (ex.: Krabi)`)} aria-label={l('Varış yeri', 'Destination', 'Ziel', 'Destino', 'Куда', 'Destino')} />
            <datalist id={`vz-gr-${code}`}>{gSuggest.map((c) => <option key={c} value={c} />)}</datalist>
            <button type="submit">{gMode ? l(`${GMODES.find((m) => m.k === gMode)?.t} ara`, `Find ${GMODES.find((m) => m.k === gMode)?.t}`, `${GMODES.find((m) => m.k === gMode)?.t} suchen`, `Buscar ${GMODES.find((m) => m.k === gMode)?.t}`, `Найти: ${GMODES.find((m) => m.k === gMode)?.t}`, `Buscar ${GMODES.find((m) => m.k === gMode)?.t}`) : l('Sefer ara', 'Find trips', 'Suchen', 'Buscar', 'Найти', 'Buscar')}</button>
          </form>
          <b className="vz-bk-op">{l('Popüler rotalar · 12Go', 'Popular routes · 12Go', 'Beliebte Strecken · 12Go', 'Rutas populares · 12Go', 'Популярные маршруты · 12Go', 'Rotas populares · 12Go')}</b>
          <div className="vz-bk-fares">
            {gShown.map((g) => (
              <button key={g.slug} type="button" className={`vz-qd-fare${gSel?.slug === g.slug ? ' best' : ''}`} aria-expanded={gSel?.slug === g.slug} onClick={() => pickGround(g)}>
                {gMode ? (
                  <b className="vz-gr-see">{l(`${GMODES.find((m) => m.k === gMode)?.t} saat ve fiyatları`, `${GMODES.find((m) => m.k === gMode)?.t} times & prices`, `${GMODES.find((m) => m.k === gMode)?.t}: Zeiten & Preise`, `${GMODES.find((m) => m.k === gMode)?.t}: horarios y precios`, `${GMODES.find((m) => m.k === gMode)?.t}: расписание и цены`, `${GMODES.find((m) => m.k === gMode)?.t}: horários e preços`)} ›</b>
                ) : (
                  <b>{l('', '', 'ab ', 'desde ', 'от ', 'a partir de ')}~{usdTo(g.usd)}{language === 'tr' ? '’den' : ''}</b>
                )}
                <span>{groundCity} → {g.to}</span>
                <small className="vz-gr-modes">{g.modes.map((x) => modeOf(x)).filter((m): m is NonNullable<typeof m> => !!m && (!gMode || m.k === gMode)).map((m) => <ModeBadge key={m.k} k={m.k} title={m.t} />)}</small>
              </button>
            ))}
          </div>
          {gSel && (
            <div id="vz-gr-tt" className="vz-gr-tt">
              <b className="vz-bk-op">{groundCity} → {gSel.to} · {l('sefer saatleri ve fiyatlar', 'timetable & prices', 'Fahrplan & Preise', 'horarios y precios', 'расписание и цены', 'horários e preços')}</b>
              {tt === null && <p className="vz-bk-note">{l('Seferler yükleniyor…', 'Loading trips…', 'Lade Verbindungen…', 'Cargando…', 'Загрузка…', 'Carregando…')}</p>}
              {tt && tt.length === 0 && (
                <a className="vz-bk-cta" href={gLink(gSel.from, gSel.slug)} target="_blank" rel="noopener noreferrer sponsored">{l(`${gSel.to} seferlerini 12Go'da gör`, `See trips to ${gSel.to} on 12Go`, `Verbindungen nach ${gSel.to} auf 12Go`, `Ver viajes a ${gSel.to} en 12Go`, `Рейсы в ${gSel.to} на 12Go`, `Ver viagens para ${gSel.to} na 12Go`)} <AdTag /></a>
              )}
              {tt && tt.filter((r) => !gMode || r.mode === gMode).map((r) => {
                const m = GMODES.find((x) => x.k === r.mode);
                return (
                  <a key={r.url} className="vz-gr-row" href={ttLink(r.url)} target="_blank" rel="noopener noreferrer sponsored">
                    <span className="vz-gr-row-h">
                      {m && <ModeBadge k={m.k} title={m.t} />}
                      <b>{m?.t || r.title}</b>
                      {r.min > 0 && <em>~{usdTo(r.min)}{r.max > r.min ? ` – ${usdTo(r.max)}` : ''}</em>}
                    </span>
                    {r.dur && <small>{l('Süre', 'Duration', 'Dauer', 'Duración', 'В пути', 'Duração')}: {r.dur.replace(/(\d+)h/g, l('$1 sa', '$1h', '$1 Std.', '$1 h', '$1 ч', '$1 h')).replace(/(\d+)m/g, l('$1 dk', '$1m', '$1 Min.', '$1 min', '$1 мин', '$1 min'))}</small>}
                    {r.classes.slice(0, 3).map((c) => (
                      <small key={c.n} className="vz-gr-cls">{c.n}{c.t.length > 0 && <>: {c.t.slice(0, 6).join(', ')}{c.t.length > 6 ? ` +${c.t.length - 6}` : ''}</>}</small>
                    ))}
                    <span className="vz-gr-go">{l('Bilet al', 'Book', 'Buchen', 'Reservar', 'Купить', 'Reservar')} ›</span>
                  </a>
                );
              })}
              {tt && tt.length > 0 && <small className="vz-bk-checked">{l('Fiyatlar kişi başı (özel araç/taksi araç başı); 12Go sefer tablosu, günlük yenilenir.', 'Prices per person (private car/taxi per vehicle); 12Go timetable, refreshed daily.', 'Preise pro Person (Privatwagen/Taxi pro Fahrzeug); 12Go-Fahrplan, täglich aktualisiert.', 'Precio por persona (coche privado/taxi por vehículo); horario de 12Go, diario.', 'Цена за человека (такси/частный трансфер — за машину); расписание 12Go, обновляется ежедневно.', 'Preço por pessoa (carro particular/táxi por veículo); horário da 12Go, diário.')}</small>}
            </div>
          )}
        </Sec>
      )}

      {hasSea && (
        <Sec id="bk-sea" code={code} icon="transit" title={ITALIARAIL_COUNTRIES.has(code) ? l(`${getCountryName(code, language)}: tren ve feribot biletleri`, `${getCountryName(code, 'en')}: train & ferry tickets`, `${getCountryName(code, language)}: Zug- und Fährtickets`, `${getCountryName(code, language)}: billetes de tren y ferry`, `${getCountryName(code, language)}: билеты на поезд и паром`, `${getCountryName(code, language)}: passagens de trem e balsa`) : l(`${getCountryName(code, language)}: feribot biletleri`, `${getCountryName(code, 'en')}: ferry tickets`, `${getCountryName(code, language)}: Fährtickets`, `${getCountryName(code, language)}: billetes de ferry`, `${getCountryName(code, language)}: билеты на паром`, `${getCountryName(code, language)}: passagens de balsa`)}>
          <div className="vz-hq vz-pc">
            {ITALIARAIL_COUNTRIES.has(code) && <PCard id="italiarail" name="Italiarail" sub={l('Frecciarossa, Italo ve bölgesel trenler; şehirler arası tren bileti', 'Frecciarossa, Italo and regional trains; intercity tickets', 'Frecciarossa, Italo und Regionalzüge', 'Frecciarossa, Italo y trenes regionales', 'Frecciarossa, Italo и региональные поезда', 'Frecciarossa, Italo e trens regionais')} href={tpLinks.italiarail()} cta={l('Tren bileti ara', 'Find trains', 'Züge suchen', 'Buscar trenes', 'Найти поезд', 'Buscar trens')} />}
            {FERRY_COUNTRIES.has(code) && <PCard id="ferryhopper" name="Ferryhopper" sub={l('Adalara ve komşu ülkelere feribot; tüm firmalar tek yerde', 'Ferries to islands and nearby countries; all operators in one place', 'Fähren zu Inseln und Nachbarländern; alle Reedereien', 'Ferris a islas y países vecinos; todas las navieras', 'Паромы на острова и в соседние страны; все перевозчики', 'Balsas para ilhas e países vizinhos; todas as companhias')} href={ferryhopperLink(language)} cta={l('Seferleri gör', 'See sailings', 'Fahrten ansehen', 'Ver salidas', 'Рейсы', 'Ver partidas')} />}
          </div>
        </Sec>
      )}

      <Sec id="bk-esim" icon="phone" title={l('İnternet (eSIM)', 'Mobile data (eSIM)', 'Mobile Daten (eSIM)', 'Datos móviles (eSIM)', 'Мобильный интернет (eSIM)', 'Dados móveis (eSIM)')} note={esim.length || flexi.length ? l('Yukarıdaki fiyatlar Airalo, FlexiRoam ve Yesim paketleri, düzenli güncellenir. Nomad ve GigSky paketleri kendi sitelerinde açılır.', 'Prices above are Airalo, FlexiRoam and Yesim plans, updated regularly. Other providers show their plans on their own sites.', 'Preise oben: Airalo-Tarife, täglich aktualisiert. Andere Anbieter zeigen ihre Tarife auf ihrer Seite.', 'Precios de planes Airalo, actualizados a diario. Otros proveedores muestran sus planes en su web.', 'Цены выше — тарифы Airalo, обновляются ежедневно. Тарифы других — на их сайтах.', 'Preços dos planos da Airalo, atualizados diariamente. Outros fornecedores mostram seus planos no próprio site.') : undefined}>
        {!inTR && esim.length > 0 && <b className="vz-bk-op">Airalo</b>}
        {!inTR && esim.length > 0 && (
          <div className="vz-bk-fares">
            {esim.map((p) =>
              React.createElement(
                inTR ? 'div' : 'a',
                { key: p[3], className: `vz-qd-fare${!inTR && p[2] === esimMin ? ' best' : ''}`, ...(inTR ? {} : { href: `https://www.airalo.com/${p[3]}`, target: '_blank', rel: 'noopener noreferrer sponsored' }) },
                <b>{usdTo(p[2])}</b>,
                <span>{p[0] ? `${p[0]} GB` : l('Sınırsız', 'Unlimited', 'Unbegrenzt', 'Ilimitado', 'Безлимит', 'Ilimitado')} · {p[1]} {l('gün', 'days', 'Tage', 'días', 'дн.', 'dias')}</span>,
                <small>{inTR ? l('Airalo · yurt dışında açılır', 'Airalo', 'Airalo', 'Airalo', 'Airalo', 'Airalo') : 'Airalo ›'}</small>
              )
            )}
          </div>
        )}
        {flexi.length > 0 && <b className="vz-bk-op">FlexiRoam</b>}
        {flexi.length > 0 && (
          <div className="vz-bk-fares">
            {flexi.map((p) => (
              <a key={p[3]} className={`vz-qd-fare${p[2] === esimMin ? ' best' : ''}`} href={p[3]} target="_blank" rel="noopener noreferrer sponsored">
                {p[2] === esimMin && <em>{l('En ucuz', 'Cheapest', 'Am günstigsten', 'Más barato', 'Дешевле всего', 'Mais barato')}</em>}
                <b>{usdTo(p[2])}</b>
                <span>{p[0]} GB · {p[1]} {l('gün', 'days', 'Tage', 'días', 'дн.', 'dias')}</span>
                <small>FlexiRoam ›</small>
              </a>
            ))}
          </div>
        )}
        {yesim && yesim.p.length > 0 && <b className="vz-bk-op">Yesim</b>}
        {yesim && yesim.p.length > 0 && (
          <div className="vz-bk-fares">
            {yesim.p.map((p) => (
              <a key={`y${p[0]}-${p[1]}`} className={`vz-qd-fare${p[2] === esimMin ? ' best' : ''}`} href={`https://yesim.app/country/${yesim.slug}/`} target="_blank" rel="noopener noreferrer sponsored">
                {p[2] === esimMin && <em>{l('En ucuz', 'Cheapest', 'Am günstigsten', 'Más barato', 'Дешевле всего', 'Mais barato')}</em>}
                <b>{usdTo(p[2])}</b>
                <span>{p[0]} GB · {p[1]} {l('gün', 'days', 'Tage', 'días', 'дн.', 'dias')}</span>
                <small>Yesim ›</small>
              </a>
            ))}
          </div>
        )}
        <Picks label={l('eSIM firmasını seç:', 'Choose your eSIM:', 'eSIM wählen:', 'Elige tu eSIM:', 'Выберите eSIM:', 'Escolha sua eSIM:')} items={esimPicks} k={`e${code}`} />
      </Sec>

      <div className="vz-bk-two">
        <Sec id="bk-car" icon="car" title={l('Araç ve scooter kiralama', 'Car & scooter rental', 'Auto & Roller mieten', 'Coches y motos', 'Аренда авто и скутеров', 'Carros e motos')}>
          {hasTwo && (
            <div className="vz-bk-chips" role="tablist" aria-label={l('Kiralık araç türü', 'Rental type', 'Mietart', 'Tipo de alquiler', 'Тип аренды', 'Tipo de aluguel')}>
              <button type="button" role="tab" aria-selected={rentTab === 'car'} className={rentTab === 'car' ? 'on' : ''} onClick={() => setRentTab('car')}><ModeBadge k="car" /> {l('Araba', 'Car', 'Auto', 'Coche', 'Авто', 'Carro')}</button>
              <button type="button" role="tab" aria-selected={rentTab === 'moto'} className={rentTab === 'moto' ? 'on' : ''} onClick={() => setRentTab('moto')}><ModeBadge k="scooter" /> {hasBicycle ? l('Motor · scooter · bisiklet', 'Motorbike · scooter · bicycle', 'Motorrad · Roller · Fahrrad', 'Moto · scooter · bici', 'Мото · скутер · велосипед', 'Moto · scooter · bicicleta') : l('Motor / scooter', 'Motorbike / scooter', 'Motorrad / Roller', 'Moto / scooter', 'Мото / скутер', 'Moto / scooter')}</button>
            </div>
          )}
          {rentTab === 'car' || !hasTwo ? (
            <>
            <div className="vz-hq vz-pc">
              <PCard id="discovercars" name="DiscoverCars" sub={l(`${getCountryName(code, language)} · ${dates} · tüm büyük firmalar, ücretsiz iptal`, `${getCountryName(code, 'en')} · ${dates} · all major companies, free cancellation`, `${getCountryName(code, language)} · ${dates} · alle großen Anbieter, kostenlose Stornierung`, `${getCountryName(code, language)} · ${dates} · todas las grandes empresas, cancelación gratuita`, `${getCountryName(code, language)} · ${dates} · все крупные компании, бесплатная отмена`, `${getCountryName(code, language)} · ${dates} · todas as grandes locadoras, cancelamento grátis`)} href={discovercarsLink()} cta={l('Araçları karşılaştır', 'Compare cars', 'Autos vergleichen', 'Comparar coches', 'Сравнить авто', 'Comparar carros')} />
            </div>
            {city?.car?.usd && (
              <>
                <b className="vz-bk-op">{city.en} · EconomyBookings · {l('günlük, yaklaşık', 'per day, approx.', 'pro Tag, ca.', 'por día, aprox.', 'в день, ок.', 'por dia, aprox.')}</b>
                <div className="vz-bk-fares">
                  {(Object.entries(city.car.usd) as [CarClass, number][]).sort((a, b) => a[1] - b[1]).slice(0, 4).map(([k, v], i) => (
                    <a key={k} className={`vz-qd-fare${i === 0 ? ' best' : ''}`} href={carCityUrl(city.car!.path)} target="_blank" rel="noopener noreferrer sponsored">
                      <b>~{usdTo(v)}</b>
                      <span>{carLabel[k]}</span>
                      <small>{l('Araçları gör', 'See cars', 'Autos ansehen', 'Ver coches', 'Смотреть', 'Ver carros')} ›</small>
                    </a>
                  ))}
                </div>
              </>
            )}
            {cities.some((c) => c.lr) && (
              <>
                <b className="vz-bk-op">Localrent · {l('günlük, başlayan fiyat', 'per day, from', 'pro Tag, ab', 'por día, desde', 'в день, от', 'por dia, a partir de')}</b>
                <div className="vz-bk-fares">
                  {[...cities.filter((c) => c.lr && c.id === city?.id), ...cities.filter((c) => c.lr && c.id !== city?.id)].map((c) => (
                    <a key={c.id} className={`vz-qd-fare${c.id === city?.id ? ' best' : ''}`} href={`https://localrent.com/en/${c.lr!.path}/`} target="_blank" rel="noopener noreferrer sponsored">
                      <b>{c.lr!.eur ? `~${eurTo(c.lr!.eur)}` : `🚗 ${(language === 'tr' && c.tr) || c.en}`}</b>
                      <span>{c.lr!.eur ? (language === 'tr' && c.tr) || c.en : l('Yerel kiralama firmaları', 'Local rental companies', 'Lokale Vermieter', 'Empresas locales', 'Местные прокаты', 'Locadoras locais')}</span>
                      <small>{c.lr!.eur ? l('Yerel kiralama firmaları', 'Local rental companies', 'Lokale Vermieter', 'Empresas locales', 'Местные прокаты', 'Locadoras locais') : l('Günlük fiyatları gör', 'See daily prices', 'Tagespreise ansehen', 'Ver precios por día', 'Цены за день', 'Ver preços por dia')} ›</small>
                    </a>
                  ))}
                </div>
              </>
            )}
            {!city?.car && !cities.some((c) => c.lr) && (
              <p className="vz-bk-note">{l(`${city?.en || cityEn} için kayıtlı araç fiyatımız yok; aşağıdaki sitelerde seçtiğin tarihlerle bak.`, `No saved car prices for ${city?.en || cityEn}; check the sites below with your dates.`, `Keine gespeicherten Preise für ${city?.en || cityEn}.`, `Sin precios guardados para ${city?.en || cityEn}.`, `Нет сохранённых цен для ${city?.en || cityEn}.`, `Sem preços salvos para ${city?.en || cityEn}.`)}</p>
            )}
            {city?.car && !city.car.usd && (
              <a className="vz-bk-cta" href={carCityUrl(city.car.path)} target="_blank" rel="noopener noreferrer sponsored">{l(`${city.en} araç kiralama fiyatlarını gör`, `See car rental prices in ${city.en}`, `Mietwagenpreise in ${city.en}`, `Precios de alquiler en ${city.en}`, `Цены аренды авто: ${city.en}`, `Preços de aluguel em ${city.en}`)} <AdTag /></a>
            )}
            </>
          ) : (
            <>
              {cities.some((c) => c.moto) && (<>
              <b className="vz-bk-op">Rentalmotorbike · {l('günlük kiralama, başlayan fiyat', 'daily rental, from', 'pro Tag, ab', 'por día, desde', 'в день, от', 'por dia, a partir de')}</b>
              <div className="vz-bk-fares">
                {[...cities.filter((c) => c.moto && c.id === city?.id), ...cities.filter((c) => c.moto && c.id !== city?.id)].map((c) => (
                  <a key={c.id} className={`vz-qd-fare${c.id === city?.id ? ' best' : ''}`} href={scooterUrl(c.moto!.slug)} target="_blank" rel="noopener noreferrer sponsored">
                    <b>{c.moto!.eur ? `~${eurTo(c.moto!.eur)}` : `🏍️ ${(language === 'tr' && c.tr) || c.en}`}</b>
                    <span>{c.moto!.eur ? (language === 'tr' && c.tr) || c.en : l('Günlük fiyatları gör', 'See daily prices', 'Tagespreise ansehen', 'Ver precios por día', 'Цены за день', 'Ver preços por dia')}</span>
                    <small>{l('Motor ve scooter', 'Bikes & scooters', 'Motorräder & Roller', 'Motos y scooters', 'Мото и скутеры', 'Motos e scooters')} ›</small>
                  </a>
                ))}
              </div>
              </>)}
              {bbCities.length > 0 && (
                <>
                  <b className="vz-bk-op">BikesBooking · {l('scooter ve bisiklet, yerel kiralama firmaları', 'scooters & bicycles from local rental shops', 'Roller & Fahrräder von lokalen Verleihern', 'scooters y bicis de alquileres locales', 'скутеры и велосипеды от местных прокатов', 'scooters e bicicletas de locadoras locais')}</b>
                  <div className="vz-bk-fares">
                    {[...bbCities.filter((c) => c.id === city?.id), ...bbCities.filter((c) => c.id !== city?.id)].flatMap((c) => {
                      const b = BIKESBOOKING[c.id];
                      const name = (language === 'tr' && c.tr) || c.en;
                      return [
                        ...(b.s ? [<a key={`${c.id}s`} className={`vz-qd-fare${c.id === city?.id ? ' best' : ''}`} href={bikesBookingUrl(b.en, 'scooter')} target="_blank" rel="noopener noreferrer sponsored"><b>🛵 {name}</b><span>{l('Scooter / motor', 'Scooter / moped', 'Roller', 'Scooter', 'Скутер', 'Scooter')}</span><small>{l('Fiyatları gör', 'See prices', 'Preise', 'Ver precios', 'Цены', 'Ver preços')} ›</small></a>] : []),
                        ...(b.b ? [<a key={`${c.id}b`} className={`vz-qd-fare${c.id === city?.id ? ' best' : ''}`} href={bikesBookingUrl(b.en, 'bicycle')} target="_blank" rel="noopener noreferrer sponsored"><b>🚲 {name}</b><span>{l('Bisiklet', 'Bicycle', 'Fahrrad', 'Bicicleta', 'Велосипед', 'Bicicleta')}</span><small>{l('Fiyatları gör', 'See prices', 'Preise', 'Ver precios', 'Цены', 'Ver preços')} ›</small></a>] : [])
                      ];
                    })}
                  </div>
                </>
              )}
            </>
          )}
          <small className="vz-bk-checked">{l(`Fiyatlar ${checked} tarihinde ortak sitelerden alındı; kesin fiyat tarihe göre ortak sitede.`, `Prices checked on ${checked}; final price on the partner site.`, `Preise geprüft am ${checked}; Endpreis beim Partner.`, `Precios revisados el ${checked}; precio final en el sitio del socio.`, `Цены проверены ${checked}; итог — на сайте партнёра.`, `Preços conferidos em ${checked}; preço final no site do parceiro.`)}</small>
          <Picks label={l(`${dates}:`, `${dates}:`, `${dates}:`, `${dates}:`, `${dates}:`, `${dates}:`)} items={carPicks} k={`c${code}${trip.d1}`} />
        </Sec>
        <Sec id="bk-ins" icon="shield" title={l('Seyahat sigortası', 'Travel insurance', 'Reiseversicherung', 'Seguro de viaje', 'Страховка', 'Seguro viagem')}>
          <a className="vz-qd-fare best vz-ins-card" href={tpLinks.safetywing()} target="_blank" rel="noopener noreferrer sponsored">
            <em>SafetyWing Nomad Insurance</em>
            <b>~{usdTo(insUsd)}</b>
            <span>{l(`${insDays} gün · ${people(trip)} kişi · 10–39 yaş`, `${insDays} days · ${people(trip)} people · age 10–39`, `${insDays} Tage · ${trip.n} Pers. · 10–39 J.`, `${insDays} días · ${trip.n} pers. · 10–39 años`, `${insDays} дн. · ${trip.n} чел. · 10–39 лет`, `${insDays} dias · ${trip.n} pess. · 10–39 anos`)}</span>
            <small>{l('Toplam, ABD hariç dünya geneli. Yaş artınca fiyat artar.', 'Total, worldwide excl. US. Price rises with age.', 'Gesamt, weltweit ohne USA. Preis steigt mit dem Alter.', 'Total, mundial sin EE. UU. Sube con la edad.', 'Итого, весь мир кроме США. Дороже с возрастом.', 'Total, mundial sem EUA. Aumenta com a idade.')} ›</small>
          </a>
          <Picks label={l(`${nights + 1} gün · ${trip.n} kişi:`, `${nights + 1} days · ${trip.n} people:`, `${nights + 1} Tage · ${trip.n} Personen:`, `${nights + 1} días · ${trip.n} personas:`, `${nights + 1} дн. · ${trip.n} чел.:`, `${nights + 1} dias · ${trip.n} pessoas:`)} items={insPicks} k={`i${code}`} />
        </Sec>
      </div>

      <p className="vz-bk-disc">{l('Bu bağlantılar iş ortağı bağlantısıdır; senin için fiyat değişmez, Vizamigo’nun ücretsiz kalmasına yardım eder. Ödeme her zaman ortak sitede yapılır.', 'These are partner links; your price stays the same and it keeps Vizamigo free. Payment always happens on the partner site.', 'Partnerlinks; dein Preis bleibt gleich. Bezahlt wird immer beim Partner.', 'Enlaces de socios; tu precio no cambia. El pago siempre se hace en el sitio del socio.', 'Партнёрские ссылки; цена для вас та же. Оплата всегда на сайте партнёра.', 'Links de parceiros; o seu preço não muda. O pagamento é sempre feito no site do parceiro.')}</p>

    </div>
  );
};

/** Stay22 harita vitrini: fotoğraflı, tarihli canlı fiyatlar. Bölüme yaklaşınca yüklenir. */
const S22_LANG = new Set(['tr', 'en', 'de', 'es']);
export const Stay22Frame: React.FC<{ mode: 'accommodation' | 'experience'; address: string; trip: Trip; campaign: string; title: string; view?: 'listview' | 'map'; extra?: Record<string, string> }> = ({ mode, address, trip, campaign, title, view = 'listview', extra }) => {
  const { language } = useI18n();
  const ref = React.useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(thirdPartyAllowed);
  useEffect(() => {
    const f = () => setAllowed(thirdPartyAllowed());
    window.addEventListener('vz:consent', f);
    return () => window.removeEventListener('vz:consent', f);
  }, []);
  useEffect(() => {
    // sayfa açıldıktan kısa süre sonra arka planda yüklemeye başla, kişi aşağı inince hazır olsun
    const t = setTimeout(() => setOn(true), 700);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el || on) return;
    if (typeof IntersectionObserver === 'undefined') {
      setOn(true);
      return;
    }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        setOn(true);
        io.disconnect();
      }
    }, { rootMargin: '1500px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [on]);
  const q = new URLSearchParams({
    aid: STAY22_AID,
    address,
    checkin: trip.d1,
    checkout: trip.d2,
    adults: String(trip.n),
    campaign,
    invmode: mode,
    maincolor: '0b7287',
    ljs: S22_LANG.has(language) ? language : 'en',
    currency: language === 'tr' ? 'TRY' : language === 'ru' ? 'USD' : 'EUR',
    ...(extra || {}),
    viewmode: view,
    ...(view === 'listview' ? { listviewexpand: 'true' } : {}),
    zoom: '12',
    hidemodeswitcher: 'true',
    hidesearchbar: 'true',
    hideallezbutton: 'true',
    hidebrandlogo: 'true'
  });
  return (
    <div ref={ref} className={`vz-s22${ready ? ' ready' : ''}`}>
      {!allowed && (
        <div className="vz-s22-ask">
          <p>{language === 'de' ? 'Live-Preise werden vom Partner Stay22 geladen (setzt Cookies).' : language === 'es' ? 'Los precios en vivo los carga el socio Stay22 (usa cookies).' : language === 'pt' ? 'Os preços ao vivo são carregados pelo parceiro Stay22 (usa cookies).' : language === 'ru' ? 'Живые цены загружает партнёр Stay22 (использует cookies).' : language === 'tr' ? 'Canlı fiyatlar iş ortağımız Stay22’den yüklenir (çerez kullanır).' : 'Live prices are loaded from our partner Stay22 (uses cookies).'}</p>
          <button type="button" className="vz-btn vz-btn-primary sm" onClick={() => setAllowed(true)}>{language === 'de' ? 'Preise laden' : language === 'es' ? 'Cargar precios' : language === 'pt' ? 'Carregar preços' : language === 'ru' ? 'Загрузить цены' : language === 'tr' ? 'Fiyatları yükle' : 'Load prices'}</button>
        </div>
      )}
      {allowed && on && <iframe key={q.toString()} title={title} src={`https://www.stay22.com/embed/gm?${q.toString()}`} referrerPolicy="strict-origin-when-cross-origin" onLoad={() => setTimeout(() => setReady(true), 900)} />}
      {allowed && !ready && (
        <div className="vz-s22-skel" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => <div key={i}><i /><b /><s /></div>)}
        </div>
      )}
    </div>
  );
};

/** Kendi tur vitrinimiz: fotoğraf, puan, süre, fiyat bizim kartlarımızda; yalnızca "Rezervasyon" ile ortak siteye gidilir. */
type VItem = { id: string; title: string; img: string; rating: number | null; reviews: number; mins: number; price: number | null; cur: string; free: boolean; url: string };
const vCache = new Map<string, { ok: boolean; items: VItem[] }>();
/** Tur türü süzgeçleri: Viator aramasına kelime eklemek alakasız (transfer vb.) sonuç getiriyordu; bunun yerine başlıktan süzülür */
export type TourKind = '' | 'cruise' | 'bike' | 'tickets';
/** Transfer/taksi ürünleri tur vitrininde gösterilmez (kendi bölümleri var); tür süzgeci sunucuda (api/viator?kind=) */
const NOT_TOUR = /\btransfers?\b|airport|shuttle|private car|\btaxi\b|chauffeur|pick-?up service/i;
export const TourShowcase: React.FC<{ q: string; country: string; money: (v: number, c: string) => string; fallback: React.ReactNode; n?: number; kind?: TourKind; place?: string }> = ({ q, country, money, fallback, n, kind = '' }) => {
  const { l, language } = useI18n();
  const k = `${q}|${country}|${language}|${kind}`;
  const [data, setData] = useState<{ ok: boolean; items: VItem[] } | null>(() => vCache.get(k) || null);
  useEffect(() => {
    const hit = vCache.get(k);
    if (hit) {
      setData(hit);
      return;
    }
    setData(null);
    let alive = true;
    fetch(`/api/viator?q=${encodeURIComponent(q)}&country=${encodeURIComponent(country)}&lang=${language}&n=16${kind ? `&kind=${kind}` : ''}`)
      .then((r) => (r.ok ? r.json() : { ok: false }))
      .then((j) => {
        const items = ((j && j.ok && Array.isArray(j.items) ? j.items : []) as VItem[]).filter((t) => !NOT_TOUR.test(t.title));
        const v = { ok: items.length > 0, items };
        vCache.set(k, v);
        if (alive) setData(v);
      })
      .catch(() => alive && setData({ ok: false, items: [] }));
    return () => {
      alive = false;
    };
  }, [k, q, country, language, kind]);
  if (data && !data.ok) return <>{fallback}</>;
  if (!data)
    return (
      <div className="vz-tc-grid" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="vz-tc-card sk"><i /><b /><s /></div>)}
      </div>
    );
  const dur = (m: number) => (!m ? '' : m >= 1440 ? l(`${Math.round(m / 1440)} gün`, `${Math.round(m / 1440)} days`, `${Math.round(m / 1440)} Tage`, `${Math.round(m / 1440)} días`, `${Math.round(m / 1440)} дн.`, `${Math.round(m / 1440)} dias`) : m >= 60 ? l(`${Math.round(m / 60)} saat`, `${Math.round(m / 60)} h`, `${Math.round(m / 60)} Std.`, `${Math.round(m / 60)} h`, `${Math.round(m / 60)} ч`, `${Math.round(m / 60)} h`) : `${m} ${l('dk', 'min', 'Min.', 'min', 'мин', 'min')}`);
  return (
    <div className="vz-tc-grid">
      {(n ? data.items.slice(0, n) : data.items).map((t, i) => (
        <a key={t.id || i} className="vz-tc-card" href={t.url} target="_blank" rel="noopener noreferrer sponsored">
          <span className="vz-tc-img">{t.img && <img src={t.img} alt="" loading={i < 4 ? 'eager' : 'lazy'} decoding="async" />}{t.free && <em>{l('Ücretsiz iptal', 'Free cancellation', 'Kostenlos stornierbar', 'Cancelación gratuita', 'Бесплатная отмена', 'Cancelamento grátis')}</em>}</span>
          <span className="vz-tc-body">
            <b>{t.title}</b>
            <small>{t.rating ? `★ ${t.rating.toFixed(1)} (${t.reviews.toLocaleString()})` : ''}{t.rating && t.mins ? ' · ' : ''}{dur(t.mins)}</small>
            <span className="vz-tc-foot">
              {t.price != null && <span className="vz-tc-price"><small>{l('kişi başı', 'from', 'ab', 'desde', 'от', 'a partir de')}</small> {money(t.price, t.cur)}</span>}
              <span className="vz-tc-go">{l('Rezervasyon', 'Book', 'Buchen', 'Reservar', 'Бронь', 'Reservar')} ›</span>
            </span>
          </span>
        </a>
      ))}
      <p className="vz-bk-note" style={{ gridColumn: '1 / -1' }}>{l('Fiyatlar Viator’dan, 12 saatte bir yenilenir. Rezervasyon ve ödeme Viator’da yapılır.', 'Prices from Viator, refreshed every 12 hours. Booking and payment on Viator.', 'Preise von Viator, alle 12 Std. aktualisiert. Buchung bei Viator.', 'Precios de Viator, cada 12 horas. Reserva en Viator.', 'Цены Viator, обновляются каждые 12 часов. Бронь на Viator.', 'Preços da Viator, a cada 12 horas. Reserve na Viator.')}</p>
    </div>
  );
};
