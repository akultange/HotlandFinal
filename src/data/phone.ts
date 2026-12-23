// The number as data that is not a number (base64), for the page to put together in the browser (scripts/call.ts). Kept
// apart from site.ts, which the browser's own scripts may use, so that no script carries the number either.
import { site } from './site';

export const phoneCode = btoa(site.phone);
