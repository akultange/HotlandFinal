// The hero logo's entrance in the club's steel: broken, then settling (hero.css .glx, Hero.astro logoIn).
//
// 2026-12-20, Levonika in the club's chat, with a 6 s "CINEMATIC" title from a template: «давай вот тут прикинем по
// лого такой эффект появления. Цвет наш в металле не цветные переливы»; Luka: "lets try". Measured from her clip at
// 30 fps: the word comes in broken for 0.43 s (horizontal slices jumping sideways and dropping out, a letter flicking
// through other letters before it lands, light streaking across, the whole split into coloured copies), then settles
// for 0.9 s more (the split closing, the glow going, the letters still spreading to their places), then stands.
// Here the split is the steel's own, a pale and a graphite copy with no colour in it, and the letters spread from the
// needle, which strikes as they come whole (its own flicker: hero.css hv5-strike, started from here).
//
// It is drawn on a canvas over the logo from a picture of the logo's own letters (their gradients and the graphite
// under them, as the page draws them), and hands the logo back once it stands still, where the two are one picture.
// Scrolling or resizing ends it at once. Without a canvas, or if the picture can't be made, the logo is simply there.

const BROKEN = 0.45; // s: in pieces
const STILL = 1.6; // s: settled, and handed back (the reference's word is at its full width by then)
const STEP = 1 / 30; // the broken state changes at most this often, as the reference's frames do
// the letters' distance from the needle at the start, against their own, opening on an eased-out curve over STILL:
// the word is then some 87% of its width as it comes whole, 93% at 0.7 s, 96% at 1 s, as the reference's (measured)
const SPREAD = 0.73;

type Opts = { strike?: () => void; done?: () => void };
type Layer = { el: HTMLCanvasElement; ctx: CanvasRenderingContext2D };
type Band = { y: number; h: number; dx: number; on: boolean };
type Streak = { x: number; y: number; w: number; h: number; a: number; ttl: number };

const layer = (w: number, h: number): Layer => {
  const el = document.createElement('canvas');
  el.width = w; el.height = h;
  return { el, ctx: el.getContext('2d')! };
};
const ease = (x: number) => 1 - (1 - x) * (1 - x);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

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
    box.classList.remove('is-glx');
    cv.style.opacity = '0';
    setTimeout(() => cv.remove(), 220);
    opts.done?.();
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', finish);

  (async () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const vb = svg.viewBox.baseVal;
    const bR = box.getBoundingClientRect(), sR = svg.getBoundingClientRect();
    // the logo's units as the page draws them (its viewBox, met in the middle of the svg's box)
    const k = Math.min(sR.width / vb.width, sR.height / vb.height);
    if (!k || !isFinite(k)) throw new Error('no size');
    const ox = sR.left - bR.left + (sR.width - vb.width * k) / 2;
    const oy = sR.top - bR.top + (sR.height - vb.height * k) / 2;
    const lw = vb.width * k, capH = vb.height * k;
    const padX = Math.round(lw * 0.2), padY = Math.round(capH * 2.2);
    const cw = Math.ceil(lw + 2 * padX), chh = Math.ceil(capH + 2 * padY);
    cv.width = Math.round(cw * dpr); cv.height = Math.round(chh * dpr);
    Object.assign(cv.style, { left: `${(ox - padX).toFixed(2)}px`, top: `${(oy - padY).toFixed(2)}px`, width: `${cw}px`, height: `${chh}px` });
    const main = cv.getContext('2d');
    if (!main) throw new Error('no canvas');

    // the picture: the logo's letters and the graphite under them, without its sign, a margin of M units round them
    const M = 4, kd = k * dpr;
    const rw = Math.ceil((vb.width + 2 * M) * kd), rh = Math.ceil((vb.height + 2 * M) * kd);
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.querySelectorAll('.logo-sign, .logo-heat').forEach((n) => n.remove());
    clone.removeAttribute('class'); clone.removeAttribute('style');
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('viewBox', `${vb.x - M} ${vb.y - M} ${vb.width + 2 * M} ${vb.height + 2 * M}`);
    clone.setAttribute('width', String(rw)); clone.setAttribute('height', String(rh));
    clone.setAttribute('preserveAspectRatio', 'none');
    // (only the gradients and clips the letters point to, from the page's shared ones, and what those point to: the
    // shared set also holds other drawings, one with an attribute an old export misnamed, which a page ignores but
    // a picture of its own can't be read with)
    const ns = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(ns, 'defs');
    const seen = new Set<string>(), queue: string[] = [];
    const scan = (s: string) => {
      for (const m of s.matchAll(/url\(#([^)"']+)\)|href="#([^"]+)"/g)) {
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
    if (over) return;
    const word = layer(rw, rh);
    word.ctx.drawImage(img, 0, 0, rw, rh);

    // each letter's place (in units), and the needle's: the L stands at it, and the others spread from it
    const glyphs = [...svg.querySelectorAll<SVGGElement>('.logo-letters > g')].map((g) => {
      const b = ((g.lastElementChild as SVGGraphicsElement | null) ?? g).getBBox();
      return { x0: b.x - 1.5, x1: b.x + b.width + 1.5, c: b.x + b.width / 2 };
    }).sort((a, b) => a.x0 - b.x0);
    if (!glyphs.length) throw new Error('no letters');
    const core = svg.querySelector<SVGGraphicsElement>('.logo-core')?.getBBox();
    const needle = core && core.width ? core.x + core.width / 2 : glyphs[Math.floor(glyphs.length / 2)].x0;
    const ell = glyphs.reduce((best, g, i) => (Math.abs(g.x0 - needle) < Math.abs(glyphs[best].x0 - needle) ? i : best), 0);
    const rx = (u: number) => (u - (vb.x - M)) * kd; // a unit's x in the picture's pixels

    const comp = layer(rw, rh), pale = layer(rw, rh), dark = layer(rw, rh);
    const X0 = (padX - M * k) * dpr, Y0 = (padY - M * k) * dpr; // the picture's corner on the canvas
    const capTop = M * kd, capPx = vb.height * kd;

    // the broken state, stepped
    let step = -1, bands: Band[] = [], scram: (number | null)[] = glyphs.map(() => null), gone: boolean[] = glyphs.map(() => false);
    let streaks: Streak[] = [], jit = 0;
    const others = (i: number) => glyphs.map((_, j) => j).filter((j) => j !== i && j !== ell);
    const shake = (p: number) => {
      if (step > 1 && Math.random() < 0.25) return; // a held frame, as a glitch stutters
      // slices: six to nine across the picture, each pushed aside or not, some left out
      const n = 6 + Math.floor(Math.random() * 4);
      const cuts = Array.from({ length: n - 1 }, () => Math.random() * rh).sort((a, b) => a - b);
      const edges = [0, ...cuts, rh];
      const amp = Math.pow(1 - p, 1.4) * 0.08 * lw * dpr;
      bands = edges.slice(0, -1).map((y, i) => ({ y: Math.floor(y), h: Math.ceil(edges[i + 1] - y), dx: Math.random() < 0.35 ? 0 : rnd(-1, 1) * amp, on: Math.random() < 0.35 + 0.65 * p }));
      // a letter flicking through the others before it lands (the last most often, as in the reference)
      scram = glyphs.map((_, i) => {
        if (i === ell || p > 0.7) return null;
        const chance = i === glyphs.length - 1 ? 0.55 : 0.12;
        if (Math.random() > chance) return null;
        const o = others(i);
        return o[Math.floor(Math.random() * o.length)];
      });
      gone = glyphs.map((_, i) => i !== ell && p < 0.35 && Math.random() > 0.55 + p);
      jit = rnd(-2, 2) * dpr;
      // light streaking across
      streaks = streaks.filter((s) => --s.ttl > 0);
      if (Math.random() < 0.45) {
        const w = rnd(0.2, 0.6) * rw;
        streaks.push({ x: rnd(0, rw - w), y: capTop + rnd(0.12, 0.88) * capPx, w, h: rnd(0.05, 0.14) * capPx, a: rnd(0.55, 0.95), ttl: 1 + Math.floor(Math.random() * 2) });
      }
    };

    const tint = (to: Layer, color: string) => {
      const c = to.ctx;
      c.globalCompositeOperation = 'copy';
      c.drawImage(comp.el, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = color;
      c.fillRect(0, 0, rw, rh);
      c.globalCompositeOperation = 'source-over';
    };

    const draw = (t: number) => {
      const broken = t < BROKEN, p = Math.min(1, t / BROKEN);
      if (broken) {
        const s = Math.floor(t / STEP);
        if (s !== step) { step = s; shake(p); }
      } else {
        scram = scram.map(() => null); gone = gone.map(() => false); streaks = t < 0.6 ? streaks : [];
      }
      // the letters at this moment's spacing
      const sp = SPREAD + (1 - SPREAD) * ease(Math.min(1, t / STILL));
      const cc = comp.ctx;
      cc.clearRect(0, 0, rw, rh);
      glyphs.forEach((slot, i) => {
        if (gone[i]) return;
        const g = glyphs[scram[i] ?? i];
        const sw = (g.x1 - g.x0) * kd;
        const at = i === ell ? slot.c : needle + (slot.c - needle) * sp;
        cc.drawImage(word.el, rx(g.x0), 0, sw, rh, rx(at) - sw / 2, 0, sw, rh);
      });

      const c = main;
      c.clearRect(0, 0, cv.width, cv.height);
      // the split, the steel's own: a mid steel copy to one side and a pale one to the other, closing as it settles
      // (a graphite copy read as a heavy shadow over the film's bright moments and was lost in its dark ones)
      // (in px for a logo some 850 px wide, the computer's; a phone's is smaller, and its split with it)
      const sz = Math.min(1, Math.max(0.5, lw / 850));
      const split = (broken ? (10 - 7 * p) * dpr + jit : 3 * dpr * Math.max(0, 1 - (t - BROKEN) / 0.5)) * sz;
      const sa = broken ? 0.9 : 0.9 * Math.max(0, 1 - (t - BROKEN) / 0.5);
      if (sa > 0.01) {
        tint(dark, '#8a97a1');
        tint(pale, '#eef2f4');
        c.globalAlpha = sa * 0.6;
        c.drawImage(dark.el, X0 + split, Y0);
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = sa * 0.45;
        c.drawImage(pale.el, X0 - split, Y0);
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
      }
      // the letters, in slices while broken, with the shadow the page gives them (hero.css .hv5-logo .logo-letters)
      const pass = () => {
        if (broken) bands.forEach((b) => { if (b.on) c.drawImage(comp.el, 0, b.y, rw, b.h, X0 + b.dx, Y0 + b.y, rw, b.h); });
        else c.drawImage(comp.el, X0, Y0);
      };
      c.shadowColor = 'rgba(0, 0, 0, .6)'; c.shadowBlur = 10 * dpr; c.shadowOffsetY = 2 * dpr;
      pass();
      c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
      // the light in the steel: a pale glow, strongest while broken, gone by the time it stands
      const ga = broken ? 1 : Math.max(0, 1 - (t - BROKEN) / 0.6);
      if (ga > 0.01) {
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.3 * ga;
        c.shadowColor = 'rgba(214, 226, 232, 1)'; c.shadowBlur = 16 * dpr * sz;
        pass();
        c.shadowColor = 'transparent'; c.shadowBlur = 0;
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
      }
      // streaks of light across the letters
      streaks.forEach((s) => {
        const x = X0 + s.x, y = Y0 + s.y;
        const gr = c.createLinearGradient(x, 0, x + s.w, 0);
        gr.addColorStop(0, 'rgba(226, 234, 238, 0)');
        gr.addColorStop(0.3, 'rgba(226, 234, 238, .85)');
        gr.addColorStop(0.55, 'rgba(255, 255, 255, 1)');
        gr.addColorStop(0.8, 'rgba(226, 234, 238, .85)');
        gr.addColorStop(1, 'rgba(226, 234, 238, 0)');
        c.globalAlpha = s.a * (broken ? 1 : Math.max(0, 1 - (t - BROKEN) / 0.15));
        c.fillStyle = gr;
        c.shadowColor = 'rgba(214, 226, 232, .9)'; c.shadowBlur = 12 * dpr;
        c.fillRect(x, y - s.h / 2, s.w, s.h);
        c.shadowColor = 'transparent'; c.shadowBlur = 0;
        c.globalAlpha = 1;
      });
    };

    box.appendChild(cv);
    const t0 = performance.now();
    const frame = (now: number) => {
      if (over) return;
      const t = (now - t0) / 1000;
      if (!struck && t >= BROKEN - 0.05) { struck = true; opts.strike?.(); }
      if (t >= STILL) { draw(STILL); finish(); return; }
      draw(t);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  })().catch(() => finish());

  return { finish };
}
