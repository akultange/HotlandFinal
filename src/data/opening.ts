// What is said in the film the home page opens with, as its subtitles: the words, and between which seconds of the film they
// stand (tools/film/grade.py, OPENING: which shot is when). `hot`: said in the light's red.
import type { L } from './i18n';

type Line = { from: number; to: number; words: { text: L; hot?: boolean }[]; side: 'left' | 'right' };
export const opening: Line[] = [
  // he stands with his glass, the stage behind him
  {
    from: 0.3,
    to: 2.21,
    side: 'left',
    words: [
      { text: { ru: 'Город остаётся', en: 'The city stays', zh: '城市' } },
      { text: { ru: 'за\u00a0дверью.', en: 'outside.', zh: '留在门外。' }, hot: true },
    ],
  },
  // her finger to her lips
  {
    from: 12.7,
    to: 15.2,
    side: 'right',
    words: [
      { text: { ru: 'Только', en: 'Just', zh: '只在' } },
      { text: { ru: 'между\u00a0нами.', en: 'between\u00a0us.', zh: '你我之间。' } },
    ],
  },
];
