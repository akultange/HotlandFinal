// Club settings, from the club's content pack and its answers of December 2026 (the address, the map, the hours, the
// legal entity, the Telegram channel). Still to come from the club: the email (a mailbox on the club's own domain) and
// the messengers' numbers, both PLACEHOLDERS here meanwhile.
import type { L, Lang } from './i18n';

export const site = {
  name: 'HOTLAND',
  tagline: 'Just between us',
  city: { ru: 'Москва', en: 'Moscow', zh: '莫斯科' } as L,
  address: { ru: 'ул. Новый Арбат, 21, Москва', en: '21 Novy Arbat Street, Moscow', zh: '莫斯科新阿尔巴特街21号' } as L,
  /** The same as on a calling card: the second line of a link's preview in a chat (layouts/Base.astro). */
  addressCard: { ru: 'Москва, Новый Арбат, 21', en: '21 Novy Arbat, Moscow', zh: '莫斯科新阿尔巴特街21号' } as L,
  // The club's number (the club, 11 December 2026). Since the review call of 15 December it is in sight on a computer, in
  // the header's top right where «Забронировать» stood, and on a phone the bar's «Звонок» calls it at a tap (it asked for
  // a call back until then): guests ring to ask whether the club is open, and a call is quicker than a form. It is put
  // together in the browser from phoneCode (data/phone.ts), data that is not a number, so the pages' HTML never carries
  // it for the robots that harvest numbers off pages. The footer still offers «Заказать звонок».
  phone: '+7 495 004-13-13',
  phoneHref: 'tel:+74950041313',
  // The club's WhatsApp, Telegram and the castings' Telegram: still PLACEHOLDERS, kept on the site so the club sees
  // its buttons (Luka, 2026-12-11: the real numbers come in a few days). Each one, emptied (''), takes every link,
  // button and line that names it off the site, and brings them back once filled in: 'https://wa.me/7XXXXXXXXXX',
  // 'https://t.me/<name>'.
  whatsapp: 'https://wa.me/74950000000',
  telegram: 'https://t.me/hotland_club',
  email: 'hello@hotland.club',
  telegramCasting: 'https://t.me/hotland_casting',
  // The club's Telegram channel (news and the programme): followed, never a way to book or to reach a manager, so it
  // stands in the footer apart from the messengers above and is counted apart from them (scripts/track.ts, 'channel').
  telegramChannel: 'https://t.me/hotlandmsk',
  // The club's VK group, with the channel's icon in the footer and the phone menu (the club's notes 1.5, F08, N05):
  // still a PLACEHOLDER, VK's own front page, until the group exists (the club, 11 December 2026: "ждём покупку
  // номеров и регистрацию ВК"; Luka, 2026-12-13: "just put official page redirection till we have exact link").
  vk: 'https://vk.com/',
  // The same number on Вакансии, for the people who apply (the club's notes 1.5, C03: "видимый номер телефона"), put
  // together in the browser in the same way (CareersCall.astro).
  careersPhone: '+7 495 004-13-13',
  // (no Instagram: the club doesn't have one)
  mapUrl: 'https://yandex.ru/maps/-/CXH9vV5f',
  showTimes: ['23:30', '01:30'],
  // Opening hours by night, Monday first; a night that closes after midnight closes the next morning. The club,
  // December 2026: Mon–Thu 21:00–06:00, Fri–Sat 21:00–07:00, "the exact hours by the opening". It didn't name Sunday:
  // kept as the weeknights until it says (asked). The site words them from here (hoursLine and the rest, below).
  hours: [
    { open: '21:00', close: '06:00' }, // Monday
    { open: '21:00', close: '06:00' },
    { open: '21:00', close: '06:00' },
    { open: '21:00', close: '06:00' }, // Thursday
    { open: '21:00', close: '07:00' }, // Friday
    { open: '21:00', close: '07:00' }, // Saturday
    { open: '21:00', close: '06:00' }, // Sunday: TO CONFIRM with the club
  ],
  // Yandex Metrica: the counter's number (Метрика → Настройки → «Номер счётчика»). Empty: no Metrica at all. It loads
  // only once a visitor has pressed «Принять» in the cookie card, never before (152-ФЗ: analytics cookies need consent;
  // CookieConsent.astro, scripts/consent.ts). Webvisor (session recording) stays off unless the club decides otherwise.
  // «HOTLAND сайт», made on 22 December 2026 in the club's own Yandex account (Hotland2026); it takes visits from
  // hotland.su alone. Its goals carry the names scripts/track.ts sends: booking_sent, callback_sent, question_sent,
  // careers_sent, call, telegram, whatsapp, channel, vk, route, booking_open.
  metrika: '115268698',
  // The operator of the visitors' personal data (152-ФЗ), named on the legal pages (data/legal.ts): the club's legal
  // entity, from its company card (December 2026). Requests about personal data go to `email` above.
  legal: {
    name: { ru: 'ООО «ШОУ»', en: 'SHOU LLC', zh: 'ООО «ШОУ»（SHOU有限责任公司）' } as L,
    inn: '9714098260',
    ogrn: '1267700375854',
    address: { ru: '127015, г. Москва, пр-д Бумажный, д. 19, пом. 13/6В', en: 'Premises 13/6V, 19 Bumazhny Proezd, Moscow 127015, Russia', zh: '俄罗斯莫斯科市布马日内通道19号，13/6V室，邮编127015' } as L,
    // the date the legal pages were last changed (shown under each page's name)
    edition: { ru: '11 декабря 2026 года', en: '11 December 2026', zh: '2026年12月11日' } as L,
  },
};


/* ---------- The hours in words ---------- */
// Most nights keep the same hours: the usual night, the one the site quotes as «каждую ночь». The nights that keep
// other hours are named after it, in runs of days in a row («пт–сб до 07:00»); with every night alike, only the usual
// night is said, as before.
type Night = { open: string; close: string };
const alike = (a: Night, b: Night) => a.open === b.open && a.close === b.close;
/** Runs of days in a row that keep the same hours, Monday 0: [{ from: 0, to: 3, h }, { from: 4, to: 5, h }, …]. */
const runsOf = (hours: Night[]) => hours.reduce<{ from: number; to: number; h: Night }[]>((runs, h, i) => {
  const last = runs[runs.length - 1];
  if (last && alike(last.h, h)) last.to = i;
  else runs.push({ from: i, to: i, h });
  return runs;
}, []);
/** The usual night: the hours most nights keep (on a tie, the earlier in the week). */
export const usualNight: Night = site.hours.reduce((best, h) =>
  (site.hours.filter((x) => alike(x, h)).length > site.hours.filter((x) => alike(x, best)).length ? h : best), site.hours[0]);
const DAYS = { ru: ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'], en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], zh: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] };
/** The nights that differ from the usual one: «пт–сб до 07:00» / "Fri–Sat until 07:00" ('' when every night is alike). */
export const hoursOther = (lang: Lang) => runsOf(site.hours).filter((r) => !alike(r.h, usualNight)).map(({ from, to, h }) => {
  const ru = lang === 'ru';
  const days = from === to ? DAYS[lang][from] : `${DAYS[lang][from]}–${DAYS[lang][to]}`;
  // (Chinese: «周五–周六至07:00», «周五–周六21:00起», no spaces)
  if (lang === 'zh') return h.open === usualNight.open ? `${days}至${h.close}` : h.close === usualNight.close ? `${days}${h.open}起` : `${days}${h.open}–${h.close}`;
  if (h.open === usualNight.open) return `${days} ${ru ? 'до' : 'until'} ${h.close}`;
  if (h.close === usualNight.close) return `${days} ${ru ? 'с' : 'from'} ${h.open}`;
  return `${days} ${h.open}–${h.close}`;
}).join(lang === 'zh' ? '，' : ', ');
/** The week in one line: «21:00–06:00, пт–сб до 07:00» / "21:00–06:00, Fri–Sat until 07:00" (dash: between the times). */
export const hoursLine = (lang: Lang, dash = '–') => {
  const other = hoursOther(lang);
  return `${usualNight.open}${dash}${usualNight.close}${other ? `${lang === 'zh' ? '，' : ', '}${other}` : ''}`;
};
/** The week for schema.org's openingHours: ['Mo-Th 21:00-06:00', 'Fr-Sa 21:00-07:00', 'Su 21:00-06:00']. */
export const hoursSchema = () => {
  const d = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  return runsOf(site.hours).map(({ from, to, h }) => `${d[from]}${to > from ? `-${d[to]}` : ''} ${h.open}-${h.close}`);
};

/** 3 000 ₽, or 3,000 ₽ in English (prices are in roubles, service included). */
export const price = (n: number, lang: Lang = 'ru') => `${n.toLocaleString(lang === 'ru' ? 'ru-RU' : lang === 'zh' ? 'zh-CN' : 'en-GB')}\u00a0₽`;
/** от 3 000 ₽ / from 3,000 ₽ / 3,000 ₽起 */
export const priceFrom = (n: number, lang: Lang) => (lang === 'zh' ? `${price(n, lang)}起` : `${lang === 'ru' ? 'от' : 'from'}\u00a0${price(n, lang)}`);
