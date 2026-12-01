// Can this browser draw the 3D rooms on a graphics card? (2026-12-01, speed.) WebGL2, and a real graphics card
// behind it: not a software renderer (SwiftShader, llvmpipe, Windows' Basic Render Driver), which draws a room in
// seconds where a card takes milliseconds, and holds the whole page up while it does (PageSpeed's own browser is
// one of them, and so are some virtual machines and old office computers). Where it can't, each room shows its
// flat stand-in, which is the same room held still (GalleryFilmStrip.astro, the column's portraits, the 18+ door's
// poster). Asked once per page; the test context is let go at once. ?gl=3d in the address insists on the 3D (to
// look at it in a browser without a card).
export function hardwareGL(): boolean {
  const w = window as unknown as { __hlGL?: boolean };
  if (w.__hlGL !== undefined) return w.__hlGL;
  const force = /[?&](gl|door)=3d\b/.test(location.search);
  // (the answer is kept for the tab: the page's head asks the same way, Base.astro, and a context made only to be
  // asked costs a moment each time)
  let kept: string | null = null;
  try { kept = sessionStorage.getItem('hl-gl'); } catch { /* no storage */ }
  if (kept !== null && !force) return (w.__hlGL = kept === '1');
  let ok = false;
  try {
    // (failIfMajorPerformanceCaveat: a browser that would draw in software says no at once, without starting to)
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
  if (!force) try { sessionStorage.setItem('hl-gl', ok ? '1' : '0'); } catch { /* no storage */ }
  return (w.__hlGL = ok);
}
