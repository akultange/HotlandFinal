// The pages' texts in the three languages, with the prices, the nights and the pictures they name (public/media). The
// club's address, hours and links are in site.ts; the interface's own words in i18n.ts; the legal pages in legal.ts.
import { say, type L, type Lang } from './i18n';
import type { IconName } from './icons';
import eventsData from './events.json';
// the club's hours, from site.ts: the doors, the last act and the hours the copy quotes are its usual night
import { site, usualNight, hoursOther } from './site';

/** A file in /public/media. */
export const media = (file: string) => `/media/${file}`;

type Shot = { img: string; alt: L };

/* ---------- Manifesto and house rules ---------- */

export const manifesto = {
  title: { ru: 'Город остаётся за дверью', en: 'The city stays outside', zh: '城市留在门外' } as L,
};

export const houseRulesTitle: L = { ru: 'Правила дома', en: 'House rules', zh: '场内规则' };
/** A short name for each house rule (О нас, the home page). */
export const houseRuleNames: L[] = [
  { ru: 'Без съёмки', en: 'No cameras', zh: '禁止拍摄' },
  { ru: 'Конфиденциальность', en: 'Confidentiality', zh: '保密' },
  { ru: 'Свой менеджер', en: 'Your own manager', zh: '专属经理' },
  { ru: '18+ и дресс-код', en: '18+ and dress code', zh: '18+与着装要求' },
];
export const houseRules: L[] = [
  {
    ru: 'Фото и видео в зале запрещены. Без исключений.',
    en: 'No photos or video inside. No exceptions.',
    zh: '场内禁止拍照和录像，没有例外。',
  },
  {
    ru: 'Кто был и что было, остаётся за этой дверью.',
    en: 'Who was here and what happened stays behind this door.',
    zh: '谁来过、发生过什么，都留在这扇门内。',
  },
  {
    ru: 'Личный менеджер встречает у двери и ведёт вас весь вечер.',
    en: 'A personal manager meets you at the door and looks after you all night.',
    zh: '专属经理在门口迎接，并全程陪同您整晚。',
  },
  {
    ru: 'Вход строго 18+, с паспортом. Дресс-код: элегантно, без\u00a0спортивного.',
    en: 'Strictly 18+, with ID. Dress code: smart, no sportswear.',
    zh: '仅限18岁以上，凭护照入场。着装要求：优雅得体，谢绝运动装。',
  },
];

/* ---------- One night in four acts ---------- */

type Act = { time: string; title: L; text: L; img: string; alt: L };

export const night = {
  title: { ru: 'Ночь в\u00a0четырёх актах', en: 'A\u00a0night in\u00a0four acts', zh: '四幕之夜' } as L,
  acts: [
    {
      time: usualNight.open,
      title: { ru: 'Двери и ужин', en: 'Doors and dinner', zh: '开门与晚餐' },
      text: {
        ru: 'Менеджер встречает у двери и провожает к столу. Вечер начинается с ужина.',
        en: 'Your manager meets you at the door and sees you to your table. The evening starts with dinner.',
        zh: '经理在门口迎接，引您入座。夜晚从晚餐开始。',
      },
      img: 'ink-doors.webp',
      alt: {
        ru: 'Рисунок тушью: хостес в чёрном платье стоит в открытых дверях клуба и улыбается',
        en: 'An ink drawing: the hostess in a black dress stands in the open doors of the club and smiles',
        zh: '水墨画：身着黑色礼服的女接待站在敞开的俱乐部门口，面带微笑',
      },
    },
    {
      time: '23:30',
      title: { ru: 'Первое шоу', en: 'The first show', zh: '第一场演出' },
      text: {
        ru: 'Гаснет свет, открывается занавес. Шоу-балет, бурлеск, акробатика под потолком и живой голос.',
        en: 'The lights go down and the curtain opens. The dance show, burlesque, aerial work under the ceiling and live vocals.',
        zh: '灯光渐暗，大幕拉开。舞蹈秀、滑稽歌舞、高空杂技与现场演唱。',
      },
      img: 'ink-eclipse.webp',
      alt: {
        ru: 'Рисунок тушью: трое танцоров на сцене перед огромным белым кругом света, у их ног красный дым',
        en: 'An ink drawing: three dancers on stage before a huge white disc of light, red smoke at their feet',
        zh: '水墨画：舞台上的三位舞者，身后是一轮巨大的白光，脚边红烟弥漫',
      },
    },
    {
      time: '01:30',
      title: { ru: 'Второе шоу', en: 'The second show', zh: '第二场演出' },
      text: {
        ru: 'Другая программа для тех, кто остался. Свет ниже, номера смелее.',
        en: 'A different programme for those who stay. Lower light, bolder acts.',
        zh: '为留下的客人准备的另一套节目。灯光更暗，表演更大胆。',
      },
      img: 'ink-night3.webp',
      alt: {
        ru: 'Рисунок тушью: артистка в чёрном платье с кристаллами смотрит исподлобья прямо на вас, красные губы',
        en: 'An ink drawing: an artist in a black dress scattered with crystals looks straight at you from under her brows, red lips',
        zh: '水墨画：身着缀满水晶黑裙的艺人微微低头，直视着您，红唇',
      },
    },
    {
      time: usualNight.close,
      title: { ru: 'До утра', en: 'Until morning', zh: '直到清晨' },
      text: {
        ru: 'Караоке, отдельные кабинеты и бар до закрытия. Машину вызовем мы.',
        en: 'Karaoke, the private rooms and the bar until closing. We will call your car.',
        zh: '卡拉OK、私人包间和酒吧，营业至打烊。我们为您叫车。',
      },
      img: 'ink-morning.webp',
      alt: {
        ru: 'Рисунок тушью: под утро девушка в платье с блёстками улыбается, в одной руке у неё бокал, в другой туфля; лампы ещё горят, а в окне уже светло',
        en: 'An ink drawing: towards morning a woman in a sequin dress smiles, a glass in one hand and her shoe in the other; the lamps still burn and the window is already light',
        zh: '水墨画：清晨将至，身着亮片裙的女子面带微笑，一手举杯，一手提着高跟鞋，灯还亮着，窗外却已发白',
      },
    },
  ] as Act[],
};

/* ---------- Events ---------- */

/** A night's name: Latin letters in every language, unless a language is given its own. */
type NightName = { ru: string; en: string; zh?: string };
/** A night on the Афиша: its drawing (img), its name, and what part of the drawing its poster keeps in view (pos; docs/content.md). */
export type Event = { slug: string; date: string; title: NightName; pos?: string } & Shot;

/** The nights ahead. */
export const events: Event[] = eventsData.coming;

/** What stands in the posters' place while no special night is on the list. */
export const noNights = (lang: Lang) => {
  const [first, second] = site.showTimes;
  return say(
    lang,
    `Новых особых вечеров пока нет. Шоу-программа каждую ночь в ${first} и ${second}.`,
    `No special nights on the list yet. The show runs every night at ${first} and ${second}.`,
    `暂时还没有新的特别之夜。演出每晚${first}和${second}开始。`,
  );
};

/** Nights that have been, for the photographs taken on them: gallery.ts finds them by the night's slug. */
export const pastEvents: Pick<Event, 'slug' | 'date' | 'title'>[] = eventsData.past;

/* ---------- Membership: three cards, five zones ---------- */

export const membership = {
  lead: {
    ru: 'Три карты клуба: стол в зале, ложа у сцены или отдельный кабинет. Выберите карту, остальное сделает менеджер.',
    en: 'Three club cards: a table in the main room, a booth by the stage or a private room. Choose a card; your manager arranges the rest.',
    zh: '三种俱乐部会员卡：大厅桌位、舞台边包厢或私人包间。选择一张卡，其余由经理安排。',
  } as L,
  request: { ru: 'Запросить карту', en: 'Request a card', zh: '申请会员卡' } as L,
  /** the drawing on the page's first screen */
  shot: {
    img: 'ink-whisky.webp',
    alt: {
      ru: 'Рисунок тушью. Гранёный бокал виски с крупным льдом, над ним вьётся дым, позади красная полоса света',
      en: 'An ink drawing. A cut-glass tumbler of whisky with one large piece of ice, smoke curling up from it, a red line of light behind',
      zh: '水墨画。一只雕花威士忌酒杯，杯中一块大冰，烟雾袅袅升起，后方一道红光',
    },
  } as Shot,
};

/** The three cards. Their names read like the age on a bottle; `id` is what a request's link calls them (Book.astro). */
export const tiers: { id: string; name: L; sub: L; items: L[] }[] = [
  {
    id: '12',
    name: { ru: 'Выдержка 12', en: 'Aged 12', zh: '陈酿 12' },
    sub: { ru: 'Стол в зале', en: 'A table in the main room', zh: '大厅桌位' },
    items: [
      { ru: 'Бутылка на выбор и закуски', en: 'A bottle of your choice and snacks', zh: '任选一瓶酒水及小食' },
      { ru: 'Места с видом на сцену', en: 'Seats facing the stage', zh: '正对舞台的座位' },
      { ru: 'Встреча у двери', en: 'Met at the door', zh: '门口迎接' },
    ],
  },
  {
    id: '18',
    name: { ru: 'Выдержка 18', en: 'Aged 18', zh: '陈酿 18' },
    sub: { ru: 'Ложа у сцены', en: 'A booth by the stage', zh: '舞台边包厢' },
    items: [
      { ru: 'Ужин-сет на каждого гостя', en: 'A dinner set for every guest', zh: '每位宾客一份晚餐套餐' },
      { ru: 'Две бутылки на выбор', en: 'Two bottles of your choice', zh: '任选两瓶酒水' },
      { ru: 'Номер у вашей ложи', en: 'A performance at your booth', zh: '包厢前专属表演' },
    ],
  },
  {
    id: '25',
    name: { ru: 'Выдержка 25', en: 'Aged 25', zh: '陈酿 25' },
    sub: { ru: 'Отдельный кабинет на всю ночь', en: 'A private room for the whole night', zh: '整晚私人包间' },
    items: [
      {
        ru: 'Ужин от шефа и шампанское без ограничений',
        en: 'Chef’s dinner and unlimited champagne',
        zh: '主厨晚餐与畅饮香槟',
      },
      { ru: 'Своё шоу в вашем кабинете', en: 'A show of your own in your room', zh: '包间内专属演出' },
      { ru: 'Личный менеджер на весь вечер', en: 'Your own manager for the whole night', zh: '整晚专属经理' },
    ],
  },
];

/** The club's zones (the membership page). `book`: what the booking opens with (bookingTypes); `cta`: that link's words. */
export const zones: ({
  title: L;
  text: L;
  book: 'table' | 'booth' | 'room' | 'karaoke' | 'lounge';
  cta: L;
} & Shot)[] = [
  {
    book: 'table',
    cta: { ru: 'Забронировать', en: 'Book', zh: '预订' },
    title: { ru: 'Стол в зале', en: 'A table in the main room', zh: '大厅桌位' },
    text: {
      ru: 'Главный зал. Вся сцена перед вами.',
      en: 'The main room. The whole stage in front of you.',
      zh: '主厅。整个舞台尽在眼前。',
    },
    img: 'ink-table.webp',
    alt: {
      ru: 'Рисунок тушью. Стол у сцены: шампанское в ведре со льдом и бокал, над ними красный свет',
      en: 'An ink drawing. A table by the stage: champagne in an ice bucket and a flute, red light above them',
      zh: '水墨画。舞台边的桌位：冰桶里的香槟与香槟杯，上方是一片红光',
    },
  },
  {
    book: 'booth',
    cta: { ru: 'Забронировать', en: 'Book', zh: '预订' },
    title: { ru: 'Ложа у сцены', en: 'A booth by the stage', zh: '舞台边包厢' },
    text: {
      ru: 'Ближе к сцене только артистки.',
      en: 'Only the artists are closer to the stage.',
      zh: '比这里更靠近舞台的，只有艺人。',
    },
    img: 'ink-stage-singer.webp',
    alt: {
      ru: 'Рисунок тушью. Певица в длинном платье на сцене, над ней лучи прожекторов',
      en: 'An ink drawing. A singer in a long gown on the stage, beams of light above her',
      zh: '水墨画。身着长裙的歌手站在舞台上，头顶是一道道聚光灯',
    },
  },
  {
    book: 'room',
    cta: { ru: 'Забронировать', en: 'Book', zh: '预订' },
    title: { ru: 'Отдельный кабинет', en: 'A private room', zh: '私人包间' },
    text: {
      ru: 'Дверь закрыта. Вечер ваш.',
      en: 'The door is closed. The evening is yours.',
      zh: '门已关上。夜晚属于您。',
    },
    img: 'ink-sofa.webp',
    alt: {
      ru: 'Рисунок тушью. Отдельный кабинет: девушка на красном бархатном диване под большой лампой',
      en: 'An ink drawing. A private room: a woman on a red velvet sofa under a large lamp',
      zh: '水墨画。私人包间：一位女子坐在大台灯下的红色天鹅绒沙发上',
    },
  },
  {
    book: 'karaoke',
    cta: { ru: 'Забронировать', en: 'Book', zh: '预订' },
    title: { ru: 'Караоке-зал', en: 'A karaoke room', zh: '卡拉OK包间' },
    text: {
      ru: 'Зал только для вашей компании. Плейлист ваш.',
      en: 'A room for your company only. The playlist is yours.',
      zh: '只属于您和朋友的包间。歌单由您决定。',
    },
    img: 'ink-singer.webp',
    alt: {
      ru: 'Рисунок тушью. Певица с закрытыми глазами у винтажного микрофона',
      en: 'An ink drawing. A singer, her eyes closed, at a vintage microphone',
      zh: '水墨画。歌手闭着双眼，站在复古麦克风前',
    },
  },
  {
    book: 'lounge',
    cta: { ru: 'Забронировать', en: 'Book', zh: '预订' },
    title: { ru: 'Паровые коктейли', en: 'Steam cocktails', zh: '蒸汽鸡尾酒' },
    text: {
      ru: 'Диваны и мягкий свет между двумя шоу.',
      en: 'Sofas and low light between the two shows.',
      zh: '两场演出之间，沙发与柔和的灯光。',
    },
    img: 'ink-hookah.webp',
    alt: {
      ru: 'Рисунок тушью. Девушка в красном кресле выдыхает густой пар',
      en: 'An ink drawing. A woman in a red armchair breathes out a cloud of steam',
      zh: '水墨画。一位女子坐在红色扶手椅上，吐出一团蒸汽',
    },
  },
];

/* ---------- Parties ---------- */

export const parties = {
  title: {
    ru: 'Ваш праздник, <em>ваш\u00a0сценарий</em>',
    en: 'Your party, <em>your\u00a0script</em>',
    zh: '您的庆典，<em>由您编排</em>',
  } as L,
  included: [
    { ru: 'Банкетное меню нашей кухни', en: 'A banquet menu from our kitchen', zh: '我们厨房的宴会菜单' },
    {
      ru: 'Напитки пакетом, без счёта за каждый бокал',
      en: 'Drinks as a package, no bill for every glass',
      zh: '酒水套餐，无需逐杯结账',
    },
    { ru: 'Шоу-программа под ваш повод', en: 'A show made for your occasion', zh: '为您的庆典量身定制的演出' },
    {
      ru: 'Личный менеджер от первого звонка до машины домой',
      en: 'Your own manager, from the first call to the car home',
      zh: '从第一通电话到送您上车回家的专属经理',
    },
  ] as L[],
  cta: { ru: 'Оставить заявку', en: 'Enquire', zh: '提交咨询' } as L,
};

/** What can be ticked on an occasion's page. The booking takes the ticked ones along, a word each (Book.astro): a guest reads them in
 *  their own language, the managers in Russian. */
export const wishes = {
  guests: { ru: 'гости', en: 'guests', zh: '宾客' },
  date: { ru: 'дата', en: 'date', zh: '日期' },
  table: { ru: 'стол', en: 'table', zh: '桌位' },
  hall: { ru: 'зал', en: 'the whole room', zh: '包厅' },
  stage: { ru: 'сцена', en: 'stage', zh: '舞台' },
  rooms: { ru: 'кабинеты', en: 'private rooms', zh: '私人包间' },
  menu: { ru: 'меню', en: 'menu', zh: '菜单' },
  bar: { ru: 'бар', en: 'bar', zh: '酒水' },
  show: { ru: 'шоу', en: 'show', zh: '演出' },
  cake: { ru: 'торт', en: 'cake', zh: '蛋糕' },
  music: { ru: 'музыка', en: 'music', zh: '音乐' },
  surprise: { ru: 'сюрприз', en: 'surprise', zh: '惊喜' },
  bill: { ru: 'счёт', en: 'one invoice', zh: '统一账单' },
} satisfies Record<string, L>;
/** A point of the evening, to tick: its sign, its name and the line under it. */
type Point = { key: keyof typeof wishes; icon: IconName; name: L; text: L };

/** An occasion: its card in the choice of parties (Parties.astro) and its own page (membership/[occasion].astro). */
export type Occasion = {
  slug: 'birthday' | 'bachelor' | 'corporate' | 'hire';
  title: L;
  text: L;
  /** its film, drawn in ink (tools/ink), once there is one; the film’s first drawing; and what they show */
  film?: string;
  still: string;
  filmAlt: L;
  /** its page's other drawing */
  other: Shot;
  /** the evening, point by point */
  plan: Point[];
  /** words of its own in place of the common ones (`evening`); its page opens with its other drawing */
  own?: Evening;
};
/** What an occasion's page says round the points: the line over its name («HOTLAND // » and `slug`), the red line under it, its lead, the
 *  words over the points and what to do with them (`hint`), the words at their foot, and the button. A page whose points earn something
 *  (`prize`, with the words before it) counts them instead. */
type Evening = { slug?: string; sub: L; lead?: L; run: L; hint?: L; end?: L; prize?: { k: L; name: L }; cta: L };

export const evening: Evening = {
  sub: { ru: 'Ваш праздник, ваш сценарий', en: 'Your party, your script', zh: '您的庆典，由您编排' },
  run: { ru: 'Сценарий вечера', en: 'The script for the evening', zh: '当晚安排' },
  hint: { ru: 'Отметьте, что нужно', en: 'Tick what you need', zh: '请勾选所需项目' },
  end: { ru: 'Остальное сделает менеджер', en: 'Your manager arranges the rest', zh: '其余由经理安排' },
  cta: parties.cta,
};

// the points most of them share
const guests = (name: L): Point => ({
  key: 'guests',
  icon: 'people',
  name,
  text: { ru: 'Скажите, сколько вас будет', en: 'Tell us how many of you there will be', zh: '告诉我们共有几位' },
});
const [firstShow, secondShow] = site.showTimes;
const date: Point = {
  key: 'date',
  icon: 'calendar',
  name: { ru: 'Дата и время', en: 'Date and time', zh: '日期与时间' },
  text: {
    ru: `Первое шоу в ${firstShow}, второе в ${secondShow}`,
    en: `The first show is at ${firstShow}, the second at ${secondShow}`,
    zh: `第一场演出${firstShow}，第二场${secondShow}`,
  },
};
const banquet: Point = {
  key: 'menu',
  icon: 'layers',
  name: { ru: 'Банкет', en: 'Banquet', zh: '宴会' },
  text: { ru: 'Банкетное меню нашей кухни', en: 'A banquet menu from our kitchen', zh: '我们厨房的宴会菜单' },
};
const drinks = (name: L): Point => ({
  key: 'bar',
  icon: 'glass',
  name,
  text: {
    ru: 'Пакетом, без счёта за каждый бокал',
    en: 'As a package, no bill for every glass',
    zh: '套餐形式，无需逐杯结账',
  },
});

export const occasions: Occasion[] = [
  {
    slug: 'birthday',
    title: { ru: 'День рождения', en: 'Birthday', zh: '生日' },
    text: {
      ru: 'Торт выносят на сцену, артистки поздравляют виновника. Музыку выбираете вы.',
      en: 'The cake comes out on stage and the artists toast the guest of honour. You choose the music.',
      zh: '蛋糕被送上舞台，艺人们为寿星献上祝福。音乐由您挑选。',
    },
    film: 'ink-pty-birthday.mp4',
    still: 'ink-pty-birthday.webp',
    filmAlt: {
      ru: 'Рисунок тушью. День рождения: мужчина в чёрном костюме на изогнутом красном бархатном диване, официант ставит перед ним чёрный торт с бенгальским огнём, две гостьи аплодируют',
      en: 'An ink drawing. Birthday: a man in a black suit on the curved red velvet booth, a waiter sets a black cake with a sparkler before him, two guests applaud',
      zh: '水墨画。生日：身穿黑西装的男子坐在弧形红色天鹅绒卡座上，侍者把插着烟花棒的黑色蛋糕放到他面前，两位女宾鼓掌',
    },
    other: {
      img: 'ink-glove.webp',
      alt: {
        ru: 'Рисунок тушью. Рука в чёрной перчатке с браслетом поднимает бокал шампанского, за ней красные огни бара',
        en: 'An ink drawing. A hand in a black glove, a bracelet at its wrist, raises a champagne coupe, the red lights of the bar behind it',
        zh: '水墨画。戴着手镯的黑手套举起一杯香槟，身后是酒吧的红色灯光',
      },
    },
    plan: [
      guests({ ru: 'Гости', en: 'Guests', zh: '宾客' }),
      date,
      {
        key: 'table',
        icon: 'table',
        name: { ru: 'Стол или кабинет', en: 'A table or a room', zh: '桌位或包间' },
        text: {
          ru: 'Стол в зале, ложа у сцены или отдельный кабинет',
          en: 'A table in the main room, a booth by the stage or a private room',
          zh: '大厅桌位、舞台边包厢或私人包间',
        },
      },
      banquet,
      drinks({ ru: 'Напитки', en: 'Drinks', zh: '酒水' }),
      {
        key: 'cake',
        icon: 'gift',
        name: { ru: 'Торт', en: 'The cake', zh: '蛋糕' },
        text: {
          ru: 'На сцене, с поздравлением артисток',
          en: 'On stage, with a toast from the artists',
          zh: '在舞台上，由艺人献上祝福',
        },
      },
      {
        key: 'music',
        icon: 'note',
        name: { ru: 'Музыка', en: 'Music', zh: '音乐' },
        text: { ru: 'Плейлист ваш', en: 'The playlist is yours', zh: '歌单由您决定' },
      },
    ],
  },
  {
    slug: 'bachelor',
    title: { ru: 'Мальчишник', en: 'Bachelor party', zh: '单身派对' },
    text: {
      ru: 'Отдельный кабинет и программа для жениха, в конце машина до дома. Без фото и видео.',
      en: 'A private room and a programme for the groom, then a car home. No photos, no video.',
      zh: '私人包间和为新郎准备的节目，结束后专车送回家。谢绝拍照和录像。',
    },
    film: 'ink-pty-bachelor.mp4',
    still: 'ink-pty-bachelor.webp',
    filmAlt: {
      ru: 'Рисунок тушью. Мальчишник: мужчина в чёрном костюме у мраморной стойки бара чокается виски с друзьями, все смеются, за стойкой светятся полки с бутылками',
      en: 'An ink drawing. Bachelor party: a man in a black suit at the marble bar clinks whisky glasses with his friends, all of them laughing, the shelves of bottles glowing behind the bar',
      zh: '水墨画。单身派对：身穿黑西装的男子在大理石吧台边与朋友们碰杯威士忌，大家都在笑，吧台后的酒架亮着光',
    },
    other: {
      img: 'ink-bachelor.webp',
      alt: {
        ru: 'Рисунок тушью. Мужчины в костюмах, спиной к нам, входят в высокие двери клуба. Над дверями красное полотнище с буквой H',
        en: 'An ink drawing. Men in suits, their backs to us, walk into the club’s tall doorway. Over the doors hangs a red banner with the letter H',
        zh: '水墨画。几位西装男士背对着我们，走向俱乐部高大的门口。门上悬着印有字母H的红色旗帜',
      },
    },
    plan: [
      {
        key: 'guests',
        icon: 'people',
        name: { ru: 'Сформировать братство', en: 'Form the brotherhood', zh: '组建兄弟团' },
        text: {
          ru: 'Укажите состав команды и пригласите друзей',
          en: 'Name your team and invite your friends',
          zh: '确定成员，邀请朋友',
        },
      },
      {
        key: 'table',
        icon: 'table',
        name: { ru: 'Выбрать точку сбора', en: 'Choose the meeting point', zh: '选定集合点' },
        text: {
          ru: 'Забронируйте стол на интерактивной карте клуба',
          en: 'Book a table on the interactive map of the club',
          zh: '在俱乐部互动地图上预订桌位',
        },
      },
      {
        key: 'date',
        icon: 'clock',
        name: { ru: 'Синхронизировать время', en: 'Synchronise the time', zh: '同步时间' },
        text: {
          ru: 'Определите дату и время миссии',
          en: 'Set the date and the time of the mission',
          zh: '确定任务的日期与时间',
        },
      },
      {
        key: 'menu',
        icon: 'layers',
        name: { ru: 'Сформировать инвентарь', en: 'Assemble the inventory', zh: '备齐装备' },
        text: {
          ru: 'Подберите блюда, напитки и дополнительные услуги',
          en: 'Choose the dishes, the drinks and the extra services',
          zh: '挑选菜品、酒水与附加服务',
        },
      },
      {
        key: 'show',
        icon: 'star',
        name: { ru: 'Активировать перформанс', en: 'Activate the performance', zh: '启动演出' },
        text: {
          ru: 'Выберите шоу-программу для вашей команды',
          en: 'Choose the show for your team',
          zh: '为您的团队挑选演出节目',
        },
      },
      {
        key: 'music',
        icon: 'sound',
        name: { ru: 'Задать частоту', en: 'Set the frequency', zh: '设定频率' },
        text: {
          ru: 'Настройте музыкальную атмосферу ночи',
          en: 'Tune the music of the night',
          zh: '调好今夜的音乐氛围',
        },
      },
      {
        key: 'surprise',
        icon: 'lock',
        name: { ru: 'Разблокировать секретный сценарий', en: 'Unlock the secret script', zh: '解锁秘密剧本' },
        text: {
          ru: 'Закажите индивидуальный сюрприз для жениха',
          en: 'Order a surprise made for the groom',
          zh: '为新郎定制一份专属惊喜',
        },
      },
    ],
    own: {
      slug: 'Campaign',
      sub: { ru: 'Миссия: братство', en: 'Mission: brotherhood', zh: '任务：兄弟情' },
      lead: {
        ru: 'Соберите своих. Определите координаты. Создайте собственный сценарий ночи.',
        en: 'Gather your own. Set the coordinates. Write your own script for the night.',
        zh: '召集您的兄弟。确定坐标。写下属于自己的夜晚剧本。',
      },
      run: { ru: 'Прогресс миссии', en: 'Mission progress', zh: '任务进度' },
      prize: {
        k: { ru: 'Награда:', en: 'Reward:', zh: '奖励：' },
        name: { ru: 'Статус «Братство»', en: '“Brotherhood” status', zh: '“兄弟”身份' },
      },
      cta: { ru: 'Начать миссию', en: 'Start the mission', zh: '开始任务' },
    },
  },
  {
    slug: 'corporate',
    title: { ru: 'Корпоратив', en: 'Corporate night', zh: '公司聚会' },
    text: {
      ru: 'Закрытый зал, банкет и шоу-программа для команды. Один счёт на компанию.',
      en: 'A room closed to other guests, a banquet and a show for your team. One invoice for the company.',
      zh: '不对外开放的大厅、宴会和为团队准备的演出。整个公司一张账单。',
    },
    film: 'ink-pty-corporate.mp4',
    still: 'ink-pty-corporate.webp',
    filmAlt: {
      ru: 'Рисунок тушью. Корпоратив: мужчина в чёрном костюме во главе длинного банкетного стола поднимает бокал, гости поднимают бокалы в ответ; свечи на красной дорожке, кресла с высокими спинками, люстра',
      en: 'An ink drawing. Corporate night: a man in a black suit at the head of a long banquet table raises his glass and the guests raise theirs; candles on the red runner, high-backed chairs, a chandelier',
      zh: '水墨画。公司聚会：身穿黑西装的男子站在长长的宴会桌首举杯，宾客们举杯回应；红色桌旗上点着蜡烛，高背椅，吊灯',
    },
    other: membership.shot,
    plan: [
      guests({ ru: 'Команда', en: 'The team', zh: '团队' }),
      date,
      {
        key: 'hall',
        icon: 'lock',
        name: { ru: 'Закрытый зал', en: 'A room of your own', zh: '专属大厅' },
        text: { ru: 'Без других гостей', en: 'Closed to other guests', zh: '不对其他客人开放' },
      },
      banquet,
      drinks({ ru: 'Напитки', en: 'Drinks', zh: '酒水' }),
      {
        key: 'show',
        icon: 'star',
        name: { ru: 'Шоу-программа', en: 'The show', zh: '演出' },
        text: { ru: 'Под ваш повод', en: 'Made for your occasion', zh: '为您的庆典量身定制' },
      },
      {
        key: 'bill',
        icon: 'card',
        name: { ru: 'Счёт', en: 'The invoice', zh: '账单' },
        text: { ru: 'Один на всю компанию', en: 'One for the whole company', zh: '整个公司一张账单' },
      },
    ],
  },
  {
    slug: 'hire',
    title: { ru: 'Клуб целиком', en: 'The whole club', zh: '包场' },
    text: {
      ru: 'Весь HOTLAND только для ваших гостей: сцена, бар, отдельные кабинеты и своя программа. Для остальных в этот вечер закрыто.',
      en: 'All of HOTLAND for your guests only: the stage, the bar, the private rooms and a programme of your own. Closed to everyone else that night.',
      zh: '整个HOTLAND只为您的宾客开放：舞台、酒吧、私人包间和专属节目。当晚不对其他客人开放。',
    },
    film: 'ink-pty-club.mp4',
    still: 'ink-pty-club.webp',
    filmAlt: {
      ru: 'Рисунок тушью. Клуб целиком: мужчина в чёрном костюме один перед главной сценой, в руке бокал; пилон в луче света, люстра, раздвинутый занавес, столики со свечами в полумраке',
      en: 'An ink drawing. The whole club: a man in a black suit alone before the main stage, a glass in his hand; the pole in its spotlight, a chandelier, the curtain drawn open, small tables with candles in the half dark',
      zh: '水墨画。包场：身穿黑西装的男子手持酒杯，独自站在主舞台前；钢管沐浴在聚光灯下，吊灯高悬，大幕拉开，半明半暗中是点着蜡烛的小桌',
    },
    other: {
      img: 'ink-eclipse.webp',
      alt: {
        ru: 'Рисунок тушью. Сцена: силуэты трёх танцоров в белом круге света, внизу красный дым',
        en: 'An ink drawing. The stage: three dancers in silhouette in a white disc of light, red smoke below',
        zh: '水墨画。舞台：白色光圈中三位舞者的剪影，脚下是红色烟雾',
      },
    },
    plan: [
      guests({ ru: 'Гости', en: 'Guests', zh: '宾客' }),
      {
        ...date,
        name: { ru: 'Дата', en: 'The date', zh: '日期' },
        text: {
          ru: 'В этот вечер для остальных закрыто',
          en: 'Closed to everyone else that night',
          zh: '当晚不对其他客人开放',
        },
      },
      {
        key: 'stage',
        icon: 'star',
        name: { ru: 'Сцена', en: 'The stage', zh: '舞台' },
        text: {
          ru: 'Шоу-программа под ваш повод',
          en: 'A show made for your occasion',
          zh: '为您的庆典量身定制的演出',
        },
      },
      drinks({ ru: 'Бар', en: 'The bar', zh: '酒吧' }),
      {
        key: 'rooms',
        icon: 'key',
        name: { ru: 'Отдельные кабинеты', en: 'The private rooms', zh: '私人包间' },
        text: { ru: 'Только для ваших гостей', en: 'For your guests only', zh: '只为您的宾客开放' },
      },
      banquet,
    ],
  },
];

/* ---------- Bar menu ---------- */

/** A line of the menu: its name, a volume, a few words under it, the price (null: on request; `from`: «от»), and
 *  `own` for the club's own (the house cocktails), which the menu marks with a small red word. */
export type Item = { name: L; vol?: L; desc?: L; price: number | null; from?: boolean; own?: boolean };
const it = (ru: string, en: string, zh: string, price: number | null, extra: Partial<Item> = {}): Item => ({
  name: { ru, en, zh },
  price,
  ...extra,
});
const vol = (ru: string): L => ({
  ru: ru.replace(' ', '\u00a0'),
  en: ru.replace(',', '.').replace(' л', ' l').replace(' мл', ' ml'),
  zh: ru.replace(',', '.').replace(' мл', '毫升').replace(' л', '升'),
});
const d = (ru: string, en: string, zh: string): L => ({ ru, en, zh });

export const barMenu = {
  title: { ru: 'Меню', en: 'Menu', zh: '菜单' } as L,
  /** the menu page's second line under its name, as every page header has (may contain <em>) */
  sub: {
    ru: 'Бар и кухня <em>до&nbsp;утра</em>',
    en: 'The bar and the kitchen <em>until morning</em>',
    zh: '酒吧与厨房，<em>营业至清晨</em>',
  } as L,
  /** the page's description, for search and for a shared link */
  lead: {
    ru: 'Бар и кухня HOTLAND до утра: виски, коктейли, шампанское и ужин. Цены на вход и шоу-программу.',
    en: 'The HOTLAND bar and kitchen, open until morning: whisky, cocktails, champagne and dinner. Entry and show prices.',
    zh: 'HOTLAND的酒吧与厨房营业至清晨：威士忌、鸡尾酒、香槟与晚餐。另附入场及演出价格。',
  } as L,
  /** the menu page's lead, under its name and second line */
  intro: {
    ru: 'Виски и коктейли, шампанское, ужин за вашим столом. Здесь же цены на вход и шоу-программу.',
    en: 'Whisky and cocktails, champagne, dinner at your table. Entry and show prices are here too.',
    zh: '威士忌与鸡尾酒、香槟、桌边晚餐。入场及演出价格也在这里。',
  } as L,
  note: {
    ru: 'Цены в рублях, обслуживание включено.',
    en: 'Prices in roubles, service included.',
    zh: '价格以卢布计，已含服务费。',
  } as L,
  onRequest: { ru: 'по запросу', en: 'on request', zh: '价格面议' } as L,
  tabs: {
    bar: { ru: 'Бар', en: 'Bar', zh: '酒吧' } as L,
    kitchen: { ru: 'Кухня', en: 'Kitchen', zh: '厨房' } as L,
    entry: { ru: 'Вход и шоу', en: 'Entry & shows', zh: '入场与演出' } as L,
  },
  /** the drawing in the page's head */
  shot: {
    img: 'ink-tower.webp',
    alt: {
      ru: 'Рисунок тушью: девушка разливает шампанское по башне из бокалов',
      en: 'An ink drawing: a woman pours champagne over a tower of glasses',
      zh: '水墨画：女子将香槟倒入层层叠起的酒杯塔',
    },
  } as Shot,
  /** a drawing for each tab */
  shots: {
    bar: {
      img: 'ink-glass.webp',
      alt: {
        ru: 'Рисунок тушью: гранёный бокал виски и пепельница на круглом чёрном столике',
        en: 'An ink drawing: a cut-glass tumbler of whisky and an ashtray on a round black table',
        zh: '水墨画：黑色圆桌上的一杯威士忌与烟灰缸',
      },
    },
    kitchen: {
      img: 'ink-table.webp',
      alt: {
        ru: 'Рисунок тушью: стол в зале, бутылка в ведре со льдом, бокалы и свеча, сверху красный свет сцены',
        en: 'An ink drawing: a table in the main room, a bottle in its ice bucket, glasses and a candle, the red light of the stage above',
        zh: '水墨画：大厅里的桌子，冰桶里的酒瓶、酒杯与蜡烛，上方是舞台的红光',
      },
    },
    entry: {
      img: 'ink-hostess.webp',
      alt: {
        ru: 'Рисунок тушью: хостес в смокинге стоит у красного бархатного каната и улыбается',
        en: 'An ink drawing: the hostess in a tuxedo stands by a red velvet rope and smiles',
        zh: '水墨画：身着燕尾服的女接待站在红色天鹅绒围绳旁，面带微笑',
      },
    },
  } as Record<'bar' | 'kitchen' | 'entry', Shot>,
};

/** The bar's list, in the order a gentlemen's bar prints it: the spirits first, whisky at their head, then the
 *  house's own cocktails and the classics (each of the two groups from the dearest down). */
export const bar: { title: L; items: Item[] }[] = [
  {
    title: { ru: 'Крепкое', en: 'Spirits', zh: '烈酒' },
    items: [
      it('Виски', 'Whisky', '威士忌', 900, { vol: vol('50 мл'), from: true }),
      it('Текила', 'Tequila', '龙舌兰', 800, { vol: vol('50 мл') }),
      it('Ром', 'Rum', '朗姆酒', 750, { vol: vol('50 мл') }),
      it('Водка премиум', 'Premium vodka', '高级伏特加', 600, { vol: vol('50 мл') }),
    ],
  },
  {
    title: { ru: 'Коктейли', en: 'Cocktails', zh: '鸡尾酒' },
    items: [
      it('Только между нами', 'Just Between Us', 'Just Between Us', 1500, {
        desc: d('Бурбон, вишня, дым', 'Bourbon, cherry, smoke', '波本、樱桃、烟熏'),
        own: true,
      }),
      it('Звездочёт', 'Stargazer', 'Stargazer', 1400, {
        desc: d('Джин, личи, роза', 'Gin, lychee, rose', '金酒、荔枝、玫瑰'),
        own: true,
      }),
      it('Эспрессо мартини', 'Espresso martini', '浓缩咖啡马天尼', 1300),
      it('Негрони', 'Negroni', '尼格罗尼', 1200),
      it('Апероль шприц', 'Aperol spritz', '阿佩罗气泡酒', 1200),
      it('Мохито', 'Mojito', '莫吉托', 1100),
    ],
  },
  {
    title: { ru: 'Шампанское и вино', en: 'Champagne & wine', zh: '香槟与葡萄酒' },
    items: [
      it('Шампанское, бокал', 'Champagne, glass', '香槟（杯）', 1900, { vol: vol('125 мл') }),
      it('Шампанское, бутылка', 'Champagne, bottle', '香槟（瓶）', 18000, { vol: vol('0,75 л'), from: true }),
      it('Вино, бокал', 'Wine, glass', '葡萄酒（杯）', 950, { vol: vol('150 мл'), from: true }),
      it('Вино, бутылка', 'Wine, bottle', '葡萄酒（瓶）', 6500, { vol: vol('0,75 л'), from: true }),
    ],
  },
  {
    title: { ru: 'Пиво', en: 'Beer', zh: '啤酒' },
    items: [
      it('Светлое разливное', 'Draught lager', '淡色生啤', 650, { vol: vol('0,5 л') }),
      it('Тёмное разливное', 'Draught dark', '黑色生啤', 690, { vol: vol('0,5 л') }),
      it('Пшеничное', 'Wheat beer', '小麦啤酒', 720, { vol: vol('0,5 л') }),
      it('Лагер в бутылке', 'Bottled lager', '瓶装拉格啤酒', 750, { vol: vol('0,33 л') }),
      it('Сидр', 'Cider', '苹果酒', 690, { vol: vol('0,33 л') }),
      it('Безалкогольное', 'Alcohol-free beer', '无醇啤酒', 550, { vol: vol('0,33 л') }),
    ],
  },
  {
    title: { ru: 'Без алкоголя', en: 'Soft drinks', zh: '无酒精饮品' },
    items: [
      it('Энергетик', 'Energy drink', '能量饮料', 600, { vol: vol('0,25 л') }),
      it('Кола, тоник, спрайт', 'Cola, tonic, lemonade', '可乐、汤力水、雪碧', 450, { vol: vol('0,25 л') }),
      it('Сок', 'Juice', '果汁', 450, { vol: vol('0,25 л') }),
    ],
  },
  {
    title: { ru: 'Вода, кофе и чай', en: 'Water, coffee & tea', zh: '水、咖啡与茶' },
    items: [
      it('Вода', 'Water', '水', 400, { vol: vol('0,5 л') }),
      it('Эспрессо', 'Espresso', '浓缩咖啡', 350),
      it('Чай, чайник', 'Tea, pot', '茶（一壶）', 600),
    ],
  },
];

export const kitchen: Item[] = [
  it('Тартар из говядины', 'Beef tartare', '牛肉鞑靼', 1400, {
    desc: d('Вяленый желток, бриошь', 'Cured yolk, brioche', '腌蛋黄、布里欧修'),
  }),
  it('Устрицы, 6\u00a0шт.', 'Six oysters', '生蚝（6只）', 2900, {
    desc: d('Шалот, лимон, мигнонет', 'Shallot, lemon, mignonette', '红葱、柠檬、米尼奥内特酱'),
  }),
  it('Карпаччо из сибаса', 'Sea bass carpaccio', '鲈鱼薄切', 1300, {
    desc: d('Цитрус, оливковое масло, укроп', 'Citrus, olive oil, dill', '柑橘、橄榄油、莳萝'),
  }),
  it('Хачапури по-аджарски', 'Adjarian khachapuri', '阿扎尔式哈恰普里', 1200, {
    desc: d('С трюфелем, на компанию', 'With truffle, to share', '配松露，适合分享'),
  }),
  it('Стейк рибай, 300\u00a0г', 'Ribeye steak, 300\u00a0g', '肋眼牛排（300克）', 4900, {
    desc: d('Перечный соус, печёный картофель', 'Pepper sauce, baked potato', '黑椒汁、烤土豆'),
  }),
  it('Сырная тарелка', 'Cheese board', '奶酪拼盘', 1900, {
    desc: d('Европейские и фермерские сыры, мёд', 'European and farm cheeses, honey', '欧洲与农场奶酪、蜂蜜'),
  }),
  it('«Красный бархат»', 'Red Velvet', '“红丝绒”', 900, {
    desc: d('Фирменный десерт клуба', 'The club’s own dessert', '俱乐部招牌甜点'),
  }),
  it('Фрукты на льду', 'Fruit on ice', '冰镇水果', 2500, {
    desc: d('Сезонные, на серебряном блюде', 'Seasonal, on a silver platter', '时令水果，盛于银盘'),
  }),
];

/** The club's cards in one line, as the membership page names them (`tiers`): «Выдержка 12, 18 и 25». The word
 *  every name starts with is said once. */
const cardNames = (lang: keyof L) => {
  const names = tiers.map((t) => t.name[lang]);
  const head = names[0].split(' ')[0] + ' ';
  const parts =
    names.length > 1 && names.every((n) => n.startsWith(head))
      ? names.map((n, i) => (i ? n.slice(head.length) : n))
      : names;
  return parts.length > 1
    ? `${parts.slice(0, -1).join(lang === 'zh' ? '、' : ', ')}${say(lang, ' и ', ' and ', '和')}${parts[parts.length - 1]}`
    : parts.join('');
};

export const entryShows: Item[] = [
  it('Вход', 'Entry', '入场', 1000, {
    desc: d('Каждый вечер, кроме особых', 'Every night except special nights', '每晚（特别之夜除外）'),
  }),
  it('Особый вечер', 'Special night', '特别之夜', 3000, {
    from: true,
    desc: d(
      'Courchevel, Velvet, Ritual: дату подскажет менеджер',
      'Courchevel, Velvet, Ritual: your manager will tell you the date',
      'Courchevel、Velvet、Ritual：日期请咨询经理',
    ),
  }),
  it('Номер у вашего стола', 'A performance at your table', '桌边表演', 5000, {
    from: true,
    desc: d(
      'Длительность и место согласует менеджер',
      'Length and place agreed with your manager',
      '时长与地点由经理安排',
    ),
  }),
  it('Членство и караоке', 'Membership & karaoke', '会员与卡拉OK', null, {
    desc: d(`Карты клуба: ${cardNames('ru')}`, `Club cards: ${cardNames('en')}`, `会员卡：${cardNames('zh')}`),
  }),
];

/* ---------- Hookah lounge ---------- */

// The booking from here is a plain one: hookahs are in every room.
export const hookah = {
  title: { ru: 'Паровые коктейли', en: 'Steam cocktails', zh: '蒸汽鸡尾酒' } as L,
  lead: {
    ru: 'Отдельный зал с диванами и мягким светом. Сюда уходят между двумя шоу.',
    en: 'A room of its own, with sofas and low light, for the hour between the two shows.',
    zh: '独立的房间，沙发与柔和的灯光。两场演出之间，客人们来这里小憩。',
  } as L,
  flavorsTitle: { ru: 'Вкусы', en: 'Flavours', zh: '口味' } as L,
  flavors: [
    { ru: 'Клубника со сливками', en: 'Strawberry and cream', zh: '草莓奶油' },
    { ru: 'Мята со льдом', en: 'Iced mint', zh: '冰薄荷' },
    { ru: 'Двойное яблоко', en: 'Double apple', zh: '双苹果' },
    { ru: 'Вишня и ваниль', en: 'Cherry and vanilla', zh: '樱桃香草' },
    { ru: 'Личи и роза', en: 'Lychee and rose', zh: '荔枝玫瑰' },
    { ru: 'Лесные ягоды', en: 'Wild berries', zh: '野莓' },
  ] as L[],
  offers: [
    it('Паровой коктейль', 'Steam cocktail', '蒸汽鸡尾酒', 4500, {
      desc: d('Любой вкус, на всю компанию', 'Any flavour, for the whole table', '任选口味，供全桌共享'),
    }),
    it('Артистка за вашим столом', 'An artist at your table', '艺人陪坐', 12000, {
      desc: d(
        'Час беседы, паровой коктейль за счёт клуба',
        'An hour’s conversation; the steam cocktail is on the house',
        '一小时的陪聊，蒸汽鸡尾酒由俱乐部招待',
      ),
    }),
  ],
  cta: { ru: 'Забронировать', en: 'Book', zh: '预订' } as L,
  shot: {
    img: 'ink-hookah.webp',
    alt: {
      ru: 'Рисунок тушью: девушка в чёрном платье сидит в красном кресле и выпускает облако пара',
      en: 'An ink drawing: a woman in a black dress sits in a red armchair and breathes out a cloud of vapour',
      zh: '水墨画：身着黑裙的女子坐在红色扶手椅上，吐出一团蒸汽',
    },
  } as Shot,
};

/* ---------- Visit ---------- */

export const visit = {
  title: { ru: 'Как нас <em>найти</em>', en: 'Finding <em>us</em>', zh: '如何<em>找到我们</em>' } as L,
  rows: [
    // the usual night, then the nights that close later: «21:00–06:00, пт–сб до 07:00»; «каждую ночь» when all are
    // alike
    {
      k: { ru: 'Часы', en: 'Hours', zh: '营业时间' },
      v: {
        ru: `${usualNight.open}–${usualNight.close}, ${hoursOther('ru') || 'каждую ночь'}`,
        en: `${usualNight.open}–${usualNight.close}, ${hoursOther('en') || 'every night'}`,
        zh: `${usualNight.open}–${usualNight.close}，${hoursOther('zh') || '每晚'}`,
      },
    },
    {
      k: { ru: 'Шоу', en: 'Shows', zh: '演出' },
      v: { ru: '23:30 и 01:30', en: '23:30 and 01:30', zh: '23:30和01:30' },
    },
    {
      k: { ru: 'Дресс-код', en: 'Dress code', zh: '着装要求' },
      v: { ru: 'Элегантно, без\u00a0спортивного', en: 'Smart, no sportswear', zh: '优雅得体，谢绝运动装' },
    },
    {
      k: { ru: 'Вход', en: 'Entry', zh: '入场' },
      v: { ru: 'Строго 18+, с паспортом', en: 'Strictly 18+, with ID', zh: '仅限18岁以上，凭护照入场' },
    },
  ] as { k: L; v: L }[],
};

/* ---------- Careers ---------- */

export const careers = {
  title: {
    ru: 'Собираем <em>первый состав</em>',
    en: 'Hiring <em>the\u00a0first team</em>',
    zh: '招募<em>首批团队</em>',
  } as L,
  lead: {
    ru: 'HOTLAND открывается, и мы собираем команду: артисток, хостес, бар и зал. Расскажите о себе, портфолио пригодится.',
    en: 'HOTLAND is opening, and we are hiring the first team: artists, hostesses, the bar and the floor. Tell us about yourself; a portfolio helps.',
    zh: 'HOTLAND即将开业，我们正在组建团队：艺人、女接待、吧台和大厅员工。请介绍一下自己，附上作品集会更好。',
  } as L,
  roles: [
    { ru: 'Артистки шоу', en: 'Show artists', zh: '演出艺人' },
    { ru: 'Хостес', en: 'Hostesses', zh: '女接待' },
    { ru: 'Официанты', en: 'Waiters', zh: '服务员' },
    { ru: 'Бармены', en: 'Bartenders', zh: '调酒师' },
    { ru: 'Менеджеры зала', en: 'Floor managers', zh: '大厅经理' },
  ] as L[],
  cta: { ru: 'Telegram', en: 'Telegram', zh: 'Telegram' } as L,
  // «За кулисами»: the club as its team sees it, four points, each a name and one line. What the club gives, never a
  // promise of pay or hours.
  backstage: {
    title: { ru: 'За <em>кулисами</em>', en: 'Behind <em>the curtain</em>', zh: '帷幕<em>之后</em>' } as L,
    lead: {
      ru: 'Каким клуб видит команда. Своих мы бережём так же, как гостей.',
      en: 'The club as its team sees it. We look after our own as we look after our guests.',
      zh: '团队眼中的俱乐部。我们像珍视宾客一样珍视自己的伙伴。',
    } as L,
    points: [
      {
        name: { ru: 'Первый состав', en: 'The first cast', zh: '首批团队' },
        text: {
          ru: 'Клуб только открывается: вы с нами с первого вечера, а не на чьё-то место.',
          en: 'The club is just opening: you are with us from the first night, not in someone else’s place.',
          zh: '俱乐部刚刚开业：您从第一晚就与我们同行，而不是顶替谁的位置。',
        },
      },
      {
        name: { ru: 'Номер как спектакль', en: 'Every number staged', zh: '每个节目都是一场戏' },
        text: {
          ru: 'Свет, музыка и костюм под каждый номер. И гримёрка с зеркалом в лампах.',
          en: 'Light, music and a costume for every number. And a dressing room with a mirror ringed in bulbs.',
          zh: '每个节目都有专属的灯光、音乐和服装。还有环绕灯泡镜子的化妆间。',
        },
      },
      {
        name: { ru: 'Правила для всех', en: 'Rules for everyone', zh: '人人遵守的规则' },
        text: {
          ru: 'Правила дома берегут и команду: гость не переходит черту, охрана рядом всю ночь.',
          en: 'The house rules protect the team too: no guest crosses the line, and security is close all night.',
          zh: '场内规则同样保护团队：宾客不得越界，安保整晚就在身边。',
        },
      },
      {
        name: { ru: 'Между нами', en: 'Between us', zh: '你我之间' },
        text: {
          ru: 'Анкету читает только менеджер. На сцене можно выступать под сценическим именем.',
          en: 'Only a manager reads your application. On stage you can go by a stage name.',
          zh: '申请表只有经理阅读。登台时可以使用艺名。',
        },
      },
    ] as { name: L; text: L }[],
  },
  // «Вопросы»: what people ask before they apply, then after. {hours} is the club's night (site.ts); pay and hours
  // themselves are said in person.
  faqTitle: { ru: 'Вопросы <em>и ответы</em>', en: 'Questions <em>answered</em>', zh: '常见<em>问题</em>' } as L,
  faqLead: {
    ru: 'То, что спрашивают чаще всего. Остальное менеджер расскажет на встрече.',
    en: 'What people ask most. The rest a manager will tell you when you meet.',
    zh: '最常被问到的问题。其余的，经理会在见面时告诉您。',
  } as L,
  faq: [
    {
      q: { ru: 'Нужен ли опыт?', en: 'Do I need experience?', zh: '需要经验吗？' },
      a: {
        ru: 'Артисткам нужен опыт сцены: танец, пилон, бурлеск, акробатика или вокал. Хостес, официантов и бар научим сами: важнее манеры и характер.',
        en: 'Artists need stage experience: dance, pole, burlesque, aerial or vocals. Hostesses, waiters and the bar we train ourselves: manners and character matter more.',
        zh: '艺人需要舞台经验：舞蹈、钢管舞、滑稽歌舞、杂技或声乐。女接待、服务员和吧台员工由我们亲自培训：举止和性格更重要。',
      },
    },
    {
      q: { ru: 'С какого возраста?', en: 'How old do I need to be?', zh: '年龄要求是多少？' },
      a: {
        ru: 'С 18 лет, с паспортом. Правило одно для гостей и для команды.',
        en: '18 and over, with a passport. One rule for guests and for the team.',
        zh: '年满18岁，持护照。宾客和团队适用同一条规则。',
      },
    },
    {
      q: { ru: 'Нужно ли портфолио?', en: 'Do I need a portfolio?', zh: '需要作品集吗？' },
      a: {
        ru: 'Артисткам пригодятся фото и видео номера, хватит ссылки в анкете. Остальным достаточно пары слов о себе.',
        en: 'Artists: photos and a video of a number help, and a link in the form is enough. Everyone else: a few words about yourself will do.',
        zh: '艺人可附上节目的照片和视频，在申请表中留下链接即可。其他岗位简单介绍一下自己就够了。',
      },
    },
    {
      q: { ru: 'Что будет после анкеты?', en: 'What happens after I apply?', zh: '提交申请后会怎样？' },
      a: {
        ru: 'Менеджер ответит в течение двух дней и пригласит на встречу в клуб. Артисток ждёт просмотр на сцене.',
        en: 'A manager replies within two days and invites you to the club. Artists are auditioned on the stage.',
        zh: '经理会在两天内回复，并邀请您到俱乐部面谈。艺人将在舞台上试演。',
      },
    },
    {
      q: { ru: 'Что взять на встречу?', en: 'What should I bring?', zh: '面谈需要带什么？' },
      a: {
        ru: 'Паспорт и хорошее настроение. Артисткам ещё форму и обувь для просмотра.',
        en: 'Your passport and a good mood. Artists: also clothes and shoes for the audition.',
        zh: '护照和好心情。艺人还需带上试演用的服装和鞋子。',
      },
    },
    {
      q: { ru: 'Какой график и оплата?', en: 'What about hours and pay?', zh: '工作时间和薪酬如何？' },
      a: {
        ru: 'Клуб открыт каждую ночь, {hours}. График и оплату обсуждаем лично: у каждой роли они свои.',
        en: 'The club is open every night, {hours}. Hours and pay we discuss in person: each role has its own.',
        zh: '俱乐部每晚营业，{hours}。工作时间和薪酬当面商谈：每个岗位各不相同。',
      },
    },
  ] as { q: L; a: L }[],
};

/* ---------- Booking ---------- */

export const bookingFine: L = {
  ru: 'Депозит и минимальный счёт назовёт менеджер, когда подтвердит бронь.',
  en: 'Your manager will tell you the deposit and minimum spend when confirming.',
  zh: '押金和最低消费将由经理在确认预订时告知。',
};

export const bookingTypes: { id: string; label: L }[] = [
  { id: 'table', label: { ru: 'Стол', en: 'Table', zh: '桌位' } },
  { id: 'booth', label: { ru: 'Ложа у сцены', en: 'A booth by the stage', zh: '舞台边包厢' } },
  { id: 'room', label: { ru: 'Отдельный кабинет', en: 'A private room', zh: '私人包间' } },
  { id: 'card', label: { ru: 'Карта клуба', en: 'Club card', zh: '会员卡' } },
  { id: 'lounge', label: { ru: 'Паровые коктейли', en: 'Steam cocktails', zh: '蒸汽鸡尾酒' } },
  // Караоке: what a booking from the karaoke page says under «Забронировать», and the managers read, so the club's
  // CRM can tell the club's, the karaoke's and the parties' bookings apart.
  { id: 'karaoke', label: { ru: 'Караоке', en: 'Karaoke', zh: '卡拉OK' } },
  { id: 'event', label: { ru: 'Праздник', en: 'A party', zh: '庆典' } },
  { id: 'ticket', label: { ru: 'Особый вечер', en: 'Special night', zh: '特别之夜' } },
];
