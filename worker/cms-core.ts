// The CMS's rules (the /cms page: src/pages/cms.astro, src/scripts/cms/app.ts), shared by its two ways of saving:
//   worker/cms.ts      online: a small Cloudflare Worker that commits the changes to the GitHub repository, from which
//                      the site is built again (GitHub Pages within a couple of minutes)
//   tools/cms/cms.mjs  on a developer's machine (`npm run dev`): writes the files in the project itself
// What a night must have, which files may be written and how big, and the PIN's session. (The nights only: the CMS
// doesn't edit the artists; src/data/artists.ts keeps them.)

export type L = { ru: string; en: string };
export type Night = {
  slug: string; date: string; entry: number; title: L; text: L; dress?: L;
  img: string; alt: L; loop?: string; zoom?: number; drop?: number; pos?: string;
};
export type Content = { events: { coming: Night[]; past: Night[] } };
/** A picture or film sent with a save: its file name in public/media and its contents (base64). */
export type Upload = { name: string; data: string };

export const PATHS = { events: 'src/data/cms/events.json', media: 'public/media' } as const;

/** What the CMS may write into public/media: its own names only, a picture or a film. */
export const UPLOAD_NAME = /^cms-[a-z0-9][a-z0-9-]{0,90}\.(webp|jpg|mp4)$/;
/** The most a file may weigh (bytes, decoded). */
export const UPLOAD_MAX = { webp: 8 << 20, jpg: 8 << 20, mp4: 30 << 20 } as const;
/** The most files and bytes one save may carry. */
export const SAVE_MAX = { files: 24, bytes: 60 << 20 };

const CTRL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
const text = (v: unknown, max: number, multiline = false) => {
  let s = String(v ?? '').replace(CTRL, '');
  s = multiline ? s.replace(/\r\n?/g, '\n') : s.replace(/\s*\n\s*/g, ' ');
  return s.trim().slice(0, max);
};
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v));

/** A picture the pages name: a CMS upload may still be a .jpg in the repository (the build makes its .webp). */
export const pictureKnown = (name: string, known: (file: string) => boolean) =>
  known(name) || (/^cms-.+\.webp$/.test(name) && known(name.replace(/\.webp$/, '.jpg')));

/**
 * Checks what the page sends and gives back a clean copy: every field the site needs, trimmed and within its length,
 * nothing else. `known(file)` says whether public/media has a file (or this save brings it).
 */
export function check(input: unknown, known: (file: string) => boolean): { ok: true; content: Content } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const src = (input ?? {}) as Record<string, any>;
  const pair = (v: any, where: string, max: number, need = true, multiline = false): L | undefined => {
    const out = { ru: text(v?.ru, max, multiline), en: text(v?.en, max, multiline) };
    if (need && (!out.ru || !out.en)) errors.push(`${where}: Russian and English are both needed`);
    return !need && !out.ru && !out.en ? undefined : out;
  };
  const slugs = new Set<string>();
  const night = (v: any, where: string): Night => {
    const title = pair(v?.title, `${where} title`, 80)!;
    const slug = text(v?.slug, 60).toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(slug)) errors.push(`${where}: its address name (slug) may only have latin letters, digits and dashes`);
    else if (slugs.has(slug)) errors.push(`${where}: another night already has the address name "${slug}"`);
    slugs.add(slug);
    const date = text(v?.date, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) errors.push(`${where}: the date is missing`);
    const entry = Math.round(num(v?.entry));
    if (!(entry >= 0 && entry <= 1_000_000)) errors.push(`${where}: the entry price must be a number`);
    const img = text(v?.img, 120);
    if (!img) errors.push(`${where}: a photo is needed`);
    else if (!pictureKnown(img, known)) errors.push(`${where}: the photo ${img} was not found`);
    const loop = text(v?.loop, 120) || undefined;
    if (loop && (!/\.mp4$/.test(loop) || !known(loop))) errors.push(`${where}: the film ${loop} was not found`);
    const out: Night = {
      slug, date, entry, title,
      text: pair(v?.text, `${where} text`, 400, true, false)!,
      img, alt: pair(v?.alt, `${where} photo description`, 300)!,
    };
    const dress = pair(v?.dress, `${where} dress code`, 60, false);
    if (dress) out.dress = dress;
    if (loop) out.loop = loop;
    const zoom = num(v?.zoom), drop = num(v?.drop);
    if (v?.zoom != null && v.zoom !== '' && zoom !== 1) {
      if (zoom >= 1 && zoom <= 3) out.zoom = +zoom.toFixed(3); else errors.push(`${where}: zoom goes from 1 to 3`);
    }
    if (v?.drop != null && v.drop !== '' && drop !== 0) {
      if (drop >= -60 && drop <= 60) out.drop = +drop.toFixed(2); else errors.push(`${where}: lower goes from -60 to 60`);
    }
    const pos = text(v?.pos, 20);
    if (pos) {
      if (/^\d{1,3}% \d{1,3}%$/.test(pos)) out.pos = pos; else errors.push(`${where}: the photo's focus is two percentages, like "50% 30%"`);
    }
    return out;
  };
  const list = (v: any, max: number, where: string) => {
    if (!Array.isArray(v)) { errors.push(`${where}: missing`); return []; }
    if (v.length > max) errors.push(`${where}: no more than ${max}`);
    return v.slice(0, max);
  };
  const coming = list(src.events?.coming, 40, 'Coming nights').map((v, i) => night(v, `Coming night ${i + 1}`));
  const past = list(src.events?.past, 200, 'Past nights').map((v, i) => night(v, `Past night ${i + 1}`));
  return errors.length ? { ok: false, errors: errors.slice(0, 30) } : { ok: true, content: { events: { coming, past } } };
}

/** The file the site reads, as the repository keeps it (two spaces, a newline at the end). */
export const files = (c: Content) => ({
  [PATHS.events]: `${JSON.stringify(c.events, null, 2)}\n`,
});

/** Checks one upload's name and size; gives back its bytes. */
export function upload(u: Upload): { ok: true; bytes: Uint8Array } | { ok: false; error: string } {
  const name = String(u?.name ?? '');
  const m = UPLOAD_NAME.exec(name);
  if (!m) return { ok: false, error: `not a CMS file name: ${name.slice(0, 60)}` };
  let bytes: Uint8Array;
  try {
    const bin = atob(String(u.data ?? ''));
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } catch {
    return { ok: false, error: `${name}: unreadable` };
  }
  const ext = m[1] as keyof typeof UPLOAD_MAX;
  if (!bytes.length || bytes.length > UPLOAD_MAX[ext]) return { ok: false, error: `${name}: too big` };
  // the bytes must be what the name says: a WebP, a JPEG or an MP4
  const head = Array.from(bytes.slice(0, 12));
  const is = ext === 'webp' ? head[8] === 0x57 && head[9] === 0x45 && head[10] === 0x42 && head[11] === 0x50
    : ext === 'jpg' ? head[0] === 0xff && head[1] === 0xd8
    : head[4] === 0x66 && head[5] === 0x74 && head[6] === 0x79 && head[7] === 0x70;
  if (!is) return { ok: false, error: `${name}: not a ${ext} file` };
  return { ok: true, bytes };
}

/* ---------- the PIN's session: a signed note of when it ends, kept by the page for the visit ---------- */
const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hmac = async (secret: string, msg: string) => {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
};
/** The same length, compared without stopping at the first difference. */
export const same = (a: string, b: string) => {
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
};
export async function issue(secret: string, hours = 12) {
  const exp = String(Date.now() + hours * 3600_000);
  return `${exp}.${await hmac(secret, `cms:${exp}`)}`;
}
export async function valid(secret: string, token: string | null | undefined) {
  if (!token) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || !(Number(exp) > Date.now())) return false;
  return same(sig, await hmac(secret, `cms:${exp}`));
}
/** A signing secret made from another secret (so the Worker needs no third one). */
export async function derive(from: string) {
  return b64url(await crypto.subtle.digest('SHA-256', enc.encode(`hotland-cms:${from}`)));
}
