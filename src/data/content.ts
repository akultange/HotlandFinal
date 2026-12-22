// All page content in Russian and English. The facts (prices, sets, events, photos and films in /public/media)
// come from the club's own content pack (HOTLAND-site, sixth version); nothing here comes from another club.
// The words were rewritten on 2026-11-11 in the club's own voice (since 2026-11-19 the club calls itself a premium
// gentlemen's club, not a cabaret, and speaks of membership, not VIP): theatre rather than a strip
// club, never compared with another venue by name. Plain enough to read at a glance, with a wink.
// Dates, prices, inclusions and the address are PLACEHOLDERS until the club confirms them.
import type { L } from './i18n';
import eventsData from './cms/events.json';
// (the club's hours, from site.ts: the doors, the last act and the hours the copy quotes are its usual night)
import { usualNight, hoursOther } from './site';

/** A file in /public/media. */
export const media = (file: string) => `/media/${file}`;

type Shot = { img: string; alt: L; loop?: string };

/* ---------- Manifesto and house rules ---------- */

export const manifesto = {
  title: { ru: 'Город остаётся за дверью', en: 'The city stays outside', zh: '城市留在门外' } as L,
  text: { ru: 'Внутри сцена, ужин и бар до утра. Телефоны в чехлах, в зале не снимают. Остальное между нами.', en: 'Inside: the stage, dinner and the bar until morning. Phones stay sealed and nobody films. The rest is between us.', zh: '门内是舞台、晚餐和营业至清晨的酒吧。手机封存，场内禁止拍摄。其余，只在你我之间。' } as L,
  shot: { img: 'manifesto.webp', loop: 'manifesto-loop.mp4', alt: { ru: 'Портрет в кружевной маске, полоса багрового света', en: 'A portrait in a lace mask, a stripe of crimson light', zh: '戴蕾丝面具的肖像，一道深红色的光' } } as Shot,
};

export const houseRulesTitle: L = { ru: 'Правила дома', en: 'House rules', zh: '场内规则' };
/** A short name for each house rule, numbered as a code is, I to IV (About, the home page's objects). */
export const houseRuleNames: L[] = [
  { ru: 'Телефон в чехле', en: 'Phone in a pouch', zh: '手机封存' },
  { ru: 'Конфиденциальность', en: 'Confidentiality', zh: '保密' }, // (under the stamp: the club's notes 1.5, P02; until 2026-12-13 «Без съёмки»)
  { ru: 'Свой менеджер', en: 'Your own manager', zh: '专属经理' },
  { ru: '18+ и дресс-код', en: '18+ and dress code', zh: '18+与着装要求' },
];
export const houseRules: L[] = [
  { ru: 'Телефон остаётся у входа в запечатанном чехле до конца вечера.', en: 'Your phone stays at the door, sealed in a pouch, until you leave.', zh: '手机在入口处封入密封袋，保存至当晚结束。' },
  { ru: 'Фото и видео в зале запрещены. Без исключений.', en: 'No photos or video inside. No exceptions.', zh: '场内禁止拍照和录像，没有例外。' },
  { ru: 'Личный менеджер встречает у двери и ведёт вас весь вечер.', en: 'A personal manager meets you at the door and looks after you all night.', zh: '专属经理在门口迎接，并全程陪同您整晚。' },
  { ru: 'Вход строго 18+, с паспортом. Дресс-код: элегантно, без\u00a0спортивного.', en: 'Strictly 18+, with ID. Dress code: smart, no sportswear.', zh: '仅限18岁以上，凭护照入场。着装要求：优雅得体，谢绝运动装。' },
];

/* ---------- One night in four acts ---------- */

export type Act = { time: string; title: L; text: L; img: string; imgPhone: string; film: string; filmPhone: string; alt: L };

export const night = {
  title: { ru: 'Ночь в\u00a0четырёх актах', en: 'A\u00a0night in\u00a0four acts', zh: '四幕之夜' } as L, // (three words to the Dial: a preposition, an article, holds to its word)
  lead: { ru: `Двери открываются в ${usualNight.open}. Потом ужин, два шоу и бар до утра. Антракт можно взять когда угодно.`, en: `Doors open at ${usualNight.open}. Then dinner, two shows and the bar until morning. Take an interval whenever you like.`, zh: `${usualNight.open}开门。随后是晚餐、两场演出和营业至清晨的酒吧。中场休息，随时可以。` } as L,
  acts: [
    {
      time: usualNight.open,
      title: { ru: 'Двери и ужин', en: 'Doors and dinner', zh: '开门与晚餐' },
      text: { ru: 'Менеджер встречает у двери и провожает к столу. Вечер начинается с ужина.', en: 'Your manager meets you at the door and sees you to your table. The evening starts with dinner.', zh: '经理在门口迎接，引您入座。夜晚从晚餐开始。' },
      img: 'night-1-2200-doors.webp', imgPhone: 'night-1-2200-doors-phone.webp', film: 'night-1-2200-doors.mp4', filmPhone: 'night-1-2200-doors-phone.mp4',
      alt: { ru: 'Хостес в чёрном атласе распахивает двери клуба и с улыбкой приглашает внутрь', en: 'A hostess in black satin opens the club doors and invites you in with a smile', zh: '身着黑色缎面礼服的女接待推开俱乐部大门，微笑着请您入内' },
    },
    {
      time: '23:30',
      title: { ru: 'Первое шоу', en: 'The first show', zh: '第一场演出' },
      text: { ru: 'Гаснет свет, открывается занавес. Шоу-балет, бурлеск, акробатика под потолком и живой голос.', en: 'The lights go down and the curtain opens. The dance show, burlesque, aerial work under the ceiling and live vocals.', zh: '灯光渐暗，大幕拉开。舞蹈秀、滑稽歌舞、高空杂技与现场演唱。' },
      img: 'night-2-2330-first-show.webp', imgPhone: 'night-2-2330-first-show-phone.webp', film: 'night-2-2330-first-show.mp4', filmPhone: 'night-2-2330-first-show-phone.mp4',
      alt: { ru: 'Первое шоу: артистка в кристаллах делает шаг к залу, за ней раскрываются чёрные веера из перьев', en: 'The first show: an artist in crystals steps towards the room as black feather fans open behind her', zh: '第一场演出：一身水晶装饰的艺人走向观众，身后展开黑色羽毛扇' },
    },
    {
      time: '01:30',
      title: { ru: 'Второе шоу', en: 'The second show', zh: '第二场演出' },
      text: { ru: 'Другая программа для тех, кто остался. Свет ниже, номера смелее.', en: 'A different programme for those who stay. Lower light, bolder acts.', zh: '为留下的客人准备的另一套节目。灯光更暗，表演更大胆。' },
      img: 'night-3-0130-second-show.webp', imgPhone: 'night-3-0130-second-show-phone.webp', film: 'night-3-0130-second-show.mp4', filmPhone: 'night-3-0130-second-show-phone.mp4',
      alt: { ru: 'Второе шоу: артистка в кристаллах на краю сцены у пилона смотрит в камеру', en: 'The second show: an artist in crystals on the edge of the stage by the pole looks into the camera', zh: '第二场演出：一身水晶装饰的艺人站在舞台边缘的钢管旁，望向镜头' },
    },
    {
      time: usualNight.close,
      title: { ru: 'До утра', en: 'Until morning', zh: '直到清晨' },
      text: { ru: 'Караоке, отдельные кабинеты и бар до закрытия. Машину вызовем мы.', en: 'Karaoke, the private rooms and the bar until closing. We will call your car.', zh: '卡拉OK、私人包间和酒吧，营业至打烊。我们为您叫车。' },
      img: 'night-4-0600-till-morning.webp', imgPhone: 'night-4-0600-till-morning-phone.webp', film: 'night-4-0600-till-morning.mp4', filmPhone: 'night-4-0600-till-morning-phone.mp4',
      alt: { ru: 'До утра: девушка в пайетках у бара, туфли в одной руке, шампанское в другой, за окном рассвет', en: 'Till morning: a woman in sequins at the bar, heels in one hand and champagne in the other, dawn in the window', zh: '直到清晨：身着亮片礼服的女子站在吧台边，一手拎着高跟鞋，一手端着香槟，窗外天色渐亮' },
    },
  ] as Act[],
};

/* ---------- The show: six acts ---------- */

export const cast = {
  title: { ru: 'Ради этого шоу остаются', en: 'The show people stay for', zh: '为这场演出而留下' } as L,
  // (no head count of artists: the casting call on the same pages says the club is casting its first company)
  lead: { ru: 'Двадцать номеров на одной сцене: балет, бурлеск, акробатика, пилон и живой голос.', en: 'Twenty acts on one stage: ballet, burlesque, aerial, pole and live vocals.', zh: '同一舞台上的二十个节目：芭蕾、滑稽歌舞、杂技、钢管舞与现场演唱。' } as L,
};

export type ShowAct = { title: L; text: L } & Shot;

export const acts: ShowAct[] = [
  { title: { ru: 'Пилон', en: 'Pole', zh: '钢管舞' }, text: { ru: 'Номер на серебряном пилоне в центре зала. Ни одного лишнего движения.', en: 'On the silver pole in the middle of the room. Not one wasted move.', zh: '大厅中央的银色钢管上的表演。没有一个多余的动作。' }, img: 'artist-1-pole.webp', loop: 'artist-1-pole-loop.mp4', alt: { ru: 'Артистка в чёрном бархатном боди у серебряного пилона', en: 'An artist in a black velvet bodysuit at the silver pole', zh: '身着黑色天鹅绒连体衣的艺人站在银色钢管旁' } },
  { title: { ru: 'Шоу-балет', en: 'Dance show', zh: '舞蹈秀' }, text: { ru: 'Хореография и костюмы большого театра, только ближе. Каждую ночь в 23:30 и 01:30.', en: 'The choreography and costumes of a grand theatre, only closer. Every night at 23:30 and 01:30.', zh: '大剧院级别的编舞与服装，只是离您更近。每晚23:30和01:30。' }, img: 'artist-4-show-ballet.webp', loop: 'artist-4-show-ballet-loop.mp4', alt: { ru: 'Шоу-балет: артистка в чёрном уборе из перьев и багровой накидке', en: 'Show ballet: an artist in a black feather headdress and a crimson cape', zh: '舞蹈秀：头戴黑色羽饰、身披深红斗篷的艺人' } },
  { title: { ru: 'Бурлеск', en: 'Burlesque', zh: '滑稽歌舞' }, text: { ru: 'Перья и длинные перчатки. Классика жанра.', en: 'Feathers and long gloves. A classic.', zh: '羽毛与长手套。这一类型的经典。' }, img: 'artist-2-burlesque.webp', loop: 'artist-2-burlesque-loop.mp4', alt: { ru: 'Бурлеск: чёрный веер из перьев закрывает лицо, длинные серебряные перчатки', en: 'Burlesque: a black feather fan hides the face, long silver gloves', zh: '滑稽歌舞：黑色羽毛扇遮住脸庞，银色长手套' } },
  { title: { ru: 'Живой вокал', en: 'Live vocals', zh: '现场演唱' }, text: { ru: 'Джаз и соул между номерами. Песню можно заказать и посвятить кому угодно.', en: 'Jazz and soul between the acts. Request a song and dedicate it to anyone you like.', zh: '节目之间是爵士与灵魂乐。可以点歌，献给任何人。' }, img: 'artist-5-live-vocal.webp', loop: 'artist-5-live-vocal-loop.mp4', alt: { ru: 'Живой вокал: винтажный серебряный микрофон в руке в атласной перчатке, дым', en: 'Live vocals: a vintage silver microphone in a satin-gloved hand, smoke', zh: '现场演唱：戴缎面手套的手握着复古银色麦克风，烟雾缭绕' } },
  { title: { ru: 'Акробатика', en: 'Aerial', zh: '空中杂技' }, text: { ru: 'Кольцо под самым потолком. Зал замолкает.', en: 'A hoop right under the ceiling. The room goes quiet.', zh: '吊环悬在天花板下。全场安静下来。' }, img: 'artist-3-aerial.webp', loop: 'artist-3-aerial-loop.mp4', alt: { ru: 'Артистка в багровом на воздушном кольце высоко над сценой', en: 'An artist in crimson on an aerial hoop high above the stage', zh: '身着深红色服装的艺人在舞台高处的空中吊环上' } },
  { title: { ru: 'Дуэты', en: 'Duets', zh: '双人表演' }, text: { ru: 'Двое в одном луче света. Самый смелый номер программы.', en: 'Two in one beam of light. The boldest act of the night.', zh: '两人同在一束光中。整晚最大胆的节目。' }, img: 'artist-6-duets.webp', loop: 'artist-6-duets-loop.mp4', alt: { ru: 'Дуэт: два силуэта спина к спине в узком луче белого света', en: 'A duet: two silhouettes back to back in a narrow beam of white light', zh: '双人表演：两个背靠背的身影站在一束窄窄的白光里' } },
];

/* ---------- Gallery: twelve more nights ---------- */

export const galleryTitle: L = { ru: 'Медиа', en: 'Media', zh: '影像' };

export const gallery: (Shot & { ratio: string })[] = [
  { img: 'gallery-01-velvet-wall.webp', ratio: '2/3', alt: { ru: 'Артистка в чёрном боди с кристаллами у бархатной стены', en: 'An artist in a black crystal bodysuit by a velvet wall', zh: '身着黑色水晶连体衣的艺人站在天鹅绒墙边' } },
  { img: 'gallery-02-backstage-mirror.webp', ratio: '3/4', alt: { ru: 'За кулисами: артистка красит губы у зеркала с лампами', en: 'Backstage: an artist puts on lipstick at a mirror lined with bulbs', zh: '后台：艺人在环绕灯泡的镜子前涂口红' } },
  { img: 'gallery-03-vip-sofa.webp', ratio: '3/4', alt: { ru: 'Отдельный кабинет: девушка в атласном платье на багровом бархатном диване', en: 'A private room: a woman in a satin dress on a crimson velvet sofa', zh: '私人包间：身着缎面裙的女子坐在深红色天鹅绒沙发上' } },
  { img: 'gallery-04-pole-spin.webp', ratio: '2/3', alt: { ru: 'Артистка на пилоне в движении, волосы в полёте, багровый свет', en: 'An artist spinning on the pole, hair flying, crimson light', zh: '钢管上旋转的艺人，长发飞扬，深红色灯光' } },
  { img: 'gallery-05-three-fans.webp', ratio: '16/9', alt: { ru: 'Шоу-балет: три артистки с веерами из перьев на сцене', en: 'Show ballet: three artists with feather fans on stage', zh: '舞蹈秀：三位艺人手持羽毛扇站在舞台上' } },
  { img: 'gallery-06-light-stripe.webp', ratio: '3/4', alt: { ru: 'Портрет: полоса багрового света на глазах', en: 'Portrait: a stripe of crimson light across the eyes', zh: '肖像：一道深红色的光掠过双眼' } },
  { img: 'gallery-07-glove-champagne.webp', ratio: '1/1', alt: { ru: 'Рука в атласной перчатке с браслетом держит бокал шампанского', en: 'A gloved hand with a crystal bracelet holding a coupe of champagne', zh: '戴手链和缎面手套的手端着一杯香槟' } },
  { img: 'gallery-08-hostess-door.webp', ratio: '2/3', alt: { ru: 'Хостес в платье-смокинге у входа, бархатный канат', en: 'The hostess in a tuxedo dress at the door by the velvet rope', zh: '身着燕尾礼服裙的女接待站在门口的天鹅绒围绳旁' } },
  { img: 'gallery-09-singer.webp', ratio: '3/4', alt: { ru: 'Певица в платье с пайетками у винтажного микрофона', en: 'A singer in a sequin gown at a vintage microphone', zh: '身着亮片礼服的歌手站在复古麦克风前' } },
  { img: 'gallery-10-aerial-silks.webp', ratio: '3/4', alt: { ru: 'Воздушная гимнастка на багровых полотнах над сценой', en: 'An aerialist on crimson silks high above the stage', zh: '空中舞者在舞台高处的深红色绸带上' } },
  { img: 'gallery-11-champagne-tower.webp', ratio: '16/9', alt: { ru: 'Башня из бокалов шампанского у мраморной стойки', en: 'A champagne tower at the marble bar', zh: '大理石吧台旁的香槟塔' } },
  { img: 'gallery-12-staircase.webp', ratio: '2/3', alt: { ru: 'Девушка в длинном чёрном платье на винтовой лестнице', en: 'A woman in a long black gown on the spiral staircase', zh: '身着黑色长裙的女子站在旋转楼梯上' } },
];
/** A gallery picture by its number (1–12). */
export const g = (n: number) => gallery[n - 1];

/* ---------- Events ---------- */

export const eventsLead: L = { ru: 'Особые вечера только по\u00a0брони. Выберите вечер, и\u00a0менеджер подтвердит ваш стол.', en: 'Special nights are by reservation only. Choose a night and your manager will confirm your table.', zh: '特别之夜仅限预订。选择一个夜晚，经理会为您确认桌位。' };

/** Each night's poster shows its photograph, img (with its alt), and plays its short film, loop, over it
 *  (PosterCard.astro; since 2026-11-23 again, after two days of posters set in type alone).
 *  zoom and drop: how much closer the poster frames its photo and film, and how far it lowers them (% of the poster's
 *  height; the black at the top of the shot fades into the poster; a negative drop raises them), so the girl stands as
 *  big and as low as on the other posters. Courchevel's shot is wider than the rest, with her face high up.
 *  pos: which part of a photo taller than the poster shows (CSS object-position, photo and film alike; the posters
 *  show the top of the shot unless told otherwise), for a girl who stands lower in her photo than the others do. */
export type Event = { slug: string; date: string; title: L; text: L; entry: number; dress?: L; zoom?: number; drop?: number; pos?: string } & Shot & { loop?: string };

// The nights live in src/data/cms/events.json, which the site's CMS (/cms) edits: «coming» the nights ahead (the
// posters, the booking form's special nights), «past» the nights that have been (the events page, smaller, in black
// and white). PLACEHOLDERS until the club sends its own; their fields are the Event type above.
// Chinese for the nights. The CMS writes Russian and English only, so their Chinese sits here, each line with the
// Russian it translates: should the club rewrite a night's Russian, its line stops matching and the Chinese site shows
// that night's English until someone translates it again (a night added later does the same).
const zhNights: Record<string, Partial<Record<'text' | 'dress' | 'alt', [ru: string, zh: string]>>> = {
  courchevel: { text: ["Альпийская ночь: белый мех и ледяное шампанское до утра.", "阿尔卑斯之夜：白色皮草与冰镇香槟，直到清晨。"], alt: ["блондинка в белом меху и кристаллах, бокал шампанского, падает снег", "Courchevel：身披白色皮草、佩戴水晶的金发女郎，一杯香槟，雪花飘落"] },
  velvet: { text: ["Бархат и красный свет. Дресс-код: красная деталь.", "天鹅绒与红色灯光。着装要求：一处红色点缀。"], dress: ["Красный", "红色"], alt: ["артистка в бархатном корсете и длинных перчатках на фоне багрового занавеса", "Velvet：身着天鹅绒束身衣、戴长手套的艺人，背后是深红色帷幕"] },
  ritual: { text: ["Фирменная ночь HOTLAND: свечи и маски. О ней потом не рассказывают.", "HOTLAND的招牌之夜：烛光与面具。事后无人谈起。"], alt: ["девушка в кружевной маске среди чёрных свечей и багрового воска", "Ritual：戴蕾丝面具的女子，身处黑色蜡烛与深红蜡油之间"] },
  silver: { text: ["Серебро, блёстки и шампанское: ночь, когда сверкал весь зал.", "银色、亮片与香槟：整个大厅熠熠生辉的一夜。"], alt: ["артистка в серебряном платье с бокалом шампанского, вокруг летят блёстки", "Silver：身穿银色礼服、手持香槟的艺人，四周亮片飞舞"] },
  neon: { text: ["Неон, цилиндры и перья: Хеллоуин по‑нашему.", "霓虹、礼帽与羽毛：我们风格的万圣节。"], alt: ["артистка в цилиндре и розовых рукавах под неоновым кольцом", "Neon：头戴礼帽、身着粉色袖套的艺人，站在霓虹光环下"] },
  pink: { text: ["Розовое шампанское башней и красные перчатки. Самая сладкая ночь осени.", "粉红香槟塔与红手套。秋天最甜蜜的一夜。"], alt: ["башня из бокалов с розовым шампанским, рука в красной атласной перчатке", "Pink：盛满粉红香槟的酒杯塔，一只戴红色缎面手套的手"] },
  blue: { text: ["Синий свет и живой джаз: грустил в ту ночь только саксофон.", "蓝色灯光与现场爵士：那一夜，只有萨克斯在忧伤。"], alt: ["певица в чёрном платье с блёстками у микрофона в бирюзовых лучах, за ней артистки", "Blue：身穿黑色亮片礼服的歌手站在麦克风前，沐浴在青绿色光束中，身后是艺人们"] },
};
const withZh = (e: Event): Event => {
  const z = zhNights[e.slug];
  if (!z) return e;
  const add = <T extends L | undefined>(f: T, k: 'text' | 'dress' | 'alt'): T => (f && z[k] && z[k]![0] === f.ru ? { ...f, zh: z[k]![1] } : f);
  return { ...e, text: add(e.text, 'text'), dress: add(e.dress, 'dress'), alt: add(e.alt, 'alt') };
};
export const events: Event[] = (eventsData.coming as Event[]).map(withZh);

/** Nights that have been (the events page shows them under the coming ones, smaller and in black and white, each
 *  leading to the gallery). PLACEHOLDERS, like the coming nights, until the club sends its own. */
export const pastEvents: Event[] = (eventsData.past as Event[]).map(withZh);

/* ---------- Membership: three cards, five zones (the object keeps its old name, vip) ---------- */

export const vip = {
  title: { ru: 'Членство <em>в клубе</em>', en: 'Club <em>membership</em>', zh: '俱乐部<em>会员</em>' } as L,
  lead: { ru: 'Три карты клуба: стол в зале, ложа у сцены или отдельный кабинет. Выберите карту, остальное сделает менеджер.', en: 'Three club cards: a table in the main room, a booth by the stage or a private room. Choose a card; your manager arranges the rest.', zh: '三种俱乐部会员卡：大厅桌位、舞台边包厢或私人包间。选择一张卡，其余由经理安排。' } as L,
  request: { ru: 'Запросить карту', en: 'Request a card', zh: '申请会员卡' } as L,
};

/** The three cards. Their names read like the age on a bottle (the approved «Между» board: Silver, Black and Bordeaux
 *  became Выдержка 12, 18 and 25); the finishes stay as they were (MemberCards.astro: cloth, steel, nappa). */
export const tiers: { name: L; sub: L; items: L[] }[] = [
  { name: { ru: 'Выдержка 12', en: 'Aged 12', zh: '陈酿 12' }, sub: { ru: 'Стол в зале', en: 'A table in the main room', zh: '大厅桌位' }, items: [{ ru: 'Бутылка на выбор и закуски', en: 'A bottle of your choice and snacks', zh: '任选一瓶酒水及小食' }, { ru: 'Места с видом на сцену', en: 'Seats facing the stage', zh: '正对舞台的座位' }, { ru: 'Встреча у двери', en: 'Met at the door', zh: '门口迎接' }] },
  { name: { ru: 'Выдержка 18', en: 'Aged 18', zh: '陈酿 18' }, sub: { ru: 'Ложа у сцены', en: 'A booth by the stage', zh: '舞台边包厢' }, items: [{ ru: 'Ужин-сет на каждого гостя', en: 'A dinner set for every guest', zh: '每位宾客一份晚餐套餐' }, { ru: 'Две бутылки на выбор', en: 'Two bottles of your choice', zh: '任选两瓶酒水' }, { ru: 'Номер у вашей ложи', en: 'A performance at your booth', zh: '包厢前专属表演' }] },
  { name: { ru: 'Выдержка 25', en: 'Aged 25', zh: '陈酿 25' }, sub: { ru: 'Отдельный кабинет на всю ночь', en: 'A private room for the whole night', zh: '整晚私人包间' }, items: [{ ru: 'Ужин от шефа и шампанское без ограничений', en: 'Chef’s dinner and unlimited champagne', zh: '主厨晚餐与畅饮香槟' }, { ru: 'Своё шоу в вашем кабинете', en: 'A show of your own in your room', zh: '包间内专属演出' }, { ru: 'Личный менеджер на весь вечер', en: 'Your own manager for the whole night', zh: '整晚专属经理' }] },
];

/** The club's zones (the membership page). `book`: the booking form's choice that a zone's link opens with; `cta`: that link's
 *  words, naming what you book (a zone may be a room, not a table). */
export const zones: ({ title: L; text: L; book: 'table' | 'card' | 'lounge' | 'karaoke'; cta: L } & Shot)[] = [
  { book: 'table', cta: { ru: 'Забронировать', en: 'Book', zh: '预订' }, title: { ru: 'Стол в зале', en: 'A table in the main room', zh: '大厅桌位' }, text: { ru: 'Главный зал. Вся сцена перед вами.', en: 'The main room. The whole stage in front of you.', zh: '主厅。整个舞台尽在眼前。' }, img: 'gallery-05-three-fans.webp', alt: { ru: 'Шоу-балет: три артистки с веерами из перьев на сцене', en: 'Show ballet: three artists with feather fans on stage', zh: '舞蹈秀：三位艺人手持羽毛扇站在舞台上' } },
  { book: 'table', cta: { ru: 'Забронировать', en: 'Book', zh: '预订' }, title: { ru: 'Ложа у сцены', en: 'A booth by the stage', zh: '舞台边包厢' }, text: { ru: 'Ближе к сцене только артистки.', en: 'Only the artists are closer to the stage.', zh: '比这里更靠近舞台的，只有艺人。' }, img: 'night-3-0130-second-show.webp', alt: { ru: 'Артистка в кристаллах на краю сцены у пилона', en: 'An artist in crystals on the edge of the stage by the pole', zh: '一身水晶装饰的艺人站在舞台边缘的钢管旁' } },
  { book: 'card', cta: { ru: 'Забронировать', en: 'Book', zh: '预订' }, title: { ru: 'Отдельный кабинет', en: 'A private room', zh: '私人包间' }, text: { ru: 'Дверь закрыта. Вечер ваш.', en: 'The door is closed. The evening is yours.', zh: '门已关上。夜晚属于您。' }, img: 'gallery-03-vip-sofa.webp', alt: { ru: 'Отдельный кабинет: девушка в атласном платье на бархатном диване', en: 'A private room: a woman in a satin dress on a velvet sofa', zh: '私人包间：身着缎面裙的女子坐在天鹅绒沙发上' } },
  { book: 'karaoke', cta: { ru: 'Забронировать', en: 'Book', zh: '预订' }, title: { ru: 'Караоке-зал', en: 'A karaoke room', zh: '卡拉OK包间' }, text: { ru: 'Зал только для вашей компании. Плейлист ваш.', en: 'A room for your company only. The playlist is yours.', zh: '只属于您和朋友的包间。歌单由您决定。' }, img: 'gallery-09-singer.webp', alt: { ru: 'Певица в платье с пайетками у винтажного микрофона', en: 'A singer in a sequin gown at a vintage microphone', zh: '身着亮片礼服的歌手站在复古麦克风前' } },
  { book: 'table', cta: { ru: 'Забронировать', en: 'Book', zh: '预订' }, title: { ru: 'Паровые коктейли', en: 'Steam cocktails', zh: '蒸汽鸡尾酒' }, text: { ru: 'Диваны и мягкий свет между двумя шоу.', en: 'Sofas and low light between the two shows.', zh: '两场演出之间，沙发与柔和的灯光。' }, img: 'hookah-lounge.webp', loop: 'hookah-lounge-loop.mp4', alt: { ru: 'Девушка в чёрном атласе выдыхает пар на бархатном диване', en: 'A woman in black satin exhales vapour on a velvet banquette', zh: '身着黑色缎面服装的女子坐在天鹅绒长沙发上吐出蒸汽' } },
];

/* ---------- Parties ---------- */

export const parties = {
  title: { ru: 'Ваш праздник, <em>ваш\u00a0сценарий</em>', en: 'Your party, <em>your\u00a0script</em>', zh: '您的庆典，<em>由您编排</em>' } as L, // (two lines in the Dial, as «Ваш стол уже ждёт»)
  lead: { ru: 'Повод ваш, остальное на нас: банкет, напитки, шоу-программа и менеджер от первого звонка до машины домой.', en: 'The occasion is yours, the rest is ours: the banquet, the drinks, the show and a manager from the first call to the car home.', zh: '庆祝的理由由您来定，其余交给我们：宴会、酒水、演出，以及从第一通电话到送您上车回家的专属经理。' } as L,
  included: [
    { ru: 'Банкетное меню нашей кухни', en: 'A banquet menu from our kitchen', zh: '我们厨房的宴会菜单' },
    { ru: 'Напитки пакетом, без счёта за каждый бокал', en: 'Drinks as a package, no bill for every glass', zh: '酒水套餐，无需逐杯结账' },
    { ru: 'Шоу-программа под ваш повод', en: 'A show made for your occasion', zh: '为您的庆典量身定制的演出' },
    { ru: 'Личный менеджер от первого звонка до машины домой', en: 'Your own manager, from the first call to the car home', zh: '从第一通电话到送您上车回家的专属经理' },
  ] as L[],
  cta: { ru: 'Оставить заявку', en: 'Enquire', zh: '提交咨询' } as L,
};

/** A picture on an occasion's page; `pos`, which part of it a frame of another shape keeps (CSS object-position). */
export type OccasionShot = Shot & { pos?: string };
/** An occasion. `img`: its own picture, its setting of the one table (the band under its page's title). `film`: its
 *  chapter of the drawn film among the parties (Parties.astro, scripts/inkfilm.ts): one camera move round our hero at
 *  the occasion, drawn as it plays, then the room as it is (tools/inkfilm); `still`, its first frame drawn (the stage
 *  before the film, and without it); `filmAlt`, what it shows; `lv`, its levels (the light that is its black and its
 *  white, tools/inkfilm/levels.py); `real`, when its second line sets out, if not at the usual time (a clip whose
 *  camera cuts: the cut falls in the room as it is, never in the drawing). `scene`: the picture beside what comes with
 *  a party, on its page. `more`: three more for its page, framed 4:3, 1:1 and 3:4. */
export type Occasion = { slug: 'birthday' | 'bachelor' | 'corporate' | 'hire'; title: L; text: L; film: string; still: string; filmAlt: L; lv: [number, number]; real?: number; scene: OccasionShot; more: OccasionShot[] } & Shot;

export const occasions: Occasion[] = [
  {
    slug: 'birthday', title: { ru: 'День рождения', en: 'Birthday', zh: '生日' },
    text: { ru: 'Торт выносят на сцену, артистки поздравляют виновника. Музыку выбираете вы.', en: 'The cake comes out on stage and the artists toast the guest of honour. You choose the music.', zh: '蛋糕被送上舞台，艺人们为寿星献上祝福。音乐由您挑选。' },
    img: 'party-scene-1-birthday.webp', alt: { ru: 'День рождения: чёрный торт с бенгальским огнём и два бокала шампанского на бетонном столе с лилией', en: 'Birthday: a black cake with a sparkler and two coupes of champagne on the concrete table with the lily', zh: '生日：黑色蛋糕插着烟花棒，两杯香槟放在刻有百合的混凝土桌上' },
    film: 'pty-film-birthday.mp4', still: 'pty-film-birthday.webp', lv: [0.031, 0.906],
    filmAlt: { ru: 'День рождения: мужчина в чёрном костюме на изогнутом красном бархатном диване, официант ставит перед ним чёрный торт с бенгальским огнём, две гостьи аплодируют. Сначала рисунок тушью, потом та же сцена вживую', en: 'Birthday: a man in a black suit on the curved red velvet booth, a waiter sets a black cake with a sparkler before him, two guests applaud. First drawn in ink, then the same scene as it is', zh: '生日：身穿黑西装的男子坐在弧形红色天鹅绒卡座上，侍者把插着烟花棒的黑色蛋糕放到他面前，两位女宾鼓掌。先是水墨线描，然后是同一场景的实景' },
    scene: { img: 'gallery-07-glove-champagne.webp', pos: '50% 30%', alt: { ru: 'Рука в атласной перчатке поднимает бокал шампанского', en: 'A satin-gloved hand raising a coupe of champagne', zh: '戴缎面手套的手举起一杯香槟' } },
    more: [
      { img: 'gallery-23-eclipse.webp', alt: { ru: 'Сцена: три танцовщицы в круге белого света', en: 'The stage: three dancers in a disc of white light', zh: '舞台：三位舞者站在一圈白光中' } },
      { img: 'set-3-crimson.webp', alt: { ru: 'Магнум шампанского с бенгальским огнём в чаше со льдом', en: 'A magnum of champagne with a sparkler in a bowl of ice', zh: '冰桶中的大瓶香槟插着烟花棒' } },
      { img: 'gallery-09-singer.webp', alt: { ru: 'Певица в платье с пайетками у винтажного микрофона', en: 'A singer in a sequin gown at a vintage microphone', zh: '身着亮片礼服的歌手站在复古麦克风前' } },
    ],
  },
  {
    slug: 'bachelor', title: { ru: 'Мальчишник', en: 'Bachelor party', zh: '单身派对' },
    text: { ru: 'Отдельный кабинет и программа для жениха, в конце машина до дома. Без телефонов и фотографий.', en: 'A private room and a programme for the groom, then a car home. No phones, no photographs.', zh: '私人包间和为新郎准备的节目，结束后专车送回家。没有手机，也没有照片。' },
    img: 'party-scene-2-bachelor.webp', alt: { ru: 'Мальчишник: два бокала виски со льдом, сигара в пепельнице и стальная зажигалка на бетонном столе', en: 'Bachelor party: two tumblers of whisky on ice, a cigar in its ashtray and a steel lighter on the concrete table', zh: '单身派对：两杯加冰威士忌、烟灰缸里的雪茄和钢制打火机放在混凝土桌上' },
    film: 'pty-film-bachelor-one.mp4', still: 'pty-film-bachelor.webp', lv: [0.004, 0.788], real: 2.9,
    filmAlt: { ru: 'Мальчишник: мужчина в чёрном костюме у мраморной стойки бара чокается виски с друзьями, все смеются, за стойкой полки с бутылками в янтарном свете. Сначала рисунок тушью, потом та же сцена вживую', en: 'Bachelor party: a man in a black suit at the marble bar clinks whisky glasses with his friends, all of them laughing, the shelves of bottles glowing amber behind the bar. First drawn in ink, then the same scene as it is', zh: '单身派对：身穿黑西装的男子在大理石吧台边与朋友们碰杯威士忌，大家都在笑，吧台后的酒架泛着琥珀色的光。先是水墨线描，然后是同一场景的实景' },
    scene: { img: 'party-2-whisky.webp', pos: '50% 56%', alt: { ru: 'Бокал виски и дым сигары на тёмном столе', en: 'A glass of whisky and cigar smoke on a dark table', zh: '深色桌上的一杯威士忌和雪茄烟雾' } },
    more: [
      { img: 'gallery-11-champagne-tower.webp', alt: { ru: 'Башня из бокалов шампанского у стойки бара', en: 'A champagne tower at the bar', zh: '吧台旁的香槟塔' } },
      { img: 'set-1-classic.webp', alt: { ru: 'Водка во льду в чёрном ведре, рядом банки энергетика', en: 'Vodka on ice in a black bucket, cans of energy drink beside it', zh: '黑色冰桶里冰镇的伏特加，旁边是几罐能量饮料' } },
      { img: 'gallery-21-flame-bar.webp', pos: '50% 40%', alt: { ru: 'Бармен поджигает коктейль у стойки', en: 'The barman sets a cocktail alight at the bar', zh: '调酒师在吧台点燃一杯鸡尾酒' } },
    ],
  },
  {
    slug: 'corporate', title: { ru: 'Корпоратив', en: 'Corporate night', zh: '公司聚会' },
    text: { ru: 'Закрытый зал, банкет и шоу-программа для команды. Один счёт на компанию.', en: 'A room closed to other guests, a banquet and a show for your team. One invoice for the company.', zh: '不对外开放的大厅、宴会和为团队准备的演出。整个公司一张账单。' },
    img: 'party-scene-3-corporate.webp', alt: { ru: 'Корпоратив: девять бокалов шампанского в три ряда и магнум во льду на бетонном столе', en: 'Corporate night: nine coupes of champagne in three rows and a magnum on ice on the concrete table', zh: '公司聚会：九杯香槟排成三排，大瓶香槟冰镇在混凝土桌上' },
    film: 'pty-film-corporate-one.mp4', still: 'pty-film-corporate.webp', lv: [0.008, 0.925], real: 3.0,
    filmAlt: { ru: 'Корпоратив: мужчина в чёрном костюме во главе длинного банкетного стола поднимает бокал, гости поднимают бокалы в ответ; свечи на красной дорожке, кресла с высокими спинками, люстра. Сначала рисунок тушью, потом та же сцена вживую', en: 'Corporate night: a man in a black suit at the head of a long banquet table raises his glass and the guests raise theirs; candles on the red runner, high-backed chairs, a chandelier. First drawn in ink, then the same scene as it is', zh: '公司聚会：身穿黑西装的男子站在长长的宴会桌首举杯，宾客们举杯回应；红色桌旗上点着蜡烛，高背椅，吊灯。先是水墨线描，然后是同一场景的实景' },
    scene: { img: 'gallery-20-laser-hall.webp', alt: { ru: 'Главный зал во время шоу: лазеры, круглые сцены, люстры', en: 'The main room during the show: lasers, round stages, chandeliers', zh: '演出中的主厅：激光、圆形舞台、吊灯' } },
    more: [
      { img: 'gallery-11-champagne-tower.webp', alt: { ru: 'Башня из бокалов шампанского у стойки бара', en: 'A champagne tower at the bar', zh: '吧台旁的香槟塔' } },
      { img: 'set-2-premier.webp', alt: { ru: 'Бутылка водки во льду в светящейся ладье', en: 'A bottle of vodka on ice in a glowing boat', zh: '发光船形冰桶里冰镇的一瓶伏特加' } },
      { img: 'gallery-22-teal-singer.webp', alt: { ru: 'Певица у микрофона в лучах прожекторов, за ней артистки', en: 'A singer at the microphone in the spotlights, artists behind her', zh: '聚光灯下站在麦克风前的歌手，身后是艺人们' } },
    ],
  },
  {
    slug: 'hire', title: { ru: 'Клуб целиком', en: 'The whole club', zh: '包场' },
    text: { ru: 'Весь HOTLAND только для ваших гостей: сцена, бар, отдельные кабинеты и своя программа. Для остальных в этот вечер закрыто.', en: 'All of HOTLAND for your guests only: the stage, the bar, the private rooms and a programme of your own. Closed to everyone else that night.', zh: '整个HOTLAND只为您的宾客开放：舞台、酒吧、私人包间和专属节目。当晚不对其他客人开放。' },
    img: 'party-scene-4-club.webp', alt: { ru: 'Клуб целиком: ключи от клуба на стальной лилии и бокал на пустом бетонном столе', en: 'The whole club: the club’s keys on a steel lily and a coupe on the empty concrete table', zh: '包场：俱乐部的钥匙挂在钢制百合上，空荡的混凝土桌上放着一只香槟杯' },
    film: 'pty-film-club.mp4', still: 'pty-film-club.webp', lv: [0.004, 0.976],
    filmAlt: { ru: 'Клуб целиком: мужчина в чёрном костюме с бокалом виски один перед главной сценой, пилон в луче света, раздвинутый красный занавес, столики со свечами в полумраке. Сначала рисунок тушью, потом та же сцена вживую', en: 'The whole club: a man in a black suit, a glass of whisky in his hand, alone before the main stage, the pole in its spotlight, the red curtain drawn open, small tables with candles in the half dark. First drawn in ink, then the same scene as it is', zh: '包场：身穿黑西装的男子手持威士忌，独自站在主舞台前，钢管沐浴在聚光灯下，红色大幕拉开，半明半暗中点着蜡烛的小桌。先是水墨线描，然后是同一场景的实景' },
    scene: { img: 'gallery-23-eclipse.webp', alt: { ru: 'Сцена: три танцовщицы в круге белого света', en: 'The stage: three dancers in a disc of white light', zh: '舞台：三位舞者站在一圈白光中' } },
    more: [
      { img: 'gallery-11-champagne-tower.webp', alt: { ru: 'Башня из бокалов шампанского у стойки бара', en: 'A champagne tower at the bar', zh: '吧台旁的香槟塔' } },
      { img: 'gallery-08-hostess-door.webp', pos: '50% 34%', alt: { ru: 'Хостес в платье-смокинге у двери, бархатный канат', en: 'The hostess in a tuxedo dress at the door, a velvet rope', zh: '身着燕尾礼服裙的女接待站在门口，天鹅绒围绳' } },
      { img: 'gallery-10-aerial-silks.webp', alt: { ru: 'Воздушная гимнастка на полотнах высоко над сценой', en: 'An aerialist on silks high above the stage', zh: '空中舞者在舞台高处的绸带上' } },
    ],
  },
];

/* ---------- Bar menu ---------- */

/** A line of the menu: its name, a volume, a few words under it, the price (null: on request; `from`: «от»), and
 *  `own` for the club's own (the house cocktails), which the menu marks in steel. */
export type Item = { name: L; vol?: L; desc?: L; price: number | null; from?: boolean; own?: boolean };
const it = (ru: string, en: string, zh: string, price: number | null, extra: Partial<Item> = {}): Item => ({ name: { ru, en, zh }, price, ...extra });
const vol = (ru: string): L => ({ ru: ru.replace(' ', '\u00a0'), en: ru.replace(',', '.').replace(' л', ' l').replace(' мл', ' ml'), zh: ru.replace(',', '.').replace(' мл', '毫升').replace(' л', '升') });
const d = (ru: string, en: string, zh: string): L => ({ ru, en, zh });

export const barMenu = {
  title: { ru: 'Меню', en: 'Menu', zh: '菜单' } as L,
  /** the menu page's second line under its name, as every page header has (may contain <em>) */
  sub: { ru: 'Бар и кухня <em>до&nbsp;утра</em>', en: 'The bar and the kitchen <em>until morning</em>', zh: '酒吧与厨房，<em>营业至清晨</em>' } as L,
  /** the page's description, for search and for a shared link */
  lead: { ru: 'Бар и кухня HOTLAND до утра: виски, коктейли, шампанское и ужин. Цены на вход и шоу-программу.', en: 'The HOTLAND bar and kitchen, open until morning: whisky, cocktails, champagne and dinner. Entry and show prices.', zh: 'HOTLAND的酒吧与厨房营业至清晨：威士忌、鸡尾酒、香槟与晚餐。另附入场及演出价格。' } as L,
  /** the menu page's lead, under its name and second line */
  intro: { ru: 'Виски и коктейли, шампанское, ужин за вашим столом. Здесь же цены на вход и шоу-программу.', en: 'Whisky and cocktails, champagne, dinner at your table. Entry and show prices are here too.', zh: '威士忌与鸡尾酒、香槟、桌边晚餐。入场及演出价格也在这里。' } as L,
  note: { ru: 'Цены в рублях, обслуживание включено.', en: 'Prices in roubles, service included.', zh: '价格以卢布计，已含服务费。' } as L,
  onRequest: { ru: 'по запросу', en: 'on request', zh: '价格面议' } as L,
  tabs: { bar: { ru: 'Бар', en: 'Bar', zh: '酒吧' } as L, kitchen: { ru: 'Кухня', en: 'Kitchen', zh: '厨房' } as L, entry: { ru: 'Вход и шоу', en: 'Entry & shows', zh: '入场与演出' } as L },
  /** each tab's photograph (2026-11-22: the club's rooms and tables, in place of the artist on the bar, at the table
   *  and at the pole); `pos`, where its subject stands, so a frame of another shape keeps it */
  shots: {
    bar: { img: 'party-2-whisky.webp', pos: '50% 56%', alt: { ru: 'Виски в хрустальном роксе, рядом сигара и тонкий дым', en: 'Whisky in a crystal rocks glass, a cigar beside it and a thread of smoke', zh: '水晶古典杯中的威士忌，旁边一支雪茄，一缕细烟' } },
    kitchen: { img: 'party-3-corporate.webp', pos: '50% 50%', alt: { ru: 'Длинный стол накрыт к ужину: свечи в канделябрах, серебро, хрусталь', en: 'A long table laid for dinner: candelabras, silver, crystal', zh: '布置好晚宴的长桌：烛台、银器、水晶杯' } },
    entry: { img: 'gallery-23-eclipse.webp', pos: '64% 50%', alt: { ru: 'Шоу-программа: три силуэта на сцене в круге белого света', en: 'The show: three dancers in silhouette in a disc of white light', zh: '演出：一圈白光中三个舞者的剪影' } },
  } as Record<'bar' | 'kitchen' | 'entry', Shot & { pos: string }>,
};

/** The bar's list, in the order a gentlemen's bar prints it: the spirits first, whisky at their head, then the
 *  house's own cocktails and the classics (each of the two groups from the dearest down), champagne and wine by the
 *  glass and the bottle, beer, and what has no alcohol. (2026-11-22: it opened on beer.) */
export const bar: { title: L; items: Item[] }[] = [
  { title: { ru: 'Крепкое', en: 'Spirits', zh: '烈酒' }, items: [
    it('Виски', 'Whisky', '威士忌', 900, { vol: vol('50 мл'), from: true }),
    it('Текила', 'Tequila', '龙舌兰', 800, { vol: vol('50 мл') }),
    it('Ром', 'Rum', '朗姆酒', 750, { vol: vol('50 мл') }),
    it('Водка премиум', 'Premium vodka', '高级伏特加', 600, { vol: vol('50 мл') }),
  ] },
  { title: { ru: 'Коктейли', en: 'Cocktails', zh: '鸡尾酒' }, items: [
    it('Только между нами', 'Just Between Us', 'Just Between Us', 1500, { desc: d('Бурбон, вишня, дым', 'Bourbon, cherry, smoke', '波本、樱桃、烟熏'), own: true }),
    it('Звездочёт', 'Stargazer', 'Stargazer', 1400, { desc: d('Джин, личи, роза', 'Gin, lychee, rose', '金酒、荔枝、玫瑰'), own: true }),
    it('Эспрессо мартини', 'Espresso martini', '浓缩咖啡马天尼', 1300),
    it('Негрони', 'Negroni', '尼格罗尼', 1200),
    it('Апероль шприц', 'Aperol spritz', '阿佩罗气泡酒', 1200),
    it('Мохито', 'Mojito', '莫吉托', 1100),
  ] },
  { title: { ru: 'Шампанское и вино', en: 'Champagne & wine', zh: '香槟与葡萄酒' }, items: [
    it('Шампанское, бокал', 'Champagne, glass', '香槟（杯）', 1900, { vol: vol('125 мл') }),
    it('Шампанское, бутылка', 'Champagne, bottle', '香槟（瓶）', 18000, { vol: vol('0,75 л'), from: true }),
    it('Вино, бокал', 'Wine, glass', '葡萄酒（杯）', 950, { vol: vol('150 мл'), from: true }),
    it('Вино, бутылка', 'Wine, bottle', '葡萄酒（瓶）', 6500, { vol: vol('0,75 л'), from: true }),
  ] },
  { title: { ru: 'Пиво', en: 'Beer', zh: '啤酒' }, items: [
    it('Светлое разливное', 'Draught lager', '淡色生啤', 650, { vol: vol('0,5 л') }),
    it('Тёмное разливное', 'Draught dark', '黑色生啤', 690, { vol: vol('0,5 л') }),
    it('Пшеничное', 'Wheat beer', '小麦啤酒', 720, { vol: vol('0,5 л') }),
    it('Лагер в бутылке', 'Bottled lager', '瓶装拉格啤酒', 750, { vol: vol('0,33 л') }),
    it('Сидр', 'Cider', '苹果酒', 690, { vol: vol('0,33 л') }),
    it('Безалкогольное', 'Alcohol-free beer', '无醇啤酒', 550, { vol: vol('0,33 л') }),
  ] },
  { title: { ru: 'Без алкоголя', en: 'Soft drinks', zh: '无酒精饮品' }, items: [
    it('Энергетик', 'Energy drink', '能量饮料', 600, { vol: vol('0,25 л') }),
    it('Кола, тоник, спрайт', 'Cola, tonic, lemonade', '可乐、汤力水、雪碧', 450, { vol: vol('0,25 л') }),
    it('Сок', 'Juice', '果汁', 450, { vol: vol('0,25 л') }),
  ] },
  { title: { ru: 'Вода, кофе и чай', en: 'Water, coffee & tea', zh: '水、咖啡与茶' }, items: [
    it('Вода', 'Water', '水', 400, { vol: vol('0,5 л') }),
    it('Эспрессо', 'Espresso', '浓缩咖啡', 350),
    it('Чай, чайник', 'Tea, pot', '茶（一壶）', 600),
  ] },
];

export const kitchen: Item[] = [
  it('Тартар из говядины', 'Beef tartare', '牛肉鞑靼', 1400, { desc: d('Вяленый желток, бриошь', 'Cured yolk, brioche', '腌蛋黄、布里欧修') }),
  it('Устрицы, 6\u00a0шт.', 'Six oysters', '生蚝（6只）', 2900, { desc: d('Шалот, лимон, мигнонет', 'Shallot, lemon, mignonette', '红葱、柠檬、米尼奥内特酱') }),
  it('Карпаччо из сибаса', 'Sea bass carpaccio', '鲈鱼薄切', 1300, { desc: d('Цитрус, оливковое масло, укроп', 'Citrus, olive oil, dill', '柑橘、橄榄油、莳萝') }),
  it('Хачапури по-аджарски', 'Adjarian khachapuri', '阿扎尔式哈恰普里', 1200, { desc: d('С трюфелем, на компанию', 'With truffle, to share', '配松露，适合分享') }),
  it('Стейк рибай, 300\u00a0г', 'Ribeye steak, 300\u00a0g', '肋眼牛排（300克）', 4900, { desc: d('Перечный соус, печёный картофель', 'Pepper sauce, baked potato', '黑椒汁、烤土豆') }),
  it('Сырная тарелка', 'Cheese board', '奶酪拼盘', 1900, { desc: d('Европейские и фермерские сыры, мёд', 'European and farm cheeses, honey', '欧洲与农场奶酪、蜂蜜') }),
  it('«Красный бархат»', 'Red Velvet', '“红丝绒”', 900, { desc: d('Фирменный десерт клуба', 'The club’s own dessert', '俱乐部招牌甜点') }),
  it('Фрукты на льду', 'Fruit on ice', '冰镇水果', 2500, { desc: d('Сезонные, на серебряном блюде', 'Seasonal, on a silver platter', '时令水果，盛于银盘') }),
];

/** The club's cards in one line, as the membership page names them (`tiers`): «Выдержка 12, 18 и 25». The word
 *  every name starts with is said once. */
const cardNames = (lang: keyof L) => {
  const names = tiers.map((t) => t.name[lang]);
  const head = names[0].split(' ')[0] + ' ';
  const parts = names.length > 1 && names.every((n) => n.startsWith(head)) ? names.map((n, i) => (i ? n.slice(head.length) : n)) : names;
  return parts.length > 1 ? `${parts.slice(0, -1).join(lang === 'zh' ? '、' : ', ')}${lang === 'ru' ? ' и ' : lang === 'zh' ? '和' : ' and '}${parts[parts.length - 1]}` : parts.join('');
};

export const entryShows: Item[] = [
  it('Вход', 'Entry', '入场', 1000, { desc: d('Каждый вечер, кроме особых', 'Every night except special nights', '每晚（特别之夜除外）') }),
  it('Особый вечер', 'Special night', '特别之夜', 3000, { from: true, desc: d('Куршевель, Бархат, Ритуал: даты в Афише', 'Courchevel, Velvet, Ritual: dates in Events', 'Courchevel、Velvet、Ritual：日期见活动页') }),
  it('Номер у вашего стола', 'A performance at your table', '桌边表演', 5000, { from: true, desc: d('Длительность и место согласует менеджер', 'Length and place agreed with your manager', '时长与地点由经理安排') }),
  it('Членство и караоке', 'Membership & karaoke', '会员与卡拉OK', null, { desc: d(`Карты клуба: ${cardNames('ru')}`, `Club cards: ${cardNames('en')}`, `会员卡：${cardNames('zh')}`) }),
];

/* ---------- Bottle sets ---------- */

export const sets = {
  title: { ru: 'Сеты <em>для стола</em>', en: 'Bottle <em>sets</em>', zh: '桌边<em>套餐</em>' } as L,
  lead: { ru: 'Бутылка, лёд и миксеры к вашему столу. Два старших сета выносят с огнём.', en: 'A bottle, ice and mixers for your table. The two larger sets come out on fire.', zh: '酒、冰块和调饮送到您的桌边。两款高级套餐伴着火焰上桌。' } as L,
  cta: { ru: 'Заказать сет', en: 'Order this set', zh: '点选套餐' } as L,
  items: [
    { name: { ru: 'Классика', en: 'Classic', zh: '经典' }, what: { ru: 'Водка премиум 0,7 л, шесть энергетиков, лёд и лимон', en: 'Premium vodka 0.7 l, six energy drinks, ice and lemon', zh: '高级伏特加0.7升、六罐能量饮料、冰块和柠檬' }, perks: [{ ru: 'Номер артистки у вашего стола', en: 'A performance at your table', zh: '艺人在您桌边表演一个节目' }, { ru: '10 купюр HOTLAND, чтобы благодарить артисток', en: '10 HOTLAND notes to thank the artists with', zh: '10张HOTLAND纪念钞，用来答谢艺人' }], price: 25000, img: 'set-1-classic.webp', alt: { ru: 'Сет «Классика»: водка во льду в чёрном ведре, рядом банки энергетика', en: 'The Classic set: vodka on ice in a black bucket, cans of energy drink beside it', zh: '“经典”套餐：黑色冰桶里冰镇的伏特加，旁边是几罐能量饮料' } },
    { name: { ru: 'Премьер', en: 'Premier', zh: '尊享' }, what: { ru: 'Водка 1 л, девять энергетиков, фруктовая тарелка', en: 'Vodka 1 l, nine energy drinks, a fruit platter', zh: '伏特加1升、九罐能量饮料、水果拼盘' }, perks: [{ ru: 'Два номера у вашего стола', en: 'Two performances at your table', zh: '桌边两个节目' }, { ru: '20 купюр HOTLAND, чтобы благодарить артисток', en: '20 HOTLAND notes to thank the artists with', zh: '20张HOTLAND纪念钞，用来答谢艺人' }, { ru: 'Выносим с огнём', en: 'Brought out on fire', zh: '伴着火焰上桌' }], price: 45000, img: 'set-2-premier.webp', alt: { ru: 'Сет «Премьер»: бутылка водки во льду в светящейся ладье и девять банок энергетика', en: 'The Premier set: a bottle of vodka on ice in a glowing boat and nine cans of energy drink', zh: '“尊享”套餐：发光船形冰桶里冰镇的一瓶伏特加和九罐能量饮料' } },
    { name: { ru: 'Bordeaux', en: 'Bordeaux', zh: 'Bordeaux' }, what: { ru: 'Шампанское 1,5 л и водка 1 л, двенадцать миксеров, икра и фрукты', en: 'Champagne 1.5 l and vodka 1 l, twelve mixers, caviar and fruit', zh: '香槟1.5升与伏特加1升、十二份调饮、鱼子酱和水果' }, perks: [{ ru: 'Своё шоу в отдельном кабинете', en: 'A show of your own in a private room', zh: '私人包间内专属演出' }, { ru: '50 купюр HOTLAND, чтобы благодарить артисток', en: '50 HOTLAND notes to thank the artists with', zh: '50张HOTLAND纪念钞，用来答谢艺人' }, { ru: 'Выносим с огнём под вашу музыку', en: 'Brought out on fire, to your music', zh: '伴着火焰与您选的音乐上桌' }], price: 95000, img: 'set-3-crimson.webp', loop: 'set-3-crimson-loop.mp4', alt: { ru: 'Сет Bordeaux: магнум шампанского с бенгальским огнём в чаше со льдом', en: 'The Bordeaux set: a magnum of champagne with a sparkler in a bowl of ice', zh: 'Bordeaux套餐：冰盆中插着烟花棒的大瓶香槟' } },
  ] as ({ name: L; what: L; perks: L[]; price: number } & Shot)[],
};

/* ---------- Hookah lounge ---------- */

// (2026-12-15, the club's review call: the word «кальянная» off the site, a legal risk where the club serves full meals;
// on the phone the club says «паровые коктейли». The booking from here is a plain one: hookahs are in every room.
// 2026-12-22: the word was still on О нас, Интерьер, Членство, Медиа and in the booking form; gone there too)
export const hookah = {
  title: { ru: 'Паровые коктейли', en: 'Steam cocktails', zh: '蒸汽鸡尾酒' } as L,
  lead: { ru: 'Отдельный зал с диванами и мягким светом. Сюда уходят между двумя шоу.', en: 'A room of its own, with sofas and low light, for the hour between the two shows.', zh: '独立的房间，沙发与柔和的灯光。两场演出之间，客人们来这里小憩。' } as L,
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
    it('Паровой коктейль', 'Steam cocktail', '蒸汽鸡尾酒', 4500, { desc: d('Любой вкус, на всю компанию', 'Any flavour, for the whole table', '任选口味，供全桌共享') }),
    it('Артистка за вашим столом', 'An artist at your table', '艺人陪坐', 12000, { desc: d('Час беседы, паровой коктейль за счёт клуба', 'An hour’s conversation; the steam cocktail is on the house', '一小时的陪聊，蒸汽鸡尾酒由俱乐部招待') }),
  ],
  cta: { ru: 'Забронировать', en: 'Book', zh: '预订' } as L,
  shot: { ...zones[4], alt: { ru: 'Девушка в чёрном атласе выдыхает пар на бархатном диване', en: 'A woman in black satin exhales vapour on a velvet banquette', zh: '身着黑色缎面服装的女子坐在天鹅绒长沙发上吐出蒸汽' } } as Shot,
};

/* ---------- Visit ---------- */

export const visit = {
  title: { ru: 'Как нас <em>найти</em>', en: 'Finding <em>us</em>', zh: '如何<em>找到我们</em>' } as L,
  rows: [
    // (the usual night, then the nights that close later: «21:00–06:00, пт–сб до 07:00»; «каждую ночь» when all are alike)
    { k: { ru: 'Часы', en: 'Hours', zh: '营业时间' }, v: { ru: `${usualNight.open}–${usualNight.close}, ${hoursOther('ru') || 'каждую ночь'}`, en: `${usualNight.open}–${usualNight.close}, ${hoursOther('en') || 'every night'}`, zh: `${usualNight.open}–${usualNight.close}，${hoursOther('zh') || '每晚'}` } },
    { k: { ru: 'Шоу', en: 'Shows', zh: '演出' }, v: { ru: '23:30 и 01:30', en: '23:30 and 01:30', zh: '23:30和01:30' } },
    { k: { ru: 'Дресс-код', en: 'Dress code', zh: '着装要求' }, v: { ru: 'Элегантно, без\u00a0спортивного', en: 'Smart, no sportswear', zh: '优雅得体，谢绝运动装' } },
    { k: { ru: 'Вход', en: 'Entry', zh: '入场' }, v: { ru: 'Строго 18+, с паспортом', en: 'Strictly 18+, with ID', zh: '仅限18岁以上，凭护照入场' } },
  ] as { k: L; v: L }[],
  shot: { img: 'contacts-door.webp', loop: 'contacts-door-loop.mp4', alt: { ru: 'Вход в клуб: чёрная дверь, бархатный канат, снег на мокрой брусчатке', en: 'The way in: a black door, a velvet rope, snow on wet cobbles', zh: '俱乐部入口：黑色的门、天鹅绒围绳、湿漉漉的石板路上落着雪' } } as Shot,
};

/* ---------- Careers ---------- */

export const careers = {
  title: { ru: 'Собираем <em>первый состав</em>', en: 'Hiring <em>the\u00a0first team</em>', zh: '招募<em>首批团队</em>' } as L,
  lead: { ru: 'HOTLAND открывается, и мы собираем команду: артисток, хостес, бар и зал. Расскажите о себе, портфолио пригодится.', en: 'HOTLAND is opening, and we are hiring the first team: artists, hostesses, the bar and the floor. Tell us about yourself; a portfolio helps.', zh: 'HOTLAND即将开业，我们正在组建团队：艺人、女接待、吧台和大厅员工。请介绍一下自己，附上作品集会更好。' } as L,
  roles: [
    { ru: 'Артистки шоу', en: 'Show artists', zh: '演出艺人' },
    { ru: 'Хостес', en: 'Hostesses', zh: '女接待' },
    { ru: 'Официанты', en: 'Waiters', zh: '服务员' },
    { ru: 'Бармены', en: 'Bartenders', zh: '调酒师' },
    { ru: 'Менеджеры зала', en: 'Floor managers', zh: '大厅经理' },
  ] as L[],
  cta: { ru: 'Telegram', en: 'Telegram', zh: 'Telegram' } as L,
  shot: { img: 'careers.webp', alt: { ru: 'Гримёрка: зеркало в лампах, багровая помада, серебряный гребень, веер из перьев, в зеркале никого', en: 'Dressing room: a bulb-lit mirror, crimson lipstick, a silver comb, a feather fan; the mirror is empty', zh: '化妆间：环绕灯泡的镜子、深红色口红、银色梳子、羽毛扇，镜中空无一人' } } as Shot,
  // «За кулисами» (Backstage.astro, on Вакансии and on О нас, 2026-12-11): the club as its team sees it, four points,
  // each a name and one line. What the club gives, never a promise of pay or hours: those the club says in person.
  backstage: {
    title: { ru: 'За <em>кулисами</em>', en: 'Behind <em>the curtain</em>', zh: '帷幕<em>之后</em>' } as L,
    lead: { ru: 'Каким клуб видит команда. Своих мы бережём так же, как гостей.', en: 'The club as its team sees it. We look after our own as we look after our guests.', zh: '团队眼中的俱乐部。我们像珍视宾客一样珍视自己的伙伴。' } as L,
    points: [
      { name: { ru: 'Первый состав', en: 'The first cast', zh: '首批团队' }, text: { ru: 'Клуб только открывается: вы с нами с первого вечера, а не на чьё-то место.', en: 'The club is just opening: you are with us from the first night, not in someone else’s place.', zh: '俱乐部刚刚开业：您从第一晚就与我们同行，而不是顶替谁的位置。' } },
      { name: { ru: 'Номер как спектакль', en: 'Every number staged', zh: '每个节目都是一场戏' }, text: { ru: 'Свет, музыка и костюм под каждый номер. И гримёрка с зеркалом в лампах.', en: 'Light, music and a costume for every number. And a dressing room with a mirror ringed in bulbs.', zh: '每个节目都有专属的灯光、音乐和服装。还有环绕灯泡镜子的化妆间。' } },
      { name: { ru: 'Правила для всех', en: 'Rules for everyone', zh: '人人遵守的规则' }, text: { ru: 'Правила дома берегут и команду: гость не переходит черту, охрана рядом всю ночь.', en: 'The house rules protect the team too: no guest crosses the line, and security is close all night.', zh: '场内规则同样保护团队：宾客不得越界，安保整晚就在身边。' } },
      { name: { ru: 'Между нами', en: 'Between us', zh: '你我之间' }, text: { ru: 'Анкету читает только менеджер. На сцене можно выступать под сценическим именем.', en: 'Only a manager reads your application. On stage you can go by a stage name.', zh: '申请表只有经理阅读。登台时可以使用艺名。' } },
    ] as { name: L; text: L }[],
    shot: { img: 'brand-apron.webp', alt: { ru: 'Фартук команды HOTLAND: тёмный лён, стальная табличка с названием клуба', en: 'A HOTLAND staff apron: dark linen, a steel plate with the club’s name', zh: 'HOTLAND员工围裙：深色亚麻，带有俱乐部名称的钢制铭牌' } } as Shot,
  },
  // «Вопросы» (careers.astro, 2026-12-11): what people ask before they apply, then after. {hours} is the club's night
  // (site.ts); pay and hours themselves are said in person.
  faqTitle: { ru: 'Вопросы <em>и ответы</em>', en: 'Questions <em>answered</em>', zh: '常见<em>问题</em>' } as L,
  faqLead: { ru: 'То, что спрашивают чаще всего. Остальное менеджер расскажет на встрече.', en: 'What people ask most. The rest a manager will tell you when you meet.', zh: '最常被问到的问题。其余的，经理会在见面时告诉您。' } as L,
  faq: [
    { q: { ru: 'Нужен ли опыт?', en: 'Do I need experience?', zh: '需要经验吗？' }, a: { ru: 'Артисткам нужен опыт сцены: танец, пилон, бурлеск, акробатика или вокал. Хостес, официантов и бар научим сами: важнее манеры и характер.', en: 'Artists need stage experience: dance, pole, burlesque, aerial or vocals. Hostesses, waiters and the bar we train ourselves: manners and character matter more.', zh: '艺人需要舞台经验：舞蹈、钢管舞、滑稽歌舞、杂技或声乐。女接待、服务员和吧台员工由我们亲自培训：举止和性格更重要。' } },
    { q: { ru: 'С какого возраста?', en: 'How old do I need to be?', zh: '年龄要求是多少？' }, a: { ru: 'С 18 лет, с паспортом. Правило одно для гостей и для команды.', en: '18 and over, with a passport. One rule for guests and for the team.', zh: '年满18岁，持护照。宾客和团队适用同一条规则。' } },
    { q: { ru: 'Нужно ли портфолио?', en: 'Do I need a portfolio?', zh: '需要作品集吗？' }, a: { ru: 'Артисткам пригодятся фото и видео номера, хватит ссылки в анкете. Остальным достаточно пары слов о себе.', en: 'Artists: photos and a video of a number help, and a link in the form is enough. Everyone else: a few words about yourself will do.', zh: '艺人可附上节目的照片和视频，在申请表中留下链接即可。其他岗位简单介绍一下自己就够了。' } },
    { q: { ru: 'Что будет после анкеты?', en: 'What happens after I apply?', zh: '提交申请后会怎样？' }, a: { ru: 'Менеджер ответит в течение двух дней и пригласит на встречу в клуб. Артисток ждёт просмотр на сцене.', en: 'A manager replies within two days and invites you to the club. Artists are auditioned on the stage.', zh: '经理会在两天内回复，并邀请您到俱乐部面谈。艺人将在舞台上试演。' } },
    { q: { ru: 'Что взять на встречу?', en: 'What should I bring?', zh: '面谈需要带什么？' }, a: { ru: 'Паспорт и хорошее настроение. Артисткам ещё форму и обувь для просмотра.', en: 'Your passport and a good mood. Artists: also clothes and shoes for the audition.', zh: '护照和好心情。艺人还需带上试演用的服装和鞋子。' } },
    { q: { ru: 'Какой график и оплата?', en: 'What about hours and pay?', zh: '工作时间和薪酬如何？' }, a: { ru: 'Клуб открыт каждую ночь, {hours}. График и оплату обсуждаем лично: у каждой роли они свои.', en: 'The club is open every night, {hours}. Hours and pay we discuss in person: each role has its own.', zh: '俱乐部每晚营业，{hours}。工作时间和薪酬当面商谈：每个岗位各不相同。' } },
  ] as { q: L; a: L }[],
};

/* ---------- Closing ---------- */

export const closing = {
  title: { ru: 'Ваш стол <em>уже ждёт</em>', en: 'Your table <em>is waiting</em>', zh: '您的桌位<em>已在等候</em>' } as L,
  text: { ru: `Каждую ночь с ${usualNight.open}. Менеджер подтвердит бронь, остальное останется между нами.`, en: `Every night from ${usualNight.open}. Your manager confirms the booking; the rest stays between us.`, zh: `每晚${usualNight.open}起。经理会确认您的预订，其余只在你我之间。` } as L,
};

/* ---------- Booking ---------- */

export const bookingFine: L = { ru: 'Депозит и минимальный счёт назовёт менеджер, когда подтвердит бронь.', en: 'Your manager will tell you the deposit and minimum spend when confirming.', zh: '押金和最低消费将由经理在确认预订时告知。' };

export const bookingTypes: { id: string; label: L }[] = [
  { id: 'table', label: { ru: 'Стол', en: 'Table', zh: '桌位' } },
  { id: 'card', label: { ru: 'Карта клуба', en: 'Club card', zh: '会员卡' } },
  { id: 'lounge', label: { ru: 'Паровые коктейли', en: 'Steam cocktails', zh: '蒸汽鸡尾酒' } },
  // (Караоке: what a booking from the karaoke page says under «Забронировать», and the managers read, so the club's CRM
  // can tell the club's, the karaoke's and the parties' bookings apart: the review call of 15 December)
  { id: 'karaoke', label: { ru: 'Караоке', en: 'Karaoke', zh: '卡拉OK' } },
  { id: 'event', label: { ru: 'Праздник', en: 'A party', zh: '庆典' } },
  { id: 'ticket', label: { ru: 'Особый вечер', en: 'Special night', zh: '特别之夜' } },
];
