// The way through the wall is found here, off the page's own thread: it takes a tenth of a second or two.
import { findBreak, type Plan } from './path';

addEventListener('message', ({ data }: MessageEvent<Plan>) => {
  const br = findBreak(data);
  postMessage(br, { transfer: [br.pieces.buffer, br.glows.buffer, br.splinters.buffer] });
});
