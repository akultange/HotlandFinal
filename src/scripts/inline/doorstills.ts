// The 18+ door's stills, dark and lit: as each arrives (or can't) the door's class says so, and gate.css and scripts/gate.ts
// go by it. Stands right after them, so it runs before either can have arrived.
const gate = document.getElementById('gate')!;

for (const img of gate.querySelectorAll<HTMLImageElement>('[data-d3]')) {
  const here = () => gate.classList.add(`d3-${img.dataset.d3}-in`);
  const gone = () => gate.classList.add(`d3-${img.dataset.d3}-x`);
  if (img.complete && img.currentSrc) (img.naturalWidth ? here : gone)();
  else {
    img.addEventListener('load', here);
    img.addEventListener('error', gone);
  }
}
