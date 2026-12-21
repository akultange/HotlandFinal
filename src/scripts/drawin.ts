// The line drawings' draw-in, for every drawing in the page that draws itself in (svg.la[data-draw]): LineArt.astro's
// own and the ones drawn in the same line by other parts, the chains over «За кулисами» (Chains.astro) and the drawn
// curtain (Curtain.astro). It was LineArt.astro's script alone, so a page with no LineArt on it never drew them: the
// Работа page's chains stayed unseen once its closing card became an ink panel (InkArt, 2026-12-16) and its line
// drawing left the page (found 2026-12-21, when Luka asked where the chains had gone). Each part that has such a
// drawing imports this; a module runs once in a page, however many import it.
// The draw-in (styles/lineart.css): each drawing that may draw itself in (data-draw) is watched until it is well
// in view, then drawn once. Behind the 18+ door nothing starts until the door opens. Arriving from the other
// language, what is on screen was there a moment ago, so it is simply there (as scripts/motion.ts does).
// A drawing kept out of the page (`later`) gets its lines as it comes near, with motion or without, and is drawn in
// once they are there (scripts/later.ts).
import { fill, near } from './later';
near();
const root = document.documentElement;
const waiting = () => Array.from(document.querySelectorAll<SVGSVGElement>('svg.la[data-draw]:not(.la-in)'));
const complete = (svg: SVGSVGElement) => svg.classList.add('la-in', 'la-done');
// While it draws, a line is drawn in the drawing's own units: --la-u is one screen pixel in them, so it keeps the
// width it will have. When the pen and the light are done, it is a fixed hairline again (.la-done). A drawing with
// the club's needle in it lights in turn after the pen (the needle, then the room: lineart.css), so it is done later.
const drawIn = (svg: SVGSVGElement) => {
  const box = svg.viewBox.baseVal, r = svg.getBoundingClientRect();
  const px = box && box.width && r.width ? Math.min(r.width / box.width, r.height / box.height) : 0;
  if (!px) return complete(svg);
  svg.style.setProperty('--la-u', (1 / px).toFixed(4));
  svg.classList.add('la-in');
  setTimeout(() => svg.classList.add('la-done'), svg.querySelector('.la-needle') ? 4700 : 2300);
};
if (root.classList.contains('motion') && waiting().length) {
  if (!('IntersectionObserver' in window)) waiting().forEach(complete);
  else {
    const arriving = root.classList.contains('lang-in');
    let first = true;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const svg = e.target as SVGSVGElement;
        if (first && arriving) complete(svg);
        else if (svg.dataset.later) fill(svg).then(() => drawIn(svg));
        else drawIn(svg);
      }
      first = false;
    }, { threshold: 0.25, rootMargin: '0px 0px -6% 0px' });
    const watch = () => waiting().forEach((svg) => io.observe(svg));
    // (a drawing whose needle breathes rests while it is out of sight: lineart.css, .la-off)
    const rest = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('la-off', !e.isIntersecting)));
    const needle = (svg: SVGSVGElement) => svg.querySelector('.la-needle') && rest.observe(svg);
    waiting().forEach((svg) => (svg.dataset.later ? svg.addEventListener('la:filled', () => needle(svg), { once: true }) : needle(svg)));
    const gate = document.getElementById('gate');
    if (gate && !root.classList.contains('age-ok') && !gate.classList.contains('out')) addEventListener('hotland:gate', watch, { once: true });
    else watch();
  }
}
