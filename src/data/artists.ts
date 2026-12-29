// The residents (the home page's «Резиденты», Residents.astro).
import type { L } from './i18n';

/** Each one: her portrait (public/media/<photo>.webp) and a second photograph, which a press on the first cuts to
 *  (public/media/<hot>.webp, the same 3:4); her stage name and her role; what the portrait shows (alt); two short lines; and which
 *  part of each photograph a wide frame keeps, her face about a third of the way down (CSS object-position). */
type Artist = {
  photo: string;
  hot?: string;
  name: L;
  role: { ru: string; en: string; zh?: string };
  alt: L;
  ru: [string, string];
  en: [string, string];
  zh: [string, string];
  at: [string, string?];
};
export const artists: Artist[] = [
  {
    photo: 'model-08-red-coat',
    hot: 'model-08-red-coat-hot',
    name: { ru: 'Камилла', en: 'Camilla', zh: '卡米拉' },
    role: { ru: 'дива', en: 'diva' },
    alt: {
      ru: 'Артистка в длинном красном пальто с бокалом шампанского на бархатном диване',
      en: 'An artist in a long red coat with a glass of champagne on a velvet sofa',
      zh: '身穿红色长外套、手持香槟的艺人坐在天鹅绒沙发上',
    },
    ru: ['Красное пальто.', 'Бокал шампанского.'],
    en: ['A red coat.', 'A glass of champagne.'],
    zh: ['红色大衣。', '一杯香槟。'],
    at: ['50% 0%', '50% 25%'],
  },
  {
    photo: 'model-14-blue-lace',
    hot: 'model-14-blue-lace-hot',
    name: { ru: 'Мальвина', en: 'Malvina', zh: '马尔维娜' },
    role: { ru: 'сирена', en: 'siren' },
    alt: {
      ru: 'Артистка с голубыми волосами и татуировками, в светлом кружеве и лаковых ботфортах, на мраморном полу',
      en: 'An artist with blue hair and tattoos, in pale lace and patent thigh-high boots, on a marble floor',
      zh: '蓝发、带有纹身的艺人，身着浅色蕾丝和漆皮过膝靴，坐在大理石地板上',
    },
    ru: ['Голубые волосы.', 'Её узнают с\u00a0порога.'],
    en: ['Blue hair.', 'Known from the door.'],
    zh: ['蓝色长发。', '一进门就认得出她。'],
    at: ['50% 12%', '50% 65%'],
  },
  {
    photo: 'model-10-white-fur',
    hot: 'model-10-white-fur-hot',
    name: { ru: 'Снежана', en: 'Snezhana', zh: '斯涅让娜' },
    role: { ru: 'королева', en: 'queen' },
    alt: {
      ru: 'Артистка в белой шубе, кожаной портупее и кружевных чулках, с коктейлем в руке',
      en: 'An artist in a white fur coat, a leather harness and lace stockings, a cocktail in her hand',
      zh: '身穿白色皮草、皮质束带和蕾丝长筒袜的艺人，手持鸡尾酒',
    },
    ru: ['Белый мех.', 'Ни одного лишнего слова.'],
    en: ['White fur.', 'Not a word too many.'],
    zh: ['白色皮草。', '不说一句多余的话。'],
    at: ['50% 0%', '50% 0%'],
  },
  {
    photo: 'model-09-latex-braids',
    hot: 'model-09-latex-braids-hot',
    name: { ru: 'Злата', en: 'Zlata', zh: '兹拉塔' },
    role: { ru: 'этуаль', en: 'étoile' },
    alt: {
      ru: 'Блондинка с двумя косами в чёрном латексном боди и ботфортах у пилона',
      en: 'A blonde with two braids in a black latex bodysuit and thigh-high boots by the pole',
      zh: '梳着两条辫子的金发女子，身着黑色乳胶连体衣和过膝靴，站在钢管旁',
    },
    ru: ['Две косы.', 'Пилон без единой ошибки.'],
    en: ['Two braids.', 'Not one slip on the pole.'],
    zh: ['两条辫子。', '钢管上从不失误。'],
    at: ['50% 0%', '50% 0%'],
  },
  {
    photo: 'model-11-platinum-pole',
    hot: 'model-11-platinum-pole-hot',
    name: { ru: 'Марлен', en: 'Marlene', zh: '玛琳' },
    role: { ru: 'шансонетка', en: 'chanteuse' },
    alt: {
      ru: 'Артистка с платиновой стрижкой пикси, в чёрном боди и сетчатых колготках у пилона',
      en: 'An artist with a platinum pixie cut, in a black bodysuit and fishnets by the pole',
      zh: '铂金色短发的艺人，身着黑色连体衣和网袜，站在钢管旁',
    },
    ru: ['Короткая стрижка.', 'Долгий взгляд.'],
    en: ['Short hair.', 'Long stare.'],
    zh: ['利落短发。', '悠长的凝视。'],
    at: ['50% 0%', '50% 78%'],
  },
  {
    photo: 'model-12-foam',
    hot: 'model-12-foam-hot',
    name: { ru: 'Венера', en: 'Venus', zh: '维纳斯' },
    role: { ru: 'муза', en: 'muse' },
    alt: {
      ru: 'Артистка в пенной ванне, ладонь у шеи, позади бар',
      en: 'An artist kneeling in foam, a hand at her neck, the bar behind her',
      zh: '跪在泡沫中的艺人，一手抚颈，身后是酒吧',
    },
    ru: ['Вышла из пены.', 'Обратно не торопится.'],
    en: ['Out of the foam.', 'In no hurry to go back.'],
    zh: ['自泡沫中诞生。', '并不急着回去。'],
    at: ['50% 2%', '50% 15%'],
  },
  {
    photo: 'model-13-goth-pole',
    hot: 'model-13-goth-pole-hot',
    name: { ru: 'Рэйвен', en: 'Raven', zh: '瑞雯' },
    role: { ru: 'вамп', en: 'vamp' },
    alt: {
      ru: 'Брюнетка в чёрном кружеве, сетчатых чулках и ботинках на платформе у пилона, смотрит через плечо',
      en: 'A brunette in black lace, fishnet stockings and platform boots at the pole, looking over her shoulder',
      zh: '身着黑色蕾丝、网眼长筒袜和厚底靴的黑发女子站在钢管旁，回眸一望',
    },
    ru: ['Тяжёлые ботинки,', 'лёгкий шпагат.'],
    en: ['Heavy boots,', 'effortless splits.'],
    zh: ['沉重的靴子，', '轻盈的劈叉。'],
    at: ['50% 1%', '50% 31%'],
  },
];
