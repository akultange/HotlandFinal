// The signs (components/Sign.astro): each one's wall is fetched as the page comes near it; its light strikes when it is reached, and
// the blow falls when it is before the eye. The sign that heads a page is hit as the page opens. Each once.
import { onceOpen } from './door';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The pieces of a sign's wall, fetched once, and ready to be drawn when this is done: a wall that has not come is not hit. */
const walls = new Map<HTMLElement, Promise<unknown>>();
function wall(sign: HTMLElement) {
  const coming = walls.get(sign);
  if (coming) return coming;
  sign.classList.add('is-near'); // its pictures' addresses: styles/walls.css
  const style = getComputedStyle(sign);
  const pieces = ['--lit', '--lit-broken', '--hole'].map((name) => {
    const piece = new Image();
    // url(/img/wall/…), which Safari gives with a backslash before every sign in it
    const address = style.getPropertyValue(name).replace(/^\s*url\(["']?|["']?\)\s*$/g, '');
    piece.src = address.replaceAll('\\', '');
    return piece.decode();
  });
  const here = Promise.all(pieces).then(
    () => sign.classList.add('is-ready'),
    () => {},
  );
  walls.set(sign, here);
  return here;
}
/** Not lit before its wall is here; on a slow line, not kept in the dark for it either. */
const light = (sign: HTMLElement) =>
  Promise.race([wall(sign), wait(2500)]).then(() => {
    sign.classList.add('is-lit');
  });
const hit = (sign: HTMLElement) =>
  wall(sign).then(() => {
    sign.classList.add('is-lit', 'is-hit');
  });

/** Runs `then` for each of these, once, when it comes into that part of the screen. */
function reached(part: string, which: Element[], then: (one: Element) => void) {
  const watch = new IntersectionObserver(
    (seen) => {
      for (const { isIntersecting, target } of seen) {
        if (!isIntersecting) continue;
        watch.unobserve(target);
        then(target);
      }
    },
    { rootMargin: part },
  );
  which.forEach((one) => watch.observe(one));
}

const signs = Array.from(document.querySelectorAll<HTMLElement>('[data-sign]'));
const heads = signs.filter((sign) => sign.dataset.sign === 'page'),
  parts = signs.filter((sign) => !heads.includes(sign));

reached('140% 0px', signs, (sign) => void wall(sign as HTMLElement));
onceOpen(() => {
  heads.forEach(async (sign) => {
    await light(sign);
    await wait(620);
    await hit(sign);
  });
  // lit once a third of it is up on the screen; hit when its middle is
  reached('0px 0px -30% 0px', parts, (sign) => void light(sign as HTMLElement));
  const middles = parts.map((sign) => sign.querySelector('.sign-mid')!);
  reached('0px 0px -36% 0px', middles, (middle) => void hit(middle.closest<HTMLElement>('[data-sign]')!));
});
