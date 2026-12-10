// Pictures for the 3D rooms, decoded away from the page's own thread (2026-12-10, the phone speed audit). A picture
// handed to the graphics card as an <img> is decoded there and then, on the page's thread, in the middle of a frame:
// a room's dozen pictures held a phone's page up for over a second as it scrolled toward the artists' column. Where
// the browser can, the fetched file is made an ImageBitmap instead, which it decodes on a thread of its own, already
// the right way up for the graphics card (an ImageBitmap ignores three.js's flipY). Where it can't (Safari before 17,
// Firefox before 98, as three.js's own loaders judge it), bitmap() gives null and the room loads the picture as before.

let ok: boolean | null = null;
export function bitmapsOk(): boolean {
  if (ok !== null) return ok;
  ok = typeof createImageBitmap === 'function' && typeof fetch === 'function';
  if (ok && typeof navigator !== 'undefined') {
    const ua = navigator.userAgent;
    const safari = /^((?!chrome|android).)*safari/i.test(ua);
    const sv = safari ? parseInt(ua.match(/Version\/(\d+)/)?.[1] ?? '0', 10) : -1;
    const firefox = ua.includes('Firefox');
    const fv = firefox ? parseInt(ua.match(/Firefox\/(\d+)/)?.[1] ?? '0', 10) : -1;
    if ((safari && sv < 17) || (firefox && fv < 98)) ok = false;
  }
  return ok;
}

/** The picture at `url`, decoded off the page's thread and turned for the graphics card; no wider than `width` (if
 *  given; its shape kept). `data`: a map of numbers (normals, depths), not colours, so no colour management on it.
 *  null where bitmaps can't be had, or the file can't. */
export async function bitmap(url: string, { data = false, width = 0 } = {}): Promise<ImageBitmap | null> {
  if (!bitmapsOk()) return null;
  try {
    // (behind what the screen shows: a 3D room's picture never crowds out the hero's film or a poster on a slow line)
    const res = await fetch(url, { priority: 'low' });
    if (!res.ok) return null;
    const blob = await res.blob();
    const opts: ImageBitmapOptions = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: data ? 'none' : 'default' };
    const bm = await createImageBitmap(blob, opts);
    if (!width || bm.width <= width) return bm;
    // (wider than it is ever seen: decoded again at the size it is drawn, still off the page's thread)
    const h = Math.round((bm.height * width) / bm.width);
    bm.close();
    return await createImageBitmap(blob, { ...opts, resizeWidth: width, resizeHeight: h, resizeQuality: 'high' });
  } catch {
    return null;
  }
}
