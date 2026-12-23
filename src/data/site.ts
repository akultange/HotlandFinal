// What the page says about the club, and its settings. The words themselves: words.ts.
export const site = {
  /** The page's own address. A copy published anywhere else stays out of the search engines. */
  url: 'https://hotlandjob.ru',
  /** Whether search engines may list the page: true on the day it opens. */
  listed: false,
  name: 'HOTLAND',
  /** The club's main site: the way out for a guest who came to the wrong door. */
  main: 'https://hotland.su/ru/',
  street: 'ул. Новый Арбат, 21',
  city: 'Москва',
  mapUrl: 'https://yandex.ru/maps/-/CXH9vV5f',
  /** The number for people who apply. It is put together in the browser (phone.ts, scripts/call.ts), so the page's code
   *  never carries it for the robots that harvest numbers. */
  phone: '+7 495 004-13-13',
  /** The Telegram where castings are answered. */
  telegram: 'https://t.me/hotland_casting',
  email: 'hello@hotland.club',
  opens: '21:00',
  closes: '06:00',
  /** The nights that close later, as the footer says them. */
  late: 'пт–сб до 07:00',
  /** Yandex Metrica: the number of this page's own counter. Empty: no Metrica at all, and no question about cookies. */
  metrika: '',
  // The operator of the applicants' personal data (152-ФЗ), named on the legal pages (legal.ts): the club's legal entity.
  legal: {
    name: 'ООО «ШОУ»',
    inn: '9714098260',
    ogrn: '1267700375854',
    address: '127015, г. Москва, пр-д Бумажный, д. 19, пом. 13/6В',
    /** The date the legal pages were last changed. */
    edition: '23 декабря 2026 года',
  },
};
