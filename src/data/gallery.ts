// The gallery page (/ru/gallery/, /en/gallery/): 18 pictures and 16 films. The pictures are the club's new set of
// photographs (2026-11-13; the earlier 42 left the gallery, their files stay for the rest of the site) and the bar
// card's three films, which come to life in the walk when you stop in front of them; all in a shuffled order
// (`order`). Captions (RU and EN) and alt texts describe each picture for screen
// readers and the full-screen viewer. Files live in /public/media (gal-NN-*.webp, with 720 px thumbnails) and
// /public/video (the teaser).
import type { L } from './i18n';
import { night, acts, pastEvents } from './content';
import { usualNight } from './site';

export type GalleryPhoto = {
  /** The picture at full size. */
  src: string;
  /** A 720 px wide copy, for phones and the grid. */
  thumb?: string;
  /** Width of the full-size file in pixels (for srcset). */
  w: number;
  /** Width / height, as CSS aspect-ratio. */
  ratio: string;
  cap: L;
  /** A second line under the caption, for the big moments. */
  sub?: L;
  alt: L;
  /** A short film of the same scene: it comes to life when the picture is in focus. */
  film?: string;
  /** A wide picture, shown centred as a big moment. */
  wide?: boolean;
  /** The night it was taken on: that night's slug among the Афиша's (data/cms/events.json); none for the club itself. */
  night?: string;
};

export type GalleryFilm = {
  src: string;
  poster: string;
  ratio: string;
  /** The same film cut for a portrait screen. */
  srcPhone?: string;
  posterPhone?: string;
  ratioPhone?: string;
  /** The hour of the night, for the four acts. */
  time?: string;
  cap: L;
  alt: L;
};

const m = (file: string) => `/media/${file}`;
const shot = (name: string, w: number, ratio: string, cap: L, alt: L, more: Partial<GalleryPhoto> = {}): GalleryPhoto => ({
  src: m(`${name}.webp`), thumb: m(`${name}-thumb.webp`), w, ratio, cap, alt, ...more,
});

/** Every picture of the walk: the club's new set of photographs, and the bar card's three films (the menu page's
 *  tabs) as pictures that come to life when you stop in front of them. */
const pictures: GalleryPhoto[] = [
  shot('gal-01-pole-red-smoke', 1152, '2/3', { ru: 'В красном дыму', en: 'In the red smoke', zh: '红色烟雾中' }, { ru: 'Артистка вниз головой на пилоне, вокруг красный дым и бархатный занавес', en: 'An artist upside down on the pole, red smoke and a velvet curtain around her', zh: '艺人倒挂在钢管上，四周是红色烟雾和天鹅绒大幕' }),
  shot('gal-02-duet-red-blue', 1152, '2/3', { ru: 'Дуэт', en: 'The duet', zh: '双人' }, { ru: 'Две артистки в чёрном кружеве обнимаются в красном свете', en: 'Two artists in black lace embrace in red light', zh: '两位身着黑色蕾丝的艺人在红光中相拥' }),
  shot('gal-03-on-the-bar', 1152, '2/3', { ru: 'На стойке', en: 'On the bar', zh: '吧台上' }, { ru: 'Артистка в прозрачном чёрном боди лежит на мраморной стойке бара, ноги вверх', en: 'An artist in a sheer black bodysuit lies on the marble bar, legs raised', zh: '身着透明黑色连体衣的艺人躺在大理石吧台上，双腿抬起' }),
  shot('gal-04-blue-velvet-chair', 1152, '2/3', { ru: 'Бархатный стул', en: 'The velvet chair', zh: '天鹅绒椅' }, { ru: 'Артистка с татуировками, в чёрном корсете и чулках, на красном бархатном стуле', en: 'A tattooed artist in a black corset and stockings on a red velvet chair', zh: '身着黑色束身衣和长筒袜、带有纹身的艺人坐在红色天鹅绒椅上' }),
  shot('gal-05-foam-from-above', 1152, '2/3', { ru: 'Пена', en: 'Foam', zh: '泡沫' }, { ru: 'Вид сверху: артистка лежит в белой пене, руки раскинуты', en: 'From above: an artist lies in white foam, arms spread', zh: '俯视：艺人躺在白色泡沫中，双臂展开' }),
  shot('gal-06-dressing-room', 1152, '2/3', { ru: 'Гримёрка', en: 'The dressing room', zh: '化妆间' }, { ru: 'За кулисами: две артистки у зеркала в гримёрке, позади вешалка с костюмами', en: 'Backstage: two artists at the dressing-room mirror, a rail of costumes behind them', zh: '后台：两位艺人在化妆间镜前，身后挂着一排演出服' }),
  shot('gal-07-red-stripes', 1152, '2/3', { ru: 'Полосы света', en: 'Stripes of light', zh: '光影条纹' }, { ru: 'Артистка в полосах красного света у бархатного занавеса и пилона', en: 'An artist in stripes of red light by a velvet curtain and the pole', zh: '艺人站在天鹅绒大幕和钢管旁，身上落着红色光影条纹' }),
  shot('gal-08-over-the-shoulder', 1408, '1/1', { ru: 'Через плечо', en: 'Over the shoulder', zh: '回眸' }, { ru: 'Артистка спиной, в длинных чёрных кружевных перчатках, смотрит через плечо', en: 'An artist seen from behind in long black lace gloves, looking over her shoulder', zh: '背对镜头的艺人，戴着黑色蕾丝长手套，回眸一望' }),
  shot('gal-09-duet-curtain', 1152, '2/3', { ru: 'У занавеса', en: 'By the curtain', zh: '大幕旁' }, { ru: 'Две артистки в чёрном белье и чулках у красного занавеса и пилона', en: 'Two artists in black lingerie and stockings by the red curtain and the pole', zh: '两位身着黑色内衣和长筒袜的艺人站在红色大幕和钢管旁' }),
  shot('gal-10-red-light', 1152, '2/3', { ru: 'Красный свет', en: 'Red light', zh: '红光' }, { ru: 'Артистка в красном латексе, с косами, на зеркальном полу под красным прожектором', en: 'An artist in red latex, her hair in braids, on a mirrored floor under a red spotlight', zh: '身着红色乳胶装、梳着辫子的艺人站在红色聚光灯下的镜面地板上' }),
  shot('gal-11-foam-bath', 1152, '2/3', { ru: 'Пенная ванна', en: 'The foam bath', zh: '泡沫浴' }, { ru: 'Артистка в пенной ванне, позади огни бара', en: 'An artist in a foam bath, the lights of the bar behind her', zh: '泡沫浴中的艺人，身后是酒吧的灯光' }),
  shot('gal-12-corset-chair', 1152, '2/3', { ru: 'Корсет', en: 'The corset', zh: '束身衣' }, { ru: 'Брюнетка в чёрном корсете и чулках на красном бархатном стуле', en: 'A brunette in a black corset and stockings on a red velvet chair', zh: '身着黑色束身衣和长筒袜的黑发女子坐在红色天鹅绒椅上' }),
  shot('gal-13-blue-stripes', 1152, '2/3', { ru: 'Под лучами', en: 'Under the beams', zh: '光束之下' }, { ru: 'Артистка с поднятыми руками, по телу полосы красного света', en: 'An artist with her arms raised, stripes of red light across her body', zh: '举起双臂的艺人，红色光束掠过身体' }),
  shot('gal-14-armchair-duet', 1152, '2/3', { ru: 'Кресло', en: 'The armchair', zh: '扶手椅' }, { ru: 'Две артистки в чёрных корсетах: рыжая стоит за креслом, брюнетка сидит в нём', en: 'Two artists in black corsets: a redhead stands behind the armchair, a brunette sits in it', zh: '两位身着黑色束身衣的艺人：红发女子站在扶手椅后，黑发女子坐在椅中' }),
  shot('gal-15-behind-the-curtain', 1152, '2/3', { ru: 'За занавесом', en: 'Behind the curtain', zh: '大幕之后' }, { ru: 'Артистка выглядывает из-за красного бархатного занавеса', en: 'An artist looks out from behind the red velvet curtain', zh: '艺人从红色天鹅绒大幕后探出身来' }),
  shot('bar-menu-bar', 848, '4/5', { ru: 'Бар', en: 'The bar', zh: '酒吧' }, { ru: 'Бар: артистка в чёрном кружеве и чулках сидит на стойке и льёт шампанское из бутылки', en: 'The bar: an artist in black lace and stockings sits on the bar and pours champagne from the bottle', zh: '酒吧：身着黑色蕾丝和长筒袜的艺人坐在吧台上，从瓶中倒出香槟' }, { film: m('bar-menu-bar-loop.mp4') }),
  shot('bar-menu-kitchen', 848, '4/5', { ru: 'Кухня до утра', en: 'The kitchen until morning', zh: '厨房营业至清晨' }, { ru: 'Кухня: артистка в чёрном атласе на красном бархатном диване ест клубнику в шоколаде; торт, свечи и бокалы', en: 'The kitchen: an artist in black satin on a red velvet banquette eats a chocolate strawberry; cake, candles and coupes', zh: '厨房：身着黑色缎面服装的艺人坐在红色天鹅绒卡座上吃巧克力草莓；蛋糕、蜡烛和香槟杯' }, { film: m('bar-menu-kitchen-loop.mp4') }),
  shot('bar-menu-entry', 848, '4/5', { ru: 'Сцена', en: 'The stage', zh: '舞台' }, { ru: 'Сцена: артистка танцует у пилона на круглой сцене, позади красный занавес, на столах свечи', en: 'The stage: an artist dances at the pole on the round stage, a red curtain behind her, candles on the tables', zh: '舞台：艺人在圆形舞台的钢管旁起舞，身后是红色大幕，桌上点着蜡烛' }, { film: m('bar-menu-entry-loop.mp4') }),
];

/** The walk's order: shuffled (the client: "put everything in random order"), with the three films spread through it
 *  (the first picture is one, so the walk shows at once that its pictures can come to life), no two duets and no two
 *  foam pictures side by side. */
const order = [
  'bar-menu-kitchen', 'gal-06-dressing-room', 'gal-08-over-the-shoulder', 'gal-01-pole-red-smoke', 'gal-15-behind-the-curtain',
  'gal-03-on-the-bar', 'bar-menu-entry', 'gal-05-foam-from-above', 'gal-09-duet-curtain', 'gal-13-blue-stripes',
  'gal-07-red-stripes', 'gal-02-duet-red-blue', 'gal-10-red-light', 'gal-04-blue-velvet-chair', 'bar-menu-bar',
  'gal-11-foam-bath', 'gal-12-corset-chair', 'gal-14-armchair-duet',
];

/** Which night each picture was taken on: a night's slug (data/cms/events.json, «past»), and its pictures by name. A
 *  picture in no list here is seen under «Все вечера» only; a night with no pictures is not offered. PLACEHOLDERS, as
 *  the past nights themselves are, until the club sends its first evenings (2026-12-22). To add an evening: its
 *  pictures into `pictures` and `order` above, and one line here. */
const takenOn: Record<string, string[]> = {
  silver: ['gal-03-on-the-bar', 'gal-05-foam-from-above', 'gal-08-over-the-shoulder', 'gal-11-foam-bath'],
  neon: ['gal-02-duet-red-blue', 'gal-07-red-stripes', 'gal-09-duet-curtain', 'gal-10-red-light', 'gal-13-blue-stripes'],
  pink: ['gal-12-corset-chair', 'gal-14-armchair-duet', 'gal-15-behind-the-curtain'],
  blue: ['bar-menu-kitchen', 'gal-06-dressing-room', 'gal-01-pole-red-smoke', 'bar-menu-entry', 'gal-04-blue-velvet-chair', 'bar-menu-bar'],
};
const nightOf = (name: string) => Object.keys(takenOn).find((slug) => takenOn[slug].includes(name));

export const galleryPhotos: GalleryPhoto[] = order.map((name) => {
  const p = pictures.find((x) => x.src === m(`${name}.webp`));
  if (!p) throw new Error(`gallery: no picture ${name}`);
  return { ...p, night: nightOf(name) };
});

/** The nights the photographs can be seen by, the newest first (GalleryNights.astro); `year`: its date is said with the
 *  year, as it is not the latest night's. */
export type GalleryNight = { slug: string; name: L; date: string; year: boolean };
export const galleryNights: GalleryNight[] = pastEvents
  .filter((e) => galleryPhotos.some((p) => p.night === e.slug))
  .sort((a, b) => b.date.localeCompare(a.date))
  .map((e, _, all) => ({ slug: e.slug, name: { ...e.title, zh: e.title.zh ?? e.title.en }, date: e.date, year: e.date.slice(0, 4) !== all[0].date.slice(0, 4) }));

/** What the page opens on: every photograph ('') while there are few enough to walk past, and from more than this the
 *  newest night («когда их будет пятьсот… придётся пролистывать каждую»: the call of 15 December). */
const FEW = 60;
export const openingNight = galleryPhotos.length > FEW ? galleryNights[0]?.slug ?? '' : '';

const loop = (name: string, ratio: string, cap: L, alt: L): GalleryFilm => ({ src: m(`${name}-loop.mp4`), poster: m(`${name}-thumb.webp`), ratio, cap, alt });
const act = (name: string, time: string, cap: L, alt: L): GalleryFilm => ({
  src: m(`${name}.mp4`), poster: m(`${name}.webp`), ratio: '16/9',
  srcPhone: m(`${name}-phone.mp4`), posterPhone: m(`${name}-phone.webp`), ratioPhone: '4/5', time, cap, alt,
});

// The films' names are the club's own words where it has them: the night's four acts (the Афиша's programme), the
// show's acts and the Афиша's nights (data/content.ts), so a name here is the name everywhere. A film's line under
// its name in the viewer is its alt text, said plainly: the colours a picture keeps (styles/colour.css: the club's red, or
// the whole picture) are named, the blue, pink and purple the grade takes away are not.
const actOf = (time: string, or: L): L => night.acts.find((a) => a.time === time)?.title ?? or;
const numberOf = (img: string, or: L): L => acts.find((a) => a.img === img)?.title ?? or;

export const galleryFilms: GalleryFilm[] = [
  { src: '/video/hero-d.mp4', poster: '/video/hero-d.webp', ratio: '16/9', srcPhone: '/video/hero-m.mp4', posterPhone: '/video/hero-m.webp', ratioPhone: '9/16',
    cap: { ru: 'Ночь в HOTLAND', en: 'A night at HOTLAND', zh: 'HOTLAND之夜' },
    alt: { ru: 'Артистка на круглой сцене, лучи прожекторов, пилон и лазеры; в конце палец у губ: только между нами', en: 'An artist on the round stage, spotlights, the pole and lasers; at the end a finger to the lips: just between us', zh: '圆形舞台上的艺人、聚光灯光束、钢管和激光；最后，手指抵在唇边：只在你我之间' } },
  act('night-1-2200-doors', usualNight.open, actOf(usualNight.open, { ru: 'Двери и ужин', en: 'Doors & dinner', zh: '开门与晚餐' }), { ru: 'Хостес в чёрном атласе открывает двери клуба и приглашает внутрь', en: 'A hostess in black satin opens the club’s doors and asks you in', zh: '身着黑色缎面礼服的女接待打开俱乐部大门，请您入内' }),
  act('night-2-2330-first-show', '23:30', actOf('23:30', { ru: 'Первое шоу', en: 'First show', zh: '第一场演出' }), { ru: 'Артистка в кристаллах делает шаг к залу, за ней раскрываются чёрные веера из перьев', en: 'An artist in crystals steps towards the room as black feather fans open behind her', zh: '一身水晶装饰的艺人走向观众，身后展开黑色羽毛扇' }),
  act('night-3-0130-second-show', '01:30', actOf('01:30', { ru: 'Второе шоу', en: 'Second show', zh: '第二场演出' }), { ru: 'Артистка в кристаллах на краю сцены у пилона смотрит в камеру', en: 'An artist in crystals on the edge of the stage by the pole looks into the camera', zh: '一身水晶装饰的艺人站在舞台边缘的钢管旁，望向镜头' }),
  act('night-4-0600-till-morning', usualNight.close, actOf(usualNight.close, { ru: 'До утра', en: 'Until morning', zh: '直到清晨' }), { ru: 'Девушка в пайетках у бара: туфли в одной руке, шампанское в другой, за окном рассвет', en: 'A woman in sequins at the bar, her heels in one hand and champagne in the other, dawn in the window', zh: '身着亮片礼服的女子站在吧台边：一手拎着高跟鞋，一手端着香槟，窗外天色渐亮' }),
  loop('poster-1-velvet', '9/16', { ru: 'Velvet', en: 'Velvet', zh: 'Velvet' }, { ru: 'Артистка в бархатном корсете и длинных перчатках перед багровым занавесом', en: 'An artist in a velvet corset and opera gloves before a crimson curtain', zh: '身着天鹅绒束身衣、戴长手套的艺人站在深红色大幕前' }),
  loop('poster-2-courchevel', '9/16', { ru: 'Courchevel', en: 'Courchevel', zh: 'Courchevel' }, { ru: 'Блондинка в белом меху и кристаллах, бокал шампанского, падает снег', en: 'A blonde in white fur and crystals, a glass of champagne, falling snow', zh: '身披白色皮草、点缀水晶的金发女子，手持香槟，雪花飘落' }),
  loop('poster-3-ritual', '9/16', { ru: 'Ritual', en: 'Ritual', zh: 'Ritual' }, { ru: 'Девушка в кружевной маске среди чёрных свечей и багрового воска', en: 'A woman in a lace mask among black candles and crimson wax', zh: '戴蕾丝面具的女子置身黑色蜡烛和深红色蜡液之间' }),
  loop('poster-4-new-year', '9/16', { ru: 'Silver', en: 'Silver', zh: 'Silver' }, { ru: 'Девушка в серебряных пайетках с бокалом, вокруг конфетти', en: 'A woman in silver sequins with a glass, confetti all around', zh: '身着银色亮片服装、手持酒杯的女子，四周彩屑纷飞' }),
  loop('artist-1-pole', '3/4', numberOf('artist-1-pole.webp', { ru: 'Пилон', en: 'Pole', zh: '钢管舞' }), { ru: 'Артистка в чёрном бархатном боди у серебряного пилона', en: 'An artist in a black velvet bodysuit at the silver pole', zh: '身着黑色天鹅绒连体衣的艺人站在银色钢管旁' }),
  loop('artist-3-aerial', '3/4', numberOf('artist-3-aerial.webp', { ru: 'Акробатика', en: 'Aerial', zh: '空中杂技' }), { ru: 'Артистка в багровом на воздушном кольце высоко над сценой', en: 'An artist in crimson on an aerial hoop high above the stage', zh: '身着深红色服装的艺人在舞台高处的空中吊环上' }),
  loop('artist-5-live-vocal', '3/4', numberOf('artist-5-live-vocal.webp', { ru: 'Живой вокал', en: 'Live vocals', zh: '现场演唱' }), { ru: 'Винтажный серебряный микрофон в руках в атласных перчатках', en: 'A vintage silver microphone in satin-gloved hands', zh: '戴缎面手套的双手握着复古银色麦克风' }),
  loop('bar-menu-bar', '4/5', { ru: 'Бар', en: 'The bar', zh: '酒吧' }, { ru: 'Артистка в чёрном кружеве и чулках сидит на стойке и льёт шампанское из бутылки', en: 'An artist in black lace and stockings sits on the bar and pours champagne from the bottle', zh: '身着黑色蕾丝和长筒袜的艺人坐在吧台上，从瓶中倒出香槟' }),
  loop('bar-menu-kitchen', '4/5', { ru: 'Кухня до утра', en: 'The kitchen until morning', zh: '厨房营业至清晨' }, { ru: 'Артистка в чёрном атласе на красном бархатном диване ест клубнику в шоколаде; торт, свечи и бокалы', en: 'An artist in black satin on a red velvet banquette eats a chocolate strawberry; cake, candles and coupes', zh: '身着黑色缎面服装的艺人坐在红色天鹅绒卡座上吃巧克力草莓；蛋糕、蜡烛和香槟杯' }),
  loop('bar-menu-entry', '4/5', { ru: 'Сцена', en: 'The stage', zh: '舞台' }, { ru: 'Артистка танцует у пилона на круглой сцене, позади красный занавес, на столах свечи', en: 'An artist dances at the pole on the round stage, a red curtain behind her, candles on the tables', zh: '艺人在圆形舞台的钢管旁起舞，身后是红色大幕，桌上点着蜡烛' }),
  loop('hookah-lounge', '4/5', { ru: 'Паровые коктейли', en: 'Steam cocktails', zh: '蒸汽鸡尾酒' }, { ru: 'Девушка в чёрном атласе выдыхает пар на красном бархатном диване', en: 'A woman in black satin breathes out vapour on a red velvet banquette', zh: '身着黑色缎面服装的女子坐在红色天鹅绒卡座上吐出蒸汽' }),
];

/** "18 фото и 16 фильмов" / "18 photos, 16 films", in its parts: the page links each half to its section. */
export function galleryCount(lang: 'ru' | 'en' | 'zh') {
  const p = galleryPhotos.length;
  const f = galleryFilms.length;
  if (lang === 'en') return { photos: `${p} photos`, and: ', ', films: `${f} films` };
  if (lang === 'zh') return { photos: `${p}张照片`, and: '，', films: `${f}部影片` };
  const n10 = f % 10;
  const n100 = f % 100;
  const films = n10 === 1 && n100 !== 11 ? 'фильм' : n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14) ? 'фильма' : 'фильмов';
  return { photos: `${p}\u00a0фото`, and: ' и ', films: `${f}\u00a0${films}` };
}

export const galleryText = {
  title: { ru: 'Медиа', en: 'Media', zh: '影像' } as L,
  description: { ru: 'Фото и фильмы из HOTLAND: сцена, артистки, бар и ночь до утра. В зале не снимают, остальное только вживую.', en: 'Photographs and films from HOTLAND: the stage, the artists, the bar and the night until morning. No cameras inside: the rest, in person only.', zh: 'HOTLAND的照片与影片：舞台、艺人、酒吧，以及直到清晨的夜晚。场内禁止拍摄，其余只能亲临体验。' } as L,
  photos: { ru: 'Фото', en: 'Photos', zh: '照片' } as L,
  allNights: { ru: 'Все вечера', en: 'All nights', zh: '全部' } as L,
  byNight: { ru: 'Фото по вечерам', en: 'Photos by night', zh: '按活动查看照片' } as L,
  films: { ru: 'Фильмы ночи', en: 'Films of\u00a0the night', zh: '夜之影片' } as L,
  filmsLead: { ru: 'Короткие сцены из клуба, от дверей до утра. Любую можно открыть на весь экран.', en: 'Short scenes from the club, from the doors until morning. Any of them opens full screen.', zh: '俱乐部的短片，从开门到清晨。每一段都可以全屏观看。' } as L,
  /** The page's last word before the footer's invitation. */
  end: { ru: 'Остальное только вживую: в\u00a0зале не\u00a0снимают.', en: 'The rest, in person only: no cameras inside.', zh: '其余只能亲临体验：场内禁止拍摄。' } as L,
};
