// The overlines (2026-12-14, styles/typeset.css .ovl; Gio: "use overline, all caps, but not overuse it"): over a
// section's heading, a word or two that says what the section is, so the eye finds where each part of a page starts.
// One per section heading and never over a page's name. Written here as words (the stylesheet sets them in small
// spaced capitals; a screen reader and a search engine read them as written). The club's own words, never a number,
// never the heading said again.
import type { L } from './i18n';

export const ovl = {
  program: { ru: 'Ближайшие вечера', en: 'Coming nights', zh: '近期夜场' },        // home: «Афиша»
  residents: { ru: 'Труппа', en: 'The troupe', zh: '演出阵容' },                    // home: «Резиденты»
  parties: { ru: 'Праздники', en: 'Celebrations', zh: '庆典' },                      // «Ваш праздник, ваш сценарий»
  rules: { ru: 'Перед визитом', en: 'Before you come', zh: '到访须知' },              // «Правила дома»
  nightly: { ru: 'Каждую ночь', en: 'Every night', zh: '每晚' },                     // Афиша: «Ночь в четырёх актах»
  hookah: { ru: 'Антракт', en: 'Intermission', zh: '幕间' },                         // Меню: «Кальянная»
  films: { ru: 'Видео', en: 'Video', zh: '视频' },                                   // Медиа: «Фильмы ночи»
  zones: { ru: 'Где сесть', en: 'Where to sit', zh: '座位选择' },                     // Членство: «Зоны клуба»
  faq: { ru: 'Перед анкетой', en: 'Before you apply', zh: '申请之前' },               // Работа: «Вопросы и ответы»
  apply: { ru: 'Конфиденциально', en: 'In confidence', zh: '严格保密' },              // Работа: «Отправить анкету»
  backstage: { ru: 'Команда', en: 'The team', zh: '团队' },                          // «За кулисами»
  casting: { ru: 'Вакансии', en: 'Now hiring', zh: '招聘中' },                        // «Собираем первый состав»
  included: { ru: 'Под ключ', en: 'All arranged', zh: '全程安排' },                   // a party's page: «Что входит»
  card: { ru: 'Карта гостя', en: 'The club card', zh: '会员卡' },                     // a party's page: «Членство в клубе»
  request: { ru: 'Ответим лично', en: 'A personal reply', zh: '专人回复' },           // a party's page: «Заявка»
  club: { ru: 'О клубе', en: 'The club', zh: '关于俱乐部' },
  visit: { ru: 'Контакты', en: 'Contact', zh: '联系方式' },                          // «Как нас найти»                          // О нас: «Частная территория»
} satisfies Record<string, L>;
