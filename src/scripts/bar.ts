// The bar at the top (components/Header.astro): it goes solid once the page moves under it, and carries the button to the
// form from when the first screen's own has gone until the form itself is on the screen. Over a job's picture it has no
// ground, until the picture has gone by too.
const bar = document.querySelector<HTMLElement>('[data-bar]');
if (bar) {
  const button = document.querySelector('[data-first] .btn-main');
  const form = document.getElementById('apply');
  const foot = document.querySelector('.foot');
  const look = () => {
    const at = form?.getBoundingClientRect();
    const filling = at && at.top < innerHeight * 0.6 && at.bottom > innerHeight * 0.2;
    bar.classList.toggle('moved', scrollY > 8);
    bar.classList.toggle('past', Boolean(foot && foot.getBoundingClientRect().top < bar.offsetHeight + 40));
    bar.classList.toggle('go', Boolean(button && button.getBoundingClientRect().bottom < 0 && !filling));
  };
  addEventListener('scroll', look, { passive: true });
  look();
}
