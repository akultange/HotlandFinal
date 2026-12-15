// Whether this browser shows a film's transparency (VP9 with alpha, in WebM): Chrome, Edge and Firefox, on a computer
// and on Android. Safari (and every browser on an iPhone or iPad, Safari underneath) plays VP9 but shows its
// transparency as black, so there a picture whose black is keyed out keeps its keyed photo, still (2026-12-13: the
// Афиша's posters, scripts/site.ts; 2026-12-14: Интерьер's and Караоке's pictures, scripts/spaces.ts).
export const seeThrough = (() => {
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return false;
  if (/^((?!chrome|chromium|crios|android|edg|fxios|firefox).)*safari/i.test(ua)) return false;
  return document.createElement('video').canPlayType('video/webm; codecs="vp09.00.10.08"') !== '';
})();
