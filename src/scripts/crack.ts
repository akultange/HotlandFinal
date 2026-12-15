/* Интерьер's line as a crack (2026-12-16; the review call of 15 December, Levonika: «чтобы он не круглый был а
   заостренный, и как будто бы трескается, когда мы листаем вниз ... трещина не молния, а трещина, и кружочек на конце
   не кружочек, а острое ... она и цепляет следующий пункт»): the stone of the wall splits down the walk as the page
   goes down, as the door's crack does: a fissure lit from inside (red, a white-hot thread in it), sharp where it starts
   under the page's name, sharp at its running tip, sharp where it ends at the way on; a crack, not lightning: short
   straight runs, each turning a little, drawn back to its line so it never wanders off it, a little wider and a
   little narrower as it goes, here and there a hairline splitting off it. At each room it runs exactly on its line,
   so the room's own branch (spaces.css, .spi-mark) leaves from it.
   Laid out in the page's pixels for the walk's height (again when it changes); drawn each frame only at its tip: the
   crack behind it is shown up to the tip by a cut, and the tip is drawn from there to its point. */

const seeded = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const f = (n: number) => Math.round(n * 100) / 100;
const STEP = 5; // a sample every 5px down the walk
const TIP = 64; // the running tip narrows to its point over this length

export function crack(line: HTMLElement, marks: HTMLElement[]) {
  const svg = line.querySelector<SVGSVGElement>('.spi-crack');
  const cut = svg?.querySelector('clipPath rect');
  const outer = svg?.querySelector<SVGPathElement>('.spi-crack-o:not(.spi-crack-tip)');
  const inner = svg?.querySelector<SVGPathElement>('.spi-crack-i:not(.spi-crack-tip-i)');
  const twigs = svg?.querySelector<SVGPathElement>('.spi-crack-tw');
  const edge = svg?.querySelector<SVGPathElement>('.spi-crack-d:not(.spi-crack-tip-d)');
  const tipD = svg?.querySelector<SVGPathElement>('.spi-crack-tip-d');
  const tipO = svg?.querySelector<SVGPathElement>('.spi-crack-tip');
  const tipI = svg?.querySelector<SVGPathElement>('.spi-crack-tip-i');
  if (!svg || !cut || !outer || !inner || !twigs || !tipO || !tipI || !edge || !tipD) return null;
  let xs: number[] = [], ws: number[] = [], H = 0;

  // where the crack runs at a height, and how wide it is there (between two samples, in proportion)
  const at = (arr: number[], y: number) => {
    const u = Math.max(0, Math.min(arr.length - 1, y / STEP)), i = Math.floor(u), j = Math.min(arr.length - 1, i + 1);
    return arr[i] + (arr[j] - arr[i]) * (u - i);
  };
  // the polygon of a stretch of the crack: down its left edge, back up its right, its width as given at each height
  const shape = (from: number, to: number, w: (y: number) => number) => {
    if (to - from < 0.5) return '';
    const ys = [from];
    for (let y = (Math.floor(from / STEP) + 1) * STEP; y < to; y += STEP) ys.push(y);
    ys.push(to);
    let l = '', r = '';
    ys.forEach((y, n) => {
      const x = at(xs, y), hw = w(y) / 2;
      l += `${n ? 'L' : 'M'}${f(x - hw)} ${f(y)}`;
      r = `L${f(x + hw)} ${f(y)}` + r;
    });
    return l + r + 'Z';
  };

  const layout = () => {
    const box = line.getBoundingClientRect();
    H = Math.round(box.height);
    if (H < 40) return false;
    const phone = matchMedia('(max-width: 899px)').matches;
    const W0 = phone ? 2.3 : 3.1;
    const pins = marks.map((m) => { const r = m.getBoundingClientRect(); return r.top + r.height / 2 - box.top; });
    const rnd = seeded(29);
    // the runs: straight lengths of 12 to 38px, each turning a little, pulled back toward the line
    const ky = [0], kx = [0];
    for (let y = 0, x = 0; y < H;) { y += 12 + rnd() * 26; x = x * 0.55 + (rnd() - 0.5) * 5.4; ky.push(Math.min(y, H)); kx.push(x); }
    const p1 = rnd() * 6.3, p2 = rnd() * 6.3;
    xs = []; ws = [];
    let k = 0;
    for (let i = 0; i * STEP <= H + STEP; i++) {
      const y = Math.min(i * STEP, H);
      while (k < ky.length - 2 && ky[k + 1] < y) k++;
      const t = ky[k + 1] > ky[k] ? (y - ky[k]) / (ky[k + 1] - ky[k]) : 0;
      let x = kx[k] + (kx[k + 1] - kx[k]) * Math.min(1, Math.max(0, t));
      // on its line at each room, so the room's branch leaves from it; a little wider there, where it gives
      let near = 1;
      for (const p of pins) near = Math.min(near, Math.abs(y - p) / 30);
      x *= near < 1 ? near * near * (3 - 2 * near) : 1;
      const n = 0.5 + 0.3 * Math.sin(y / 41 + p1) + 0.2 * Math.sin(y / 113 + p2);
      const ends = Math.min(1, y / 44, (H - y) / 44);
      ws.push(W0 * (0.48 + 0.92 * n) * (near < 1 ? 1 + 0.35 * (1 - near) : 1) * Math.pow(Math.max(0, ends), 0.85));
      xs.push(x);
    }
    // here and there a hairline splits off it, down and away to either side (not near a room, nor the ends)
    let tw = '', side = rnd() < 0.5 ? -1 : 1;
    for (let y = 90 + rnd() * 120; y < H - 60; y += 130 + rnd() * 170) {
      if (pins.some((p) => Math.abs(y - p) < 46)) continue;
      const i = Math.round(y / STEP), x0 = xs[i], a = (0.42 + rnd() * 0.5) * side, len = 7 + rnd() * 13, bw = 0.55 + rnd() * 0.5;
      const mx = x0 + Math.sin(a) * len * 0.55, my = y + Math.cos(a) * len * 0.55;
      const ex = mx + Math.sin(a * 1.25) * len * 0.45, ey = my + Math.cos(a * 1.25) * len * 0.45;
      tw += `M${f(x0)} ${f(y - bw * 1.6)}L${f(mx + bw * 0.5)} ${f(my)}L${f(ex)} ${f(ey)}L${f(mx - bw * 0.5)} ${f(my + bw)}L${f(x0)} ${f(y + bw * 1.6)}Z`;
      side = -side;
    }
    svg.setAttribute('viewBox', `-40 0 80 ${H}`);
    edge.setAttribute('d', shape(0, H, (y) => at(ws, y) * 1.6 + 2));
    outer.setAttribute('d', shape(0, H, (y) => at(ws, y)));
    inner.setAttribute('d', shape(0, H, (y) => Math.min(at(ws, y), Math.max(0.45, at(ws, y) * 0.3))));
    twigs.setAttribute('d', tw);
    line.classList.add('has-crack');
    return true;
  };

  // the crack open down to `lit` (px from its top): shown by the cut up to where the tip begins, the tip drawn to its point
  const draw = (lit: number) => {
    if (!H) return;
    // (the cut on a whole pixel and the tip from a pixel above it: no seam of the stone showing between them)
    const end = Math.max(0, Math.min(H, lit)), from = Math.max(0, Math.round(end - TIP));
    cut.setAttribute('height', String(from > 0 ? from + 1 : 0));
    if (end <= 0) { tipO.setAttribute('d', ''); tipI.setAttribute('d', ''); tipD.setAttribute('d', ''); return; }
    const taper = (y: number) => Math.pow(Math.max(0, Math.min(1, (end - y) / TIP)), 0.9);
    tipD.setAttribute('d', shape(from, end, (y) => (at(ws, y) * 1.6 + 2) * taper(y)));
    tipO.setAttribute('d', shape(from, end, (y) => at(ws, y) * taper(y)));
    tipI.setAttribute('d', shape(from, end, (y) => Math.min(at(ws, y), Math.max(0.45, at(ws, y) * 0.3)) * taper(y)));
    line.style.setProperty('--tip-x', `${f(at(xs, end))}px`);
  };

  return { layout, draw };
}
