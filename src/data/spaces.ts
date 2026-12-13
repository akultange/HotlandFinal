// Караоке and Интерьер: the club's two sections reached from the menu only (the club's notes 1.5, N01 and G02;
// 2026-12-13, Luka: "add them, do simple pages built from the club's photos"). Each is a page of the club's own
// photographs with the club's own words where it has already said them (the karaoke room on the membership page, the
// manifesto, the corridor), until the club sends the sections' texts (G02: "содержание разделов будет подготовлено
// отдельно"). The private rooms' renders stay out, as the club asked of the home page (data/rooms.ts).
import type { L } from './i18n';

export type SpaceShot = { img: string; alt: L; cap?: L; pos?: string };

export const karaoke = {
  title: { ru: 'Караоке', en: 'Karaoke', zh: '卡拉OK' } as L,
  sub: { ru: 'Плейлист ваш', en: 'The playlist is yours', zh: '歌单由您决定' } as L,
  lead: { ru: 'Караоке-зал только для вашей компании, бар до закрытия.', en: 'A karaoke room for your company only, and the bar until closing.', zh: '只属于您和朋友的卡拉OK包间，酒吧营业至打烊。' } as L,
  hero: { img: 'gallery-09-singer.webp', pos: '50% 28%', alt: { ru: 'Певица в платье с пайетками у винтажного микрофона', en: 'A singer in a sequin gown at a vintage microphone', zh: '身着亮片礼服的歌手站在复古麦克风前' } } as SpaceShot,
  more: [
    { img: 'gallery-22-teal-singer.webp', cap: { ru: 'Сцена', en: 'The stage', zh: '舞台' }, alt: { ru: 'Певица у микрофона в лучах прожекторов, за ней артистки', en: 'A singer at the microphone in the spotlights, artists behind her', zh: '聚光灯下站在麦克风前的歌手，身后是艺人们' } },
    { img: 'gallery-20-laser-hall.webp', cap: { ru: 'Зал', en: 'The room', zh: '大厅' }, pos: '50% 55%', alt: { ru: 'Главный зал во время шоу: лазеры, круглые сцены, люстры', en: 'The main room during the show: lasers, round stages, chandeliers', zh: '演出中的主厅：激光、圆形舞台、吊灯' } },
    { img: 'gallery-21-flame-bar.webp', cap: { ru: 'Бар', en: 'The bar', zh: '酒吧' }, pos: '50% 40%', alt: { ru: 'Бармен поджигает коктейль у стойки', en: 'The barman sets a cocktail alight at the bar', zh: '调酒师在吧台点燃一杯鸡尾酒' } },
  ] as SpaceShot[],
  request: { ru: 'Забронировать <em>караоке</em>', en: 'Book <em>the karaoke</em>', zh: '预订<em>卡拉OK</em>' } as L,
};

export const interior = {
  title: { ru: 'Интерьер', en: 'Interior', zh: '空间' } as L,
  sub: { ru: 'Город остаётся за дверью', en: 'The city stays outside', zh: '城市留在门外' } as L,
  lead: { ru: 'Внутри сцена, ужин и бар до утра. Остальное между нами.', en: 'Inside: the stage, dinner and the bar until morning. The rest is between us.', zh: '门内是舞台、晚餐和营业至清晨的酒吧。其余，只在你我之间。' } as L,
  hero: { img: 'gallery-20-laser-hall.webp', pos: '50% 50%', alt: { ru: 'Главный зал во время шоу: лазеры, круглые сцены, люстры', en: 'The main room during the show: lasers, round stages, chandeliers', zh: '演出中的主厅：激光、圆形舞台、吊灯' } } as SpaceShot,
  // (two rows of three, side by side at one height as on the occasions' pages: global.css, .trio)
  more: [
    // (not the corridor's render: the club took the corridor off the site, visual and all, notes 1.5, D01)
    { img: 'bar-menu-entry.webp', cap: { ru: 'Сцена', en: 'The stage', zh: '舞台' }, alt: { ru: 'Сцена: артистка танцует у пилона на круглой сцене, позади красный занавес, на столах свечи', en: 'The stage: an artist dances at the pole on the round stage, a red curtain behind her, candles on the tables', zh: '舞台：艺人在圆形舞台的钢管旁起舞，身后是红色大幕，桌上点着蜡烛' } },
    { img: 'gallery-21-flame-bar.webp', cap: { ru: 'Бар', en: 'The bar', zh: '酒吧' }, pos: '50% 40%', alt: { ru: 'Бармен поджигает коктейль у стойки', en: 'The barman sets a cocktail alight at the bar', zh: '调酒师在吧台点燃一杯鸡尾酒' } },
    { img: 'gallery-12-staircase.webp', cap: { ru: 'Лестница', en: 'The staircase', zh: '楼梯' }, alt: { ru: 'Девушка в длинном чёрном платье на винтовой лестнице', en: 'A woman in a long black gown on the spiral staircase', zh: '身着黑色长裙的女子站在旋转楼梯上' } },
    { img: 'gallery-03-vip-sofa.webp', cap: { ru: 'Отдельный кабинет', en: 'A private room', zh: '私人包间' }, alt: { ru: 'Отдельный кабинет: девушка в атласном платье на багровом бархатном диване', en: 'A private room: a woman in a satin dress on a crimson velvet sofa', zh: '私人包间：身着缎面裙的女子坐在深红色天鹅绒沙发上' } },
    { img: 'hookah-lounge.webp', cap: { ru: 'Кальянная', en: 'The hookah lounge', zh: '水烟室' }, alt: { ru: 'Девушка в чёрном атласе выдыхает дым на красном бархатном диване', en: 'A woman in black satin breathes out smoke on a red velvet banquette', zh: '身着黑色缎面服装的女子坐在红色天鹅绒卡座上吐出烟雾' } },
    { img: 'gallery-19-red-arches.webp', cap: { ru: 'Красные арки', en: 'The red arches', zh: '红色拱门' }, alt: { ru: 'Девушка в красном платье с пайетками под красными арками и хрустальной люстрой', en: 'A woman in a red sequin dress under red arches and a crystal chandelier', zh: '身着红色亮片裙的女子站在红色拱门和水晶吊灯下' } },
  ] as SpaceShot[],
  request: { ru: 'Забронировать <em>стол</em>', en: 'Book <em>a table</em>', zh: '预订<em>桌位</em>' } as L,
};
