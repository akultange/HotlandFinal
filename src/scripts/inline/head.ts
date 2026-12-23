// What the stylesheets have to know before anything is drawn, as classes on <html>:
//   motion   scripts run, and the visitor has not asked for less motion
//   first    the first screen, seen for the first time: its doors are shut until «open» (styles/doors.css)
//   came     a door has opened into this page, or closed behind it (scripts/passage.ts)
//   again    gone back to with the browser's own button and loaded afresh: nothing is played, it is as it was
import '../passage';

const root = document.documentElement;
const [arrival] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
if (arrival?.type === 'back_forward') root.classList.add('again');
if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  root.classList.add('motion');
  if (root.classList.contains('at-choice')) {
    // from one of its own pages it is not the first time either
    let seen = document.referrer.startsWith(location.origin);
    try {
      seen ||= sessionStorage.getItem('seen') === '1';
      sessionStorage.setItem('seen', '1');
    } catch {
      seen = true; // storage closed to the page: the doors are simply open
    }
    if (!seen) {
      root.classList.add('first');
      // whatever happens to the page's own script, the doors open
      const has = (name: string) => root.classList.contains(name);
      setTimeout(() => has('first') && !has('told') && root.classList.add('open'), 3000);
      setTimeout(() => has('first') && root.classList.add('open'), 7000);
    }
  }
}
