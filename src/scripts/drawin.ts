// The line drawings' draw-in (styles/lineart.css), for every drawing that draws itself in (svg.la[data-draw]:
// LineArt.astro, Chains.astro). Behind the 18+ door nothing starts until the door opens; arriving from another
// language, what is on screen is simply there.
const root = document.documentElement;
const waiting = () => Array.from(document.querySelectorAll<SVGSVGElement>('svg.la[data-draw]:not(.la-in)'));
const complete = (svg: SVGSVGElement) => svg.classList.add('la-in', 'la-done');
// While it draws, a line is as wide as one screen pixel in the drawing's own units (--la-u); once done it is a fixed
// hairline (.la-done).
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
        else drawIn(svg);
      }
      first = false;
    }, { threshold: 0.25, rootMargin: '0px 0px -6% 0px' });
    const watch = () => waiting().forEach((svg) => io.observe(svg));
    // a needle rests while it is out of sight
    const rest = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('la-off', !e.isIntersecting)));
    waiting().forEach((svg) => { if (svg.querySelector('.la-needle')) rest.observe(svg); });
    const gate = document.getElementById('gate');
    if (gate && !root.classList.contains('age-ok') && !gate.classList.contains('out')) addEventListener('hotland:gate', watch, { once: true });
    else watch();
  }
}
