// The club's numbers as data that is not a number (base64), for the pages to put together in the browser
// (scripts/call.ts). Kept apart from site.ts, which the browser's own scripts use, so that no script carries the numbers
// either: only the pages' builds read this file.
import { site } from './site';

export const phoneCode = btoa(site.phone);
export const careersCode = btoa(site.careersPhone);
