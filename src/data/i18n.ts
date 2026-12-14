// The site's languages: Russian (the main one), English, and Simplified Chinese (2026-12-13, Luka: "yes translate";
// the club should have a native speaker read it before launch).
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
    nav: { about: 'О нас', program: 'Афиша', artists: 'Шоу', vip: 'Членство', menu: 'Меню', gallery: 'Медиа' },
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
    entry: 'Вход',
    priceOnRequest: 'Цена по запросу',
    gate: {
      key: 'Нажимая на ключ, я\u00a0подтверждаю, что мне исполнилось 18\u00a0лет.',
      // (the line in the serif over it, that says what to do: AgeGate.astro, 2026-12-14)
      keyTake: 'Возьмите <em>ключ</em>',
      keyLabel: 'Ключ: войти в HOTLAND',
      title: 'Вам есть 18?',
      text: 'За этой дверью мужской клуб',
      yes: 'Мне есть 18',
      no: 'Нет',
      bye: 'Клуб и сайт только для совершеннолетних.',
    },
    // the home page's door (Hero.astro): the club's hours for screen readers, and while the club is closed, when it
    // opens again ({when}: one of the words below; {at}: the time from the club's hours) and a table for tonight
    door: {
      hours: 'Каждую ночь {open}–{close}',
      closed: 'Сейчас закрыто.',
      opens: 'Откроемся {when} в {at}.',
      today: 'сегодня',
      tomorrow: 'завтра',
      days: ['в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу', 'в воскресенье'],
      book: 'Забронировать на сегодня',
    },
    footer: {
      club: 'Клуб', visit: 'Визит', contact: 'Связь', other: 'Ещё',
      careers: 'Работа', terms: 'Пользовательское соглашение', privacy: 'Конфиденциальность', cookies: 'Cookies', cookieSettings: 'Настройки cookie',
      rules: 'Правила дома', map: 'Карта', parties: 'Праздники',
      adults: 'Только для совершеннолетних.',
    },
    form: {
      type: 'Что бронируете',
      guests: 'Гостей', occasion: 'Повод', wishes: 'Пожелания',
      name: 'Имя', phone: 'Телефон', messenger: 'Как с вами связаться',
      consent: 'Даю согласие на обработку персональных данных',
      submit: 'Отправить',
      faster: 'В мессенджере быстрее',
      termsTitle: 'Коротко об условиях',
      terms: ['Депозит и минимальный счёт назовёт менеджер, когда подтвердит бронь.', 'Телефон остаётся у входа в запечатанном чехле до конца вечера.', 'Фото и видео в зале запрещены. Без исключений.', 'Вход строго 18+, с паспортом. Дресс-код: элегантно, без\u00a0спортивного. Кроме адидасов.'],
      allTerms: 'Все условия',
      occasions: { none: 'Без повода', birthday: 'День рождения', bachelor: 'Мальчишник', corporate: 'Корпоратив', hire: 'Клуб целиком', other: 'Другое' },
      call: 'Звонок',
      sending: 'Отправляем…',
      failTitle: 'Заявка не ушла',
      failText: 'Всё, что вы ввели, на месте. Отправьте ещё раз или напишите в WhatsApp: заявка уже в сообщении.',
      // (the same, while the club has no WhatsApp: site.ts)
      failAgain: 'Всё, что вы ввели, на месте. Отправьте ещё раз.',
      sendWa: 'В WhatsApp',
      retry: 'Отправить ещё раз',
    },
    waHello: 'Здравствуйте. Хочу забронировать в HOTLAND',
  },
  en: {
    nav: { about: 'About us', program: 'Events', artists: 'The show', vip: 'Membership', menu: 'Menu', gallery: 'Media' },
    book: 'Book',
    bookTable: 'Book a table',
    menuOpen: 'Menu',
    menuClose: 'Close',
    whatsapp: 'WhatsApp',
    telegram: 'Telegram',
    call: 'Call',
    directions: 'Directions',
    more: 'Learn more',
    entry: 'Entry',
    priceOnRequest: 'Price on request',
    gate: {
      key: 'By pressing the key, I\u00a0confirm that I\u00a0am 18 or over.',
      keyTake: 'Take the <em>key</em>',
      keyLabel: 'The key: enter HOTLAND',
      title: 'Are you 18 or over?',
      text: 'Behind this door is a gentlemen’s club',
      yes: 'I’m 18 or over',
      no: 'No',
      bye: 'The club and this site are for adults only.',
    },
    door: {
      hours: 'Nightly {open}–{close}',
      closed: 'Closed now.',
      opens: 'We open {when} at {at}.',
      today: 'tonight',
      tomorrow: 'tomorrow',
      days: ['on Monday', 'on Tuesday', 'on Wednesday', 'on Thursday', 'on Friday', 'on Saturday', 'on Sunday'],
      book: 'Book for tonight',
    },
    footer: {
      club: 'Club', visit: 'Visit', contact: 'Contact', other: 'More',
      careers: 'Careers', terms: 'Terms of use', privacy: 'Privacy', cookies: 'Cookies', cookieSettings: 'Cookie settings',
      rules: 'House rules', map: 'Map', parties: 'Parties',
      adults: 'For adults only.',
    },
    form: {
      type: 'What are you booking',
      guests: 'Guests', occasion: 'Occasion', wishes: 'Anything we should know',
      name: 'Name', phone: 'Phone', messenger: 'How should we reach you',
      consent: 'I agree to the processing of my personal data',
      submit: 'Send',
      faster: 'Quicker by message',
      termsTitle: 'Terms in short',
      terms: ['Your manager will tell you the deposit and minimum spend when confirming.', 'Your phone stays at the door, sealed in a pouch, until you leave.', 'No photos or video inside. No exceptions.', 'Strictly 18+, with ID. Dress code: smart, no sportswear. Adidas excepted.'],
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
    nav: { about: '关于我们', program: '活动', artists: '演出', vip: '会员', menu: '菜单', gallery: '影像' },
    book: '预订',
    bookTable: '预订桌位',
    menuOpen: '菜单',
    menuClose: '关闭',
    whatsapp: 'WhatsApp',
    telegram: 'Telegram',
    call: '致电',
    directions: '路线',
    more: '了解更多',
    entry: '入场',
    priceOnRequest: '价格面议',
    gate: {
      key: '按下钥匙，即表示我确认已年满18岁。',
      keyTake: '取下钥匙',
      keyLabel: '钥匙：进入HOTLAND',
      title: '您已年满18岁吗？',
      text: '门后是一家绅士俱乐部',
      yes: '我已年满18岁',
      no: '否',
      bye: '本俱乐部及网站仅限成年人。',
    },
    door: {
      hours: '每晚{open}–{close}',
      closed: '现已打烊。',
      opens: '{when}{at}开门。',
      today: '今晚',
      tomorrow: '明天',
      days: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      book: '预订今晚',
    },
    footer: {
      club: '俱乐部', visit: '到访', contact: '联系', other: '更多',
      careers: '招聘', terms: '用户协议', privacy: '隐私政策', cookies: 'Cookie', cookieSettings: 'Cookie设置',
      rules: '场内规则', map: '地图', parties: '庆典',
      adults: '仅限成年人。',
    },
    form: {
      type: '预订类型',
      guests: '人数', occasion: '缘由', wishes: '特别需求',
      name: '姓名', phone: '电话', messenger: '联系方式',
      consent: '我同意处理我的个人数据',
      submit: '提交',
      faster: '通过即时通讯更快',
      termsTitle: '简要条款',
      terms: ['押金和最低消费将由经理在确认预订时告知。', '手机在入口处封入密封袋，保存至当晚结束。', '场内禁止拍照和录像，没有例外。', '仅限18岁以上，凭护照入场。着装要求：优雅得体，谢绝运动装。阿迪达斯除外。'],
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
