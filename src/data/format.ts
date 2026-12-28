import { type Lang, intlLocale } from './i18n';

/** 'YYYY-MM-DD' as a local date. */
const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** A night's date as its photographs are looked for: «7 ноября», with the year where it isn't the latest one's. */
export const nightDate = (s: string, lang: Lang, year = false) =>
  parse(s)
    .toLocaleDateString(intlLocale(lang), { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}) })
    .replace(/\s*г\.$/, '')
    .replace(/ /g, '\u00a0');

/** Russian typesetting: a short preposition, conjunction or particle never ends a line («в большом», «и ни
 *  одного»), and a word with a hyphen in it («шоу-балет», «дресс-код») is never broken there. Takes and returns HTML, so it is for the
 *  site's own copy only (set:html). */
export const keepShort = (s: string, lang: Lang) =>
  lang !== 'ru'
    ? s
    : s.replace(
        /<[^>]*>|(^|[\s«(]|(?<=>))((?:(?:в|во|на|за|до|по|с|со|к|ко|и|а|о|об|у|не|ни|из|от|для|без|под)\s)+[^\s<]+|[а-яёa-z\d]+-[^\s<]+)/gi,
        (tag, before?: string, held?: string) =>
          held ? `${before}<span style="white-space:nowrap">${held}</span>` : tag,
      );

/** The same in plain text, by a no-break space after the short word. */
export const holdShort = (s: string, lang: Lang) =>
  lang !== 'ru'
    ? s
    : s.replace(/(?<=^|\s)(в|во|на|за|до|по|с|со|к|ко|и|а|о|об|у|не|ни|из|от|для|без|под|что)\s/gi, '$1\u00a0');

/** A heading's class: one to three words in the display setting (.t-l), four or more in the text setting. Words
 *  held together by a no-break space count as one. */
export const headClass = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .trim()
    .split(/[ \t\r\n]+/).length > 3
    ? 't-l long'
    : 't-l';
