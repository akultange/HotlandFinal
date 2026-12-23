// The first screen's opening (styles/doors.css, «The first time»): the doors wait for their pictures, though not for long,
// and until the page's name has been read.
const root = document.documentElement;
if (root.classList.contains('first')) {
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const pictures = [...document.querySelectorAll<HTMLImageElement>('.door .pic')];
  const ready = Promise.allSettled(pictures.map((p) => p.decode()));
  Promise.all([wait(850 - performance.now()), Promise.race([ready, wait(2400)])])
    .then(() => {
      root.classList.add('open');
      return Promise.allSettled(document.getAnimations().map((a) => a.finished));
    })
    .then(() => root.classList.remove('first', 'open'));
}
