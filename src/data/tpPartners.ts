/**
 * Travelpayouts iş ortakları (Vizamigo projesi, Drive ile otomatik ortaklık bağlantısı).
 *
 * Kural: sitede yalnızca Travelpayouts kataloğunda bulunan markalara yönlendirme yapılır.
 * Bağlantılar markanın kendi adresine düz bağlantıdır; sayfaya eklenen Travelpayouts Drive
 * betiği (index.html) tıklamada bunları otomatik olarak ortaklık bağlantısına çevirir.
 * Böylece ek kod yükü olmadan her tıklama gelir sağlar.
 *
 * Logolar: markanın kendi sitesindeki simge (favicon), Google'ın simge servisinden,
 * küçük boyutta ve "lazy" yüklenir.
 */

export type TpId =
  | 'safetywing'
  | 'hellosafe'
  | 'tourradar'
  | 'aviasales'
  | 'tripcom'
  | 'kiwi'
  | 'omio'
  | 'twelvego'
  | 'booking'
  | 'agoda'
  | 'expedia'
  | 'hostelworld'
  | 'kiwitaxi'
  | 'welcomepickups'
  | 'gettransfer'
  | 'daytrip'
  | 'intui'
  | 'discovercars'
  | 'localrent'
  | 'getyourguide'
  | 'viator'
  | 'klook'
  | 'tiqets'
  | 'airalo'
  | 'nomad'
  | 'flexiroam'
  | 'zetsim'
  | 'unlimit'
  | 'simvito'
  | 'simbye'
  | 'usims'
  | 'carla'
  | 'yesim'
  | 'saily'
  | 'airhelp'
  | 'radicalstorage'
  | 'economybookings'
  | 'getrentacar'
  | 'qeeq'
  | 'autoeurope'
  | 'bikesbooking'
  | 'gocity'
  | 'wegotrip'
  | 'kkday'
  | 'gigsky'
  | 'drimsim'
  | 'compensair'
  | 'lennuabi'
  | 'avitovip'
  | 'woopdrive'
  | 'raynatours'
  | 'sanatoriums'
  | 'italiarail'
  | 'feverup'
  | 'ferryhopper'
  | 'hotelscom'
  | 'kayak'
  | 'bookingcars'
  | 'expediacars';

export interface TpBrand {
  name: string;
  domain: string;
  /** Travelpayouts katalogundaki komisyon (bilgi amaçlı) */
  rate: string;
}

export const TP: Record<TpId, TpBrand> = {
  aviasales: { name: 'Aviasales', domain: 'aviasales.com', rate: '1.1–1.3%' },
  tripcom: { name: 'Trip.com', domain: 'trip.com', rate: '1–5.5%' },
  kiwi: { name: 'Kiwi.com', domain: 'kiwi.com', rate: '3%' },
  omio: { name: 'Omio', domain: 'omio.com', rate: '6%' },
  twelvego: { name: '12Go', domain: '12go.asia', rate: '4–5.5%' },
  booking: { name: 'Booking.com', domain: 'booking.com', rate: '3–5%' },
  agoda: { name: 'Agoda', domain: 'agoda.com', rate: '4–5% (CJ)' },
  expedia: { name: 'Expedia', domain: 'expedia.com', rate: '1.35–3.6%' },
  hostelworld: { name: 'Hostelworld', domain: 'hostelworld.com', rate: '40% rev share' },
  kiwitaxi: { name: 'Kiwitaxi', domain: 'kiwitaxi.com', rate: '9–11%' },
  welcomepickups: { name: 'Welcome Pickups', domain: 'welcomepickups.com', rate: '8–9%' },
  gettransfer: { name: 'GetTransfer', domain: 'gettransfer.com', rate: '4–25%' },
  // CJ (yayıncı 7817772, site 101926414): Daytrip 20 Kas 2026 onaylandı, satış başı %13
  daytrip: { name: 'Daytrip', domain: 'daytrip.com', rate: '13% (CJ)' },
  intui: { name: 'intui.travel', domain: 'intui.travel', rate: '10%' },
  discovercars: { name: 'DiscoverCars', domain: 'discovercars.com', rate: '23–54%' },
  localrent: { name: 'Localrent', domain: 'localrent.com', rate: '7.5–10%' },
  getyourguide: { name: 'GetYourGuide', domain: 'getyourguide.com', rate: '8%' },
  viator: { name: 'Viator', domain: 'viator.com', rate: '8%' },
  klook: { name: 'Klook', domain: 'klook.com', rate: '2–5%' },
  tiqets: { name: 'Tiqets', domain: 'tiqets.com', rate: '3.5–8%' },
  airalo: { name: 'Airalo', domain: 'airalo.com', rate: '12%' },
  // Daisycon (yayıncı 442794): bağlantılar glp8.net üzerinden
  nomad: { name: 'Nomad eSIM', domain: 'nomadesim.com', rate: 'Daisycon' },
  flexiroam: { name: 'FlexiRoam', domain: 'flexiroam.com', rate: 'Daisycon' },
  zetsim: { name: 'ZetSIM', domain: 'zetsim.com', rate: 'Daisycon' },
  unlimit: { name: 'Unlimit Mobile', domain: 'unlimitmobile.com', rate: 'Daisycon' },
  simvito: { name: 'Simvito eSIM', domain: 'simvito.app', rate: 'Awin' },
  simbye: { name: 'Simbye', domain: 'simbye.com', rate: 'Awin' },
  usims: { name: 'USIMS', domain: 'usims.com', rate: 'Awin' },
  carla: { name: 'Carla', domain: 'rentcarla.com', rate: '5% (CJ)' },
  yesim: { name: 'Yesim', domain: 'yesim.app', rate: '18%' },
  saily: { name: 'Saily', domain: 'saily.com', rate: '15%' },
  airhelp: { name: 'AirHelp', domain: 'airhelp.com', rate: '15–16.6%' },
  radicalstorage: { name: 'Radical Storage', domain: 'radicalstorage.com', rate: '8%' },
  economybookings: { name: 'Economybookings', domain: 'economybookings.com', rate: '3–8%' },
  getrentacar: { name: 'GetRentacar', domain: 'getrentacar.com', rate: '10%' },
  qeeq: { name: 'QEEQ', domain: 'qeeq.com', rate: '5–10%' },
  autoeurope: { name: 'AutoEurope', domain: 'autoeurope.eu', rate: '4.4–8%' },
  bikesbooking: { name: 'BikesBooking', domain: 'bikesbooking.com', rate: '4%' },
  gocity: { name: 'Go City', domain: 'gocity.com', rate: '3.4–6%' },
  wegotrip: { name: 'WeGoTrip', domain: 'wegotrip.com', rate: '6.6–41.5%' },
  kkday: { name: 'KKday', domain: 'kkday.com', rate: '1–3%' },
  gigsky: { name: 'GigSky', domain: 'gigsky.com', rate: '20%' },
  drimsim: { name: 'Drimsim', domain: 'drimsim.com', rate: '€8' },
  // Admitad (reklam alanı 3019244): bağlantılar /g/<kod>/ biçiminde, ulp= ile derin bağlantı
  compensair: { name: 'Compensair', domain: 'compensair.com', rate: '€5–12' },
  lennuabi: { name: 'Lennuabi', domain: 'lennuabi.com', rate: '€20' },
  avitovip: { name: 'AvitoVIP', domain: 'avitovip.com', rate: '$3' },
  woopdrive: { name: 'WoopDrive', domain: 'woopdrive.com', rate: '4.2–6%' },
  raynatours: { name: 'Rayna Tours', domain: 'raynatours.com', rate: '4.8–8%' },
  sanatoriums: { name: 'Sanatoriums', domain: 'sanatoriums.com', rate: 'Admitad' },
  italiarail: { name: 'Italiarail', domain: 'italiarail.com', rate: 'Admitad' },
  feverup: { name: 'Fever', domain: 'feverup.com', rate: 'Admitad' },
  ferryhopper: { name: 'Ferryhopper', domain: 'ferryhopper.com', rate: 'Awin' },
  safetywing: { name: 'SafetyWing', domain: 'safetywing.com', rate: '10%' },
  hellosafe: { name: 'HelloSafe', domain: 'hellosafe.com', rate: '10–20%' },
  tourradar: { name: 'TourRadar', domain: 'tourradar.com', rate: 'TourRadar' },
  hotelscom: { name: 'Hotels.com', domain: 'hotels.com', rate: '1.35–3.6%' },
  kayak: { name: 'Kayak', domain: 'kayak.com', rate: 'Stay22' },
  bookingcars: { name: 'Booking.com Cars', domain: 'booking.com', rate: 'Stay22' },
  expediacars: { name: 'Expedia', domain: 'expedia.com', rate: 'Stay22' }
};

/**
 * Vizamigo projesinde bağlı olmayan (trafik şartı yüzünden kilitli) markalar.
 * Travelpayouts: "en az 3 ay üst üste düzenli trafik" sonrası "Submit for review".
 * Kilit açılınca buradan çıkar; bağlantılar otomatik olarak markanın kendisine döner.
 * Kontrol: 4 Kasım 2026 (25 bağlı program, 20 kilitli).
 */
export const LOCKED = new Set<TpId>(['tripcom', 'omio', 'hostelworld', 'getyourguide', 'viator']);
/** 12Go doğrudan ortaklık programındaki ajans numaramız */
export const TWELVEGO_AGENT = '17478120';

const LOCKED_HOSTS = ['trip.com', 'omio.com', '12go.asia', '12go.co', 'agoda.com', 'expedia.com', 'hostelworld.com', 'discovercars.com', 'getyourguide.com', 'viator.com', 'tripadvisor.com', 'hotels.com', 'vrbo.com', 'rentalcars.com', 'skyscanner.com', 'skyscanner.net'];

/**
 * Stay22 (aid: vizamigo): Booking, Agoda, Expedia, Hotels.com, Vrbo rezervasyonlarından komisyon.
 * Biçim: https://www.stay22.com/allez/{provider}?aid=…&address=…&checkin=…&checkout=…&adults=…
 * Belgeler: https://dev.stay22.com/docs/allez/parameters
 */
export const STAY22_AID = 'vizamigo';
export type Stay22Provider = 'booking' | 'agoda' | 'expedia' | 'hotelscom' | 'vrbo' | 'roam' | 'getyourguide' | 'kayak';
export function stay22(provider: Stay22Provider, o: { address?: string; checkin?: string; checkout?: string; adults?: number; link?: string; campaign?: string } = {}): string {
  // Agoda 26 Kas 2026'dan beri doğrudan CJ (Agoda Global) üzerinden: tüm Agoda düğmeleri buraya düşer
  if (provider === 'agoda') return agodaLink(o.link);
  const q = new URLSearchParams({ aid: STAY22_AID });
  if (o.link) q.set('link', o.link);
  if (o.address) q.set('address', o.address);
  if (o.checkin) q.set('checkin', o.checkin);
  if (o.checkout) q.set('checkout', o.checkout);
  if (o.adults) q.set('adults', String(o.adults));
  q.set('campaign', o.campaign || 'vizamigo_site');
  return `https://www.stay22.com/allez/${provider}?${q}`;
}
/**
 * GetYourGuide (Stay22): Türkiye'deki ziyaretçide Stay22 getyourguide.com.tr'ye yönlendiriyor ve o alan adı
 * her sayfayı ana sayfaya atıyor (4 Kasım 2026 testi). Türkiye'de aynı Stay22 ortaklık parametreleriyle
 * doğrudan getyourguide.com/tr-tr/… sayfasına gidilir; diğer ülkelerde normal Stay22 bağlantısı.
 */
const GYG_STAY22_PARTNER = 'ZM6TN20';
const inTurkey = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Istanbul';
  } catch {
    return false;
  }
};
/** GetYourGuide araması (sayfa yoksa): Türkiye'de doğrudan /tr-tr/s/?q=, başka yerde Stay22 address. */
export function gygSearch(q: string, campaign: string): string {
  if (!inTurkey()) return stay22('getyourguide', { address: q, campaign });
  const p = new URLSearchParams({ q, partner_id: GYG_STAY22_PARTNER, cmp: `${STAY22_AID}-${campaign}_${STAY22_AID}`, partner_visitor_id: STAY22_AID, psrc: 'partner_api' });
  return `https://www.getyourguide.com/tr-tr/s/?${p}`;
}
export function gygLink(pageUrl: string, campaign: string): string {
  if (!inTurkey()) return stay22('getyourguide', { link: pageUrl, campaign });
  const u = new URL(pageUrl);
  const q = new URLSearchParams({ partner_id: GYG_STAY22_PARTNER, cmp: `${STAY22_AID}-${campaign}_${STAY22_AID}`, partner_visitor_id: STAY22_AID, psrc: 'partner_api' });
  return `https://www.getyourguide.com/tr-tr${u.pathname}?${q}`;
}
const mdY = (d: string) => `${d.slice(5, 7)}/${d.slice(8, 10)}/${d.slice(0, 4)}`;
/** Uçuş: Kayak ve Expedia (Stay22 üzerinden, komisyonlu) */
export const s22Flights = (from: string, to: string, dep: string, ret?: string, n = 1, campaign = 'site') => ({
  kayak: stay22('kayak', { link: `https://www.kayak.com/flights/${from}-${to}/${dep}${ret ? `/${ret}` : ''}${n > 1 ? `/${n}adults` : ''}`, campaign }),
  expedia: stay22('expedia', {
    link: `https://www.expedia.com/Flights-Search?trip=${ret ? 'roundtrip' : 'oneway'}&leg1=from:${from},to:${to},departure:${mdY(dep)}TANYT${ret ? `&leg2=from:${to},to:${from},departure:${mdY(ret)}TANYT` : ''}&passengers=adults:${n}`,
    campaign
  })
});
/** Araç: Booking Cars ve Expedia (Stay22 üzerinden, komisyonlu) */
export const s22Cars = (city: string, dep?: string, ret?: string, campaign = 'site') => ({
  booking: stay22('booking', { link: `https://cars.booking.com/search-results?locationName=${encodeURIComponent(city)}`, campaign }),
  expedia: stay22('expedia', { link: `https://www.expedia.com/carsearch?locn=${encodeURIComponent(city)}${dep ? `&date1=${mdY(dep)}` : ''}${ret ? `&date2=${mdY(ret)}` : ''}`, campaign })
});
/** Seyahat ürünleri (Stay22 Retail): arama kelimesiyle en uygun mağaza */
export const s22Retail = (search: string, campaign = 'packing') =>
  `https://www.stay22.com/allez/retail?${new URLSearchParams({ aid: STAY22_AID, search, campaign })}`;
const STAY22_HOSTS: [string, Stay22Provider][] = [['booking.com', 'booking'], ['expedia.com', 'expedia'], ['hotels.com', 'hotelscom'], ['vrbo.com', 'vrbo']];

/** Komisyon getirmeyen (kilitli) bir marka bağlantısını, bağlı bir alternatife çevirir. Otel bağlantıları hizmet için olduğu gibi kalır. */
/** SafetyWing elçi bağlantısı (Nomad Insurance, %10). */
const SW_REF = '26626704';
export const SAFETYWING = `https://safetywing.com/nomad-insurance?referenceID=${SW_REF}&utm_source=${SW_REF}&utm_medium=Ambassador`;

export function routeLink(url: string): string {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return url;
  }
  const host = u.hostname.replace(/^www\./, '');
  const is = (d: string) => host === d || host.endsWith('.' + d);
  // Otel siteleri → Stay22 üzerinden (komisyonlu)
  // SafetyWing: her bağlantıya elçi kodu
  if (is('safetywing.com')) {
    if (!u.searchParams.get('referenceID')) {
      u.searchParams.set('referenceID', SW_REF);
      u.searchParams.set('utm_source', SW_REF);
      u.searchParams.set('utm_medium', 'Ambassador');
    }
    return u.toString();
  }
  if (is('agoda.com')) return agodaLink(url);
  const s22 = STAY22_HOSTS.find(([d]) => is(d));
  if (s22) return stay22(s22[1], { link: url });
  // Ferryhopper: Awin bağlantısına çevir
  if (is('ferryhopper.com')) return `https://www.awin1.com/cread.php?awinmid=129367&awinaffid=3138284&clickref=vizamigo&ued=${encodeURIComponent(url)}`;
  // Klook: Admitad bağlantısına çevir
  if (is('klook.com')) return klookLink(url);
  // Viator ortaklığı onaylandı: ortaklık kodu (pid) taşıyan tur bağlantıları olduğu gibi gider
  if (is('viator.com') && u.searchParams.get('pid')) return url;
  // 12Go doğrudan ortaklık (agent.12go.asia): z parametresi bizim ajans numaramız
  if ((is('12go.asia') || is('12go.co')) && u.searchParams.get('z') === TWELVEGO_AGENT) return url;
  if (!LOCKED_HOSTS.some(is)) return url;
  const q = u.searchParams.get('q') || u.searchParams.get('text') || u.searchParams.get('query') || u.searchParams.get('destination') || '';
  // Uçuş: Trip.com / Skyscanner → Aviasales
  if ((is('trip.com') && u.pathname.startsWith('/flights')) || is('skyscanner.com') || is('skyscanner.net')) return 'https://www.aviasales.com/';
  // Araç kiralama: DiscoverCars (Admitad, 16 Kas 2026 onaylandı) / Rentalcars → DiscoverCars
  if (is('discovercars.com')) return discovercarsLink(url);
  if (is('rentalcars.com')) return discovercarsLink();
  // Tur ve aktivite: GetYourGuide / Viator / Tripadvisor → Klook araması
  if (is('getyourguide.com') && q) return stay22('getyourguide', { address: q });
  if (is('getyourguide.com') || is('viator.com') || is('tripadvisor.com')) return klookLink(q ? `https://www.klook.com/search/result/?query=${encodeURIComponent(q)}` : 'https://www.klook.com/');
  // Tren ve otobüs: Omio / 12Go → Kiwi.com (tren + otobüs + uçak)
  if (is('omio.com') || is('12go.asia') || is('12go.co')) return 'https://www.kiwi.com/en/';
  // Otel: bağlı otel markası yok; kullanıcı seçebilsin diye Booking, Agoda, Trip.com, Expedia vb. olduğu gibi kalır
  return url;
}

/** Markanın kendi simgesi (64px) */
export const tpLogo = (id: TpId): string => `https://www.google.com/s2/favicons?domain=${TP[id].domain}&sz=64`;

const ADMITAD_IDS: Record<string, TpId> = {
  '5k6m2qm7z5e40c2b51fb90465e1588': 'compensair',
  '913bhutj0ze40c2b51fba8b9cbb737': 'lennuabi',
  '02swkf5uv6e40c2b51fbbabf13962c': 'avitovip',
  ffzns2ktmfe40c2b51fbd80355ec70: 'woopdrive',
  ofc53p8nise40c2b51fbe94db72a90: 'raynatours',
  '82hm46o8g4e40c2b51fb790b103c92': 'sanatoriums',
  uk7qqjwme4e40c2b51fb6ca26c9222: 'klook',
  wqjhitsyjqe40c2b51fb5ea594bb46: 'discovercars',
  ca326rdm5ve40c2b51fbef1cea9751: 'italiarail',
  '76gmhzdzl4e40c2b51fb853277f5f6': 'feverup'
};

/** Bir bağlantının hangi Travelpayouts markasına gittiğini bulur (logo göstermek için) */
export function tpIdFromUrl(url: string | undefined): TpId | undefined {
  if (!url) return undefined;
  let host = '';
  try {
    host = new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return undefined;
  }
  const adm = ADMITAD_IDS[url.match(/\/g\/([a-z0-9]{20,})/)?.[1] || ''];
  if (adm) return adm;
  if (host === 'awin1.com') {
    const mid = url.match(/awinmid=(\d+)/)?.[1];
    if (mid === '129367') return 'ferryhopper';
    if (mid === '128757') return 'hellosafe';
    if (mid === '132065') return 'simvito';
    if (mid === '107814') return 'simbye';
    if (mid === '121892') return 'usims';
  }
  if (/(^|\.)(tkqlhce|anrdoezrs|dpbolvw|jdoqocy|kqzyfj)\.com$/.test(host) && url.includes('-17381224')) return 'daytrip';
  if (/(^|\.)(tkqlhce|anrdoezrs|dpbolvw|jdoqocy|kqzyfj)\.com$/.test(host) && url.includes('-17364407')) return 'agoda';
  if (/(^|\.)(tkqlhce|anrdoezrs|dpbolvw|jdoqocy|kqzyfj)\.com$/.test(host) && url.includes('-17094338')) return 'carla';
  if (host === 'stay22.com') {
    const prov = url.match(/\/allez\/([a-z]+)/)?.[1];
    return prov === 'hotelscom' ? 'hotelscom' : prov && prov in TP ? (prov as TpId) : 'booking';
  }
  return (Object.keys(TP) as TpId[]).find((id) => host === TP[id].domain || host.endsWith('.' + TP[id].domain));
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Tarihi Aviasales'in istediği GGAA biçimine çevirir (yoksa 30 gün sonrası) */
const ddmm = (date?: string) => {
  const d = date ? new Date(date) : new Date(Date.now() + 30 * 864e5);
  if (isNaN(d.getTime())) return ddmm();
  return `${String(d.getDate()).padStart(2, '0')}${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const ASIA_RAIL = new Set(['TH', 'VN', 'KH', 'LA', 'MY', 'ID', 'PH', 'SG', 'MM', 'JP', 'KR', 'TW', 'CN', 'IN', 'LK', 'NP']);
const EU_RAIL = new Set([
  'AT', 'BE', 'BG', 'CH', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'NL',
  'NO', 'PL', 'PT', 'RO', 'RS', 'SE', 'SI', 'SK', 'BA', 'ME', 'MK', 'AL', 'TR', 'US', 'CA', 'BR', 'MX'
]);

/** Admitad bağlantısı; ulp verilirse markanın o sayfasına gider. */
const admitad = (base: string, ulp?: string) => (ulp ? `${base}?ulp=${encodeURIComponent(ulp)}` : base);
/** Klook: Admitad (Klook WW, %1,6–8 satış + bazı ülkelerde tıklama başı ücret). Tüm Klook bağlantıları buradan geçer. */
export const klookLink = (url = 'https://www.klook.com/') => admitad('https://bjpql.com/g/uk7qqjwme4e40c2b51fb6ca26c9222/', url);
/** DiscoverCars: Admitad (DiscoverCars WW, 16 Kas 2026 onaylandı). ulp verilirse o sayfaya gider. */
export const discovercarsLink = (url?: string) => admitad('https://naiawork.com/g/wqjhitsyjqe40c2b51fb5ea594bb46/', url);
/** Italiarail (Admitad, 16 Kas 2026): İtalya tren biletleri */
export const ITALIARAIL_COUNTRIES = new Set(['IT']);
/** Fever (Admitad, 16 Kas 2026): konser, Candlelight, sergi ve etkinlik biletleri; güçlü olduğu ülkeler */
export const FEVER_COUNTRIES = new Set(['US', 'GB', 'ES', 'FR', 'IT', 'DE', 'PT', 'NL', 'BE', 'IE', 'MX', 'CA', 'AU']);
/** Ferryhopper (Awin, FerryHopper TR programı, 19 Kas 2026 onaylandı; reklamveren 129367, yayıncı 3138284) */
const FERRY_LANG: Record<string, string> = { tr: 'tr', de: 'de', es: 'es', pt: 'pt', en: 'en', ru: 'en' };
export const ferryhopperLink = (lang = 'en', path = '') =>
  `https://www.awin1.com/cread.php?awinmid=129367&awinaffid=3138284&clickref=vizamigo&ued=${encodeURIComponent(`https://www.ferryhopper.com/${FERRY_LANG[lang] || 'en'}${path}`)}`;
/** Ferryhopper'ın feribot sattığı ülkeler (Akdeniz, Adriyatik, Kuzey Avrupa ve Baltık) */
export const FERRY_COUNTRIES = new Set(['GR', 'IT', 'HR', 'ES', 'FR', 'TR', 'AL', 'ME', 'MA', 'TN', 'MT', 'GB', 'IE', 'DK', 'SE', 'NO', 'FI', 'EE', 'DE', 'NL']);
/** Rayna Tours'un tur sattığı ülkeler (BAE, Umman, Suudi Arabistan, Singapur, Tayland, Malezya, Endonezya) */
export const RAYNA_COUNTRIES = new Set(['AE', 'OM', 'SA', 'SG', 'TH', 'MY', 'ID']);
/** Sanatoriums'un sanatoryum/kaplıca sattığı ülkeler (Rusya ve BDT) */
export const SANATORIUM_COUNTRIES = new Set(['RU', 'BY', 'KZ', 'AZ', 'GE', 'AM', 'UZ', 'KG']);

/** Daytrip (CJ, 20 Kas 2026 onaylandı, %13): şoförlü şehirlerarası transfer, mola noktalı günübirlik yolculuk, saatlik şoför.
 * Programda derin bağlantı kapalı; bağlantı ana sayfaya gider. sid ile hangi sayfadan geldiği raporda görünür. */
export const DAYTRIP_CJ = 'https://www.tkqlhce.com/click-101926414-17381224';
/** Agoda (CJ, Agoda Global 7865252; 25 Kas 2026 onaylandı): tamamlanan konaklama başına %4 (ayda 51–300: %4,5; 301+: %5), çerez 1 gün.
 * Evergreen bağlantı 17364407 derin bağlantıyı destekliyor; Agoda'da metinle şehir araması olmadığından varsayılan hedef ana sayfa
 * (Agoda dili ziyaretçiye göre seçer). Fenomen kodu tagRef ile sid alanına yazılır. */
export const AGODA_CJ = 'https://www.tkqlhce.com/click-101926414-17364407';
export function agodaLink(target?: string, sid = 'site'): string {
  let dest = '';
  try {
    const u = target ? new URL(target) : null;
    if (u && (u.hostname === 'agoda.com' || u.hostname.endsWith('.agoda.com'))) dest = u.toString();
  } catch {}
  const q = new URLSearchParams({ sid: sid.slice(0, 64) });
  if (dest) q.set('url', dest);
  return `https://www.tkqlhce.com/click-101926414-17364407?${q}`;
}
export const daytripLink = (sid = 'site') => `${DAYTRIP_CJ}?sid=${encodeURIComponent(sid.slice(0, 64))}`;
/** Daytrip'in ağırlıklı çalıştığı Avrupa ülkeleri (Orta Avrupa ve Balkanlar dahil) */
export const DAYTRIP_COUNTRIES = new Set([
  'AT', 'BE', 'CH', 'CZ', 'DE', 'DK', 'ES', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IT', 'NL', 'NO', 'PL', 'PT', 'SE', 'SI', 'SK',
  'RO', 'BG', 'LU', 'AL', 'BA', 'ME', 'MK', 'RS'
]);

/** Ülkeye ve hub havalimanına göre hazır arama bağlantıları */
export const tpLinks = {
  /** Aviasales uçuş araması: IATA kodlarıyla, ör. IST2811NRT1 */
  flights: (fromIata: string | undefined, toIata: string | undefined, date?: string) =>
    fromIata && toIata && /^[A-Z]{3}$/.test(fromIata) && /^[A-Z]{3}$/.test(toIata)
      ? `https://www.aviasales.com/search/${fromIata}${ddmm(date)}${toIata}1`
      : `https://www.aviasales.com/`,
  tripFlights: () => `https://www.aviasales.com/`,
  kiwi: () => `https://www.kiwi.com/en/`,
  /** Kara/deniz yolu: Asya için 12Go, Avrupa/Amerika için Omio, diğerleri için Kiwi */
  ground: (fromCode: string, toCode: string): { id: TpId; url: string } =>
    ASIA_RAIL.has(toCode) || ASIA_RAIL.has(fromCode)
      ? (LOCKED.has('twelvego') ? { id: 'kiwi', url: `https://www.kiwi.com/en/` } : { id: 'twelvego', url: `https://12go.asia/en?z=${TWELVEGO_AGENT}` })
      : EU_RAIL.has(toCode) && EU_RAIL.has(fromCode) && !LOCKED.has('omio')
        ? { id: 'omio', url: `https://www.omio.com/` }
        : { id: 'kiwi', url: `https://www.kiwi.com/en/` },
  booking: (place: string) => stay22('booking', { address: place }),
  agoda: (place?: string) => stay22('agoda', { address: place }),
  tripHotels: () => `https://www.trip.com/hotels/`,
  expedia: (place: string) => stay22('expedia', { address: place }),
  hostelworld: () => `https://www.hostelworld.com/`,
  kiwitaxi: () => `https://kiwitaxi.com/`,
  welcomePickups: () => `https://www.welcomepickups.com/`,
  gettransfer: () => `https://gettransfer.com/`,
  daytrip: (sid = 'site') => daytripLink(sid),
  // DiscoverCars ülke sayfası adları her zaman ülke adıyla eşleşmediği için ana sayfaya gider (arama orada)
  discovercars: (_country: string) => discovercarsLink(),
  economybookings: () => `https://www.economybookings.com/`,
  getrentacar: () => `https://getrentacar.com/`,
  qeeq: () => `https://www.qeeq.com/`,
  autoeurope: () => `https://www.autoeurope.eu/`,
  bikesbooking: () => `https://bikesbooking.com/`,
  gocity: () => `https://gocity.com/`,
  wegotrip: () => `https://wegotrip.com/`,
  kkday: () => `https://www.kkday.com/`,
  gigsky: () => `https://www.gigsky.com/`,
  drimsim: () => `https://drimsim.com/`,
  // Compensair ana sayfası doğrudan açılınca site hatalı yönlendiriyor; ulp ile ana sayfaya gider
  compensair: () => admitad('https://dbnua.com/g/5k6m2qm7z5e40c2b51fb90465e1588/', 'https://www.compensair.com/'),
  lennuabi: () => admitad('https://cafxq.com/g/913bhutj0ze40c2b51fba8b9cbb737/'),
  avitovip: () => admitad('https://kjuzv.com/g/02swkf5uv6e40c2b51fbbabf13962c/'),
  woopdrive: () => admitad('https://dkfrh.com/g/ffzns2ktmfe40c2b51fbd80355ec70/'),
  raynatours: () => admitad('https://xpuvo.com/g/ofc53p8nise40c2b51fbe94db72a90/'),
  sanatoriums: () => admitad('https://kjuzv.com/g/82hm46o8g4e40c2b51fb790b103c92/'),
  italiarail: () => admitad('https://ujhjj.com/g/ca326rdm5ve40c2b51fbef1cea9751/'),
  feverup: () => admitad('https://bywiola.com/g/76gmhzdzl4e40c2b51fb853277f5f6/'),
  ferryhopper: (lang = 'en') => ferryhopperLink(lang),
  safetywing: () => SAFETYWING,
  // HelloSafe (Awin, yayıncı 3138284): sigorta karşılaştırma, 20+ dil
  hellosafe: () => 'https://www.awin1.com/cread.php?awinmid=128757&awinaffid=3138284&clickref=vizamigo',
  /** Tur/bilet araması: kilitliyse Klook */
  tours: (place: string) => (LOCKED.has('getyourguide') ? klookLink(`https://www.klook.com/search/result/?query=${encodeURIComponent(place)}`) : `https://www.getyourguide.com/s/?q=${encodeURIComponent(place)}`),
  localrent: () => `https://localrent.com/`,
  getyourguide: (place: string) => routeLink(`https://www.getyourguide.com/s/?q=${encodeURIComponent(place)}`),
  viator: (place: string) => routeLink(`https://www.viator.com/searchResults/all?text=${encodeURIComponent(place)}`),
  klook: () => klookLink(),
  tiqets: () => `https://www.tiqets.com/`,
  airalo: (countrySlug: string) => `https://www.airalo.com/${countrySlug}-esim`,
  yesim: () => `https://yesim.app/`,
  /** Daisycon deeplink'leri (komisyonlu) */
  nomad: () => 'https://glp8.net/c/?si=22086&li=1934064&wi=442794&ws=vizamigo',
  flexiroam: () => 'https://glp8.net/c/?si=22288&li=1952758&wi=442794&ws=vizamigo',
  zetsim: () => 'https://glp8.net/c/?si=23509&li=2007424&wi=442794&ws=vizamigo',
  unlimit: () => 'https://glp8.net/c/?si=23519&li=2000674&wi=442794&ws=vizamigo',
  simvito: () => 'https://www.awin1.com/cread.php?awinmid=132065&awinaffid=3138284&clickref=vizamigo',
  simbye: () => 'https://www.awin1.com/cread.php?awinmid=107814&awinaffid=3138284&clickref=vizamigo',
  usims: () => 'https://www.awin1.com/cread.php?awinmid=121892&awinaffid=3138284&clickref=vizamigo',
  // Carla (CJ 7466061) evergreen bağlantı; fenomen kodu sid ile (tagRef)
  carla: (sid = 'site') => `https://www.tkqlhce.com/click-101926414-17094338?sid=${encodeURIComponent(sid.slice(0, 64))}`,
  saily: () => `https://saily.com/`,
  airhelp: () => `https://www.airhelp.com/`,
  radicalStorage: () => `https://radicalstorage.com/`
};

/** TourRadar sayfası, ortaklık izi ile (widget ile aynı parametreler). */
export const tourRadarLink = (path: string, campaign: string) =>
  `https://www.tourradar.com${path}${path.includes('?') ? '&' : '?'}utm_source=partner-traveller-1458560&utm_medium=ambassador&utm_campaign=${encodeURIComponent(campaign)}`;
