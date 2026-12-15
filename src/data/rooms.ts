// The corridor and the private rooms' doors on the home page (Corridor.astro, PrivateDoors.astro), after the club's
// concept (slide 10, the corridor as a portal between worlds; the private rooms as vintage lifts) and the art director's
// note: a hint of the private zones, never every room at once. Their pictures are the concept's own renders (public/media).
import type { L } from './i18n';

export const corridor = {
  title: { ru: 'Коридор — переход между мирами', en: 'The corridor: a passage between worlds', zh: '走廊：两个世界之间的通道' } as L,
  lead: {
    ru: 'Несколько шагов в темноте к свету, и город остаётся по ту сторону.',
    en: 'A few steps through the dark towards the light, and the city stays on the other side.', zh: '在黑暗中朝着光走几步，城市便留在了另一边。',
  } as L,
  img: 'corridor.webp',
  alt: { ru: 'Тёмный коридор, в конце которого светится потолок; человек идёт к свету', en: 'A dark corridor ending in a ceiling of light; a man walks towards it', zh: '尽头天花板发光的黑暗走廊，一个人朝光走去' } as L,
};

// Since 2026-12-08 the doors open on the show's numbers, not on the rooms (Gio: "we don't want that section about
// rooms: more about services, that just hint about rooms… and privacy"; and the «Шоу-программа» section left the home
// page, "no need for two contents on the same thing"). The title stays; the lead is the show's own (content.ts,
// cast.lead) followed by `rest`, the old lead's hint that the rest is told in person; the hours under it are the
// show's. The rooms (and the old lead) are kept here, not shown.
export const privateRooms = {
  title: { ru: 'За этими дверями — то, о чём не говорят вслух', en: 'Behind these doors: what is never said out loud', zh: '这些门后，是不宜明说的事' } as L,
  lead: {
    ru: 'Комнаты, у каждой свой сюжет. Мы покажем только свет из-за двери, остальное консьерж расскажет лично.',
    en: 'Rooms, each with a story of its own. We show only the light behind the door; the concierge tells the rest in person.', zh: '每个房间都有自己的故事。我们只展示门后透出的光，其余由礼宾亲自讲述。',
  } as L,
  rest: { ru: 'Остальное менеджер расскажет лично.', en: 'Your manager tells you the rest in person.', zh: '其余由经理亲自讲述。' } as L,
  every: { ru: 'Шоу каждую ночь', en: 'The show, every night', zh: '每晚演出' } as L,
  and: { ru: 'и', en: 'and', zh: '和' } as L,
  more: { ru: 'О членстве', en: 'About membership', zh: '关于会员' } as L,
  open: { ru: 'Открыть', en: 'Open', zh: '打开' } as L,
  close: { ru: 'Закрыть', en: 'Close', zh: '关闭' } as L,
  prev: { ru: 'Предыдущий номер', en: 'Previous act', zh: '上一个节目' } as L,
  next: { ru: 'Следующий номер', en: 'Next act', zh: '下一个节目' } as L,
  group: { ru: 'Номера шоу', en: 'The acts', zh: '演出节目' } as L,
  rooms: [
    { img: 'room-reading.webp', name: { ru: 'Читальная', en: 'The reading room', zh: '阅读室' } as L, hint: { ru: 'Книги, которые не выдают в библиотеке.', en: 'Books no library will lend you.', zh: '图书馆里借不到的书。' } as L, alt: { ru: 'Читальная: низкая кровать, книги в нишах, свет как вода на стенах', en: 'The reading room: a low bed, books in niches, light like water on the walls', zh: '阅读室：低矮的床、壁龛里的书，墙上的光如水波荡漾' } as L },
    { img: 'room-window.webp', name: { ru: 'Окно', en: 'The window', zh: '窗' } as L, hint: { ru: 'Пролом в стене, и за ним душ.', en: 'A breach in the wall, and a shower beyond it.', zh: '墙上的一处缺口，后面是淋浴间。' } as L, alt: { ru: 'Комната «Окно»: красный свет под потолком, кровать и каменный пролом в стене', en: 'The window room: red light under the ceiling, a bed and a stone breach in the wall', zh: '“窗”房间：天花板下的红光、一张床和墙上的石砌缺口' } as L },
    { img: 'room-ballet.webp', name: { ru: 'Балетная', en: 'The ballet room', zh: '芭蕾室' } as L, hint: { ru: 'Зеркала, станок и красный шёлк.', en: 'Mirrors, a barre and red silk.', zh: '镜子、把杆与红色丝绸。' } as L, alt: { ru: 'Балетная: зеркальные стены, станок по периметру, кровать с красной дорожкой', en: 'The ballet room: mirrored walls, a barre all round, a bed with a red runner', zh: '芭蕾室：镜面墙壁、四周的把杆、铺着红色床旗的床' } as L },
    { img: 'room-massage.webp', name: { ru: 'Массажная', en: 'The massage room', zh: '按摩室' } as L, hint: { ru: 'Массивный стол, кожа и сталь.', en: 'A massive table, leather and steel.', zh: '厚重的按摩台，皮革与钢。' } as L, alt: { ru: 'Массажная: графитовые стены, кожаный стол под стальным коробом света', en: 'The massage room: graphite walls, a leather table under a steel box of light', zh: '按摩室：石墨色墙壁，钢制灯箱下的皮革按摩台' } as L },
  ],
};
