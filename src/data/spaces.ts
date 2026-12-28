// Караоке and Интерьер (KaraokePage.astro, InteriorPage.astro): the club's two sections reached from the menu only. Their words, and the ink
// drawings they are told in. Интерьер is the walk in: the hostess opens the door, then the rooms in the order a guest comes to them.
import type { L, Lang } from './i18n';

/** An ink drawing (public/media) and what is in it. */
export type Art = { img: string; alt: L };
/** The address of a drawing that shows larger than the screen: the drawing itself, without the smaller copies that every /media/ picture is
 *  given (data/images.ts), for the head of a page asks for one 64% as wide as the screen (PageTitle.astro). */
export const whole = (art: Art) => `/media/./${art.img}`;
/** A room: its name, what is said of it, its drawing. */
type Room = { name: L; line?: L; art: Art };
/** The way on to the other section: its name, its words, its drawing. */
export type SpaceNext = { page: 'karaoke' | 'interior' } & Required<Room>;

const hall: Art = {
  img: 'ink-laser.webp',
  alt: {
    ru: 'Главный зал: белые лучи лазеров, хрустальные люстры, круглые сцены в красном свете',
    en: 'The main room: white laser beams, crystal chandeliers, round stages in red light',
    zh: '主厅：白色激光束、水晶吊灯、红光中的圆形舞台',
  },
};
const mic: Art = {
  img: 'ink-mic.webp',
  alt: {
    ru: 'Певица в профиль у винтажного микрофона: лицо выходит из темноты, губы красные, рука лежит на микрофоне',
    en: 'A singer in profile at a vintage microphone: her face comes out of the dark, her lips are red, her hand is on the microphone',
    zh: '歌手的侧脸贴近复古麦克风：面孔从黑暗中浮现，红唇，手扶着麦克风',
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
  hero: {
    img: 'ink-doors.webp',
    alt: {
      ru: 'Хостес с улыбкой открывает двери клуба, за её спиной красный свет',
      en: 'A smiling hostess opens the club’s doors, red light behind her',
      zh: '女接待微笑着打开俱乐部的大门，身后是红色灯光',
    },
  } as Art,
  hall: {
    name: { ru: 'Главный зал', en: 'The main room', zh: '主厅' },
    line: { ru: 'Вся сцена перед вами.', en: 'The whole stage in front of you.', zh: '整个舞台尽在眼前。' },
    art: hall,
  } as Room,
  // two drawings that make one: the table in front, the stage beyond it
  booth: {
    name: { ru: 'Ложа у сцены', en: 'A booth by the stage', zh: '舞台边包厢' } as L,
    line: {
      ru: 'Ближе к сцене только артистки.',
      en: 'Only the artists are closer to the stage.',
      zh: '比这里更靠近舞台的，只有艺人。',
    } as L,
    stage: {
      img: 'ink-eclipse.webp',
      alt: {
        ru: 'Сцена: три танцовщицы силуэтами в белом круге света, внизу красный дым',
        en: 'The stage: three dancers in silhouette in a white disc of light, red smoke below',
        zh: '舞台：白色光圈中三位舞者的剪影，脚下是红色烟雾',
      },
    } as Art,
    table: {
      img: 'ink-table.webp',
      alt: {
        ru: 'Стол у сцены: шампанское в ведре со льдом, бокал, стакан и свеча',
        en: 'A table by the stage: champagne in an ice bucket, a flute, a tumbler and a candle',
        zh: '舞台边的桌位：冰桶里的香槟、香槟杯、玻璃杯和蜡烛',
      },
    } as Art,
  },
  bar: {
    name: { ru: 'Бар', en: 'The bar', zh: '酒吧' },
    line: { ru: 'Открыт до утра.', en: 'Open until morning.', zh: '营业至清晨。' },
    art: {
      img: 'ink-flame.webp',
      alt: {
        ru: 'Бармен и коктейль в огне: пламя поднимается вдоль полок с бутылками',
        en: 'The barman and a cocktail on fire: the flame climbs past the shelves of bottles',
        zh: '调酒师与燃烧的鸡尾酒：火焰沿着摆满酒瓶的酒架升起',
      },
    },
  } as Room,
  private: {
    name: { ru: 'Отдельный кабинет', en: 'A private room', zh: '私人包间' },
    line: {
      ru: 'Дверь закрыта. Вечер ваш.',
      en: 'The door is closed. The evening is yours.',
      zh: '门已关上。夜晚属于您。',
    },
    art: {
      img: 'ink-sofa.webp',
      alt: {
        ru: 'Девушка в чёрном на красном диване под большой лампой, рядом столик с шампанским',
        en: 'A woman in black on a red sofa under a large lamp, a small table with champagne beside her',
        zh: '黑衣女子倚在大台灯下的红色沙发上，旁边的小桌上放着香槟',
      },
    },
  } as Room,
  hookah: {
    name: { ru: 'Паровые коктейли', en: 'Steam cocktails', zh: '蒸汽鸡尾酒' },
    line: {
      ru: 'Диваны и мягкий свет между двумя шоу.',
      en: 'Sofas and low light between the two shows.',
      zh: '两场演出之间，沙发与柔和的灯光。',
    },
    art: {
      img: 'ink-hookah.webp',
      alt: {
        ru: 'Девушка в красном кресле смотрит на вас и выдыхает облако пара',
        en: 'A woman in a red armchair looks at you and breathes out a cloud of steam',
        zh: '坐在红色扶手椅上的女子望着您，吐出一团蒸汽',
      },
    },
  } as Room,
  stairs: {
    name: { ru: 'Лестница', en: 'The staircase', zh: '楼梯' },
    art: {
      img: 'ink-stairs.webp',
      alt: {
        ru: 'Девушка в длинном чёрном платье спускается по винтовой лестнице под красным кругом света',
        en: 'A woman in a long black gown comes down the spiral staircase under a red ring of light',
        zh: '身着黑色长裙的女子在红色光环下走下旋转楼梯',
      },
    },
  } as Room,
  arches: {
    name: { ru: 'Красные арки', en: 'The red arches', zh: '红色拱门' },
    art: {
      img: 'ink-arches.webp',
      alt: {
        ru: 'Смеющаяся девушка в красном платье с пайетками, за ней неоновые арки и люстра',
        en: 'A laughing woman in a red sequinned dress, neon arches and a chandelier behind her',
        zh: '身着红色亮片裙、开怀而笑的女子，身后是霓虹拱门和吊灯',
      },
    },
  } as Room,
  next: {
    page: 'karaoke',
    name: { ru: 'Караоке', en: 'Karaoke', zh: '卡拉OK' },
    line: {
      ru: 'Зал только для вашей компании. Плейлист ваш.',
      en: 'A room for your company only. The playlist is yours.',
      zh: '只属于您和朋友的包间。歌单由您决定。',
    },
    art: mic,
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
  hero: mic,
  // What the club says of its room (the zones on the membership page), a line at a time; «|»: a phone breaks the line here too. Her
  // lipstick runs on from the last word.
  say: {
    ru: ['Зал только', 'для вашей|компании.', 'Плейлист|ваш.'],
    en: ['A room|for your', 'company|only.', 'The playlist', 'is yours.'],
    zh: ['只属于您和', '朋友的包间。', '歌单由您|决定。'],
  } as Record<Lang, string[]>,
  stage: {
    name: { ru: 'Сцена', en: 'The stage', zh: '舞台' },
    art: {
      img: 'ink-stage-singer.webp',
      alt: {
        ru: 'Певица в длинном платье с блёстками поёт на сцене, подняв руку в лучах прожекторов',
        en: 'A singer in a long sequinned gown on the stage, her hand raised in the beams of light',
        zh: '身着亮片长裙的歌手在舞台上演唱，手举向聚光灯束',
      },
    },
  } as Room,
  voice: {
    name: { ru: 'Голос', en: 'The voice', zh: '嗓音' },
    art: {
      img: 'ink-singer.webp',
      alt: {
        ru: 'Певица с закрытыми глазами держит стойку винтажного микрофона',
        en: 'A singer with her eyes closed holds the stand of a vintage microphone',
        zh: '闭着双眼的歌手握着复古麦克风的支架',
      },
    },
  } as Room,
  bar: {
    name: { ru: 'Бар', en: 'The bar', zh: '酒吧' },
    line: { ru: 'До закрытия.', en: 'Until closing.', zh: '营业至打烊。' },
    art: {
      img: 'ink-glove.webp',
      alt: {
        ru: 'Рука в чёрной перчатке поднимает бокал шампанского, за ней красные огни бара',
        en: 'A hand in a black glove raises a champagne coupe, the red lights of the bar behind it',
        zh: '戴黑色手套的手举起香槟杯，身后是酒吧的红色灯光',
      },
    },
  } as Room,
  // until morning: the night's last act and its words (content.ts, night)
  dawn: {
    name: { ru: 'До утра', en: 'Until morning', zh: '直到清晨' },
    line: {
      ru: 'Караоке, отдельные кабинеты и бар до закрытия. Машину вызовем мы.',
      en: 'Karaoke, the private rooms and the bar until closing. We will call your car.',
      zh: '卡拉OK、私人包间和酒吧，营业至打烊。我们为您叫车。',
    },
    art: {
      img: 'ink-morning.webp',
      alt: {
        ru: 'Раннее утро в клубе: девушка улыбается между лампами, в руке туфля, за окном светает',
        en: 'Early morning in the club: a woman smiles between the lamps, a shoe in her hand, first light in the window',
        zh: '俱乐部的清晨：女子在灯间微笑，手里拎着鞋，窗外天色渐亮',
      },
    },
  } as Required<Room>,
  next: {
    page: 'interior',
    name: { ru: 'Интерьер', en: 'Interior', zh: '空间' },
    line: { ru: 'Город остаётся за дверью', en: 'The city stays outside', zh: '城市留在门外' },
    art: hall,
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
