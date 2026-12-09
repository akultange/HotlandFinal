// The corridor and the private rooms' doors on the home page (Corridor.astro, PrivateDoors.astro), after the club's
// concept (slide 10, the corridor as a portal between worlds; the private rooms as vintage lifts) and the art director's
// note: a hint of the private zones, never every room at once. The lifts' pictures are the concept's own renders (public/media).
import type { L } from './i18n';

export const corridor = {
  title: { ru: 'Коридор — переход между мирами', en: 'The corridor: a passage between worlds' } as L,
  lead: {
    ru: 'Несколько шагов в темноте к свету, и город остаётся по ту сторону.',
    en: 'A few steps through the dark towards the light, and the city stays on the other side.',
  } as L,
  // (stills of the site's own corridor, src/corridor3d, taken a fifth of the way along: one for an upright screen,
  // one for a wide one. Until 2026-12-09 the concept's render of a man walking to the light stood here; on a phone it
  // showed whenever the 3D had not started yet, and Luka: "we dont have that frame in tunnel section")
  img: 'corridor-walk.webp',
  wide: 'corridor-walk-wide.webp',
  alt: { ru: 'Тёмный коридор с красными световыми щелями в стенах; в конце светится потолок', en: 'A dark corridor with red slits of light in its walls, ending in a ceiling of light' } as L,
};

// Since 2026-12-08 the doors open on the show's numbers, not on the rooms (Gio: "we don't want that section about
// rooms: more about services, that just hint about rooms… and privacy"; and the «Шоу-программа» section left the home
// page, "no need for two contents on the same thing"). The title stays; the lead is the show's own (content.ts,
// cast.lead) followed by `rest`, the old lead's hint that the rest is told in person; the hours under it are the
// show's. The rooms (and the old lead) are kept here, not shown.
export const privateRooms = {
  title: { ru: 'За этими дверями — то, о чём не говорят вслух', en: 'Behind these doors: what is never said out loud' } as L,
  lead: {
    ru: 'Комнаты, у каждой свой сюжет. Мы покажем только свет из-за двери, остальное консьерж расскажет лично.',
    en: 'Rooms, each with a story of its own. We show only the light behind the door; the concierge tells the rest in person.',
  } as L,
  rest: { ru: 'Остальное менеджер расскажет лично.', en: 'Your manager tells you the rest in person.' } as L,
  every: { ru: 'Шоу каждую ночь', en: 'The show, every night' } as L,
  and: { ru: 'и', en: 'and' } as L,
  more: { ru: 'О членстве', en: 'About membership' } as L,
  open: { ru: 'Открыть', en: 'Open' } as L,
  close: { ru: 'Закрыть', en: 'Close' } as L,
  prev: { ru: 'Предыдущий номер', en: 'Previous act' } as L,
  next: { ru: 'Следующий номер', en: 'Next act' } as L,
  group: { ru: 'Номера шоу', en: 'The acts' } as L,
  rooms: [
    { img: 'room-reading.webp', name: { ru: 'Читальная', en: 'The reading room' } as L, hint: { ru: 'Книги, которые не выдают в библиотеке.', en: 'Books no library will lend you.' } as L, alt: { ru: 'Читальная: низкая кровать, книги в нишах, свет как вода на стенах', en: 'The reading room: a low bed, books in niches, light like water on the walls' } as L },
    { img: 'room-window.webp', name: { ru: 'Окно', en: 'The window' } as L, hint: { ru: 'Пролом в стене, и за ним душ.', en: 'A breach in the wall, and a shower beyond it.' } as L, alt: { ru: 'Комната «Окно»: красный свет под потолком, кровать и каменный пролом в стене', en: 'The window room: red light under the ceiling, a bed and a stone breach in the wall' } as L },
    { img: 'room-ballet.webp', name: { ru: 'Балетная', en: 'The ballet room' } as L, hint: { ru: 'Зеркала, станок и красный шёлк.', en: 'Mirrors, a barre and red silk.' } as L, alt: { ru: 'Балетная: зеркальные стены, станок по периметру, кровать с красной дорожкой', en: 'The ballet room: mirrored walls, a barre all round, a bed with a red runner' } as L },
    { img: 'room-massage.webp', name: { ru: 'Массажная', en: 'The massage room' } as L, hint: { ru: 'Массивный стол, кожа и сталь.', en: 'A massive table, leather and steel.' } as L, alt: { ru: 'Массажная: графитовые стены, кожаный стол под стальным коробом света', en: 'The massage room: graphite walls, a leather table under a steel box of light' } as L },
  ],
};
