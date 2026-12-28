# Nights, drawings, films

## A night on the Афиша

A night is an entry in `src/data/events.json`, under `coming`:

```json
{
  "slug": "courchevel",
  "date": "2027-01-29",
  "title": { "ru": "Courchevel", "en": "Courchevel" },
  "img": "ink-poster-courchevel.webp",
  "alt": { "ru": "what is in the drawing", "en": "…", "zh": "…" }
}
```

`slug` is the night's short name, in Latin letters, never used twice. The drawing goes into `public/media/`; how to make one from
a photograph is below. `"pos": "50% 30%"` names the part of it to keep in view, if the poster cuts off the wrong one.

Look at it with `npm run dev`; after `npm run build`, `npm test` says what is missing or misspelt.

A night whose date has passed leaves the site by itself. When its pictures are in the gallery, its `slug`, `date` and
`title` move to `past`, and `src/data/gallery.ts` says which pictures are of that night.

## Drawings

Every picture on the site is a drawing in three inks ([design.md](design.md)). A photograph becomes one with the ink program, on
a Mac (it uses the system's own eye for faces and figures; Xcode's command line tools are all it needs):

```sh
node tools/ink/ink.mjs photo.jpg courchevel        # makes public/media/ink-courchevel.webp
```

- Choose a photograph with one clear subject, light from one side and a dark ground. A face should be at least a quarter of the
  picture high. Crop it first as it is to stand.
- Look at the result at full size, the eyes and the mouth above all. `tools/ink/settings.json` holds what was set by hand for
  the pictures there are; a new one can be given the same: `node tools/ink/ink.mjs photo.jpg name black=0.4 …`, and the head of
  `tools/ink/src/look.swift` lists what can be said. `node tools/ink/ink.mjs tower` draws one the site has again.
- Three are not made from a photograph alone: the glass on the membership page is drawn by `tools/ink/whisky.mjs`, the Ritual
  poster is drawn from nothing, and so is the house of `bachelor`, over which the men at its doors are laid as a layer,
  `tools/ink/men.webp`.
- Then its description (`alt`) in the three languages: what is in the drawing. That is what search engines and screen readers get.

The build makes the smaller copies.

## Films

A drawing can move in two ways. Both need the Mac as well.

**A drawing brought to life.** The smoke rises, a lamp swings, she blinks: the parts of a drawing the site has are cut out along
their own strokes and moved, twelve pictures a second, round and round.

```sh
node tools/ink/move.mjs mic                        # makes public/media/ink-mic.mp4 of ink-mic.webp, in about a minute
```

- How each of them moves is written in `tools/ink/moves.mjs`; its head says what can be said there. Small movements look best:
  a breath, a turn of the head, one blink in five seconds.
- When such a drawing is drawn again, its film is made again too.
- `src/data/films.ts` says which drawings have a film. Wherever the site shows the drawing, the film then plays over it.

**A filmed shot, drawn** picture by picture, eight a second. Chrome is needed too.

```sh
node tools/ink/film.mjs film.mp4 lounge            # makes public/media/ink-lounge.mp4, and ink-lounge.webp, its first drawing
node tools/ink/film.mjs pty-club                   # one the site has, drawn again
```

- Choose a film as you would a photograph. It should be steady and without cuts; three to seven seconds are enough, as it goes
  round and round. `--from 2 --dur 5` leaves out its first two seconds and takes the next five; with `back=true` it plays back to
  its beginning, if the end does not lead there by itself.
- It takes about ten seconds to draw, the first time about half a minute: the film's faces and light are worked out then, and
  kept in `tools/ink/film/tracks`.
- Look at the faces, and at what came out red. To try settings, have it drawn into another folder:
  `node tools/ink/film.mjs film.mp4 lounge red=0.45 faceShade=0.85 --out ~/Desktop/try`. What can be set is listed at the
  heads of `tools/ink/film/press.js` and `tools/ink/film.mjs`.
- `tools/ink/films.json` is the book of the site's films: from which film each is drawn, which part of it, and what was set by
  hand. Add the new one (the command prints its line), and keep the film itself in `public/media`, to be drawn again from: the
  build leaves out what no page shows.
- The page shows the first drawing and plays the film over it. A party's are named in `src/data/content.ts` (`occasions`:
  `still`, `film`), any other's in `src/data/films.ts`.

## What is drawn in code

The first screen (`src/scenes/hero`) and the residents' column (`src/scenes/residents`) load no pictures of their own but the
residents' faces. The marks on the ground, cracks and lipstick, are in `src/data/marks.json`; the signs in
`src/data/icons.ts`; the hatched edges and the wear in the titles' ink are made by `tools/ink/shade.mjs` and
`tools/ink/worn.mjs`.

The preloader's drawing is traced from `tools/ink/key-first.webp` and `key-last.webp` by `node tools/ink/key.mjs`, in
three layers (`public/img/key`). The icons and the link preview are made of the same layers: `node tools/pictures/icons.mjs`,
`node tools/pictures/preview.mjs`.
