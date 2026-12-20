// The hero logo's entrance: Levonika's "CINEMATIC" glitch, landing in the club's steel (hero.css .glx, Hero.astro
// logoIn).
//
// 2026-12-20, Levonika in the club's chat, with a 6 s title from a template: «давай вот тут прикинем по лого такой
// эффект появления. Цвет наш в металле не цветные переливы»; Luka: the word's grey in her clip is our metal, "but with
// colored transition as in her reference clip". Her clip, taken apart frame by frame at 30 fps and measured over the
// word's band (the colour, the white letters and the glow in each frame):
//   0–0.13 s   pieces of the word only, in blocks of colourful noise (cyan, blue, violet, magenta), already glowing;
//   0.13–0.4   the letters forming in white over solid bars of colour, rows of them smeared out into long coloured
//              lines, slices pushed aside, the last letter flicking through others (colour on some 17–20% of the band);
//   0.4–0.8    the letters whole (from 0.47 s), colour still filling some letters' boxes, seen between the strokes
//              (cyan and blue, then magenta and orange), fading out (4% at 0.5 s, 2% at 0.8 s, gone by 1.15 s);
//              the glow at its height at 0.4 s, then falling, bluer, gone by 1.35 s;
//   all along  the word spreading: 87% of its width as it comes whole, 93% at 0.7 s, 96% at 1 s, all of it at 1.6 s.
// Here the letters are the logo's own steel, white-hot while broken and cooling back to steel as the glow goes, and
// they spread from the needle, which strikes as they come whole (hero.css hv5-strike's steps, started from here).
//
// Drawn on a canvas over the logo from a picture of the logo's own letters (their gradients and the graphite under
// them, as the page draws them), it hands the logo back once still, where the two are one picture. Scrolling or
// resizing ends it at once. Without a canvas, or if the picture can't be made, the logo is simply there.

const STILL = 1.6; // s: settled, and handed back
const STEP = 1 / 30; // the broken state changes at most this often, as the clip's frames do
const SPREAD = 0.73; // the letters' distance from the needle at the start, against their own (opening over STILL)
// The colours: the clip's, in the club's one light (2026-12-20, Luka, of its blues and violets: "make it red ... this
// purple doesnt fit us"). Where the clip has blue and violet, the wine and crimson under the light; where it has cyan
// and magenta, its brightest, the light itself (global.css --light, the needle's red) running hotter towards its
// white-hot core (--light-core), as a line of light does; its red-orange in the letters' boxes later on, the heat.
// One hue has none of the clip's changes of colour from one bar to the next, so here they change in brightness: a
// bar runs from bright to dark (or back), and the noise has flecks of the steel and of white in it, as the clip's has
// white.
const WINE = '#3e0005', CRIMSON = '#9f0d14', CRIMSON_HI = '#b8141c', LIGHT = '#e3160b', HOT = '#ff4524', HEAT = '#ff8257', CORE = '#ffe2d4', STEEL = '#c4c9cc';
// (pale ones few: many, and it goes pink; and a dark one, or one red against the next is a flat slab, not noise)
const NOISE = [WINE, CRIMSON_HI, CRIMSON_HI, LIGHT, LIGHT, LIGHT, HOT, HOT, HEAT, CORE, STEEL];
const BRIGHT = [HOT, LIGHT, HEAT, LIGHT], DARK = [WINE, '#2a0004', CRIMSON, '#5a0710'];
const BARS = [...BRIGHT, ...DARK];
const FILLS_EARLY: string[][] = [[HOT, CRIMSON_HI, LIGHT], [LIGHT, HEAT, HOT], [CRIMSON_HI, HOT, HEAT], [HOT, LIGHT, CORE]];
const FILLS_LATE: string[][] = [[LIGHT, HOT, HEAT], [HEAT, '#ffa27a', LIGHT], [HOT, HEAT, '#ffbf9e'], [CRIMSON_HI, LIGHT, HEAT], [HEAT, LIGHT, HOT]];
const SMEARS = [LIGHT, LIGHT, CRIMSON_HI, HEAT, CRIMSON, HOT];

type Opts = { strike?: () => void; done?: () => void };
type Layer = { el: HTMLCanvasElement; ctx: CanvasRenderingContext2D };
type Slice = { y: number; h: number; dx: number; on: boolean };
type Block = { a: number; b: number; y: number; h: number; kind: 'noise' | 'bar'; color: string; alpha: number; nx: number; ny: number };
type Fill = { i: number; c: string[]; part: 0 | 1 | 2 | 3 | 4; angle: number; alpha: number };
type Smear = { i: number; y: number; h: number; dir: -1 | 1; len: number; color: string; alpha: number };

const layer = (w: number, h: number): Layer => {
  const el = document.createElement('canvas');
  el.width = Math.max(1, w); el.height = Math.max(1, h);
  return { el, ctx: el.getContext('2d')! };
};
const ease = (x: number) => 1 - (1 - x) * (1 - x);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** The clip's noise, made once: big soft blotches of its colours, smeared sideways as its are, on a ground (a deep wine
 *  for the band behind the word; a brighter one for the letters made of it), to be drawn blocky. */
function noiseTexture(ground: string, count: number): Layer {
  const n = layer(192, 24), c = n.ctx;
  c.fillStyle = ground;
  c.fillRect(0, 0, 192, 24);
  // (laid over one another, not added: added, they ran to white wherever they gathered)
  for (let i = 0; i < count; i++) {
    const x = Math.random() * 192, y = Math.random() * 24, r = rnd(4, 13);
    const sx = rnd(1.4, 3);
    c.setTransform(sx, 0, 0, 1, x - sx * x, 0); // (stretched sideways about its own middle)
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    const col = pick(NOISE);
    g.addColorStop(0, col);
    g.addColorStop(1, `${col}00`); // (to its own colour, clear: to clear black it went muddy)
    c.globalAlpha = rnd(0.55, 0.95);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  return n;
}

/** Plays the entrance on `box` (the logo's own box, positioned) over `svg` (its logo). */
export function glitchIn(box: HTMLElement, svg: SVGSVGElement, opts: Opts = {}) {
  let over = false, raf = 0, struck = false;
  const cv = document.createElement('canvas');
  cv.className = 'hv5-glx-cv';
  cv.setAttribute('aria-hidden', 'true');
  const y0 = scrollY;
  const onScroll = () => { if (Math.abs(scrollY - y0) > 2) finish(); };
  function finish() {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    removeEventListener('scroll', onScroll);
    removeEventListener('resize', finish);
    if (!struck) { struck = true; opts.strike?.(); }
    // (the logo comes back at once, under the canvas, and only the canvas fades: the two fading across each other,
    // neither was whole for a moment and the logo blinked, Luka's screen recording, 2026-12-20; hero.css)
    box.classList.remove('is-glx');
    cv.style.opacity = '0';
    setTimeout(() => cv.remove(), 450);
    opts.done?.();
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', finish);

  (async () => {
    // On the screen's own pixels, the logo's letters exactly where the page draws them, so that the canvas's last frame
    // and the logo are one picture when it hands them over (2026-12-20, Luka's screen recording, "still not smooth":
    // set between pixels and scaled, the canvas's letters were softer than the logo's, and changed as it came back).
    // The page draws the svg into its box snapped to whole pixels, its viewBox met in the middle of the box and
    // stretched with it to the snapped size; the canvas's corner goes on a whole pixel, and its size is whole pixels.
    // (Drawn at twice the page's pixels at most: on a phone of three, the canvas would have twice as many to fill each
    // frame, for a sharpness its pixels are too small to show; the fade at the hand-over covers the difference.)
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const vb = svg.viewBox.baseVal;
    const bR = box.getBoundingClientRect(), sR = svg.getBoundingClientRect();
    const sx0 = sR.left * dpr, sy0 = sR.top * dpr, sW = sR.width * dpr, sH = sR.height * dpr;
    const s = Math.min(sW / vb.width, sH / vb.height);
    if (!s || !isFinite(s)) throw new Error('no size');
    const snapX = Math.round(sx0), snapY = Math.round(sy0), snapW = Math.round(sx0 + sW) - snapX, snapH = Math.round(sy0 + sH) - snapY;
    const kx = (s * snapW) / sW, ky = (s * snapH) / sH; // a unit, in the screen's pixels
    const ux = snapX + ((sW - vb.width * s) / 2) * (snapW / sW), uy = snapY + ((sH - vb.height * s) / 2) * (snapH / sH); // the viewBox's corner
    const padX = Math.round((vb.width * kx) / dpr * 0.22), padY = Math.round((vb.height * ky) / dpr * 2.4); // (css px)
    const devL = Math.floor(ux - padX * dpr), devT = Math.floor(uy - padY * dpr);
    cv.width = Math.ceil(vb.width * kx + 2 * padX * dpr); cv.height = Math.ceil(vb.height * ky + 2 * padY * dpr);
    Object.assign(cv.style, {
      left: `${(devL / dpr - bR.left).toFixed(4)}px`, top: `${(devT / dpr - bR.top).toFixed(4)}px`,
      width: `${(cv.width / dpr).toFixed(4)}px`, height: `${(cv.height / dpr).toFixed(4)}px`,
    });
    const main = cv.getContext('2d');
    if (!main) throw new Error('no canvas');

    // the pictures: the logo's letters and the graphite under them, without its sign, a margin of M units round them;
    // one of them with the needle's light on the letters as the logo has it (its heat), which comes in as they cool;
    // their corner on a whole pixel of the canvas, their units placed and scaled as the page's
    const M = 4;
    const X0 = Math.floor(ux - devL - M * kx), Y0 = Math.floor(uy - devT - M * ky); // the pictures' corner on the canvas
    const vx = vb.x + (devL + X0 - ux) / kx, vy = vb.y + (devT + Y0 - uy) / ky; // ... and in the logo's units
    const rw = Math.ceil((vb.x + vb.width + M - vx) * kx), rh = Math.ceil((vb.y + vb.height + M - vy) * ky);
    const picture = async (drop: string) => {
      const clone = svg.cloneNode(true) as SVGSVGElement;
      clone.querySelectorAll(drop).forEach((n) => n.remove());
      clone.removeAttribute('class'); clone.removeAttribute('style');
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('viewBox', `${vx} ${vy} ${rw / kx} ${rh / ky}`);
      clone.setAttribute('width', String(rw)); clone.setAttribute('height', String(rh));
      clone.setAttribute('preserveAspectRatio', 'none');
      // (only the gradients and clips the letters point to, from the page's shared ones, and what those point to: the
      // shared set also holds other drawings, one with an attribute an old export misnamed, which a page ignores but
      // a picture of its own can't be read with)
      const ns = 'http://www.w3.org/2000/svg';
      const defs = document.createElementNS(ns, 'defs');
      const seen = new Set<string>(), queue: string[] = [];
      const scan = (str: string) => {
        for (const m of str.matchAll(/url\(#([^)"']+)\)|href="#([^"]+)"/g)) {
          const id = m[1] || m[2];
          if (id && !seen.has(id)) { seen.add(id); queue.push(id); }
        }
      };
      const fit = (el: Element) => [el, ...el.querySelectorAll('*')].forEach((n) => {
        [...n.attributes].forEach((a) => { if (!/^[A-Za-z_][\w.:-]*$/.test(a.name)) n.removeAttribute(a.name); });
      });
      scan(clone.outerHTML);
      while (queue.length) {
        const src = document.getElementById(queue.shift()!);
        if (!src) continue;
        const copy = src.cloneNode(true) as Element;
        fit(copy);
        defs.appendChild(copy);
        scan(copy.outerHTML);
      }
      clone.insertBefore(defs, clone.firstChild);
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
      await img.decode();
      const l = layer(rw, rh);
      l.ctx.drawImage(img, 0, 0, rw, rh);
      return l;
    };
    const [word, warm] = await Promise.all([picture('.logo-sign, .logo-heat'), picture('.logo-sign')]);
    if (over) return;

    // each letter's place (in units), and the needle's: the L stands at it, and the others spread from it
    const glyphs = [...svg.querySelectorAll<SVGGElement>('.logo-letters > g')].map((g) => {
      const b = ((g.lastElementChild as SVGGraphicsElement | null) ?? g).getBBox();
      return { x0: b.x - 1.5, x1: b.x + b.width + 1.5, c: b.x + b.width / 2, w: b.width };
    }).sort((a, b) => a.x0 - b.x0);
    if (!glyphs.length) throw new Error('no letters');
    const core = svg.querySelector<SVGGraphicsElement>('.logo-core')?.getBBox();
    const needle = core && core.width ? core.x + core.width / 2 : glyphs[Math.floor(glyphs.length / 2)].x0;
    const ell = glyphs.reduce((best, g, i) => (Math.abs(g.x0 - needle) < Math.abs(glyphs[best].x0 - needle) ? i : best), 0);
    const last = glyphs.length - 1;
    const rx = (u: number) => (u - vx) * kx; // a unit's x in the pictures' pixels

    // (the letters tinted: to either side of them while they're broken, the light and its heat; in the smears, the
    // light, the crimson and the heat)
    const comp = layer(rw, rh), lit = layer(rw, rh), edge = layer(rw, rh), heat = layer(rw, rh), ember = layer(rw, rh), deep = layer(rw, rh);
    const noisy = layer(rw, rh), coarse = layer(Math.ceil(rw / 4), Math.ceil(rh / 4));
    const soft = layer(Math.ceil(cv.width / 3), Math.ceil(cv.height / 3));
    const noise = noiseTexture('#4a0308', 70), bright = noiseTexture('#650812', 85);
    const sw = Math.max(1, Math.round(cv.width / 6)), shh = Math.max(1, Math.round(cv.height / 6));
    const blur1 = layer(sw, shh), blur2 = layer(Math.max(1, Math.round(sw / 2.5)), Math.max(1, Math.round(shh / 2.5)));
    const capTop = (vb.y - vy) * ky, capPx = vb.height * ky; // the letters' top and height in the pictures

    // where each letter stands now, in the picture's pixels (the spacing opens from the needle)
    let at: number[] = glyphs.map((g) => g.c);
    const place = (t: number) => {
      const sp = SPREAD + (1 - SPREAD) * ease(clamp(t / STILL));
      at = glyphs.map((g, i) => (i === ell ? g.c : needle + (g.c - needle) * sp));
    };
    const boxOf = (i: number) => {
      const g = glyphs[i], w = g.w * kx;
      return { x: rx(at[i]) - w / 2, w };
    };

    // the broken state, stepped
    let step = -1;
    let slices: Slice[] = [], present: boolean[] = glyphs.map(() => false), scram: (number | null)[] = glyphs.map(() => null);
    let blocks: Block[] = [], fills: Fill[] = [], smears: Smear[] = [];
    let held: Fill[] | null = null; // the letters' colour once whole, held steady while it fades
    const others = (i: number) => glyphs.map((_, j) => j).filter((j) => j !== i && j !== ell);
    const shake = (t: number) => {
      if (step > 1 && Math.random() < 0.22) return; // a held frame, as a glitch stutters
      const p = clamp(t / 0.42);
      // the letters there: a few at first, all by 0.35 s (the L, under the needle, from the start)
      present = glyphs.map((_, i) => i === ell || Math.random() < 0.25 + p * 1.1);
      // slices across the word, pushed aside, a few left out early on
      const n = 5 + Math.floor(Math.random() * 5);
      const cuts = Array.from({ length: n - 1 }, () => capTop + Math.random() * capPx).sort((a, b) => a - b);
      const edges = [0, ...cuts, rh];
      const amp = Math.pow(1 - p, 1.3) * 0.45 * capPx;
      slices = edges.slice(0, -1).map((y, i) => ({ y: Math.floor(y), h: Math.ceil(edges[i + 1] - y), dx: Math.random() < 0.4 ? 0 : rnd(-1, 1) * amp, on: Math.random() < 0.55 + 0.45 * p }));
      // a letter flicking through the others before it lands: the last until a third of a second, others early on
      scram = glyphs.map((_, i) => {
        if (i === ell) return null;
        const chance = i === last ? (t < 0.34 ? 0.85 : 0) : t < 0.2 ? 0.15 : 0;
        return Math.random() < chance ? pick(others(i)) : null;
      });
      // blocks: noise over runs of letters at first, then solid bars of colour behind them, some thin across
      blocks = [];
      const runs = t < 0.14 ? 2 + Math.floor(Math.random() * 3) : t < 0.38 ? 2 + Math.floor(Math.random() * 3) : 0;
      if (t < 0.3) {
        const a = Math.floor(Math.random() * (t < 0.12 ? 4 : 2)), b = Math.min(last, a + (t < 0.12 ? 1 : 3) + Math.floor(Math.random() * 3));
        blocks.push({ a, b, y: capTop + capPx / 2 - capPx * 0.55, h: capPx * rnd(0.95, 1.15), kind: 'noise', color: t < 0.12 ? 'dim' : 'bright', alpha: t < 0.12 ? rnd(0.5, 0.7) : rnd(0.55, 0.75), nx: Math.random(), ny: Math.random() });
      }
      for (let r = 0; r < runs; r++) {
        const a = Math.floor(Math.random() * glyphs.length), b = Math.min(last, a + Math.floor(Math.random() * 3));
        const thin = t >= 0.14 && Math.random() < 0.3;
        const h = thin ? rnd(0.14, 0.32) * capPx : rnd(0.75, 1.15) * capPx;
        const y = thin ? capTop + rnd(0.1, 0.9) * capPx - h / 2 : capTop + capPx / 2 - h / 2 + rnd(-0.1, 0.1) * capPx;
        blocks.push({ a, b, y, h, kind: t < 0.14 || Math.random() < 0.25 ? 'noise' : 'bar', color: pick(BARS), alpha: rnd(0.55, 0.85), nx: Math.random(), ny: Math.random() });
      }
      // colour in the letters' boxes, seen between the strokes
      fills = t < 0.12 ? [] : glyphs.map((_, i) => i).filter((i) => i !== ell && i !== ell - 1 && Math.random() < 0.6).map((i) => ({ i, c: pick(t < 0.3 ? FILLS_EARLY : FILLS_LATE), part: (Math.random() < 0.5 ? 0 : Math.floor(Math.random() * 5)) as Fill['part'], angle: rnd(0, Math.PI), alpha: rnd(0.65, 0.95) }));
      // rows of letters smeared out into lines
      smears = [];
      if (t > 0.1 && t < 0.42) {
        const m = 1 + Math.floor(Math.random() * 3);
        for (let s = 0; s < m; s++) {
          const h = rnd(0.1, 0.28) * capPx;
          smears.push({ i: Math.floor(Math.random() * glyphs.length), y: capTop + rnd(0.05, 0.95) * capPx - h / 2, h, dir: Math.random() < 0.5 ? -1 : 1, len: rnd(0.8, 2.6), color: pick(SMEARS), alpha: rnd(0.6, 0.95) });
        }
      }
    };

    const tint = (to: Layer, from: Layer, color: string) => {
      const c = to.ctx;
      c.globalCompositeOperation = 'copy';
      c.drawImage(from.el, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = color;
      c.fillRect(0, 0, rw, rh);
      c.globalCompositeOperation = 'source-over';
    };

    const draw = (t: number) => {
      const broken = t < 0.42;
      if (broken) {
        const s = Math.floor(t / STEP);
        if (s !== step) { step = s; shake(t); }
      } else {
        present = present.map(() => true); scram = scram.map(() => null); slices = []; blocks = []; smears = [];
        // the colour that's left in the letters, held as it was when they came whole, fading by 0.85 s
        if (!held) held = fills.length ? fills : glyphs.map((_, i) => i).filter((i) => i !== ell && i !== ell - 1 && i % 2 === 0).map((i) => ({ i, c: pick(FILLS_LATE), part: 0 as const, angle: rnd(0, Math.PI), alpha: 0.8 }));
        fills = held;
      }
      place(t);

      // the letters, white-hot while broken and cooling back to the steel
      const cc = comp.ctx;
      cc.clearRect(0, 0, rw, rh);
      // (the needle's light coming onto them from 0.42 s, there by 0.92 s; the two pictures added in proportion, so
      // their edges, the same in both, stay as they are)
      const warmth = clamp((t - 0.42) / 0.5);
      const put = (src: Layer, alpha: number) => glyphs.forEach((slot, i) => {
        if (!present[i]) return;
        const g = glyphs[scram[i] ?? i];
        const w = (g.x1 - g.x0) * kx;
        cc.globalAlpha = alpha;
        cc.drawImage(src.el, rx(g.x0), 0, w, rh, rx(at[i]) - w / 2, 0, w, rh);
      });
      cc.globalCompositeOperation = 'lighter';
      if (warmth < 1) put(word, 1 - warmth);
      if (warmth > 0) put(warm, warmth);
      cc.globalCompositeOperation = 'source-over';
      cc.globalAlpha = 1;
      const white = t < 0.45 ? 0.9 : 0.9 * clamp(1 - (t - 0.45) / 0.8);
      const lc = lit.ctx;
      lc.globalCompositeOperation = 'copy';
      lc.drawImage(comp.el, 0, 0);
      lc.globalCompositeOperation = 'source-atop';
      lc.fillStyle = `rgba(255, 255, 255, ${white.toFixed(3)})`;
      lc.fillRect(0, 0, rw, rh);
      lc.globalCompositeOperation = 'source-over';

      // (in the first moments the letters are blocky and made of the clip's noise, then white: nf, 1 to 0 by 0.3 s)
      const nf = clamp(1 - t / 0.3);
      if (nf > 0.01) {
        const kc = coarse.ctx, nc = noisy.ctx;
        // (the logo's strokes are thin: thickened as they're made blocky, or they'd vanish where the clip's bold ones don't)
        const qw = coarse.el.width, qh = coarse.el.height;
        kc.globalCompositeOperation = 'copy';
        kc.drawImage(comp.el, 0, 0, qw, qh);
        kc.globalCompositeOperation = 'lighter';
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0]]) kc.drawImage(comp.el, dx, dy, qw, qh);
        kc.globalCompositeOperation = 'source-over';
        nc.globalCompositeOperation = 'copy';
        nc.imageSmoothingEnabled = false;
        nc.drawImage(coarse.el, 0, 0, rw, rh);
        // (the noise tiled at the clip's scale, its patches smaller than a letter, and blocky as its are)
        nc.globalCompositeOperation = 'source-atop';
        const sc = rh / 24, tw = 192 * sc, off = ((Math.max(0, step) * 53) % 192) * sc;
        for (let x = -off; x < rw; x += tw) nc.drawImage(bright.el, x, 0, tw, rh);
        nc.globalCompositeOperation = 'source-over';
        nc.imageSmoothingEnabled = true;
      }

      const c = main;
      c.clearRect(0, 0, cv.width, cv.height);
      c.imageSmoothingEnabled = true;

      // behind the letters: the blocks of noise and bars of colour
      blocks.forEach((b) => {
        const A = boxOf(b.a), B = boxOf(b.b);
        const x = X0 + A.x - 0.15 * capPx, w = B.x + B.w - A.x + 0.3 * capPx;
        c.globalAlpha = b.alpha;
        if (b.kind === 'noise') {
          c.imageSmoothingEnabled = false; // blocky, as the clip's compressed noise is
          const nw = Math.max(8, Math.min(192, w / (capPx / 10))), nh = Math.max(4, Math.min(24, b.h / (capPx / 10)));
          c.drawImage((b.color === 'bright' ? bright : noise).el, b.nx * (192 - nw), b.ny * (24 - nh), nw, nh, x, Y0 + b.y, w, b.h);
          c.imageSmoothingEnabled = true;
        } else {
          const g = c.createLinearGradient(x, 0, x + w, 0);
          g.addColorStop(0, b.color);
          g.addColorStop(1, pick(BRIGHT.includes(b.color) ? DARK : BRIGHT));
          c.fillStyle = g;
          c.fillRect(x, Y0 + b.y, w, b.h);
        }
      });
      // the colour in the letters' boxes (behind them, so it shows between the strokes), fading once they're whole
      const fa = broken ? 1 : clamp(1 - (t - 0.42) / 0.43);
      if (fa > 0.01 && fills.length) {
        const sc = soft.ctx, q = soft.el.width / cv.width;
        sc.clearRect(0, 0, soft.el.width, soft.el.height);
        fills.forEach((f) => {
          if (!present[f.i]) return;
          const bx = boxOf(f.i);
          let x = X0 + bx.x, y = Y0 + capTop, w = bx.w, h = capPx;
          if (f.part === 1) w *= 0.55; else if (f.part === 2) { x += w * 0.45; w *= 0.55; } else if (f.part === 3) h *= 0.55; else if (f.part === 4) { y += h * 0.45; h *= 0.55; }
          const cx = x + w / 2, cy = y + h / 2, r = Math.max(w, h) / 2;
          const g = sc.createLinearGradient((cx - Math.cos(f.angle) * r) * q, (cy - Math.sin(f.angle) * r) * q, (cx + Math.cos(f.angle) * r) * q, (cy + Math.sin(f.angle) * r) * q);
          f.c.forEach((col, n) => g.addColorStop(n / (f.c.length - 1), col));
          sc.globalAlpha = f.alpha;
          sc.fillStyle = g;
          sc.fillRect(x * q, y * q, w * q, h * q);
        });
        sc.globalAlpha = 1;
        c.globalAlpha = fa;
        c.drawImage(soft.el, 0, 0, cv.width, cv.height);
        c.globalAlpha = 1;
      }

      // colour at the letters' edges: the light to one side, its heat to the other, closing as they come whole
      const split = (t < 0.42 ? rnd(0.035, 0.07) : 0.035 * clamp(1 - (t - 0.42) / 0.3)) * capPx;
      const sa = t < 0.42 ? 0.9 * (0.15 + 0.85 * clamp((t - 0.08) / 0.14)) : 0.9 * clamp(1 - (t - 0.42) / 0.3);
      if (sa > 0.01) {
        tint(edge, comp, LIGHT);
        tint(heat, comp, HEAT);
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = sa;
        c.drawImage(edge.el, X0 - split, Y0);
        c.drawImage(heat.el, X0 + split, Y0);
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
      }

      // the letters themselves, in slices while broken, with the shadow the page gives them (hero.css)
      c.shadowColor = 'rgba(0, 0, 0, .6)'; c.shadowBlur = 10 * dpr; c.shadowOffsetY = 2 * dpr;
      const letters = (src: Layer, alpha: number) => {
        c.globalAlpha = alpha;
        if (slices.length) slices.forEach((s) => { if (s.on) c.drawImage(src.el, 0, s.y, rw, s.h, X0 + s.dx, Y0 + s.y, rw, s.h); });
        else c.drawImage(src.el, X0, Y0);
        c.globalAlpha = 1;
      };
      if (nf > 0.01) letters(noisy, Math.min(1, nf * 1.4));
      letters(lit, 1 - nf);
      c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
      // (the band of noise in the first moments lies over the letters too, washing them)
      blocks.forEach((b) => {
        if (b.kind !== 'noise' || b.color === 'bright' || t > 0.2) return;
        const A = boxOf(b.a), B = boxOf(b.b);
        const x = X0 + A.x - 0.15 * capPx, w = B.x + B.w - A.x + 0.3 * capPx;
        c.globalAlpha = b.alpha * 0.18;
        c.imageSmoothingEnabled = false;
        const nw = Math.max(8, Math.min(192, w / (capPx / 10))), nh = Math.max(4, Math.min(24, b.h / (capPx / 10)));
        c.drawImage(noise.el, b.nx * (192 - nw), b.ny * (24 - nh), nw, nh, x, Y0 + b.y, w, b.h);
        c.imageSmoothingEnabled = true;
        c.globalAlpha = 1;
      });

      // rows smeared out into long coloured lines
      if (smears.length) {
        tint(ember, comp, LIGHT);
        tint(deep, comp, CRIMSON_HI);
        if (sa <= 0.01) tint(heat, comp, HEAT);
        const byColor: Record<string, Layer> = { [LIGHT]: ember, [HOT]: ember, [CRIMSON_HI]: deep, [CRIMSON]: deep, [HEAT]: heat };
        smears.forEach((s) => {
          if (!present[s.i]) return;
          const bx = boxOf(s.i);
          const len = s.len * bx.w;
          // the row's edge (a stroke's end), stretched along itself, in the smear's colour
          const sx = s.dir < 0 ? bx.x : bx.x + bx.w * 0.6, sw2 = bx.w * 0.4;
          const dx = s.dir < 0 ? bx.x + bx.w * 0.4 - len : bx.x + bx.w * 0.6;
          c.globalCompositeOperation = 'lighter';
          c.globalAlpha = s.alpha;
          c.imageSmoothingEnabled = false;
          c.drawImage((byColor[s.color] ?? ember).el, sx, s.y, sw2, s.h, X0 + dx, Y0 + s.y, len + bx.w * 0.4, s.h);
          c.imageSmoothingEnabled = true;
          c.globalCompositeOperation = 'source-over';
          c.globalAlpha = 1;
        });
      }

      // the glow: the whole picture blurred (drawn small and back), at its height at 0.4 s, redder as it falls (the
      // clip's goes bluer)
      const glow = t < 0.4 ? 0.12 + 0.88 * (t / 0.4) ** 1.4 : clamp(1 - (t - 0.4) / 0.95) ** 1.6;
      if (glow > 0.01) {
        const b1 = blur1.ctx, b2 = blur2.ctx, q = sw / cv.width;
        b1.clearRect(0, 0, sw, shh);
        const into = (src: Layer, dx: number, alpha: number) => { b1.globalAlpha = alpha; b1.drawImage(src.el, (X0 + dx) * q, Y0 * q, rw * q, rh * q); };
        b1.globalCompositeOperation = 'lighter';
        if (sa > 0.01) { into(edge, -split, sa); into(heat, split, sa); }
        if (nf > 0.01) into(noisy, 0, nf);
        into(lit, 0, 1 - nf);
        b1.globalAlpha = 1;
        b1.globalCompositeOperation = 'source-over';
        const late = clamp((t - 0.45) / 0.4);
        b1.globalCompositeOperation = 'source-atop';
        b1.fillStyle = `rgba(227, 22, 11, ${(0.5 + 0.35 * late).toFixed(3)})`; // (less, and it's pink)
        b1.fillRect(0, 0, sw, shh);
        b1.globalCompositeOperation = 'source-over';
        b2.globalCompositeOperation = 'copy';
        b2.drawImage(blur1.el, 0, 0, blur2.el.width, blur2.el.height);
        b2.globalCompositeOperation = 'source-over';
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = Math.min(1, 0.95 * glow);
        c.drawImage(blur1.el, 0, 0, cv.width, cv.height);
        c.globalAlpha = Math.min(1, 0.9 * glow);
        c.drawImage(blur2.el, 0, 0, cv.width, cv.height);
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
      }
    };

    box.appendChild(cv);
    // (its own clock: a frame the page was too busy to give it moves it on by 1/20 s at most, so it waits for the page
    // rather than jumping ahead)
    let prev = 0, t = 0;
    const frame = (now: number) => {
      if (over) return;
      if (prev) t += Math.min(0.05, Math.max(0, now - prev) / 1000);
      prev = now;
      if (!struck && t >= 0.38) { struck = true; opts.strike?.(); }
      if (t >= STILL) { draw(STILL); finish(); return; }
      draw(t);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  })().catch(() => finish());

  return { finish };
}
