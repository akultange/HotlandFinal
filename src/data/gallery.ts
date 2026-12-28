// «Медиа» is an issue of the club's own graphic novel: pages of ink drawings in ruled panels. Here: the drawings and what is in them, the
// pages they make, the page of each night, the four drawings of «Фильмы ночи», and the page's words.
import { night, pastEvents, type Event } from './content';
import type { L } from './i18n';
import { dims, photo } from './images';
import { PHONE } from './screens';
import { usualNight } from './site';

/** A drawing (public/media/ink-<its name here>.webp): what is in it, for those who don't see it, and what the narrator says in its corner,
 *  in words the site has elsewhere. */
type Drawing = { alt: L; cap?: L };
const drawings = {
  'poster-velvet': {
    alt: {
      ru: 'Женщина с тёмными волнами волос смотрит прямо на нас, за ней красный занавес',
      en: 'A woman with dark waves of hair looks straight at us, a red curtain behind her',
      zh: '一头深色波浪长发的女子直视我们，身后是红色大幕',
    },
  },
  reception: {
    alt: {
      ru: 'Ресепшен клуба: вывеска HOTLAND, стойка из камня с прожилками и лампа',
      en: 'The club’s reception: the HOTLAND sign, a desk of veined stone and a lamp',
      zh: '俱乐部前台：HOTLAND招牌、纹理石台面与台灯',
    },
  },
  glove: {
    alt: {
      ru: 'Рука в длинной атласной перчатке держит бокал шампанского',
      en: 'A hand in a long satin glove holds a coupe of champagne',
      zh: '戴缎面长手套的手举着一杯香槟',
    },
  },
  front: {
    alt: {
      ru: 'Фасад клуба ночью: высокий вход, над ним красное полотнище с буквой H, на ступенях люди',
      en: 'The club’s front at night: a tall doorway, a red banner with an H above it, people on the steps',
      zh: '夜色中的俱乐部正门：高大的入口，上方是印有字母H的红色旗帜，台阶上站着人',
    },
    cap: {
      ru: `Москва, ${usualNight.open}`,
      en: `Moscow, ${usualNight.open}`,
      zh: `莫斯科，${usualNight.open}`,
    },
  },
  hostess: {
    alt: {
      ru: 'Хостес встречает у каната на входе',
      en: 'The hostess waits at the rope by the entrance',
      zh: '女接待站在入口的隔离绳旁迎候',
    },
  },
  'res-04': {
    alt: {
      ru: 'Артистка Марлен: короткие светлые волосы, красные губы, взгляд из тени',
      en: 'The artist Marlene: short fair hair, red lips, a look out of the shadow',
      zh: '艺人玛琳：浅色短发，红唇，目光藏在阴影里',
    },
  },
  whisky: {
    alt: {
      ru: 'Бокал виски с крупным льдом, над ним вьётся дым, позади красная полоса света',
      en: 'A tumbler of whisky with one large piece of ice, smoke curling up from it, a red line of light behind',
      zh: '一杯威士忌，杯中一块大冰，烟雾袅袅升起，后方一道红光',
    },
  },
  laser: {
    alt: {
      ru: 'Главный зал во время шоу: лазеры, люстры, круглые сцены',
      en: 'The main room during the show: lasers, chandeliers, round stages',
      zh: '演出中的主厅：激光、吊灯、圆形舞台',
    },
    cap: { ru: 'Главный зал', en: 'The main room', zh: '主厅' },
  },
  stairs: {
    alt: {
      ru: 'Женщина в длинном платье на лестнице, над ней большая люстра',
      en: 'A woman in a long gown on the staircase, a great chandelier above her',
      zh: '身着长裙的女子站在楼梯上，头顶是一盏巨大的吊灯',
    },
  },
  'res-08': {
    alt: {
      ru: 'Артистка оглядывается через плечо, у неё красные губы',
      en: 'An artist looks back over her shoulder, her lips red',
      zh: '艺人回眸一望，唇色鲜红',
    },
  },
  table: {
    alt: {
      ru: 'Стол у сцены: шампанское во льду и бокалы, над ними красный дым',
      en: 'A table by the stage: champagne on ice and glasses, red smoke above them',
      zh: '舞台边的桌位：冰镇香槟与酒杯，上方红烟弥漫',
    },
  },
  singer: {
    alt: {
      ru: 'Певица с закрытыми глазами у винтажного микрофона',
      en: 'A singer at a vintage microphone, her eyes closed',
      zh: '歌手闭着双眼，站在复古麦克风前',
    },
  },
  'poster-newyear': {
    alt: {
      ru: 'Женщина в белом платье с бокалом в руке оборачивается к нам, летит конфетти',
      en: 'A woman in a white dress, a glass in her hand, turns to us as confetti falls',
      zh: '身着白裙的女子手持酒杯转身望来，彩屑飘落',
    },
  },
  arches: {
    alt: {
      ru: 'Смеющаяся женщина в красном платье с пайетками под неоновыми арками',
      en: 'A laughing woman in a red sequin dress under neon arches',
      zh: '身着红色亮片裙的女子在霓虹拱门下欢笑',
    },
  },
  'stage-singer': {
    alt: {
      ru: 'Певица в длинном платье на сцене, над ней лучи прожекторов',
      en: 'A singer in a long gown on the stage, beams of light above her',
      zh: '身着长裙的女歌手站在舞台上，头顶是道道聚光',
    },
    cap: {
      ru: `${night.acts[1].time}. ${night.acts[1].title.ru}`,
      en: `${night.acts[1].time}. ${night.acts[1].title.en}`,
      zh: `${night.acts[1].time}，${night.acts[1].title.zh}`,
    },
  },
  flame: {
    alt: {
      ru: 'Бармен смотрит на высокое пламя над коктейлем, за ним полки с бутылками',
      en: 'The barman watches a tall flame over a cocktail, shelves of bottles behind him',
      zh: '调酒师注视着鸡尾酒上高高的火焰，身后是摆满酒瓶的架子',
    },
    cap: { ru: 'Бар. Открыт до утра.', en: 'The bar. Open until morning.', zh: '酒吧。营业至清晨。' },
  },
  tower: {
    alt: {
      ru: 'Девушка за баром наливает шампанское в башню из бокалов',
      en: 'A woman behind the bar pours champagne over a tower of glasses',
      zh: '吧台后的女子将香槟倒入酒杯塔',
    },
  },
  'res-05': {
    alt: {
      ru: 'Артистка Рэйвен вполоборота: тёмные волосы, красные губы',
      en: 'The artist Raven, half turned away: dark hair, red lips',
      zh: '艺人瑞雯的半侧面：深色长发，红唇',
    },
  },
  glass: {
    alt: {
      ru: 'Стакан виски и пепельница с сигаретой на круглом столе',
      en: 'A tumbler of whisky and an ashtray with a cigarette on a round table',
      zh: '圆桌上的一杯威士忌和搁着香烟的烟灰缸',
    },
  },
  'res-10': {
    alt: {
      ru: 'Артистка Венера запрокинула голову, глаза прикрыты',
      en: 'The artist Venus, her head thrown back, her eyes half closed',
      zh: '艺人维纳斯仰着头，双眼微闭',
    },
  },
  entrance: {
    alt: {
      ru: 'Вход в клуб: вывеска HOTLAND, сквозь неё вертикальный луч красного света',
      en: 'The way in: the HOTLAND sign, a line of red light running down through it',
      zh: '俱乐部入口：HOTLAND招牌，一道红光自上而下穿过',
    },
  },
  'poster-ritual': {
    alt: {
      ru: 'Женщина в кружевной маске и высоком кружевном воротнике',
      en: 'A woman in a lace mask and a high lace collar',
      zh: '戴蕾丝面具、身着蕾丝高领的女子',
    },
  },
  sofa: {
    alt: {
      ru: 'Отдельный кабинет: женщина на красном бархатном диване под лампой',
      en: 'A private room: a woman on a red velvet sofa under a lamp',
      zh: '私人包间：台灯下，一位女子靠在红色天鹅绒沙发上',
    },
    cap: {
      ru: 'Дверь закрыта. Вечер ваш.',
      en: 'The door is closed. The evening is yours.',
      zh: '门已关上。夜晚属于您。',
    },
  },
  eclipse: {
    alt: {
      ru: 'Номер на сцене: трое танцоров, чёрные силуэты в круге белого света',
      en: 'An act on the stage: three dancers, black silhouettes in a disc of white light',
      zh: '舞台节目：三位舞者，白色光轮中的黑色剪影',
    },
  },
  doors: {
    alt: {
      ru: 'Хостес в длинных перчатках с улыбкой открывает двери клуба, за ней красный зал',
      en: 'A smiling hostess in long gloves opens the doors of the club, the red hall behind her',
      zh: '戴长手套的女接待微笑着打开俱乐部的大门，身后是红色大厅',
    },
  },
  mic: {
    alt: {
      ru: 'Профиль певицы у самого микрофона, глаза закрыты, с красных губ поднимается дымок',
      en: 'A singer’s profile close to the microphone, her eyes closed, smoke rising from her red lips',
      zh: '歌手的侧脸贴近麦克风，双眼轻闭，红唇间升起一缕轻烟',
    },
  },
  hookah: {
    alt: {
      ru: 'Женщина у красного кресла выдыхает облако пара',
      en: 'A woman by a red armchair breathes out a cloud of vapour',
      zh: '红色扶手椅旁的女子吐出一团蒸汽',
    },
  },
  morning: {
    alt: {
      ru: 'Под утро гостья смеётся: в одной руке туфля, в другой бокал, горят лампы, за окном светает',
      en: 'Near morning a guest laughs, a shoe in one hand and a glass in the other, the lamps still lit, light in the window',
      zh: '将近清晨，一位女客笑着，一手拎着鞋，一手举着酒杯，灯还亮着，窗外已泛白',
    },
  },
} satisfies Record<string, Drawing>;
type Name = keyof typeof drawings;
const drawing = (name: Name): Drawing => drawings[name];

/* ---------- The pages ---------- */

/** A row of a page: how high it is, and whose place each of its columns is, a letter to a panel. */
type Row = [height: number, places: string];
/** A page of panels, drawn in rows as it is seen. On a computer it has twelve columns, and a row's height is in twelfths of the screen's; on a
 *  phone (`m`) six columns, and the height is in twelfths of the screen's width. `T`: the page's own name and the nights, as high as they are
 *  on a phone (0). `p`: the panels, in the order they are read: the drawing, and which part of it shows (CSS object-position; the second for a
 *  phone, where it differs). */
type Sheet = { d: Row[]; m: Row[]; p: Record<string, [name: Name, pos?: string, posPhone?: string]> };

/** The issue, from the street to the last act. Beside a wide drawing a close one, beside a face a thing; no two alike side by side; the red in
 *  every page, and in one of its panels more than in the others. */
const issue: Sheet[] = [
  {
    d: [
      [7, 'TTTTTaaaabbb'],
      [5, 'TTTTTaaaaccc'],
    ],
    m: [
      [0, 'TTTTTT'],
      [13.5, 'aaaaaa'],
      [7, 'bbbccc'],
    ],
    p: { a: ['poster-velvet', '56% 50%'], b: ['reception', '20% 20%'], c: ['glove', '50% 45%'] },
  },
  {
    d: [
      [7, 'aaaaaaabbbbb'],
      [5, 'aaaaaaacccdd'],
    ],
    m: [
      [12, 'aaaaaa'],
      [7.5, 'cccddd'],
      [9.5, 'bbbbbb'],
    ],
    p: {
      a: ['front', '64% 50%'],
      b: ['hostess', '50% 0%', '50% 6%'],
      c: ['res-04', '50% 60%'],
      d: ['whisky', '68% 40%'],
    },
  },
  {
    d: [
      [7.8, 'aaaaaaaaaaaa'],
      [4.4, 'bbbbcccccddd'],
    ],
    m: [
      [7, 'aaaaaa'],
      [12, 'bbbbbb'],
      [7.4, 'cccddd'],
    ],
    p: {
      a: ['laser', '50% 41%'],
      b: ['res-08', '50% 58%', '50% 38%'],
      c: ['table', '20% 80%', '24% 50%'],
      d: ['poster-newyear', '50% 22%', '50% 18%'],
    },
  },
  {
    d: [[12, 'aaaabbbbbccc']],
    m: [
      [14, 'bbbbbb'],
      [11, 'aaaccc'],
    ],
    p: { a: ['entrance', '36% 50%'], b: ['arches', '60% 50%'], c: ['stage-singer', '58% 50%'] },
  },
  {
    d: [
      [7, 'aaaabbbbbccc'],
      [5, 'aaaadddeeeee'],
    ],
    m: [
      [15, 'aaaaaa'],
      [7.5, 'bbbbbb'],
      [9, 'cccddd'],
      [4.6, 'eeeeee'],
    ],
    p: {
      a: ['flame', '100% 50%', '100% 40%'],
      b: ['tower', '46% 45%'],
      c: ['stairs', '40% 30%'],
      d: ['res-05', '50% 85%'],
      e: ['glass', '62% 50%', '50% 50%'],
    },
  },
  {
    d: [
      [5, 'aaabbcccdddd'],
      [7, 'eeeeeeeedddd'],
    ],
    m: [
      [13, 'dddddd'],
      [7.5, 'aaabbb'],
      [12, 'cccccc'],
      [7, 'eeeeee'],
    ],
    p: {
      a: ['res-10', '50% 100%'],
      b: ['singer', '60% 40%'],
      c: ['poster-ritual', '50% 70%', '50% 60%'],
      d: ['sofa', '96% 50%', '80% 60%'],
      e: ['eclipse', '50% 55%'],
    },
  },
];

/** The nights the drawings are from, by the night's slug (events.json, «past»), and the page its drawings make round the page's name when it is
 *  chosen. A drawing on no page here is the club's own, and is seen under «Все вечера» only. */
const takenOn: Record<string, Sheet> = {
  silver: {
    d: [
      [7, 'TTTTTaaaaaaa'],
      [5, 'TTTTTbbbbccc'],
      [7.5, 'ddddddddeeee'],
    ],
    m: [
      [0, 'TTTTTT'],
      [12, 'bbbbbb'],
      [7.5, 'aaaccc'],
      [7, 'dddddd'],
      [12, 'eeeeee'],
    ],
    p: {
      a: ['poster-newyear', '50% 35%', '50% 18%'],
      b: ['res-08', '50% 62%', '50% 40%'],
      c: ['glove', '50% 45%', '60% 45%'],
      d: ['eclipse', '50% 50%'],
      e: ['res-04', '50% 60%'],
    },
  },
  neon: {
    d: [
      [7, 'TTTTTaaaaaaa'],
      [5, 'TTTTTaaaaaaa'],
      [7, 'bbbccccccddd'],
    ],
    m: [
      [0, 'TTTTTT'],
      [14, 'aaaaaa'],
      [7, 'cccccc'],
      [8, 'bbbddd'],
    ],
    p: {
      a: ['arches', '50% 45%', '60% 50%'],
      b: ['table', '24% 50%'],
      c: ['laser', '0% 50%', '60% 50%'],
      d: ['poster-ritual', '50% 60%'],
    },
  },
  pink: {
    d: [
      [4.5, 'TTTTTaaaaaaa'],
      [7.5, 'TTTTTbbbbccc'],
      [8, 'dddddeeeeeee'],
    ],
    m: [
      [0, 'TTTTTT'],
      [13.5, 'bbbbbb'],
      [4.6, 'aaaaaa'],
      [9, 'ccceee'],
      [12, 'dddddd'],
    ],
    p: {
      a: ['glass', '50% 50%'],
      b: ['poster-velvet', '55% 50%'],
      c: ['singer', '55% 40%'],
      d: ['sofa', '80% 60%'],
      e: ['res-10', '50% 82%', '50% 100%'],
    },
  },
  blue: {
    d: [
      [7, 'TTTTTaaacccc'],
      [5, 'TTTTTbbbcccc'],
      [8.5, 'ddddeeeeeeee'],
    ],
    m: [
      [0, 'TTTTTT'],
      [14, 'cccccc'],
      [8, 'aaabbb'],
      [7, 'eeeeee'],
      [14, 'dddddd'],
    ],
    p: {
      a: ['stairs', '40% 30%'],
      b: ['res-05', '50% 85%'],
      c: ['stage-singer', '45% 50%', '50% 20%'],
      d: ['flame', '100% 60%', '100% 40%'],
      e: ['tower', '50% 45%', '45% 45%'],
    },
  },
};

const file = (name: Name) => `/media/ink-${name}.webp`;
/** A page's places as the stylesheet reads them (gallery.css). */
const places = ({ d, m, p }: Sheet) => {
  const areas = (rows: Row[]) =>
    rows.map(([, line]) => `"${[...line].map((c) => (c === 'T' ? 'title' : p[c][0])).join(' ')}"`).join(' ');
  const heights = (rows: Row[]) => rows.map(([h]) => (h ? `calc(var(--r) * ${h})` : 'auto')).join(' ');
  return { '--d': areas(d), '--dr': heights(d), '--m': areas(m), '--mr': heights(m) };
};
/** A panel's width and height in hundredths of the screen's width, on a computer (of a screen of 16 by 10) and on a phone. */
type Box = [computer: { w: number; h: number }, phone: { w: number; h: number }];
/** The box of a page's panel: the columns and the rows its letter has. */
const span = (rows: Row[], letter: string, twelfth: number) => {
  const own = rows.filter(([, line]) => line.includes(letter));
  const [, line] = own[0];
  return {
    w: (100 * [...line].filter((c) => c === letter).length) / line.length,
    h: twelfth * own.reduce((sum, [h]) => sum + h, 0),
  };
};
/** What the <img> of a drawing in such a panel is given. It fills the panel, so where the panel is the taller of the two it is drawn wider than
 *  the panel is: the copy the browser takes has to be as wide as that. */
export async function drawn(src: string, box: Box) {
  const own = await dims(src);
  const [computer, phone] = box.map(({ w, h }) => Math.ceil(Math.max(w, own ? (h * own.width) / own.height : 0)));
  return { src, ...(await photo(src, `${PHONE} ${phone}vw, ${computer}vw`, false)), ...own };
}

export type GalleryPanel = Drawing & {
  name: Name;
  src: string;
  /** Which part of the drawing shows, on a computer and on a phone. */
  pos: [string, string];
  box: Box;
};
const panelsOf = ({ d, m, p }: Sheet): GalleryPanel[] =>
  Object.entries(p).map(([letter, [name, pos = '50% 50%', posPhone = pos]]) => ({
    ...drawing(name),
    name,
    src: file(name),
    pos: [pos, posPhone],
    box: [span(d, letter, 5.1), span(m, letter, 100 / 12)],
  }));

export type GalleryPage = { places: Record<string, string>; panels: GalleryPanel[] };
const page = (sheet: Sheet): GalleryPage => ({ places: places(sheet), panels: panelsOf(sheet) });
export const galleryPages: GalleryPage[] = issue.map(page);

/** The nights the drawings can be seen by, the newest first (GalleryNights.astro), and the page each makes. `year`: its date is said with the
 *  year, as it is not the latest night's. */
type GalleryNight = { slug: string; name: Event['title']; date: string; year: boolean; page: GalleryPage };
export const galleryNights: GalleryNight[] = pastEvents
  .filter((e) => e.slug in takenOn)
  .sort((a, b) => b.date.localeCompare(a.date))
  .map((e, _, all) => ({
    slug: e.slug,
    name: e.title,
    date: e.date,
    year: e.date.slice(0, 4) !== all[0].date.slice(0, 4),
    page: page(takenOn[e.slug]),
  }));

/* ---------- «Фильмы ночи» ---------- */

/** Four scenes of one night, from the doors until morning: the first picture of its film (films.ts), its name and, for an act of the night
 *  (content.ts), its hour. `f`: its
 *  share of the strip's width on a computer (gallery.css, where the strip's height is). `closer`: how much larger than its panel asks the drawing
 *  is shown (gallery.css). */
type Scene = { src: string; alt: L; name: L; time?: string; pos: string; f: number; box: Box };
const scene = (name: Name, title: L, pos: string, f: number, phone: Box[1], time?: string, closer = 1): Scene => ({
  src: file(name),
  alt: drawing(name).alt,
  name: title,
  time,
  pos,
  f,
  box: [
    { w: 19.3 * f, h: 41 * closer },
    { w: phone.w, h: phone.h * closer },
  ],
});
const [doors, , , morning] = night.acts;
export const galleryFilms: Scene[] = [
  scene('doors', doors.title, '50% 50%', 1.1, { w: 100, h: 116 }, doors.time, 1.4),
  scene('mic', { ru: 'Живой вокал', en: 'Live vocals', zh: '现场演唱' }, '50% 40%', 0.95, { w: 50, h: 84 }),
  scene('hookah', { ru: 'Паровые коктейли', en: 'Steam cocktails', zh: '蒸汽鸡尾酒' }, '50% 20%', 1.05, {
    w: 50,
    h: 84,
  }),
  scene('morning', morning.title, '62% 50%', 1.9, { w: 100, h: 108 }, morning.time),
];

/* ---------- The words ---------- */

export const galleryText = {
  title: { ru: 'Медиа', en: 'Media', zh: '影像' } as L,
  sub: { ru: 'Клуб <em>изнутри</em>', en: 'Inside <em>the club</em>', zh: '俱乐部<em>内部</em>' } as L,
  description: {
    ru: 'HOTLAND в рисунках и фильмах: сцена, артистки, бар и ночь до утра. В зале не снимают, остальное только вживую.',
    en: 'HOTLAND in drawings and films: the stage, the artists, the bar and the night until morning. No cameras inside: the rest, in person only.',
    zh: '画笔与影片中的HOTLAND：舞台、艺人、酒吧，以及直到清晨的夜晚。场内禁止拍摄，其余只能亲临体验。',
  } as L,
  drawings: { ru: 'Рисунки', en: 'Drawings', zh: '画作' } as L,
  allNights: { ru: 'Все вечера', en: 'All nights', zh: '全部' } as L,
  byNight: { ru: 'Рисунки по вечерам', en: 'Drawings by night', zh: '按活动查看画作' } as L,
  films: { ru: 'Фильмы ночи', en: 'Films of\u00a0the night', zh: '夜之影片' } as L,
  filmsLead: {
    ru: 'Короткие сцены из клуба, от дверей до утра. Любую можно открыть на весь экран.',
    en: 'Short scenes from the club, from the doors until morning. Any of them opens full screen.',
    zh: '俱乐部的短片，从开门到清晨。每一段都可以全屏观看。',
  } as L,
  /** The page's last word, before the way on. */
  end: {
    ru: 'Остальное только вживую: <em>в\u00a0зале не\u00a0снимают.</em>',
    en: 'The rest, in\u00a0person only: <em>no cameras inside.</em>',
    zh: '其余只能亲临体验：<em>场内禁止拍摄。</em>',
  } as L,
};
