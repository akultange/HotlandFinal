// Smooth scrolling, with a mouse or a trackpad. A finger scrolls as its phone does.
import { doorShut, onceOpen, setUp } from './door';

const root = document.documentElement;
if (root.classList.contains('motion') && matchMedia('(hover: hover) and (pointer: fine)').matches)
  setUp(() =>
    import('lenis').then(
      ({ default: Lenis }) => {
        const lenis = new Lenis({
          lerp: 0.13,
          anchors: true,
          allowNestedScroll: true,
          stopInertiaOnNavigate: true,
          autoRaf: true,
        });
        // for the parts that move the page themselves (place.ts)
        window.__lenis = lenis;
        if (doorShut()) {
          lenis.stop();
          onceOpen(() => lenis.start());
        }
        addEventListener('menu:toggle', (e) => ((e as CustomEvent<boolean>).detail ? lenis.stop() : lenis.start()));
      },
      (err) => console.error(err),
    ),
  );
