// The CMS's page: its words, the posters' grid, the editor and the saving (page.astro has the markup and the look).
import { named, type Content, type L, type Night, type Upload } from './core';

type Lang = keyof L;
/** What the server part answers (worker.ts, integration.mjs). */
type Answer = Partial<Content> & {
  ok?: boolean;
  error?: string;
  errors?: string[];
  token?: string;
  mode?: string;
  media?: string[];
  mediaBase?: string;
};

/* ---------- the page's words, in both languages ---------- */
const WORDS = {
  ru: {
    lockHint: 'Введите PIN-код',
    enter: 'Войти',
    loading: 'Загружаем…',
    pinWrong: 'Неверный PIN-код.',
    pinWait: 'Слишком много попыток. Подождите минуту.',
    pinOff: 'Редактор ещё не подключён на этом сервере.',
    offline: 'Нет связи. Проверьте интернет и попробуйте ещё раз.',
    loadFail: 'Не удалось загрузить данные ({err}).',
    appSub: 'Редактор сайта',
    viewSite: 'Открыть сайт',
    logout: 'Выйти',
    eventsH: 'Ближайшие вечера',
    eventsP:
      'Так они выглядят на сайте. Нажмите на афишу, чтобы изменить её. Когда дата проходит, вечер сам уходит с сайта.',
    pastLabel: 'Прошедшие ({n}) — на сайте уже не видны',
    addNight: 'Новый вечер',
    newNight: 'Новый вечер',
    edit: 'Изменить',
    pastTag: 'Прошёл',
    entry: 'вход {n}',
    noDate: 'Без даты',
    back: 'Назад',
    save: 'Сохранить',
    del: 'Удалить',
    copy: 'Сделать копию',
    optional: 'необязательно',
    gPoster: 'Афиша',
    addPhoto: 'Добавьте фото',
    dropOrTap: 'Перетащите его сюда или нажмите, чтобы выбрать',
    posterTip: 'Вертикальное фото, лучше 4:5, с тёмным фоном над фигурой: там встанут дата и название.',
    dragHint: '✥ Потяните фото, чтобы поправить кадр',
    zoom: 'Масштаб',
    otherPhoto: 'Другое фото',
    resetFrame: 'Сбросить кадр',
    gVideo: 'Видео',
    videoHint: 'Короткое видео MP4 до 30 МБ — играет на афише вместо фото.',
    hasVideo: '✓ Видео добавлено',
    addVideo: 'Добавить видео',
    replaceVideo: 'Другое видео',
    removeVideo: 'Убрать видео',
    gWhen: 'Когда и сколько',
    date: 'Дата',
    price: 'Вход, ₽',
    gText: 'Текст по-русски',
    gOther: 'Текст по-английски',
    fallback: 'Пустые поля английская версия сайта заполнит русским текстом — он виден в них серым.',
    title: 'Название',
    text: 'О вечере',
    textHint: 'Одно-два предложения. Под афишей видно первое.',
    dress: 'Дресс-код',
    more: 'Дополнительно',
    altRu: 'Описание фото для незрячих, по-русски',
    altEn: 'Описание фото для незрячих, по-английски',
    altHint: 'Если пусто — прочитают название.',
    needPhoto: 'Добавьте фото для афиши.',
    needDate: 'Выберите дату.',
    needTitle: 'Напишите название.',
    needText: 'Напишите пару слов о вечере.',
    fixFirst: 'Заполните поля, отмеченные красным.',
    saving: 'Сохраняем…',
    preparing: 'Готовим фото…',
    savedLocal: 'Сохранено. Обновите страницу сайта, чтобы увидеть.',
    savedOnline: 'Сохранено! Сайт обновится примерно через 2 минуты.',
    deletedLocal: 'Удалено.',
    deletedOnline: 'Удалено. С сайта уйдёт примерно через 2 минуты.',
    copied: 'Это копия. Выберите новую дату и сохраните.',
    sessionEnded: 'Сессия закончилась — введите PIN ещё раз. Ваши правки не потерялись.',
    again: 'Вы снова вошли. Нажмите «Сохранить» ещё раз.',
    notSaved: 'Не сохранилось.',
    tokenErr: 'Сервер редактора не может записать изменения. Сообщите разработчику.',
    tooBig: 'Слишком большие файлы. Попробуйте видео покороче.',
    unsaved: 'Закрыть без сохранения? Правки пропадут.',
    delNightQ: 'Удалить вечер «{name}»? Он исчезнет с сайта.',
    leave: 'Выйти? Несохранённые правки пропадут.',
    videoMp4: 'Видео должно быть в формате MP4.',
    videoBig: 'Видео больше 30 МБ — сделайте его короче или меньше.',
    badPhoto: 'Это фото не открывается. Попробуйте другое (JPG, PNG или WebP).',
  },
  en: {
    lockHint: 'Enter the PIN',
    enter: 'Sign in',
    loading: 'Loading…',
    pinWrong: 'Wrong PIN.',
    pinWait: 'Too many tries. Wait a minute.',
    pinOff: 'The editor is not set up on this server yet.',
    offline: 'No connection. Check the internet and try again.',
    loadFail: 'Could not load the content ({err}).',
    appSub: 'Site editor',
    viewSite: 'Open the site',
    logout: 'Sign out',
    eventsH: 'Coming nights',
    eventsP:
      'This is how they look on the site. Tap a poster to change it. Once its date has passed, a night leaves the site by itself.',
    pastLabel: 'Past nights ({n}): no longer on the site',
    addNight: 'New night',
    newNight: 'New night',
    edit: 'Edit',
    pastTag: 'Past',
    entry: 'entry {n}',
    noDate: 'No date',
    back: 'Back',
    save: 'Save',
    del: 'Delete',
    copy: 'Duplicate',
    optional: 'optional',
    gPoster: 'Poster',
    addPhoto: 'Add a photo',
    dropOrTap: 'Drop it here, or tap to choose',
    posterTip: 'An upright photo, 4:5 is best, with dark space above the figure for the date and title.',
    dragHint: '✥ Drag the photo to adjust the framing',
    zoom: 'Zoom',
    otherPhoto: 'Change photo',
    resetFrame: 'Reset framing',
    gVideo: 'Video',
    videoHint: 'A short MP4 up to 30 MB, played on the poster instead of the photo.',
    hasVideo: '✓ Video added',
    addVideo: 'Add a video',
    replaceVideo: 'Change video',
    removeVideo: 'Remove video',
    gWhen: 'When and how much',
    date: 'Date',
    price: 'Entry, ₽',
    gText: 'Text in English',
    gOther: 'Text in Russian',
    fallback: 'The Russian site fills empty fields with the English text, which shows in them in grey.',
    title: 'Title',
    text: 'About the night',
    textHint: 'One or two sentences; the poster shows the first.',
    dress: 'Dress code',
    more: 'More',
    altRu: 'Photo description for blind visitors, Russian',
    altEn: 'Photo description for blind visitors, English',
    altHint: 'If empty, the title is read.',
    needPhoto: 'Add a photo for the poster.',
    needDate: 'Pick the date.',
    needTitle: 'Write the title.',
    needText: 'Write a few words about the night.',
    fixFirst: 'Fill in the fields marked in red.',
    saving: 'Saving…',
    preparing: 'Preparing the photo…',
    savedLocal: 'Saved. Reload the site’s page to see it.',
    savedOnline: 'Saved! The site updates in about 2 minutes.',
    deletedLocal: 'Deleted.',
    deletedOnline: 'Deleted. It leaves the site in about 2 minutes.',
    copied: 'This is a copy: pick a new date and save it.',
    sessionEnded: 'Your session ended: enter the PIN again. Your edits are kept.',
    again: 'You’re back in. Press Save again.',
    notSaved: 'Not saved.',
    tokenErr: 'The editor’s server can’t write the changes. Tell the developer.',
    tooBig: 'The files are too big. Try a shorter video.',
    unsaved: 'Close without saving? Your edits will be lost.',
    delNightQ: 'Delete the night “{name}”? It will leave the site.',
    leave: 'Sign out? Unsaved edits will be lost.',
    videoMp4: 'The video must be an MP4.',
    videoBig: 'The video is over 30 MB: make it shorter or smaller first.',
    badPhoto: 'This photo can’t be opened. Try another (JPG, PNG or WebP).',
  },
} as const;
type Key = keyof (typeof WORDS)['en'];

const LANG_KEY = 'hl-cms-lang';
const TOKEN_KEY = 'hl-cms-token';
const NOTE_KEY = 'hl-cms-note';
/** The visit's own memory (the session, a note for after a reload); nothing if the browser forbids it. */
const ses = {
  get: (k: string) => {
    try {
      return sessionStorage.getItem(k) || '';
    } catch {
      return '';
    }
  },
  set: (k: string, v: string) => {
    try {
      sessionStorage.setItem(k, v);
    } catch {
      /* blocked */
    }
  },
  del: (k: string) => {
    try {
      sessionStorage.removeItem(k);
    } catch {
      /* blocked */
    }
  },
};

let lang: Lang = (() => {
  try {
    const v = localStorage.getItem(LANG_KEY);
    if (v === 'ru' || v === 'en') return v;
  } catch {
    /* blocked */
  }
  return [navigator.language, ...(navigator.languages || [])].some((l) => /^ru\b/i.test(l || '')) ? 'ru' : 'en';
})();
const other = (l: Lang): Lang => (l === 'ru' ? 'en' : 'ru');
const t = (key: Key, vars: Record<string, string | number> = {}) =>
  String(WORDS[lang][key] ?? WORDS.en[key]).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));

/* ---------- where it saves, and the session ---------- */
const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const API = local ? '/api/cms' : document.body.dataset.api || '/api/cms';
let token = ses.get(TOKEN_KEY);
let mode: 'local' | 'github' = local ? 'local' : 'github';

async function call(route: string, init: RequestInit = {}) {
  // with the slash at the end: the dev server turns away its addresses without one before anything else sees them
  const r = await fetch(`${API}/${route}/`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
  });
  const data: Answer = await r.json().catch(() => ({}));
  return { status: r.status, data };
}

/* ---------- small helpers ---------- */
type Kid = Node | string | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, unknown> = {},
  ...kids: Kid[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'text') el.textContent = String(v);
    else if (typeof v === 'function')
      el.addEventListener(k.slice(2), v as EventListener); // onclick, onkeydown
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c != null && c !== false) el.append(c);
  return el;
}
const q = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const qa = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) =>
  Array.from(r.querySelectorAll<T>(s));
const empty = (): L => ({ ru: '', en: '' });
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const pad = (n: number) => String(n).padStart(2, '0');
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const parseDate = (s: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return null;
  const [y, m, d] = s.split('-').map(Number);
  const x = new Date(y, m - 1, d);
  return Number.isNaN(x.getTime()) ? null : x;
};
/** A night whose date has gone (today's is still coming, as the site has it: scripts/site.ts). */
const isPast = (n: Night) => !!n.date && n.date < today();
const TR: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
};
/** Latin letters, digits and dashes (Russian spelt in latin letters): for file names and a night's address name. */
const latin = (s: string) =>
  (s || '')
    .toLowerCase()
    .replace(/[а-яё]/g, (c) => TR[c] ?? '')
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
const stamp = () => Date.now().toString(36);
const loc = () => (lang === 'ru' ? 'ru-RU' : 'en-GB');
const money = (n: number) => `${(n || 0).toLocaleString(loc())}\u00a0₽`;
/** A text in the page's language, or in the other when it has none. */
const say = (p: L | undefined) => (p?.[lang] || p?.[other(lang)] || '').trim();

/* ---------- what is loaded ---------- */
let nights: Night[] = []; // coming and past together; a save sorts them by date
let mediaBase = '/media/';
let loaded = false;
let saving = false;
const media = new Set<string>(); // what public/media has (as the backend last said)
const pending = new Map<string, Blob>(); // new files, by the name they'll have in public/media
const previews = new Map<string, string>(); // a new file's picture on this page, by the name the content uses

/** A picture's address on this page: a new one from memory, an existing one from where the backend keeps them. */
function pic(name: string) {
  if (!name) return '';
  if (previews.has(name)) return previews.get(name)!;
  if (media.has(name)) return mediaBase + name;
  const jpg = name.replace(/\.webp$/, '.jpg');
  return mediaBase + (media.has(jpg) ? jpg : name);
}

/* ---------- the page's own words, the language switch, messages ---------- */
function words() {
  document.documentElement.lang = lang;
  document.title = `HOTLAND · ${t('appSub')}`;
  for (const el of qa('[data-t]')) el.textContent = t(el.dataset.t as Key);
  for (const b of qa('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  const root = location.pathname.replace(/cms\/?$/, '');
  for (const a of qa<HTMLAnchorElement>('[data-view-site]')) a.href = `${root}${lang}/`;
}
for (const b of qa('[data-lang]'))
  b.addEventListener('click', () => {
    lang = b.dataset.lang === 'en' ? 'en' : 'ru';
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* blocked */
    }
    words();
    if (loaded) render();
    if (ed) renderEditor();
  });

let toastTimer = 0;
function toast(text: string, kind: 'good' | 'bad' | '' = '', ms = 6000) {
  const el = q('[data-toast]');
  el.textContent = text;
  el.className = `toast on ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.className = 'toast';
  }, ms);
}
function busy(text: string | null) {
  const el = q('[data-busy]');
  el.textContent = text || '';
  el.hidden = !text;
}
async function busyWhile<T>(text: string, job: () => Promise<T>): Promise<T> {
  busy(text);
  try {
    return await job();
  } finally {
    busy(null);
  }
}
/** A message for after the dev server reloads the page (it does when a save changes the project's files). */
const note = (key: Key) => ses.set(NOTE_KEY, JSON.stringify({ key, at: Date.now() }));

/* ---------- the PIN ---------- */
const lockEl = q('[data-lock]');
const appEl = q('[data-app]');
const edEl = q('[data-editor]');
const edBody = q('[data-ed-body]');
const pinEl = q<HTMLInputElement>('[data-pin]');
const pinMsg = q('[data-pin-msg]');
function lock(message = '') {
  appEl.hidden = true;
  edEl.hidden = true;
  lockEl.hidden = false;
  document.documentElement.style.overflow = '';
  pinMsg.textContent = message;
  pinEl.focus();
}
function unlock() {
  lockEl.hidden = true;
  appEl.hidden = false;
  if (ed) {
    edEl.hidden = false;
    document.documentElement.style.overflow = 'hidden';
  }
}
q('[data-pin-form]').addEventListener('submit', async (e) => {
  e.preventDefault();
  pinMsg.textContent = '';
  const btn = q<HTMLButtonElement>('button[type="submit"]', q('[data-pin-form]'));
  btn.disabled = true;
  try {
    const { status, data } = await call('login', { method: 'POST', body: JSON.stringify({ pin: pinEl.value }) });
    if (status === 200 && data.token) {
      token = data.token;
      ses.set(TOKEN_KEY, token);
      pinEl.value = '';
      // back after the session ended mid-work: what was being edited is still here, nothing is loaded over it
      if (loaded) {
        unlock();
        if (ed) toast(t('again'));
      } else await load();
    } else {
      pinMsg.textContent =
        status === 429
          ? t('pinWait')
          : status === 503
            ? t('pinOff')
            : status === 401
              ? t('pinWrong')
              : t('loadFail', { err: data.error || status });
      pinEl.select();
    }
  } catch {
    pinMsg.textContent = t('offline');
  } finally {
    btn.disabled = false;
  }
});
q('[data-logout]').addEventListener('click', () => {
  if (edDirty() && !confirm(t('leave'))) return;
  token = '';
  ses.del(TOKEN_KEY);
  loaded = false;
  ed = null;
  lock();
});

async function load() {
  busy(t('loading'));
  try {
    const { status, data } = await call('content');
    if (status === 401) {
      token = '';
      ses.del(TOKEN_KEY);
      return lock();
    }
    if (status !== 200 || !data.ok) return lock(t('loadFail', { err: data.error || status }));
    nights = [...(data.events?.coming || []), ...(data.events?.past || [])];
    mediaBase = data.mediaBase || '/media/';
    mode = data.mode === 'local' ? 'local' : 'github';
    media.clear();
    for (const n of data.media || []) media.add(n);
    loaded = true;
    unlock();
    render();
  } catch {
    lock(t('offline'));
  } finally {
    busy(null);
  }
}

/* ---------- photos and films ---------- */
async function prepare(file: File, max: number): Promise<{ blob: Blob; ext: 'webp' | 'jpg' }> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error(t('badPhoto'));
  }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  const webp = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.88));
  if (webp && webp.type === 'image/webp') return { blob: webp, ext: 'webp' };
  const jpg = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.9));
  if (!jpg) throw new Error(t('badPhoto'));
  return { blob: jpg, ext: 'jpg' };
}
/** A new photo, made ready: its name in public/media without the extension (the pages name it .webp). */
async function takePhoto(label: string, file: File) {
  const { blob, ext } = await prepare(file, 2000);
  const base = `cms-night-${latin(label) || 'new'}-${stamp()}`;
  pending.set(`${base}.${ext}`, blob);
  previews.set(`${base}.webp`, URL.createObjectURL(blob));
  return base;
}
function takeFilm(label: string, file: File) {
  if (!/mp4$/i.test(file.type) && !/\.mp4$/i.test(file.name)) throw new Error(t('videoMp4'));
  if (file.size > 30 << 20) throw new Error(t('videoBig'));
  const name = `cms-night-${latin(label) || 'new'}-${stamp()}-loop.mp4`;
  pending.set(name, file);
  previews.set(name, URL.createObjectURL(file));
  return name;
}
function picker(accept: string, take: (f: File) => Promise<void> | void) {
  const input = h('input', { type: 'file', accept, hidden: true });
  const run = async (f: File | undefined) => {
    if (!f) return;
    try {
      await take(f);
    } catch (err) {
      toast(String((err as Error).message || err), 'bad');
    }
  };
  input.addEventListener('change', () => {
    const f = input.files?.[0];
    input.value = '';
    run(f);
  });
  return { input, open: () => input.click(), run };
}
/** Lets a box take a file dropped on it. */
function droppable(el: HTMLElement, run: (f: File | undefined) => void) {
  el.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types.includes('Files')) {
      e.preventDefault();
      el.classList.add('over');
    }
  });
  el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', (e) => {
    e.preventDefault();
    el.classList.remove('over');
    run(e.dataTransfer?.files?.[0]);
  });
}
/** The empty place for a photo: tap to choose one, or drop it in. */
function dropZone(p: ReturnType<typeof picker>, tip: string) {
  const zone = h(
    'div',
    {
      class: 'drop',
      role: 'button',
      tabindex: '0',
      onclick: p.open,
      onkeydown: (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          p.open();
        }
      },
    },
    h('b', { text: '+' }),
    h('strong', { text: t('addPhoto') }),
    h('span', { text: t('dropOrTap') }),
    h('small', { text: tip }),
    p.input,
  );
  droppable(zone, p.run);
  return zone;
}
const btn = (label: string, onclick: () => void, cls = 'btn') =>
  h('button', { type: 'button', class: cls, text: label, onclick });

/* ---------- how the site's poster frames a night's photo (styles/posters.css, PosterCard.astro) ---------- */
// `pos` picks the part of the photo shown (object-position); `zoom` brings it closer around its top; `drop` lowers it
// (a share of the poster's height, negative raises it).
const framed = (n: Night) => (n.zoom ?? 1) !== 1 || (n.drop ?? 0) !== 0 || !!n.pos;
function frame(img: HTMLImageElement, n: Night) {
  img.style.objectPosition = n.pos || '50% 0%';
  const z = n.zoom ?? 1,
    d = n.drop ?? 0;
  const moved = z !== 1 || d !== 0;
  img.style.transform = moved ? `translateY(${d}%) scale(${z})` : '';
  const mask = moved ? 'linear-gradient(180deg, transparent 0, #000 12%)' : '';
  img.style.setProperty('mask-image', mask);
  img.style.setProperty('-webkit-mask-image', mask);
}
/** The photo on a live poster (4:5, the day and the name on it, as the site's): dragged, it moves as a photo in a
 *  frame does. */
function posterEditor(n: Night) {
  const img = h('img', { alt: '', draggable: 'false' });
  const day = h('span');
  const name = h('strong');
  const hint = h('span', { class: 'drag-hint', text: t('dragHint') });
  const el = h(
    'div',
    { class: 'ed-pic poster' },
    img,
    h('span', { class: 'ptype', 'aria-hidden': 'true' }, day, name),
    hint,
  );
  const self = { el, apply, onMove: () => {} };
  function apply() {
    frame(img, n);
    const d = parseDate(n.date);
    day.textContent = d ? pad(d.getDate()) : '';
    name.textContent = say(n.title);
  }
  let from: null | {
    x: number;
    y: number;
    sx: number;
    sy: number;
    z: number;
    px: number;
    py: number;
    Y: number;
    H: number;
  } = null;
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const r = el.getBoundingClientRect();
    const nw = img.naturalWidth || r.width,
      nh = img.naturalHeight || r.height;
    const s = Math.max(r.width / nw, r.height / nh);
    const z = n.zoom ?? 1;
    const [px, py] = (n.pos || '50% 0%').split(' ').map((v) => parseFloat(v) || 0);
    const sx = Math.max(0, nw * s - r.width),
      sy = Math.max(0, nh * s - r.height);
    // Y: where the photo's top edge stands, in pixels below the poster's top
    from = {
      x: e.clientX,
      y: e.clientY,
      sx,
      sy,
      z,
      px,
      py,
      H: r.height,
      Y: ((n.drop ?? 0) / 100) * r.height - z * sy * (py / 100),
    };
    el.setPointerCapture(e.pointerId);
    el.classList.add('dragging');
    hint.hidden = true;
    e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => {
    if (!from) return;
    const { sx, sy, z, H } = from;
    const px = sx > 1 ? clamp(from.px - ((e.clientX - from.x) / (z * sx)) * 100, 0, 100) : from.px;
    const room = z * sy;
    const Y = clamp(from.Y + (e.clientY - from.y), -room - 0.5 * H, 0.6 * H);
    let py = from.py,
      drop = 0;
    if (room < 1) drop = (Y / H) * 100;
    else if (Y > 0) {
      py = 0;
      drop = (Y / H) * 100;
    } else if (Y < -room) {
      py = 100;
      drop = ((Y + room) / H) * 100;
    } else py = (-Y / room) * 100;
    const pos = `${Math.round(px)}% ${Math.round(py)}%`;
    if (pos === '50% 0%') delete n.pos;
    else n.pos = pos;
    const dr = Math.round(drop * 10) / 10;
    if (dr) n.drop = dr;
    else delete n.drop;
    apply();
    self.onMove();
  });
  const end = () => {
    from = null;
    el.classList.remove('dragging');
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  img.src = pic(n.img);
  apply();
  return self;
}

/* ---------- the editor's fields ---------- */
/** What follows any change in the open editor: the grey text of an empty field, the poster's type, the title
 *  above. */
let formSync: (() => void)[] = [];
type FieldOpts = {
  k: string;
  label: string;
  value?: string | number;
  set: (v: string) => void;
  area?: boolean;
  type?: string;
  attrs?: Record<string, string>;
  need?: boolean;
  opt?: boolean;
  hint?: string;
  /** the grey text an empty field shows: what the site will show in its place */
  ph?: () => string;
};
function field(o: FieldOpts) {
  const input = o.area ? h('textarea', { rows: '3' }) : h('input', { type: o.type || 'text', ...(o.attrs || {}) });
  input.value = o.value == null ? '' : String(o.value);
  if (o.need) input.setAttribute('aria-required', 'true');
  const wrap = h(
    'label',
    { class: 'f', 'data-k': o.k },
    h(
      'span',
      {},
      o.label,
      o.need && h('em', { text: '*', 'aria-hidden': 'true' }),
      o.opt && h('small', { text: ` · ${t('optional')}` }),
    ),
    input,
    o.hint && h('small', { text: o.hint }),
  );
  input.addEventListener('input', () => {
    o.set(input.value);
    clearErr(wrap);
  });
  const ph = o.ph;
  if (ph)
    formSync.push(() => {
      input.placeholder = ph();
    });
  return wrap;
}
const group = (title: string, ...kids: Kid[]) =>
  h('section', { class: 'group' }, h('p', { class: 'group-h', text: title }), ...kids);
function fold(title: string, tag: string, open: boolean, ...kids: Kid[]) {
  const d = h(
    'details',
    { class: 'more' },
    h('summary', {}, title, tag && h('small', { class: 'opt', text: ` · ${tag}` })),
    h('div', { class: 'inner' }, ...kids),
  );
  d.open = open;
  return d;
}
const alertBox = () => h('div', { class: 'ed-alert', role: 'alert', hidden: true });

/* ---------- a night in the editor ---------- */
function nightForm(n: Night): HTMLElement[] {
  const pri = lang,
    sec = other(lang);
  let poster: ReturnType<typeof posterEditor> | null = null;
  formSync.push(() => poster?.apply());

  const photoBox = h('div', { class: 'stack', 'data-k': 'img' });
  const drawPhoto = () => {
    const p = picker('image/*', async (f) => {
      const base = await busyWhile(t('preparing'), () => takePhoto(say(n.title) || n.date, f));
      n.img = `${base}.webp`;
      delete n.zoom;
      delete n.drop;
      delete n.pos;
      clearErr(photoBox);
      drawPhoto();
    });
    if (!n.img) {
      poster = null;
      photoBox.replaceChildren(dropZone(p, t('posterTip')));
      return;
    }
    const pe = posterEditor(n);
    poster = pe;
    droppable(pe.el, p.run);
    const reset = btn(
      t('resetFrame'),
      () => {
        delete n.zoom;
        delete n.drop;
        delete n.pos;
        zoom.value = '1';
        pe.apply();
        reset.hidden = true;
      },
      'btn btn-ghost',
    );
    const zoom = h('input', { type: 'range', min: '1', max: '2.5', step: '0.05' });
    zoom.value = String(n.zoom ?? 1);
    zoom.addEventListener('input', () => {
      const z = +zoom.value;
      if (z !== 1) n.zoom = z;
      else delete n.zoom;
      pe.apply();
      reset.hidden = !framed(n);
    });
    reset.hidden = !framed(n);
    pe.onMove = () => {
      reset.hidden = !framed(n);
    };
    photoBox.replaceChildren(
      pe.el,
      h('label', { class: 'f' }, h('span', { text: t('zoom') }), zoom),
      h('div', { class: 'row' }, btn(t('otherPhoto'), p.open), reset, p.input),
    );
  };
  drawPhoto();

  const videoBox = h('div', { class: 'stack' });
  const drawVideo = () => {
    const p = picker('video/mp4,.mp4', (f) => {
      n.loop = takeFilm(say(n.title) || n.date, f);
      drawVideo();
    });
    videoBox.replaceChildren(
      h('p', { class: 'group-h' }, t('gVideo'), h('small', { class: 'opt', text: ` · ${t('optional')}` })),
      n.loop ? h('p', { class: 'okline', text: t('hasVideo') }) : h('p', { class: 'note', text: t('videoHint') }),
      h(
        'div',
        { class: 'row' },
        btn(n.loop ? t('replaceVideo') : t('addVideo'), p.open),
        n.loop &&
          btn(
            t('removeVideo'),
            () => {
              delete n.loop;
              drawVideo();
            },
            'btn btn-ghost btn-danger',
          ),
        p.input,
      ),
    );
  };
  drawVideo();

  const texts = (l: Lang, main: boolean) => [
    field({
      k: `title-${l}`,
      label: t('title'),
      value: n.title[l],
      need: main,
      set: (v) => {
        n.title[l] = v;
      },
      ph: () => n.title[other(l)],
    }),
    field({
      k: `text-${l}`,
      label: t('text'),
      value: n.text[l],
      area: true,
      need: main,
      hint: main ? t('textHint') : undefined,
      set: (v) => {
        n.text[l] = v;
      },
      ph: () => n.text[other(l)],
    }),
    field({
      k: `dress-${l}`,
      label: t('dress'),
      value: n.dress?.[l] || '',
      opt: true,
      set: (v) => {
        const d = { ...(n.dress || empty()), [l]: v };
        if (d.ru || d.en) n.dress = d;
        else delete n.dress;
      },
      ph: () => n.dress?.[other(l)] || '',
    }),
  ];
  const alt = (l: Lang) =>
    field({
      k: `alt-${l}`,
      label: t(l === 'ru' ? 'altRu' : 'altEn'),
      value: n.alt[l],
      area: true,
      hint: l === pri ? t('altHint') : undefined,
      set: (v) => {
        n.alt[l] = v;
      },
      ph: () => n.title[l] || n.title[other(l)],
    });
  const side = h('div', { class: 'ed-media' }, h('p', { class: 'group-h', text: t('gPoster') }), photoBox, videoBox);
  const form = h(
    'div',
    { class: 'ed-form' },
    alertBox(),
    group(
      t('gWhen'),
      h(
        'div',
        { class: 'two' },
        field({
          k: 'date',
          label: t('date'),
          value: n.date,
          type: 'date',
          need: true,
          set: (v) => {
            n.date = v;
          },
        }),
        field({
          k: 'entry',
          label: t('price'),
          value: n.entry ?? 0,
          type: 'number',
          attrs: { min: '0', step: '100', inputmode: 'numeric' },
          set: (v) => {
            n.entry = Math.max(0, Math.round(Number(v) || 0));
          },
        }),
      ),
    ),
    group(t('gText'), ...texts(pri, true)),
    fold(
      t('gOther'),
      t('optional'),
      !!(n.title[sec] || n.text[sec] || n.dress?.[sec]),
      h('p', { class: 'note', text: t('fallback') }),
      ...texts(sec, false),
    ),
    fold(t('more'), '', false, alt(pri), alt(sec)),
  );
  return [side, form];
}

/* ---------- the editor: open, check, save, delete, close ---------- */
type Ed = { item: Night | null; draft: Night; start: string };
let ed: Ed | null = null;
let edBack: HTMLElement | null = null;
const edDirty = () => !!ed && JSON.stringify(ed.draft) !== ed.start;

/** On opening: a text the other language only repeats word for word shows as empty (in grey), so a change to the
 *  first carries over to it when saved; so does a photo description that only repeats the title. */
function loosen(p: L | undefined) {
  if (p && p.ru && p.ru === p.en) p[other(lang)] = '';
}
function openNight(n: Night | null, from?: HTMLElement) {
  const d: Night = n
    ? clone(n)
    : { slug: '', date: '', entry: 3000, title: empty(), text: empty(), img: '', alt: empty() };
  d.title = { ...empty(), ...d.title };
  d.text = { ...empty(), ...d.text };
  d.alt = { ...empty(), ...d.alt };
  for (const k of ['ru', 'en'] as const) if (d.alt[k] === d.title[k]) d.alt[k] = '';
  loosen(d.title);
  loosen(d.text);
  loosen(d.dress);
  ed = { item: n, draft: d, start: JSON.stringify(d) };
  showEditor(from);
}
function showEditor(from?: HTMLElement) {
  edBack = from || null;
  edEl.hidden = false;
  document.documentElement.style.overflow = 'hidden';
  renderEditor();
  edBody.scrollTop = 0;
  q('[data-ed-close]').focus();
}
function headTitle() {
  const e = ed;
  if (!e) return;
  q('[data-ed-title]').textContent = say(e.draft.title) || t('newNight');
}
function renderEditor() {
  const e = ed;
  if (!e) return;
  formSync = [];
  q('[data-ed-delete]').hidden = !e.item;
  q('[data-ed-copy]').hidden = !e.item;
  edBody.replaceChildren(...nightForm(e.draft));
  if (e.item)
    edBody.append(
      h('div', { class: 'ed-foot' }, btn(t('copy'), copyNight), btn(t('del'), remove, 'btn btn-ghost btn-danger')),
    );
  formSync.push(headTitle);
  for (const f of formSync) f();
}
edBody.addEventListener('input', () => {
  for (const f of formSync) f();
});

function closeEditor(force = false) {
  if (!ed || saving) return;
  if (!force && edDirty() && !confirm(t('unsaved'))) return;
  ed = null;
  edEl.hidden = true;
  edBody.replaceChildren();
  document.documentElement.style.overflow = '';
  if (edBack?.isConnected) edBack.focus();
}
q('[data-ed-close]').addEventListener('click', () => closeEditor());
edEl.addEventListener('click', (e) => {
  if (e.target === edEl) closeEditor();
});

type Err = { k: string; msg: string };
function nightErrors(n: Night): Err[] {
  const out: Err[] = [];
  if (!n.img) out.push({ k: 'img', msg: t('needPhoto') });
  if (!parseDate(n.date)) out.push({ k: 'date', msg: t('needDate') });
  if (!n.title.ru.trim() && !n.title.en.trim()) out.push({ k: `title-${lang}`, msg: t('needTitle') });
  if (!n.text.ru.trim() && !n.text.en.trim()) out.push({ k: `text-${lang}`, msg: t('needText') });
  return out;
}
function clearErr(el: Element) {
  el.classList.remove('err');
  for (const m of Array.from(el.children)) if (m.classList.contains('err-msg')) m.remove();
}
function showErrs(list: Err[]) {
  for (const el of qa('.err', edBody)) clearErr(el);
  for (const e of list) {
    const el = edBody.querySelector<HTMLElement>(`[data-k="${e.k}"]`);
    if (!el) continue;
    el.classList.add('err');
    el.append(h('p', { class: 'err-msg', text: e.msg }));
  }
  const first = edBody.querySelector<HTMLElement>('.err');
  first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  first?.querySelector<HTMLElement>('input, textarea')?.focus({ preventScroll: true });
}
function edAlert(list: string[]) {
  const box = edBody.querySelector<HTMLElement>('.ed-alert');
  if (!box) {
    toast(`${t('notSaved')} ${list.join(' ')}`, 'bad', 9000);
    return;
  }
  box.replaceChildren(h('b', { text: t('notSaved') }), h('ul', {}, ...list.map((m) => h('li', { text: m }))));
  box.hidden = false;
  edBody.scrollTo({ top: 0, behavior: 'smooth' });
}

/** What the site needs that the editor doesn't ask for: an empty language takes the other's text, an empty photo
 *  description the title, each night an address name of its own (from its title). */
const fill = (p: L | undefined): L => {
  const ru = (p?.ru || '').trim(),
    en = (p?.en || '').trim();
  return { ru: ru || en, en: en || ru };
};
function finishNight(n: Night): Night {
  n.title = fill(n.title);
  n.text = fill(n.text);
  const dress = fill(n.dress);
  if (dress.ru) n.dress = dress;
  else delete n.dress;
  n.alt = { ru: (n.alt?.ru || '').trim() || n.title.ru, en: (n.alt?.en || '').trim() || n.title.en };
  n.entry = Math.max(0, Math.round(Number(n.entry) || 0));
  return n;
}
function slugs(list: Night[]) {
  const taken = new Set<string>();
  for (const n of list) {
    let s = /^[a-z0-9][a-z0-9-]{0,59}$/.test(n.slug || '')
      ? n.slug
      : latin(n.title.en || n.title.ru) || `night-${n.date}`;
    const root = s.slice(0, 52);
    for (let k = 2; taken.has(s); k++) s = `${root}-${k}`;
    n.slug = s;
    taken.add(s);
  }
}
/** The nights as the site keeps them: the coming ones in date order, the past ones the latest first. */
function split(list: Night[]) {
  const coming = list.filter((n) => !isPast(n)).sort((a, b) => a.date.localeCompare(b.date));
  const past = list.filter(isPast).sort((a, b) => b.date.localeCompare(a.date));
  return { coming, past };
}
const base64 = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] || '');
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

/** Sends the whole content, with the new files it names. */
async function publish(nextNights: Night[], done: Key): Promise<true | 'auth' | string[]> {
  const { coming, past } = split(nextNights);
  const used = named(nextNights);
  saving = true;
  busy(t('saving'));
  // on a developer's machine the dev server may reload the page as soon as the files change: the message waits
  if (mode === 'local') note(done);
  try {
    const files: Upload[] = [];
    for (const [name, blob] of pending)
      if (used.has(name) && !media.has(name)) files.push({ name, data: await base64(blob) });
    const { status, data } = await call('save', {
      method: 'POST',
      body: JSON.stringify({ content: { events: { coming, past } }, files }),
    });
    if (status === 200 && data.ok) {
      for (const f of files) {
        media.add(f.name);
        pending.delete(f.name);
      }
      return true;
    }
    ses.del(NOTE_KEY);
    if (status === 401) {
      token = '';
      ses.del(TOKEN_KEY);
      return 'auth';
    }
    if (data.error === 'github-token') return [t('tokenErr')];
    if (status === 413) return [t('tooBig')];
    return data.errors?.length ? data.errors : [String(data.error || status)];
  } catch {
    ses.del(NOTE_KEY);
    return [t('offline')];
  } finally {
    saving = false;
    busy(null);
  }
}

/** Publishes these nights and shows how it went: the grid with them, the PIN again, or what is wrong. */
async function settle(next: Night[], done: Key) {
  const r = await publish(next, done);
  if (r === true) {
    nights = next;
    closeEditor(true);
    render();
    toast(t(done), 'good', 7000);
  } else if (r === 'auth') lock(t('sessionEnded'));
  else edAlert(r);
}

async function save() {
  const e = ed;
  if (!e || saving) return;
  const errs = nightErrors(e.draft);
  if (errs.length) {
    showErrs(errs);
    toast(t('fixFirst'), 'bad');
    return;
  }
  if (e.item && !edDirty()) {
    closeEditor(true);
    return;
  }
  const item = finishNight(clone(e.draft));
  const next = e.item ? nights.map((x) => (x === e.item ? item : x)) : [...nights, item];
  slugs(next);
  await settle(next, mode === 'local' ? 'savedLocal' : 'savedOnline');
}
q('[data-ed-save]').addEventListener('click', save);

async function remove() {
  const e = ed;
  if (!e?.item || saving) return;
  if (!confirm(t('delNightQ', { name: say(e.draft.title) || '…' }))) return;
  await settle(
    nights.filter((x) => x !== e.item),
    mode === 'local' ? 'deletedLocal' : 'deletedOnline',
  );
}
q('[data-ed-delete]').addEventListener('click', remove);

// a copy of a night (the same photo, texts and price), as a new night still to be dated and saved
function copyNight() {
  const e = ed;
  if (!e || saving) return;
  const copy: Night = { ...clone(e.draft), slug: '', date: '' };
  ed = { item: null, draft: copy, start: JSON.stringify(copy) };
  renderEditor();
  edBody.scrollTop = 0;
  toast(t('copied'));
  edBody.querySelector<HTMLInputElement>('[data-k="date"] input')?.focus();
}
q('[data-ed-copy]').addEventListener('click', copyNight);

addEventListener('keydown', (e) => {
  if (!ed || edEl.hidden) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeEditor();
  } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    save();
  }
});
addEventListener('beforeunload', (e) => {
  if (!saving && edDirty()) e.preventDefault();
});
// a photo dropped beside its place would open in the browser instead of this page
addEventListener('dragover', (e) => {
  if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
});
addEventListener('drop', (e) => {
  if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
});

/* ---------- the grid ---------- */
function nightTile(n: Night) {
  const past = isPast(n);
  const img = h('img', { alt: '', loading: 'lazy', draggable: 'false' });
  img.src = pic(n.img);
  frame(img, n);
  const d = parseDate(n.date);
  const when = d
    ? past
      ? `${t('pastTag')} · ${d.toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric' })}`
      : `${d.toLocaleDateString(loc(), { weekday: 'short', day: 'numeric', month: 'long' })} · ${t('entry', { n: money(n.entry) })}`
    : t('noDate');
  return h(
    'button',
    {
      type: 'button',
      class: `tile${past ? ' past' : ''}`,
      onclick: (e: MouseEvent) => openNight(n, e.currentTarget as HTMLElement),
    },
    h(
      'span',
      { class: 'tile-pic poster' },
      img,
      h(
        'span',
        { class: 'ptype', 'aria-hidden': 'true' },
        h('span', { text: d ? pad(d.getDate()) : '' }),
        h('strong', { text: say(n.title) }),
      ),
      h('span', { class: 'tile-edit', text: t('edit') }),
    ),
    h('span', { class: 'tile-text' }, h('b', { text: say(n.title) || t('newNight') }), h('small', { text: when })),
  );
}
function render() {
  const { coming, past } = split(nights);
  const add = h(
    'button',
    {
      type: 'button',
      class: 'tile tile-add',
      onclick: (e: MouseEvent) => openNight(null, e.currentTarget as HTMLElement),
    },
    h('span', { class: 'tile-pic poster' }, h('b', { text: '+' }), h('span', { text: t('addNight') })),
  );
  q('[data-grid="coming"]').replaceChildren(add, ...coming.map(nightTile));
  q('[data-past-box]').hidden = !past.length;
  q('[data-past-label]').textContent = t('pastLabel', { n: past.length });
  q('[data-grid="past"]').replaceChildren(...past.map(nightTile));
}

/* ---------- start ---------- */
words();
if (token) {
  lockEl.hidden = true;
  load();
} else lock();
try {
  const left = JSON.parse(ses.get(NOTE_KEY) || 'null') as { key: Key; at: number } | null;
  ses.del(NOTE_KEY);
  if (left && Date.now() - left.at < 20000 && left.key in WORDS.en) toast(t(left.key), 'good', 7000);
} catch {
  /* nothing left */
}
