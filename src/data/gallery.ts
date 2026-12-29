// The gallery page's pictures, night by night (`takenOn`), and its films. Three of the pictures come to life under the
// pointer. The alternative texts describe each for screen readers.
import type { L } from './i18n';
import { pastEvents, type Event } from './content';

export type GalleryPhoto = {
  src: string;
  /** Width / height, as CSS aspect-ratio. */
  ratio: string;
  alt: L;
  /** A short film of the same scene. */
  film?: string;
};

export type GalleryFilm = {
  src: string;
  poster: string;
  ratio: string;
  /** The same film cut for a portrait screen. */
  srcPhone?: string;
  posterPhone?: string;
  ratioPhone?: string;
  cap: L;
  alt: L;
};

const m = (file: string) => `/media/${file}`;
const shot = (name: string, ratio: string, alt: L, film?: string): GalleryPhoto => ({
  src: m(`${name}.webp`),
  ratio,
  alt,
  film,
});

/** Every picture: the club's set of photographs, and the bar card's three (the menu page's tabs) with their films. */
const pictures: GalleryPhoto[] = [
  shot('gal-01-pole-red-smoke', '2/3', {
    ru: 'Артистка вниз головой на пилоне, вокруг красный дым и бархатный занавес',
    en: 'An artist upside down on the pole, red smoke and a velvet curtain around her',
    zh: '艺人倒挂在钢管上，四周是红色烟雾和天鹅绒大幕',
  }),
  shot('gal-02-duet-red-blue', '2/3', {
    ru: 'Две артистки в чёрном кружеве обнимаются в красном свете',
    en: 'Two artists in black lace embrace in red light',
    zh: '两位身着黑色蕾丝的艺人在红光中相拥',
  }),
  shot('gal-03-on-the-bar', '2/3', {
    ru: 'Артистка в прозрачном чёрном боди лежит на мраморной стойке бара, ноги вверх',
    en: 'An artist in a sheer black bodysuit lies on the marble bar, legs raised',
    zh: '身着透明黑色连体衣的艺人躺在大理石吧台上，双腿抬起',
  }),
  shot('gal-04-blue-velvet-chair', '2/3', {
    ru: 'Артистка с татуировками, в чёрном корсете и чулках, на красном бархатном стуле',
    en: 'A tattooed artist in a black corset and stockings on a red velvet chair',
    zh: '身着黑色束身衣和长筒袜、带有纹身的艺人坐在红色天鹅绒椅上',
  }),
  shot('gal-05-foam-from-above', '2/3', {
    ru: 'Вид сверху: артистка лежит в белой пене, руки раскинуты',
    en: 'From above: an artist lies in white foam, arms spread',
    zh: '俯视：艺人躺在白色泡沫中，双臂展开',
  }),
  shot('gal-06-dressing-room', '2/3', {
    ru: 'За кулисами: две артистки у зеркала в гримёрке, позади вешалка с костюмами',
    en: 'Backstage: two artists at the dressing-room mirror, a rail of costumes behind them',
    zh: '后台：两位艺人在化妆间镜前，身后挂着一排演出服',
  }),
  shot('gal-07-red-stripes', '2/3', {
    ru: 'Артистка в полосах красного света у бархатного занавеса и пилона',
    en: 'An artist in stripes of red light by a velvet curtain and the pole',
    zh: '艺人站在天鹅绒大幕和钢管旁，身上落着红色光影条纹',
  }),
  shot('gal-08-over-the-shoulder', '1/1', {
    ru: 'Артистка спиной, в длинных чёрных кружевных перчатках, смотрит через плечо',
    en: 'An artist seen from behind in long black lace gloves, looking over her shoulder',
    zh: '背对镜头的艺人，戴着黑色蕾丝长手套，回眸一望',
  }),
  shot('gal-09-duet-curtain', '2/3', {
    ru: 'Две артистки в чёрном белье и чулках у красного занавеса и пилона',
    en: 'Two artists in black lingerie and stockings by the red curtain and the pole',
    zh: '两位身着黑色内衣和长筒袜的艺人站在红色大幕和钢管旁',
  }),
  shot('gal-10-red-light', '2/3', {
    ru: 'Артистка в красном латексе, с косами, на зеркальном полу под красным прожектором',
    en: 'An artist in red latex, her hair in braids, on a mirrored floor under a red spotlight',
    zh: '身着红色乳胶装、梳着辫子的艺人站在红色聚光灯下的镜面地板上',
  }),
  shot('gal-11-foam-bath', '2/3', {
    ru: 'Артистка в пенной ванне, позади огни бара',
    en: 'An artist in a foam bath, the lights of the bar behind her',
    zh: '泡沫浴中的艺人，身后是酒吧的灯光',
  }),
  shot('gal-12-corset-chair', '2/3', {
    ru: 'Брюнетка в чёрном корсете и чулках на красном бархатном стуле',
    en: 'A brunette in a black corset and stockings on a red velvet chair',
    zh: '身着黑色束身衣和长筒袜的黑发女子坐在红色天鹅绒椅上',
  }),
  shot('gal-13-blue-stripes', '2/3', {
    ru: 'Артистка с поднятыми руками, по телу полосы красного света',
    en: 'An artist with her arms raised, stripes of red light across her body',
    zh: '举起双臂的艺人，红色光束掠过身体',
  }),
  shot('gal-14-armchair-duet', '2/3', {
    ru: 'Две артистки в чёрных корсетах: рыжая стоит за креслом, брюнетка сидит в нём',
    en: 'Two artists in black corsets: a redhead stands behind the armchair, a brunette sits in it',
    zh: '两位身着黑色束身衣的艺人：红发女子站在扶手椅后，黑发女子坐在椅中',
  }),
  shot('gal-15-behind-the-curtain', '2/3', {
    ru: 'Артистка выглядывает из-за красного бархатного занавеса',
    en: 'An artist looks out from behind the red velvet curtain',
    zh: '艺人从红色天鹅绒大幕后探出身来',
  }),
  shot(
    'bar-menu-bar',
    '4/5',
    {
      ru: 'Бар: артистка в чёрном кружеве и чулках сидит на стойке и льёт шампанское из бутылки',
      en: 'The bar: an artist in black lace and stockings sits on the bar and pours champagne from the bottle',
      zh: '酒吧：身着黑色蕾丝和长筒袜的艺人坐在吧台上，从瓶中倒出香槟',
    },
    m('bar-menu-bar-loop.mp4'),
  ),
  shot(
    'bar-menu-kitchen',
    '4/5',
    {
      ru: 'Кухня: артистка в чёрном атласе на красном бархатном диване ест клубнику в шоколаде; торт, свечи и бокалы',
      en: 'The kitchen: an artist in black satin on a red velvet banquette eats a chocolate strawberry; cake, candles and coupes',
      zh: '厨房：身着黑色缎面服装的艺人坐在红色天鹅绒卡座上吃巧克力草莓；蛋糕、蜡烛和香槟杯',
    },
    m('bar-menu-kitchen-loop.mp4'),
  ),
  shot(
    'bar-menu-entry',
    '4/5',
    {
      ru: 'Сцена: артистка танцует у пилона на круглой сцене, позади красный занавес, на столах свечи',
      en: 'The stage: an artist dances at the pole on the round stage, a red curtain behind her, candles on the tables',
      zh: '舞台：艺人在圆形舞台的钢管旁起舞，身后是红色大幕，桌上点着蜡烛',
    },
    m('bar-menu-entry-loop.mp4'),
  ),
];

/** Which night each picture was taken on, and in which order they hang: a night's slug (data/events.json, «past»), and its
 *  pictures by name. A night with no pictures is not on the page. */
const takenOn: Record<string, string[]> = {
  silver: ['gal-03-on-the-bar', 'gal-08-over-the-shoulder', 'gal-05-foam-from-above', 'gal-11-foam-bath'],
  neon: [
    'gal-02-duet-red-blue',
    'gal-07-red-stripes',
    'gal-10-red-light',
    'gal-13-blue-stripes',
    'gal-09-duet-curtain',
  ],
  pink: ['gal-14-armchair-duet', 'gal-15-behind-the-curtain', 'gal-12-corset-chair'],
  blue: [
    'bar-menu-kitchen',
    'gal-01-pole-red-smoke',
    'gal-06-dressing-room',
    'gal-04-blue-velvet-chair',
    'bar-menu-entry',
    'bar-menu-bar',
  ],
};

/** The nights that have photographs, the newest first; `year`: its date is said with the year, as it is not the latest
 *  night's. */
type GalleryNight = Pick<Event, 'slug' | 'date' | 'title'> & { year: boolean; photos: GalleryPhoto[] };
export const galleryNights: GalleryNight[] = pastEvents
  .filter((e) => takenOn[e.slug])
  .sort((a, b) => b.date.localeCompare(a.date))
  .map((e, _, all) => ({
    ...e,
    year: e.date.slice(0, 4) !== all[0].date.slice(0, 4),
    photos: takenOn[e.slug].map((name) => {
      const p = pictures.find((x) => x.src === m(`${name}.webp`));
      if (!p) throw new Error(`gallery: no picture ${name}`);
      return p;
    }),
  }));

/** Every photograph on the page, in its order. */
export const galleryPhotos = galleryNights.flatMap((night) => night.photos);

const loop = (name: string, ratio: string, cap: L, alt: L): GalleryFilm => ({
  src: m(`${name}-loop.mp4`),
  poster: m(`${name}-thumb.webp`),
  ratio,
  cap,
  alt,
});
/** The films: the first row, then the second (Gallery.astro). */
export const galleryFilms: GalleryFilm[] = [
  {
    src: '/video/hero-d.mp4',
    poster: '/video/hero-d.webp',
    ratio: '16/9',
    srcPhone: '/video/hero-m.mp4',
    posterPhone: '/video/hero-m.webp',
    ratioPhone: '9/16',
    cap: { ru: 'Ночь в Hotland', en: 'A night at Hotland', zh: 'Hotland之夜' },
    alt: {
      ru: 'Артистка на круглой сцене, лучи прожекторов, пилон и лазеры; в конце палец у губ: только между нами',
      en: 'An artist on the round stage, spotlights, the pole and lasers; at the end a finger to the lips: just between us',
      zh: '圆形舞台上的艺人、聚光灯光束、钢管和激光；最后，手指抵在唇边：只在你我之间',
    },
  },
  loop(
    'artist-1-pole',
    '3/4',
    { ru: 'Пилон', en: 'Pole', zh: '钢管舞' },
    {
      ru: 'Артистка в чёрном бархатном боди у серебряного пилона',
      en: 'An artist in a black velvet bodysuit at the silver pole',
      zh: '身着黑色天鹅绒连体衣的艺人站在银色钢管旁',
    },
  ),
  loop(
    'artist-3-aerial',
    '3/4',
    { ru: 'Акробатика', en: 'Aerial', zh: '空中杂技' },
    {
      ru: 'Артистка в багровом на воздушном кольце высоко над сценой',
      en: 'An artist in crimson on an aerial hoop high above the stage',
      zh: '身着深红色服装的艺人在舞台高处的空中吊环上',
    },
  ),
  loop(
    'poster-1-velvet',
    '9/16',
    { ru: 'Velvet', en: 'Velvet', zh: 'Velvet' },
    {
      ru: 'Артистка в бархатном корсете и длинных перчатках перед багровым занавесом',
      en: 'An artist in a velvet corset and opera gloves before a crimson curtain',
      zh: '身着天鹅绒束身衣、戴长手套的艺人站在深红色大幕前',
    },
  ),
  loop(
    'poster-2-courchevel',
    '9/16',
    { ru: 'Courchevel', en: 'Courchevel', zh: 'Courchevel' },
    {
      ru: 'Блондинка в белом меху и кристаллах, бокал шампанского, падает снег',
      en: 'A blonde in white fur and crystals, a glass of champagne, falling snow',
      zh: '身披白色皮草、点缀水晶的金发女子，手持香槟，雪花飘落',
    },
  ),
  loop(
    'artist-5-live-vocal',
    '3/4',
    { ru: 'Живой вокал', en: 'Live vocals', zh: '现场演唱' },
    {
      ru: 'Винтажный серебряный микрофон в руках в атласных перчатках',
      en: 'A vintage silver microphone in satin-gloved hands',
      zh: '戴缎面手套的双手握着复古银色麦克风',
    },
  ),
  loop(
    'poster-3-ritual',
    '9/16',
    { ru: 'Ritual', en: 'Ritual', zh: 'Ritual' },
    {
      ru: 'Девушка в кружевной маске среди чёрных свечей и багрового воска',
      en: 'A woman in a lace mask among black candles and crimson wax',
      zh: '戴蕾丝面具的女子置身黑色蜡烛和深红色蜡液之间',
    },
  ),
  loop(
    'hookah-lounge',
    '4/5',
    { ru: 'Паровые коктейли', en: 'Steam cocktails', zh: '蒸汽鸡尾酒' },
    {
      ru: 'Девушка в чёрном атласе выдыхает пар на красном бархатном диване',
      en: 'A woman in black satin breathes out vapour on a red velvet banquette',
      zh: '身着黑色缎面服装的女子坐在红色天鹅绒卡座上吐出蒸汽',
    },
  ),
  loop(
    'poster-4-new-year',
    '9/16',
    { ru: 'Silver', en: 'Silver', zh: 'Silver' },
    {
      ru: 'Девушка в серебряных пайетках с бокалом, вокруг конфетти',
      en: 'A woman in silver sequins with a glass, confetti all around',
      zh: '身着银色亮片服装、手持酒杯的女子，四周彩屑纷飞',
    },
  ),
];

export const galleryText = {
  title: { ru: 'Медиа', en: 'Media', zh: '影像' } as L,
  description: {
    ru: 'Фото и фильмы из Hotland: сцена, артистки, бар и ночь до утра. В зале не снимают, остальное только вживую.',
    en: 'Photographs and films from Hotland: the stage, the artists, the bar and the night until morning. No cameras inside: the rest, in person only.',
    zh: 'Hotland的照片与影片：舞台、艺人、酒吧，以及直到清晨的夜晚。场内禁止拍摄，其余只能亲临体验。',
  } as L,
  films: { ru: 'Фильмы', en: 'Films', zh: '影片' } as L,
  /** The page's last word. */
  end: {
    ru: 'Остальное только вживую: в\u00a0зале не\u00a0снимают.',
    en: 'The rest, in person only: no cameras inside.',
    zh: '其余只能亲临体验：场内禁止拍摄。',
  } as L,
};
