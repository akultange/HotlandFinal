// To go with the last part that still asks for it: the titles' measures are data/face.ts.
import { titleWidth } from './face';
export const tenorWidth = (s: string, _track = 0, _caps = true) => titleWidth(s);
export const tenorInk = (s: string, _track = 0) => ({ left: 0, width: titleWidth(s) });
export const TRACK = { h: 0, hPhone: 0, n: 0 };
export const TENOR_SB: Record<string, [number, number]> = {};
