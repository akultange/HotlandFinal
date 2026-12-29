import type { L, Lang } from './i18n';

export const site = {
  /** The site's own address. A copy published anywhere else stays out of the search engines. */
  url: 'https://hotland.su',
  /** Whether search engines may list the site: true on the day the club opens it. */
  listed: false,
  name: 'HOTLAND',
  tagline: 'Just between us',
  // The address in two parts, so that a line never ends between the street and its house number (Address.astro). Chinese
  // names the city first, all in one.
  street: { ru: 'ул. Новый Арбат, 21', en: '21 Novy Arbat Street', zh: '莫斯科新阿尔巴特街21号' } as L,
  city: { ru: 'Москва', en: 'Moscow', zh: '' } as L,
  /** The same as on a calling card: the second line of a link's preview in a chat (layouts/Base.astro). */
  addressCard: { ru: 'Москва, Новый Арбат, 21', en: '21 Novy Arbat, Moscow', zh: '莫斯科新阿尔巴特街21号' } as L,
  // The club's number. It is put together in the browser from phoneCode (data/phone.ts), data that is not a number,
  // so the pages' HTML never carries it for the robots that harvest numbers off pages.
  phone: '+7 495 004-13-13',
  // WhatsApp, Telegram and the castings' Telegram. The club has no accounts there yet: until it has, each button opens
  // the messenger's own site. An account's address (https://wa.me/…, https://t.me/…) is all there is to put in: the lines
  // that send a guest there to write come back with it (isAccount, below).
  whatsapp: 'https://www.whatsapp.com/',
  telegram: 'https://telegram.org/',
  email: 'hello@hotland.club',
  telegramCasting: 'https://telegram.org/',
  // The club's Telegram channel (news and the programme): followed, never a way to book or to reach a manager.
  telegramChannel: 'https://telegram.org/',
  // The club's VK group, with the channel's icon in the footer and the phone menu.
  vk: 'https://vk.ru/',
  // The same number on Вакансии, for the people who apply, put together in the browser in the same way
  // (CareersCall.astro).
  careersPhone: '+7 495 004-13-13',
  // no Instagram: the club doesn't have one
  mapUrl: 'https://yandex.ru/maps/-/CXH9vV5f',
  showTimes: ['23:30', '01:30'],
  // Opening hours by night, Monday first; a night that closes after midnight closes the next morning. The site words
  // them from here (hoursLine and the rest, below).
  hours: [
    { open: '21:00', close: '06:00' }, // Monday
    { open: '21:00', close: '06:00' },
    { open: '21:00', close: '06:00' },
    { open: '21:00', close: '06:00' }, // Thursday
    { open: '21:00', close: '07:00' }, // Friday
    { open: '21:00', close: '07:00' }, // Saturday
    { open: '21:00', close: '06:00' }, // Sunday
  ],
  // Yandex Metrica: the counter's number (Метрика → Настройки → «Номер счётчика»). Empty: no Metrica at all.
  metrika: '115268698',
  // The operator of the visitors' personal data (152-ФЗ), named on the legal pages (data/legal.ts): the club's legal
  // entity, from its company card. Requests about personal data go to `email` above.
  legal: {
    name: { ru: 'ООО «ШОУ»', en: 'SHOU LLC', zh: 'ООО «ШОУ»（SHOU有限责任公司）' } as L,
    inn: '9714098260',
    ogrn: '1267700375854',
    address: {
      ru: '127015, г. Москва, пр-д Бумажный, д. 19, пом. 13/6В',
      en: 'Premises 13/6V, 19 Bumazhny Proezd, Moscow 127015, Russia',
      zh: '俄罗斯莫斯科市布马日内通道19号，13/6V室，邮编127015',
    } as L,
    // the date the legal pages were last changed (shown under each page's name)
    edition: { ru: '11 декабря 2026 года', en: '11 December 2026', zh: '2026年12月11日' } as L,
  },
};

/** Whether a messenger's address is an account, where somebody answers, and not the messenger's own site. */
export const isAccount = (url: string) => /^https:\/\/(?:wa|t)\.me\/./.test(url);

/** The address in one line. */
export const address = (lang: Lang) => [site.street[lang], site.city[lang]].filter(Boolean).join(', ');

/* ---------- The hours in words ---------- */
// Most nights keep the same hours: the usual night, the one the site quotes as «каждую ночь». The nights that keep
// other hours are named after it, in runs of days in a row («пт–сб до 07:00»).
type Night = { open: string; close: string };
const alike = (a: Night, b: Night) => a.open === b.open && a.close === b.close;
/** Runs of days in a row that keep the same hours, Monday 0: [{ from: 0, to: 3, h }, { from: 4, to: 5, h }, …]. */
const runsOf = (hours: Night[]) =>
  hours.reduce<{ from: number; to: number; h: Night }[]>((runs, h, i) => {
    const last = runs[runs.length - 1];
    if (last && alike(last.h, h)) last.to = i;
    else runs.push({ from: i, to: i, h });
    return runs;
  }, []);
/** The usual night: the hours most nights keep. */
export const usualNight: Night = site.hours.reduce(
  (best, h) =>
    site.hours.filter((x) => alike(x, h)).length > site.hours.filter((x) => alike(x, best)).length ? h : best,
  site.hours[0],
);
const DAYS = {
  ru: ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  zh: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
};
/** The nights that differ from the usual one. */
export const hoursOther = (lang: Lang) =>
  runsOf(site.hours)
    .filter((r) => !alike(r.h, usualNight))
    .map(({ from, to, h }) => {
      const ru = lang === 'ru';
      const days = from === to ? DAYS[lang][from] : `${DAYS[lang][from]}–${DAYS[lang][to]}`;
      // Chinese: «周五–周六至07:00», «周五–周六21:00起», no spaces
      if (lang === 'zh')
        return h.open === usualNight.open
          ? `${days}至${h.close}`
          : h.close === usualNight.close
            ? `${days}${h.open}起`
            : `${days}${h.open}–${h.close}`;
      if (h.open === usualNight.open) return `${days} ${ru ? 'до' : 'until'} ${h.close}`;
      if (h.close === usualNight.close) return `${days} ${ru ? 'с' : 'from'} ${h.open}`;
      return `${days} ${h.open}–${h.close}`;
    })
    .join(lang === 'zh' ? '，' : ', ');
export const hoursLine = (lang: Lang, dash = '–') => {
  const other = hoursOther(lang);
  return `${usualNight.open}${dash}${usualNight.close}${other ? `${lang === 'zh' ? '，' : ', '}${other}` : ''}`;
};
/** The week for schema.org's openingHours: ['Mo-Th 21:00-06:00', 'Fr-Sa 21:00-07:00', 'Su 21:00-06:00']. */
export const hoursSchema = () => {
  const d = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  return runsOf(site.hours).map(({ from, to, h }) => `${d[from]}${to > from ? `-${d[to]}` : ''} ${h.open}-${h.close}`);
};
