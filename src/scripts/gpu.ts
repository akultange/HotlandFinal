// Can this browser draw the 18+ door's scene and the wall's break on a graphics card? WebGL2, and a real graphics card behind
// it: not a software renderer (SwiftShader, llvmpipe, Windows' Basic Render Driver), which takes seconds where a card takes
// milliseconds, and holds the whole page up while it does (PageSpeed's own browser is one of them, and so are some virtual
// machines and old office computers).

/** ?gl=3d: they are drawn even in software, however slowly, for a test browser without a graphics card. */
export const forced = () => /[?&]gl=3d\b/.test(location.search);
/** ?gl=off: the page as it is without one. */
const off = () => /[?&]gl=off\b/.test(location.search);

export function hardwareGL(): boolean {
  if (window.__hlGL !== undefined) return window.__hlGL;
  if (off()) return (window.__hlGL = false);
  const force = forced();
  // the answer is kept for the tab: a context made only to be asked costs a moment each time
  let kept: string | null = null;
  try {
    kept = sessionStorage.getItem('hl-gl');
  } catch {
    /* no storage */
  }
  if (kept !== null && !force) return (window.__hlGL = kept === '1');
  let ok = false;
  try {
    // failIfMajorPerformanceCaveat: a browser that would draw in software says no at once, without starting to
    const g = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !force });
    if (g) {
      const info = g.getExtension('WEBGL_debug_renderer_info');
      const name = String(g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER));
      ok = force || !/swiftshader|llvmpipe|software|basic render/i.test(name);
      g.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    ok = false;
  }
  if (!force)
    try {
      sessionStorage.setItem('hl-gl', ok ? '1' : '0');
    } catch {
      /* no storage */
    }
  return (window.__hlGL = ok);
}
