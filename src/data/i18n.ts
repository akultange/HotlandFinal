// The site's languages: Russian (the main one), English, and Simplified Chinese.
export const langs = ['ru', 'en', 'zh'] as const;
export type Lang = (typeof langs)[number];
export type L = { ru: string; en: string; zh: string };

/** A string in the page's language (a pair without its Chinese, if one ever comes in, says it in English). */
export const tr = (l: L | { ru: string; en: string; zh?: string }, lang: Lang) => (l as Record<string, string | undefined>)[lang] ?? l.en;
/** One of three words by the page's language: say(lang, 'Русский', 'English', '中文'). */
export const say = <T,>(lang: Lang, ru: T, en: T, zh: T): T => (lang === 'ru' ? ru : lang === 'zh' ? zh : en);
export const langPaths = () => langs.map((lang) => ({ params: { lang } }));
/** The language as the page's <html lang>, hreflang and Intl know it */
export const langTag = (lang: Lang) => (lang === 'zh' ? 'zh-Hans' : lang);
export const intlLocale = (lang: Lang) => (lang === 'ru' ? 'ru-RU' : lang === 'zh' ? 'zh-CN' : 'en-GB');

/** Same page in another language. */
export function altPath(path: string, lang: Lang) {
  return /^\/(ru|en|zh)(\/|$)/.test(path) ? path.replace(/^\/(ru|en|zh)/, `/${lang}`) : `/${lang}/`;
}

export const ui = {
  ru: {
    nav: { about: 'О нас', program: 'Афиша', membership: 'Членство', menu: 'Меню', gallery: 'Медиа' },
    // the short form is only for the header pill and the phone dock; everywhere else the button says it in full
    book: 'Забронировать',
    bookTable: 'Забронировать стол',
    menuOpen: 'Меню',
    menuClose: 'Закрыть',
    whatsapp: 'WhatsApp',
    telegram: 'Telegram',
    call: 'Позвонить',
    directions: 'Маршрут',
    more: 'Подробнее',
    priceOnRequest: 'Цена по запросу',
    gate: {
      key: 'Нажимая на ключ, вы\u00a0подтверждаете, что вам исполнилось 18',
      keyLabel: 'Ключ 18+: войти в HOTLAND',
      bye: 'Клуб и сайт только для совершеннолетних.',
    },
    footer: {
      careers: 'Работа', terms: 'Пользовательское соглашение', privacy: 'Конфиденциальность', cookies: 'Файлы cookie', cookieSettings: 'Настройки cookie',
      rules: 'Правила дома', parties: 'Праздники',
    },
    form: {
      name: 'Имя', phone: 'Телефон',
      consent: 'Даю согласие на обработку персональных данных',
      submit: 'Отправить',
      faster: 'В мессенджере быстрее',
      termsTitle: 'Коротко об условиях',
      terms: ['Депозит и минимальный счёт назовёт менеджер, когда подтвердит бронь.', 'Телефон остаётся у входа в запечатанном чехле до конца вечера.', 'Фото и видео в зале запрещены. Без исключений.', 'Вход строго 18+, с паспортом. Дресс-код: элегантно, без\u00a0спортивного.'],
      allTerms: 'Все условия',
      occasions: { none: 'Без повода', birthday: 'День рождения', bachelor: 'Мальчишник', corporate: 'Корпоратив', hire: 'Клуб целиком', other: 'Другое' },
      call: 'Звонок',
      sending: 'Отправляем…',
      failTitle: 'Заявка не ушла',
      failText: 'Всё, что вы ввели, на месте. Отправьте ещё раз или напишите в WhatsApp: заявка уже в сообщении.',
      // the same, while the club has no WhatsApp: site.ts
      failAgain: 'Всё, что вы ввели, на месте. Отправьте ещё раз.',
      sendWa: 'В WhatsApp',
      retry: 'Отправить ещё раз',
    },
    waHello: 'Здравствуйте. Хочу забронировать в HOTLAND',
  },
  en: {
    nav: { about: 'About us', program: 'Events', membership: 'Membership', menu: 'Menu', gallery: 'Media' },
    book: 'Book',
    bookTable: 'Book a table',
    menuOpen: 'Menu',
    menuClose: 'Close',
    whatsapp: 'WhatsApp',
    telegram: 'Telegram',
    call: 'Call',
    directions: 'Directions',
    more: 'Learn more',
    priceOnRequest: 'Price on request',
    gate: {
      key: 'By pressing the key, you confirm that you are 18 or\u00a0over',
      keyLabel: 'The 18+ key: enter HOTLAND',
      bye: 'The club and this site are for adults only.',
    },
    footer: {
      careers: 'Careers', terms: 'Terms of use', privacy: 'Privacy', cookies: 'Cookies', cookieSettings: 'Cookie settings',
      rules: 'House rules', parties: 'Parties',
    },
    form: {
      name: 'Name', phone: 'Phone',
      consent: 'I agree to the processing of my personal data',
      submit: 'Send',
      faster: 'Quicker by message',
      termsTitle: 'Terms in short',
      terms: ['Your manager will tell you the deposit and minimum spend when confirming.', 'Your phone stays at the door, sealed in a pouch, until you leave.', 'No photos or video inside. No exceptions.', 'Strictly 18+, with ID. Dress code: smart, no sportswear.'],
      allTerms: 'Full terms',
      occasions: { none: 'No occasion', birthday: 'Birthday', bachelor: 'Bachelor party', corporate: 'Corporate night', hire: 'The whole club', other: 'Other' },
      call: 'Phone call',
      sending: 'Sending…',
      failTitle: 'Your request didn’t go through',
      failText: 'Everything you typed is still here. Send it again, or use WhatsApp: your request is already in the message.',
      failAgain: 'Everything you typed is still here. Send it again.',
      sendWa: 'Send on WhatsApp',
      retry: 'Send again',
    },
    waHello: 'Hello, I’d like to book at HOTLAND',
  },
  zh: {
    nav: { about: '关于我们', program: '活动', membership: '会员', menu: '菜单', gallery: '影像' },
    book: '预订',
    bookTable: '预订桌位',
    menuOpen: '菜单',
    menuClose: '关闭',
    whatsapp: 'WhatsApp',
    telegram: 'Telegram',
    call: '致电',
    directions: '路线',
    more: '了解更多',
    priceOnRequest: '价格面议',
    gate: {
      key: '按下钥匙，即表示您确认已年满18岁',
      keyLabel: '18+ 钥匙：进入HOTLAND',
      bye: '本俱乐部及网站仅限成年人。',
    },
    footer: {
      careers: '招聘', terms: '用户协议', privacy: '隐私政策', cookies: 'Cookie', cookieSettings: 'Cookie设置',
      rules: '场内规则', parties: '庆典',
    },
    form: {
      name: '姓名', phone: '电话',
      consent: '我同意处理我的个人数据',
      submit: '提交',
      faster: '通过即时通讯更快',
      termsTitle: '简要条款',
      terms: ['押金和最低消费将由经理在确认预订时告知。', '手机在入口处封入密封袋，保存至当晚结束。', '场内禁止拍照和录像，没有例外。', '仅限18岁以上，凭护照入场。着装要求：优雅得体，谢绝运动装。'],
      allTerms: '全部条款',
      occasions: { none: '无特别缘由', birthday: '生日', bachelor: '单身派对', corporate: '公司聚会', hire: '包场', other: '其他' },
      call: '电话',
      sending: '正在发送…',
      failTitle: '申请未能发送',
      failText: '您填写的内容都还在。请再次发送，或通过WhatsApp联系：申请内容已写在消息中。',
      failAgain: '您填写的内容都还在。请再次发送。',
      sendWa: '通过WhatsApp发送',
      retry: '再次发送',
    },
    waHello: '您好，我想在HOTLAND预订',
  },
} as const;
