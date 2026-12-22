// Караоке and Интерьер: the club's two sections reached from the menu only. Интерьер (InteriorPage.astro): the walk
// in, from the door. The doors open on the first screen; then the rooms one after another, each hung on the wall as a
// print, the red line of light running down the wall from the door to each of them (the line that leads to the door
// on О нас), and each room's light coming on as the line reaches it.
import type { L, Lang } from './i18n';

/** A picture: a photograph (`img`, in public/media), or a short film with it as its poster (`film`); a phone may
 *  have its own cut of either. `pos`: where the picture's middle is when its frame cuts it. */
export type SpaceShot = { img: string; imgPhone?: string; film?: string; filmPhone?: string; alt: L; pos?: string };
/** One room on the walk. */
type Station = {
  kind: 'hall' | 'stage' | 'bar' | 'private' | 'hookah' | 'pair';
  name?: L;
  line?: L;
  shots: (SpaceShot & { name?: L })[];
};
/** The way on to the other section: its name, its words, its picture. */
export type SpaceNext = { page: 'karaoke' | 'interior'; name: L; line: L; shot: SpaceShot };

const doors: SpaceShot = {
  img: 'night-1-2200-doors.webp',
  imgPhone: 'night-1-2200-doors-phone.webp',
  film: 'night-1-2200-doors.mp4',
  filmPhone: 'night-1-2200-doors-phone.mp4',
  alt: {
    ru: 'Хостес в чёрном атласе распахивает двери клуба и с улыбкой приглашает внутрь',
    en: 'A hostess in black satin opens the club doors and invites you in with a smile',
    zh: '身着黑色缎面礼服的女接待推开俱乐部的大门，微笑着邀请您入内',
  },
};
const hall: SpaceShot = {
  img: 'gallery-20-laser-hall.webp',
  pos: '50% 56%',
  alt: {
    ru: 'Главный зал во время шоу: лазеры, круглые сцены, люстры',
    en: 'The main room during the show: lasers, round stages, chandeliers',
    zh: '演出中的主厅：激光、圆形舞台、吊灯',
  },
};
const singer: SpaceShot = {
  img: 'gallery-09-singer.webp',
  pos: '50% 26%',
  alt: {
    ru: 'Певица в платье с пайетками у винтажного микрофона',
    en: 'A singer in a sequin gown at a vintage microphone',
    zh: '身着亮片礼服的歌手站在复古麦克风前',
  },
};

export const interior = {
  title: { ru: 'Интерьер', en: 'Interior', zh: '空间' } as L,
  sub: { ru: 'Город остаётся за дверью', en: 'The city stays outside', zh: '城市留在门外' } as L,
  lead: {
    ru: 'Внутри сцена, ужин и бар до утра. Остальное между нами.',
    en: 'Inside: the stage, dinner and the bar until morning. The rest is between us.',
    zh: '门内是舞台、晚餐和营业至清晨的酒吧。其余，只在你我之间。',
  } as L,
  hero: doors,
  // The walk in the order a guest walks it: through the doors into the main room, a booth by the stage, the bar, then
  // the rooms behind closed doors.
  stations: [
    {
      kind: 'hall',
      name: { ru: 'Главный зал', en: 'The main room', zh: '主厅' },
      line: { ru: 'Вся сцена перед вами.', en: 'The whole stage in front of you.', zh: '整个舞台尽在眼前。' },
      shots: [hall],
    },
    {
      kind: 'stage',
      name: { ru: 'Ложа у сцены', en: 'A booth by the stage', zh: '舞台边包厢' },
      line: {
        ru: 'Ближе к сцене только артистки.',
        en: 'Only the artists are closer to the stage.',
        zh: '比这里更靠近舞台的，只有艺人。',
      },
      shots: [
        {
          img: 'bar-menu-entry.webp',
          film: 'bar-menu-entry-loop.mp4',
          pos: '50% 40%',
          alt: {
            ru: 'Сцена: артистка танцует у пилона на круглой сцене, позади красный занавес, на столах свечи',
            en: 'The stage: an artist dances at the pole on the round stage, a red curtain behind her, candles on the tables',
            zh: '舞台：艺人在圆形舞台的钢管旁起舞，身后是红色大幕，桌上点着蜡烛',
          },
        },
        {
          img: 'invite-table.webp',
          pos: '50% 60%',
          alt: {
            ru: 'Стол у сцены: шампанское во льду, бокал и свеча на белой скатерти, за ними красный свет сцены',
            en: 'A table by the stage: champagne on ice, a glass and a candle on the white cloth, the stage’s red light beyond',
            zh: '舞台边的桌位：冰镇香槟、酒杯和白色桌布上的蜡烛，远处是舞台的红光',
          },
        },
      ],
    },
    {
      kind: 'bar',
      name: { ru: 'Бар', en: 'The bar', zh: '酒吧' },
      line: { ru: 'Открыт до утра.', en: 'Open until morning.', zh: '营业至清晨。' },
      shots: [
        {
          img: 'bar-menu-bar.webp',
          film: 'bar-menu-bar-loop.mp4',
          pos: '50% 40%',
          alt: {
            ru: 'Бар: артистка в чёрном кружеве и чулках сидит на стойке и льёт шампанское из бутылки',
            en: 'The bar: an artist in black lace and stockings sits on the bar and pours champagne from the bottle',
            zh: '酒吧：身着黑色蕾丝和长筒袜的艺人坐在吧台上，从瓶中倒出香槟',
          },
        },
        {
          img: 'gallery-21-flame-bar.webp',
          pos: '50% 38%',
          alt: {
            ru: 'Бармен поджигает коктейль у стойки',
            en: 'The barman sets a cocktail alight at the bar',
            zh: '调酒师在吧台点燃一杯鸡尾酒',
          },
        },
      ],
    },
    {
      kind: 'private',
      name: { ru: 'Отдельный кабинет', en: 'A private room', zh: '私人包间' },
      line: {
        ru: 'Дверь закрыта. Вечер ваш.',
        en: 'The door is closed. The evening is yours.',
        zh: '门已关上。夜晚属于您。',
      },
      shots: [
        {
          img: 'gallery-03-vip-sofa.webp',
          pos: '50% 40%',
          alt: {
            ru: 'Отдельный кабинет: девушка в атласном платье на багровом бархатном диване, рядом лампа',
            en: 'A private room: a woman in a satin dress on a crimson velvet sofa beside a lamp',
            zh: '私人包间：身着缎面裙的女子坐在台灯旁的深红色天鹅绒沙发上',
          },
        },
      ],
    },
    {
      kind: 'hookah',
      name: { ru: 'Паровые коктейли', en: 'Steam cocktails', zh: '蒸汽鸡尾酒' },
      line: {
        ru: 'Диваны и мягкий свет между двумя шоу.',
        en: 'Sofas and low light between the two shows.',
        zh: '两场演出之间，沙发与柔和的灯光。',
      },
      shots: [
        {
          img: 'hookah-lounge.webp',
          film: 'hookah-lounge-loop.mp4',
          pos: '50% 36%',
          alt: {
            ru: 'Девушка в чёрном атласе выдыхает пар на красном бархатном диване',
            en: 'A woman in black satin breathes out vapour on a red velvet banquette',
            zh: '身着黑色缎面服装的女子坐在红色天鹅绒卡座上吐出蒸汽',
          },
        },
      ],
    },
    {
      kind: 'pair',
      shots: [
        {
          name: { ru: 'Лестница', en: 'The staircase', zh: '楼梯' },
          img: 'gallery-12-staircase.webp',
          pos: '50% 50%',
          alt: {
            ru: 'Девушка в длинном чёрном платье на винтовой лестнице',
            en: 'A woman in a long black gown on the spiral staircase',
            zh: '身着黑色长裙的女子站在旋转楼梯上',
          },
        },
        {
          name: { ru: 'Красные арки', en: 'The red arches', zh: '红色拱门' },
          img: 'gallery-19-red-arches.webp',
          pos: '50% 34%',
          alt: {
            ru: 'Девушка в красном платье с пайетками под красными арками и хрустальной люстрой',
            en: 'A woman in a red sequin dress under red arches and a crystal chandelier',
            zh: '身着红色亮片裙的女子站在红色拱门和水晶吊灯下',
          },
        },
      ],
    },
  ] as Station[],
  next: {
    page: 'karaoke',
    name: { ru: 'Караоке', en: 'Karaoke', zh: '卡拉OK' },
    line: {
      ru: 'Зал только для вашей компании. Плейлист ваш.',
      en: 'A room for your company only. The playlist is yours.',
      zh: '只属于您和朋友的包间。歌单由您决定。',
    },
    shot: singer,
  } as SpaceNext,
  request: { ru: 'Забронировать <em>стол</em>', en: 'Book <em>a table</em>', zh: '预订<em>桌位</em>' } as L,
};

export const karaoke = {
  title: { ru: 'Караоке', en: 'Karaoke', zh: '卡拉OK' } as L,
  sub: { ru: 'Плейлист ваш', en: 'The playlist is yours', zh: '歌单由您决定' } as L,
  lead: {
    ru: 'Караоке-зал только для вашей компании, бар до закрытия.',
    en: 'A karaoke room for your company only, and the bar until closing.',
    zh: '只属于您和朋友的卡拉OK包间，酒吧营业至打烊。',
  } as L,
  hero: {
    img: 'artist-5-live-vocal.webp',
    film: 'artist-5-live-vocal-loop.mp4',
    pos: '50% 30%',
    alt: {
      ru: 'Винтажный серебряный микрофон в руках в атласных перчатках',
      en: 'A vintage silver microphone in satin-gloved hands',
      zh: '戴缎面手套的双手握着复古银色麦克风',
    },
  } as SpaceShot,
  // the words lit as a karaoke screen lights a song's: the club's own about its room (the zones on the membership
  // page)
  song: {
    ru: 'Зал только для вашей компании. Плейлист ваш.',
    en: 'A room for your company only. The playlist is yours.',
    zh: '只属于您和朋友的包间。歌单由您决定。',
  } as L,
  // Chinese lit a word at a time, as its karaoke screens light a phrase: never a word broken between two lines
  songZh: ['只属于', '您和朋友的', '包间。', '歌单', '由您决定。'],
  trio: [
    {
      name: { ru: 'Сцена', en: 'The stage', zh: '舞台' },
      img: 'gallery-22-teal-singer.webp',
      pos: '50% 30%',
      alt: {
        ru: 'Певица у микрофона в лучах прожекторов, за ней артистки',
        en: 'A singer at the microphone in the spotlights, artists behind her',
        zh: '聚光灯下站在麦克风前的歌手，身后是艺人们',
      },
    },
    { name: { ru: 'Голос', en: 'The voice', zh: '嗓音' }, ...singer },
    {
      name: { ru: 'Бар', en: 'The bar', zh: '酒吧' },
      line: { ru: 'До закрытия.', en: 'Until closing.', zh: '营业至打烊。' },
      img: 'gallery-21-flame-bar.webp',
      pos: '50% 38%',
      alt: {
        ru: 'Бармен поджигает коктейль у стойки',
        en: 'The barman sets a cocktail alight at the bar',
        zh: '调酒师在吧台点燃一杯鸡尾酒',
      },
    },
  ] as (SpaceShot & { name: L; line?: L })[],
  // until morning: the night's last act, its film and its words (content.ts, night)
  dawn: {
    name: { ru: 'До утра', en: 'Until morning', zh: '直到清晨' } as L,
    line: {
      ru: 'Караоке, отдельные кабинеты и бар до закрытия. Машину вызовем мы.',
      en: 'Karaoke, the private rooms and the bar until closing. We will call your car.',
      zh: '卡拉OK、私人包间和酒吧，营业至打烊。我们为您叫车。',
    } as L,
    shot: {
      img: 'night-4-0600-till-morning.webp',
      imgPhone: 'night-4-0600-till-morning-phone.webp',
      film: 'night-4-0600-till-morning.mp4',
      filmPhone: 'night-4-0600-till-morning-phone.mp4',
      pos: '50% 40%',
      alt: {
        ru: 'До утра: девушка в пайетках у бара, туфли в одной руке, шампанское в другой, за окном рассвет',
        en: 'Till morning: a woman in sequins at the bar, heels in one hand and champagne in the other, dawn in the window',
        zh: '直到清晨：身着亮片礼服的女子站在吧台边，一手拎着高跟鞋，一手端着香槟，窗外天色渐亮',
      },
    } as SpaceShot,
  },
  next: {
    page: 'interior',
    name: { ru: 'Интерьер', en: 'Interior', zh: '空间' },
    line: { ru: 'Город остаётся за дверью', en: 'The city stays outside', zh: '城市留在门外' },
    shot: hall,
  } as SpaceNext,
  request: { ru: 'Забронировать <em>караоке</em>', en: 'Book <em>the karaoke</em>', zh: '预订<em>卡拉OK</em>' } as L,
};

/** The line about the karaoke as it is now (SpaceLive.astro, scripts/spaces.ts). */
export const liveWords: Record<Lang, Record<'closed' | 'open' | 'h' | 'm' | 'every', string>> = {
  ru: {
    closed: 'Сейчас в\u00a0Москве {now}. Откроемся в\u00a0{open}.',
    open: 'Сейчас в\u00a0Москве {now}. Караоке до\u00a0{close}, ещё {left}.',
    h: '{h}\u00a0ч',
    m: '{m}\u00a0мин',
    every: 'Каждую ночь',
  },
  en: {
    closed: 'It’s {now} in Moscow. We open at\u00a0{open}.',
    open: 'It’s {now} in Moscow. Karaoke until\u00a0{close}: {left} to\u00a0go.',
    h: '{h}\u00a0h',
    m: '{m}\u00a0min',
    every: 'Every night',
  },
  zh: {
    closed: '莫斯科时间{now}。{open}开始营业。',
    open: '莫斯科时间{now}。卡拉OK营业至{close}，还有{left}。',
    h: '{h}小时',
    m: '{m}分钟',
    every: '每晚',
  },
};
