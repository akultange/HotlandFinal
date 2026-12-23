// The five jobs the club is hiring for: everything that is said about each, and its picture. Each has a page of its own, so
// that nobody has to read about somebody else's work; an advertisement for one job leads straight to that page.
import type { ImageMetadata } from 'astro';
import artistsL from '../assets/roles/artists-l.webp';
import artistsM from '../assets/roles/artists-m.webp';
import bartendersL from '../assets/roles/bartenders-l.webp';
import bartendersM from '../assets/roles/bartenders-m.webp';
import hostessL from '../assets/roles/hostess-l.webp';
import hostessM from '../assets/roles/hostess-m.webp';
import managersL from '../assets/roles/managers-l.webp';
import managersM from '../assets/roles/managers-m.webp';
import waitersL from '../assets/roles/waiters-l.webp';
import waitersM from '../assets/roles/waiters-m.webp';

export interface Role {
  /** The address of its page: /artists/. */
  slug: string;
  /** As a heading names it, and as one person is called in the application the club reads. */
  all: string;
  one: string;
  /** What a search engine shows. */
  title: string;
  description: string;
  /** The first words on its page; on a computer, under the pointer on the first screen too. */
  lead: string;
  /** What the club gives: a line and what is behind it. Never a promise of pay or hours. */
  gives: [line: string, more: string][];
  needs: string[];
  steps: [name: string, text: string][];
  questions: { q: string; a: string }[];
  /** In the form: what the free line asks for; the kinds of number an artist marks. */
  about: string;
  kinds?: string[];
  picture: {
    small: ImageMetadata;
    large: ImageMetadata;
    alt: string;
    /** The middle of what matters, across and down, as a share of the picture. */
    focus: [x: number, y: number];
    /** Where the figure begins, down from the picture's edge: a raised hand, a head. A door never cuts it. */
    top: number;
    /** On a phone's first screen the job is a band across the picture: how much nearer, and what stands in it. */
    band: { zoom: number; focus: [x: number, y: number] };
    /** The detail the job's page comes closer to as it is read: a hand, a glass. */
    detail: [x: number, y: number];
  };
}

const NO_FILMING: [string, string] = [
  'Здесь никого не снимают',
  'Телефоны гостей запечатаны до конца вечера. Фото и видео в зале запрещены всем.',
];
const THE_LINE: [string, string] = ['Гость не переходит черту', 'Правила дома одни для всех, охрана рядом всю ночь.'];
const FIRST: [string, string] = [
  'С первого вечера',
  'Клуб только открывается: вы с нами с самого начала, а не на замену.',
];
const TEACH = (what: string): [string, string] => ['Научим сами', what];
const ANSWER: [string, string] = ['Анкета', 'Минута. Ответим в течение двух дней.'];
const MEET: [string, string] = ['Встреча', 'В клубе на Новом Арбате. Возьмите паспорт.'];
const EVENING: [string, string] = ['Первый вечер', 'Знакомство с командой и залом.'];
const PAY = {
  q: 'Какой график и оплата?',
  a: 'Клуб открыт каждую ночь, с {opens} до {closes}, {late}. График и оплату обсуждаем лично: у каждой роли они свои.',
};
const AGE = { q: 'С какого возраста?', a: 'С 18 лет, с паспортом. Правило одно для гостей и для команды.' };
const NO_EXPERIENCE = (a: string) => ({ q: 'Нужен ли опыт?', a });

export const roles: Role[] = [
  {
    slug: 'artists',
    all: 'Артистки шоу',
    one: 'Артистка шоу',
    title: 'Кастинг артисток шоу в клуб HOTLAND, Москва',
    description:
      'Танец, пилон, бурлеск, акробатика, вокал. Свет, музыка и костюм под каждый номер, сценическое имя, съёмка запрещена. Новый Арбат, 21.',
    lead: 'Свет, музыка и костюм под каждый номер. Выступать можно под сценическим именем.',
    gives: [
      ['Сценическое имя', 'Если своё вы хотите оставить себе. Анкету читает только менеджер.'],
      NO_FILMING,
      THE_LINE,
      FIRST,
    ],
    needs: [
      'Опыт сцены: танец, пилон, бурлеск, акробатика или вокал',
      'Фото или видео номера, хватит ссылки',
      '18 лет и паспорт',
    ],
    steps: [ANSWER, ['Просмотр', 'На сцене клуба. Возьмите форму, обувь и паспорт.'], EVENING],
    questions: [
      PAY,
      {
        q: 'Меня узнают?',
        a: 'Телефоны гостей остаются у входа, снимать в зале нельзя никому. На сцене можно выступать под сценическим именем, а анкету читает только менеджер.',
      },
      { q: 'А если гость переходит черту?', a: 'Не переходит. Правила дома одни для всех, охрана рядом всю ночь.' },
      AGE,
    ],
    about: 'Опыт, ссылка на фото или видео номера',
    kinds: ['Танец', 'Пилон', 'Бурлеск', 'Акробатика', 'Вокал'],
    picture: {
      small: artistsM,
      large: artistsL,
      alt: 'Артистка в чёрных перчатках на красном фоне: голова запрокинута, рука вытянута вверх',
      focus: [0.585, 0.42],
      top: 0.095,
      band: { zoom: 1.22, focus: [0.69, 0.601] },
      detail: [0.6, 0.156],
    },
  },
  {
    slug: 'hostess',
    all: 'Хостес',
    one: 'Хостес',
    title: 'Работа хостес в клубе HOTLAND, Москва',
    description:
      'Хостес в мужской клуб на Новом Арбате, 21. Опыт не обязателен, научим сами: важнее манеры и характер.',
    lead: 'Вы первой встречаете гостя, и по этой минуте он судит обо всём вечере.',
    gives: [TEACH('Опыт не обязателен. Манеры обязательны.'), FIRST, NO_FILMING, THE_LINE],
    needs: ['Манеры и характер', 'Внимание к людям', '18 лет и паспорт'],
    steps: [ANSWER, MEET, EVENING],
    questions: [
      NO_EXPERIENCE('Нет, научим сами. Важнее манеры и характер.'),
      PAY,
      { q: 'А если гость переходит черту?', a: 'Не переходит. Правила дома одни для всех, охрана рядом всю ночь.' },
      AGE,
    ],
    about: 'Пара слов о себе. Можно пропустить',
    picture: {
      small: hostessM,
      large: hostessL,
      alt: 'Хостес в чёрном атласном платье и длинных перчатках, рядом вертикальная линия красного света',
      focus: [0.515, 0.339],
      top: 0.058,
      band: { zoom: 1.56, focus: [0.525, 0.168] },
      detail: [0.66, 0.717],
    },
  },
  {
    slug: 'waiters',
    all: 'Официанты',
    one: 'Официант',
    title: 'Работа официантом в клубе HOTLAND, Москва',
    description: 'Официанты в мужской клуб на Новом Арбате, 21. Научим сами: важнее внимание и такт.',
    lead: 'Хорошего официанта гость почти не замечает и всегда запоминает.',
    gives: [TEACH('Важнее внимание и такт.'), FIRST, NO_FILMING, THE_LINE],
    needs: ['Внимание и такт', 'Аккуратность', '18 лет и паспорт'],
    steps: [ANSWER, MEET, EVENING],
    questions: [NO_EXPERIENCE('Нет, научим сами. Важнее внимание и такт.'), PAY, AGE],
    about: 'Опыт или пара слов о себе. Можно пропустить',
    picture: {
      small: waitersM,
      large: waitersL,
      alt: 'Официант в профиль с серебряным подносом и бокалами шампанского у бетонной стены',
      focus: [0.57, 0.386],
      top: 0.093,
      band: { zoom: 1.26, focus: [0.485, 0.212] },
      detail: [0.74, 0.521],
    },
  },
  {
    slug: 'bartenders',
    all: 'Бармены',
    one: 'Бармен',
    title: 'Работа барменом в клубе HOTLAND, Москва',
    description: 'Бармены в мужской клуб на Новом Арбате, 21. Барная стойка здесь вторая сцена.',
    lead: 'Барная стойка здесь вторая сцена, и на неё тоже смотрят.',
    gives: [TEACH('Важнее манеры и характер.'), FIRST, NO_FILMING, THE_LINE],
    needs: ['Манеры и характер', 'Любовь к точной работе', '18 лет и паспорт'],
    steps: [ANSWER, MEET, EVENING],
    questions: [NO_EXPERIENCE('Нет, научим сами. Важнее манеры и характер.'), PAY, AGE],
    about: 'Опыт или пара слов о себе. Можно пропустить',
    picture: {
      small: bartendersM,
      large: bartendersL,
      alt: 'Бармен в чёрной рубашке льёт тонкую струю из шейкера в бокал',
      focus: [0.55, 0.436],
      top: 0.083,
      band: { zoom: 1.34, focus: [0.565, 0.421] },
      detail: [0.5, 0.925],
    },
  },
  {
    slug: 'managers',
    all: 'Менеджеры зала',
    one: 'Менеджер зала',
    title: 'Работа менеджером зала в клубе HOTLAND, Москва',
    description: 'Менеджеры зала в мужской клуб на Новом Арбате, 21. Нужны опыт в зале и спокойный голос.',
    lead: 'Менеджер видит весь зал сразу и держит вечер в руках.',
    gives: [['Весь зал ваш', 'Свет, звук, столы, люди: последний обход за вами.'], FIRST, NO_FILMING, THE_LINE],
    needs: ['Опыт в зале', 'Спокойный голос', '18 лет и паспорт'],
    steps: [ANSWER, MEET, EVENING],
    questions: [NO_EXPERIENCE('Да, менеджеру нужен опыт в зале.'), PAY, AGE],
    about: 'Где и кем вы работали',
    picture: {
      small: managersM,
      large: managersL,
      alt: 'Менеджер зала в сером двубортном костюме на тёмно-красном фоне',
      focus: [0.48, 0.398],
      top: 0.095,
      band: { zoom: 1.3, focus: [0.48, 0.218] },
      detail: [0.34, 0.639],
    },
  },
];

/** How tall a job's picture is for its width. */
export const ratio = ({ picture: { large } }: Role) => (large.height / large.width).toFixed(4);
