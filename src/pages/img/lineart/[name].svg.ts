// Each line drawing as a file of its own, for the drawings kept out of the page (components/LineArt.astro, `later`;
// scripts/later.ts puts one in when it is wanted). Its gradients' names are left as {id}: the page gives each drawing
// its own as it puts it in. 2026-12-10, the speed audit.
import type { APIRoute } from 'astro';
import { lineArt, type LineArtName } from '../../../data/lineart';
import { lineArtInner } from '../../../data/lineart-svg';

export function getStaticPaths() {
  return (Object.keys(lineArt) as LineArtName[]).map((name) => ({ params: { name } }));
}

export const GET: APIRoute = ({ params }) => {
  const name = params.name as LineArtName;
  const art = lineArt[name];
  const body = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${art.box[0]} ${art.box[1]}">${lineArtInner(name, '{id}')}</svg>`;
  return new Response(body, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
};
