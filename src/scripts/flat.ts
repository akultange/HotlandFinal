// A drawing as it shows on the page, on a canvas of its own: cut as its styles cut it, with the strokes over it that close it into black
// (styles/panels.css, .shade). For a change drawn on a canvas (scripts/alive.ts), which has to begin with exactly what was there.

const tiles = new Map<string, Promise<HTMLImageElement>>();
function tile(src: string) {
  if (!tiles.has(src)) {
    const img = new Image();
    img.src = src;
    tiles.set(
      src,
      img.decode().then(() => img),
    );
  }
  return tiles.get(src)!;
}
/** The corners of a polygon() of a computed clip-path, in px of a box that takes `w` by `h`; none for any other shape. */
function corners(clip: string, w: number, h: number) {
  if (!clip.startsWith('polygon')) return [];
  const px = [...clip.matchAll(/calc\(([^)]+)\)|(-?[\d.]+(?:px|%))/g)].map(([, sum, one], i) => {
    const whole = i % 2 ? h : w;
    return [...(sum ?? one).replace(/- /g, '-').matchAll(/(-?[\d.]+)(px|%)/g)].reduce(
      (all, [, n, unit]) => all + (unit === '%' ? (Number(n) / 100) * whole : Number(n)),
      0,
    );
  });
  return px.flatMap((x, i) => (i % 2 ? [] : [[x, px[i + 1]]]));
}
function cut(g: CanvasRenderingContext2D, el: Element, w: number, h: number) {
  const points = corners(getComputedStyle(el).clipPath, w, h);
  if (!points.length) return;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.clip();
}

/** `one`: what holds the drawing (its img) and its shades. `dots`: of the canvas, to one px of the page. */
export async function flat(one: HTMLElement, dots: number) {
  const img = one.querySelector('img')!;
  await img.decode();
  const shades = await Promise.all(
    [...one.querySelectorAll<HTMLElement>('.shade')].map(async (el) => {
      const src = /url\("?([^")]+)"?\)/.exec(getComputedStyle(el).backgroundImage)?.[1];
      return { el, strokes: src ? await tile(src) : null };
    }),
  );
  const [w, h] = [one.offsetWidth, one.offsetHeight];
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * dots);
  canvas.height = Math.round(h * dots);
  const g = canvas.getContext('2d', { alpha: false })!;
  g.scale(dots, dots);
  g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ink');
  g.fillRect(0, 0, w, h);
  g.save();
  cut(g, img, w, h);
  g.drawImage(img, 0, 0, w, h);
  g.restore();
  for (const { el, strokes } of shades) {
    const [sw, sh] = [el.offsetWidth, el.offsetHeight];
    g.save();
    g.translate(el.offsetLeft, el.offsetTop);
    cut(g, el, sw, sh);
    if (el.classList.contains('is-left')) {
      const tw = sw * 0.74 + 6;
      const th = strokes ? (tw * strokes.naturalHeight) / strokes.naturalWidth : 0;
      for (let y = 0; strokes && y < sh; y += th) g.drawImage(strokes, sw - tw + 3, y, tw, th);
      g.fillRect(0, 0, sw * 0.26 + 2, sh);
    } else {
      const th = sh * 0.62 + 6;
      const tw = strokes ? (th * strokes.naturalWidth) / strokes.naturalHeight : 0;
      for (let x = 0; strokes && x < sw; x += tw) g.drawImage(strokes, x, -3, tw, th);
      g.fillRect(0, sh * 0.62 - 2, sw, sh * 0.38 + 2);
    }
    g.restore();
  }
  return canvas;
}
