// The words that are the same on every page. What is said about each job: roles.ts.

/** What a search engine and a link's preview show for the first page. */
export const head = {
  title: 'Работа и кастинг в клубе HOTLAND, Москва',
  description:
    'Мужской клуб HOTLAND на Новом Арбате, 21 собирает первый состав: артистки шоу, хостес, официанты, бармены, менеджеры зала. Анкета на минуту, ответ в течение двух дней.',
  card: 'Собираем первый состав',
};

/** Who the club is, in as few words as it takes, for whoever comes from an advertisement and has never heard of it. */
export const club = {
  what: ['Новый мужской клуб', 'и\u00a0караоке'],
  where: '{street}',
};

/** The first screen. */
export const choice = {
  title: 'Собираем первый\u00a0состав',
  ask: 'Выберите свою роль', // said to a screen reader
  /** Beside the street, where the screen is wide: the button down to the jobs, and what it takes. */
  go: 'Выбрать роль',
  takes: 'Анкета на минуту, ответ в\u00a0течение двух дней',
};

/** The headings of a job's page, and the line of facts under its first words. */
export const job = {
  back: 'Все роли',
  facts: [
    ['Где', '{street}'],
    ['Когда', 'Каждую ночь, с\u00a0{opens}'],
    ['Ответ', 'В течение двух дней'],
  ],
  gives: 'Что даёт клуб',
  needs: 'Что нужно',
  steps: 'Как всё проходит',
  questions: 'Вопросы и ответы',
  others: 'Другие роли',
};

export const form = {
  title: 'Анкета',
  text: 'Её читает только менеджер клуба. Обязательны имя и телефон.',
  kinds: 'Ваш жанр',
  name: 'Имя',
  phone: 'Телефон',
  reply: 'Где удобнее ответить',
  ways: ['Telegram', 'WhatsApp', 'Звонок'],
  about: 'О себе',
  consent: 'Даю [согласие на обработку персональных данных]', // [the document's name]
  send: 'Отправить анкету',
  sending: 'Отправляем…',
  needName: 'Как вас зовут?',
  needPhone: 'Оставьте телефон: по нему ответит менеджер.',
  needConsent: 'Отметьте согласие на обработку данных.',
  sentTitle: 'Анкета у нас',
  sentText: 'Ответим в течение двух дней. Ваш номер видят только менеджеры клуба.',
  copy: 'Это копия страницы для просмотра: анкета никуда не отправлена.',
  failTitle: 'Анкета не ушла',
  failText: 'Всё, что вы написали, на месте. Отправьте ещё раз или напишите нам в Telegram.',
  again: 'Отправить ещё раз',
};

export const footer = {
  guests: 'Вы гость?',
  main: 'Главный сайт клуба',
  hours: 'Время работы',
  apply: 'Заполнить анкету',
  address: 'Адрес',
  reach: 'Связаться',
  legal: 'Политика конфиденциальности',
};

/** What stands on the page's own controls. */
export const ui = {
  about: 'Работа в клубе',
  apply: 'Заполнить анкету',
  telegram: 'Telegram',
  call: 'Позвонить',
  skip: 'К содержанию',
  home: 'HOTLAND: все роли',
};

/** The first words of a message to the club's Telegram: they are there when the chat opens. */
export const hello = (one?: string) =>
  one
    ? `Здравствуйте! Пишу по поводу работы в клубе: ${one.toLowerCase()}.`
    : 'Здравствуйте! Пишу по поводу работы в клубе.';
