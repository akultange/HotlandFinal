// What rises into view as it is reached (styles/base.css, [data-rise]).
const parts = document.querySelectorAll<HTMLElement>('[data-rise]');
if (parts.length) {
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting || e.boundingClientRect.top < 0) {
          e.target.classList.add('in');
          seen.unobserve(e.target);
        }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  parts.forEach((p) => seen.observe(p));
}
