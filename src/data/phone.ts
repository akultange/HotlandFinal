// The club's number as data that is not a number (base64), for the pages to put together in the browser
// (Header.astro's script): the header's digits, the phone bar's call. Kept apart from site.ts, which the browser's
// own scripts use, so that no script carries the number either: only the pages' builds read this file.
import { site } from './site';

export const phoneCode = btoa(site.phone);
