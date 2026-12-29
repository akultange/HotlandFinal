// The site's sections in the club's own order (the header, the phone's menu, the footer), and the documents at its foot.
import { type Lang, ui } from './i18n';

export const sections = (lang: Lang) =>
  (['program', 'karaoke', 'menu', 'gallery', 'careers', 'membership', 'interior', 'about'] as const).map((page) => ({
    label: ui[lang].nav[page],
    href: `/${lang}/${page}/`,
  }));

export const documents = (lang: Lang) => [
  ...(['terms', 'privacy', 'cookies'] as const).map((page) => ({
    label: ui[lang].documents[page],
    href: `/${lang}/${page}/`,
  })),
  // not a page: the cookies' question again, to change the answer (scripts/consent.ts)
  { label: ui[lang].documents.cookieSettings, href: '#cookie-settings' },
];
