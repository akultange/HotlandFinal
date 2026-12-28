// The club's artists: the home page's «Резиденты» (Residents.astro) and the story that opens from it (ArtistStory.astro).
import type { L } from './i18n';

type Artist = {
  /** Her portrait, a drawing of her head and shoulders: public/media/<portrait>.webp. */
  portrait: string;
  /** Her stage name. */
  name: L;
  /** Her role, one word. In Russian on the Russian site. */
  role: { ru: string; en: string; zh?: string };
  /** What the drawing shows. */
  alt: L;
  /** Two short lines about her. */
  ru: [string, string];
  en: [string, string];
  zh: [string, string];
  /** Where her face is in the drawing: its middle across, the line of her eyes down (shares of its width and height). Each one's eyes
   *  come to the same height on the screen; `zoom` brings the faces to one size. */
  face: { x: number; eyes: number; zoom: number };
  /** How much of the drawing's foot closes into black, a share of its height. */
  foot: number;
  /** Her chin is at the drawing's very foot: the strokes that close it leave the middle clear. */
  chin?: boolean;
  /** Her hair is cut by the drawing's own top: the picture ends a little lower, on the curve of her head. */
  crown?: boolean;
  /** Her shoulder is cut by the drawing's left side: it closes into black there too. */
  side?: boolean;
  /** How much of the drawing's top is seen between the halves of the column only, and not in her story, which would cut it (a share). */
  over?: number;
};

export const artists: Artist[] = [
  {
    portrait: 'ink-res-01',
    name: { ru: 'Камилла', en: 'Camilla', zh: '卡米拉' },
    role: { ru: 'дива', en: 'diva' },
    alt: {
      ru: 'Рисунок тушью. Камилла вполоборота: длинные волнистые тёмные волосы, густые брови, красные губы, на плечах красное пальто',
      en: 'An ink drawing. Camilla in three-quarter view: long wavy dark hair, heavy brows, red lips, a red coat on her shoulders',
      zh: '水墨画。侧身的卡米拉：深色长卷发，浓眉，红唇，肩披红色大衣',
    },
    ru: ['Красное пальто.', 'Взгляд вполоборота.'],
    en: ['A red coat.', 'A sidelong glance.'],
    zh: ['红色大衣。', '侧身一瞥。'],
    face: { x: 0.5, eyes: 0.431, zoom: 1 },
    foot: 0.17,
    crown: true,
  },
  {
    portrait: 'ink-res-06',
    name: { ru: 'Мальвина', en: 'Malvina', zh: '马尔维娜' },
    role: { ru: 'сирена', en: 'siren' },
    alt: {
      ru: 'Рисунок тушью. Мальвина смотрит прямо на вас: длинные светлые волосы высоко начёсаны, глаза густо подведены, красные губы',
      en: 'An ink drawing. Malvina looks straight at you: long light hair combed up high, heavily shadowed eyes, red lips',
      zh: '水墨画。马尔维娜直视着您：浅色长发高高蓬起，眼妆浓重，红唇',
    },
    ru: ['Высокий начёс.', 'Её узнают с\u00a0порога.'],
    en: ['Hair combed high.', 'Known from the door.'],
    zh: ['高高蓬起的长发。', '一进门就认得出她。'],
    face: { x: 0.5, eyes: 0.565, zoom: 0.93 },
    foot: 0.24,
    chin: true,
  },
  {
    portrait: 'ink-res-03',
    name: { ru: 'Снежана', en: 'Snezhana', zh: '斯涅让娜' },
    role: { ru: 'королева', en: 'queen' },
    alt: {
      ru: 'Рисунок тушью. Снежана чуть склонила голову: длинные прямые тёмные волосы, красные губы, на плечах белый мех',
      en: 'An ink drawing. Snezhana, her head a little to one side: long straight dark hair, red lips, white fur on her shoulders',
      zh: '水墨画。斯涅让娜微微侧首：深色长直发，红唇，肩披白色皮草',
    },
    ru: ['Белый мех.', 'Ни одного лишнего слова.'],
    en: ['White fur.', 'Not a word too many.'],
    zh: ['白色皮草。', '不说一句多余的话。'],
    face: { x: 0.55, eyes: 0.474, zoom: 1.03 },
    foot: 0.17,
    side: true,
  },
  {
    portrait: 'ink-res-02',
    name: { ru: 'Злата', en: 'Zlata', zh: '兹拉塔' },
    role: { ru: 'этуаль', en: 'étoile' },
    alt: {
      ru: 'Рисунок тушью. Злата подняла подбородок и смотрит сверху вниз: длинные распущенные волосы, серьга, красные губы, над головой красный неон',
      en: 'An ink drawing. Zlata, her chin lifted, looks down at you: long loose hair, an earring, red lips, red neon above her head',
      zh: '水墨画。兹拉塔扬起下巴，俯视着您：披散的长发，耳坠，红唇，头顶一道红色霓虹',
    },
    ru: ['Красный неон.', 'Пилон без единой ошибки.'],
    en: ['Red neon.', 'Not one slip on the pole.'],
    zh: ['红色霓虹。', '钢管上从不失误。'],
    face: { x: 0.5, eyes: 0.432, zoom: 1 },
    foot: 0.2,
    over: 0.086,
  },
  {
    portrait: 'ink-res-04',
    name: { ru: 'Марлен', en: 'Marlene', zh: '玛琳' },
    role: { ru: 'шансонетка', en: 'chanteuse' },
    alt: {
      ru: 'Рисунок тушью. Марлен запрокинула голову: короткие светлые волосы зачёсаны назад, тёмные тени на веках, красные губы',
      en: 'An ink drawing. Marlene, her head tilted back: short platinum hair swept back, dark eye shadow, red lips',
      zh: '水墨画。玛琳微仰着头：淡金色短发向后梳，深色眼影，红唇',
    },
    ru: ['Короткая стрижка.', 'Долгий взгляд.'],
    en: ['Short hair.', 'Long stare.'],
    zh: ['利落短发。', '悠长的凝视。'],
    face: { x: 0.52, eyes: 0.576, zoom: 1.08 },
    foot: 0.14,
  },
  {
    portrait: 'ink-res-10',
    name: { ru: 'Венера', en: 'Venus', zh: '维纳斯' },
    role: { ru: 'муза', en: 'muse' },
    alt: {
      ru: 'Рисунок тушью. Венера склонила голову к плечу: влажные локоны, взгляд из-под ресниц, красные губы',
      en: 'An ink drawing. Venus, her head on one side: damp curls, a look from under her lashes, red lips',
      zh: '水墨画。维纳斯偏着头：湿润的卷发，睫毛下的目光，红唇',
    },
    ru: ['Вышла из пены.', 'Обратно не торопится.'],
    en: ['Out of the foam.', 'In no hurry to go back.'],
    zh: ['自泡沫中诞生。', '并不急着回去。'],
    face: { x: 0.53, eyes: 0.584, zoom: 1.08 },
    foot: 0.13,
    side: true,
  },
  {
    portrait: 'ink-res-05',
    name: { ru: 'Рэйвен', en: 'Raven', zh: '瑞雯' },
    role: { ru: 'вамп', en: 'vamp' },
    alt: {
      ru: 'Рисунок тушью. Рэйвен отвернулась, но смотрит на вас краем глаза: длинные тёмные волосы, тяжёлая бровь, красные губы',
      en: 'An ink drawing. Raven, turned away, watches you out of the corner of her eye: long dark hair, a heavy brow, red lips',
      zh: '水墨画。瑞雯侧过身去，用眼角望着您：深色长发，浓眉，红唇',
    },
    ru: ['Тяжёлые ботинки,', 'лёгкий шпагат.'],
    en: ['Heavy boots,', 'effortless splits.'],
    zh: ['沉重的靴子，', '轻盈的劈叉。'],
    face: { x: 0.5, eyes: 0.576, zoom: 1.04 },
    foot: 0.13,
  },
];
