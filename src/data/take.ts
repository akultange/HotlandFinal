// A room of the club (data/spaces.ts) as a shot takes it (components/Shot.astro), described in the page's language.
import { tr, type Lang } from './i18n';
import type { Room } from './spaces';

export const take = ({ alt, ...room }: Room, lang: Lang) => ({ ...room, alt: tr(alt, lang) });
