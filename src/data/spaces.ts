// Интерьер and Караоке: the club's rooms, a shot to each (components/Shot.astro). Both are reached from the menu.
import type { L } from './i18n';

/** A picture (public/media), or a film with it as its first frame; a phone may have its own cut of either. `at`: which part of it a
 *  frame of another shape keeps. */
export type Room = { img: string; imgPhone?: string; film?: string; filmPhone?: string; alt: L; at?: string };
/** A stop on the walk: one shot, or two side by side. */
type Stop = { name: L; line?: L; rooms: Room[] };

const doors: Room = {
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
const hall: Room = {
  img: 'gallery-20-laser-hall.webp',
  at: '50% 56%',
  alt: {
    ru: 'Главный зал во время шоу: лазеры, круглые сцены, люстры',
    en: 'The main room during the show: lasers, round stages, chandeliers',
    zh: '演出中的主厅：激光、圆形舞台、吊灯',
  },
};
const singer: Room = {
  img: 'gallery-09-singer.webp',
  at: '50% 26%',
  alt: {
    ru: 'Певица в платье с пайетками у винтажного микрофона',
    en: 'A singer in a sequin gown at a vintage microphone',
    zh: '身着亮片礼服的歌手站在复古麦克风前',
  },
};

export const interior = {
  title: { ru: 'Интерьер', en: 'Interior', zh: '空间' } as L,
  lead: {
    ru: 'Внутри сцена, ужин и бар до утра. Остальное между нами.',
    en: 'Inside: the stage, dinner and the bar until morning. The rest is between us.',
    zh: '门内是舞台、晚餐和营业至清晨的酒吧。其余，只在你我之间。',
  } as L,
  /** The house's own film: its room of bare concrete, the table laid. */
  open: {
    img: 'pty-corporate.webp',
    film: 'pty-film-corporate-one.mp4',
    at: '50% 24%',
    alt: {
      ru: 'Зал с бетонными стенами: длинный стол со свечами под люстрой, во главе мужчина в чёрном',
      en: 'A room with concrete walls: a long table with candles under a chandelier, a man in black at its head',
      zh: '混凝土墙面的大厅：吊灯下摆着蜡烛的长桌，桌首站着一位黑衣男子',
    },
  } as Room,
  /** In the order a guest walks it. */
  stops: [
    { name: { ru: 'Вход', en: 'The entrance', zh: '入口' }, rooms: [doors] },
    {
      name: { ru: 'Главный зал', en: 'The main room', zh: '主厅' },
      line: { ru: 'Вся сцена перед вами.', en: 'The whole stage in front of you.', zh: '整个舞台尽在眼前。' },
      rooms: [hall],
    },
    {
      name: { ru: 'Ложа у сцены', en: 'A booth by the stage', zh: '舞台边包厢' },
      line: {
        ru: 'Ближе к сцене только артистки.',
        en: 'Only the artists are closer to the stage.',
        zh: '比这里更靠近舞台的，只有艺人。',
      },
      rooms: [
        {
          img: 'invite-table.webp',
          at: '50% 60%',
          alt: {
            ru: 'Стол у сцены: шампанское во льду, бокал и свеча на белой скатерти, за ними красный свет сцены',
            en: 'A table by the stage: champagne on ice, a glass and a candle on the white cloth, the stage’s red light beyond',
            zh: '舞台边的桌位：冰镇香槟、酒杯和白色桌布上的蜡烛，远处是舞台的红光',
          },
        },
      ],
    },
    {
      name: { ru: 'Бар', en: 'The bar', zh: '酒吧' },
      line: { ru: 'Открыт до утра.', en: 'Open until morning.', zh: '营业至清晨。' },
      rooms: [
        {
          img: 'bar-menu-bar.webp',
          film: 'bar-menu-bar-loop.mp4',
          at: '50% 40%',
          alt: {
            ru: 'Бар: артистка в чёрном кружеве и чулках сидит на стойке и льёт шампанское из бутылки',
            en: 'The bar: an artist in black lace and stockings sits on the bar and pours champagne from the bottle',
            zh: '酒吧：身着黑色蕾丝和长筒袜的艺人坐在吧台上，从瓶中倒出香槟',
          },
        },
        {
          img: 'gallery-21-flame-bar.webp',
          at: '50% 38%',
          alt: {
            ru: 'Бармен поджигает коктейль у стойки',
            en: 'The barman sets a cocktail alight at the bar',
            zh: '调酒师在吧台点燃一杯鸡尾酒',
          },
        },
      ],
    },
    {
      name: { ru: 'Отдельный кабинет', en: 'A private room', zh: '私人包间' },
      line: {
        ru: 'Дверь закрыта. Вечер ваш.',
        en: 'The door is closed. The evening is yours.',
        zh: '门已关上。夜晚属于您。',
      },
      rooms: [
        {
          img: 'gallery-03-vip-sofa.webp',
          at: '50% 40%',
          alt: {
            ru: 'Отдельный кабинет: девушка в атласном платье на багровом бархатном диване, рядом лампа',
            en: 'A private room: a woman in a satin dress on a crimson velvet sofa beside a lamp',
            zh: '私人包间：身着缎面裙的女子坐在台灯旁的深红色天鹅绒沙发上',
          },
        },
        {
          img: 'hookah-lounge.webp',
          film: 'hookah-lounge-loop.mp4',
          at: '50% 36%',
          alt: {
            ru: 'Девушка в чёрном атласе выдыхает пар на красном бархатном диване',
            en: 'A woman in black satin breathes out vapour on a red velvet banquette',
            zh: '身着黑色缎面服装的女子坐在红色天鹅绒卡座上吐出蒸汽',
          },
        },
      ],
    },
  ] as Stop[],
};

export const karaoke = {
  title: { ru: 'Караоке', en: 'Karaoke', zh: '卡拉OK' } as L,
  lead: {
    ru: 'Караоке-зал только для вашей компании, бар до закрытия.',
    en: 'A karaoke room for your company only, and the bar until closing.',
    zh: '只属于您和朋友的卡拉OK包间，酒吧营业至打烊。',
  } as L,
  open: singer,
  /** Lit word by word as the page is read, as a karaoke screen lights a song (its page's script). */
  song: {
    ru: ['Зал', 'только', 'для\u00a0вашей', 'компании.', 'Плейлист', 'ваш.'],
    en: ['A\u00a0room', 'for\u00a0your', 'company', 'only.', 'The\u00a0playlist', 'is\u00a0yours.'],
    zh: ['只属于', '您和朋友的', '包间。', '歌单', '由您决定。'],
  },
  rooms: [
    {
      img: 'artist-5-live-vocal.webp',
      film: 'artist-5-live-vocal-loop.mp4',
      at: '50% 30%',
      alt: {
        ru: 'Винтажный серебряный микрофон в руках в атласных перчатках',
        en: 'A vintage silver microphone in satin-gloved hands',
        zh: '戴缎面手套的双手握着复古银色麦克风',
      },
    },
    {
      img: 'gallery-22-teal-singer.webp',
      at: '50% 30%',
      alt: {
        ru: 'Певица у микрофона в лучах прожекторов, за ней артистки',
        en: 'A singer at the microphone in the spotlights, artists behind her',
        zh: '聚光灯下站在麦克风前的歌手，身后是艺人们',
      },
    },
  ] as Room[],
  stage: { ru: 'Сцена', en: 'The stage', zh: '舞台' } as L,
  /** Until morning: the night's last act and its words (content.ts, night). */
  dawn: {
    name: { ru: 'До утра', en: 'Until morning', zh: '直到清晨' } as L,
    line: {
      ru: 'Караоке, отдельные кабинеты и бар до закрытия. Машину вызовем мы.',
      en: 'Karaoke, the private rooms and the bar until closing. We will call your car.',
      zh: '卡拉OK、私人包间和酒吧，营业至打烊。我们为您叫车。',
    } as L,
    room: {
      img: 'night-4-0600-till-morning.webp',
      imgPhone: 'night-4-0600-till-morning-phone.webp',
      film: 'night-4-0600-till-morning.mp4',
      filmPhone: 'night-4-0600-till-morning-phone.mp4',
      at: '50% 40%',
      alt: {
        ru: 'До утра: девушка в пайетках у бара, туфли в одной руке, шампанское в другой, за окном рассвет',
        en: 'Till morning: a woman in sequins at the bar, heels in one hand and champagne in the other, dawn in the window',
        zh: '直到清晨：身着亮片礼服的女子站在吧台边，一手拎着高跟鞋，一手端着香槟，窗外天色渐亮',
      },
    } as Room,
  },
};
