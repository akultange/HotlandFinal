// The marks on the wall (Mark.astro): a crack breaks from where the wall was struck, her lipstick is put on stroke by stroke, each as it
// comes into view. Set going once the 18+ door is open, so nothing is spent behind it.
import { onceOpen } from './door';

export const marksIn = (root: ParentNode = document) => {
  if (!root.querySelector('.mark')) return;
  onceOpen(() => {
    void Promise.all([import('./marks/grow'), import('./marks/paint')]).then(([g, p]) => {
      g.growAll(root);
      p.onView(root);
    });
  });
};
marksIn();
