# Nights, photographs, films

## A night on the Афиша

A night is an entry in `src/data/events.json`, under `coming`:

```json
{
  "slug": "courchevel",
  "date": "2027-01-29",
  "title": { "ru": "Courchevel", "en": "Courchevel" },
  "img": "poster-2-courchevel.webp",
  "loop": "poster-2-courchevel-loop.mp4",
  "alt": { "ru": "what is in the picture", "en": "…", "zh": "…" }
}
```

`slug` is the night's short name, in Latin letters, never used twice. The photograph and the film go into `public/media/`; a
night can do without a film. Where the figure stands too small or too high in the frame, `"zoom": 1.2` brings her nearer and
`"at": "50% 30%"` names the part of the photograph to keep in view.

Look at it with `npm run dev`; after `npm run build`, `npm test` says what is missing or misspelt.

A night whose date has passed leaves the site by itself. When its photographs are in the gallery, its `slug`, `date` and
`title` move to `past`, and `src/data/gallery.ts` (`takenOn`) says which pictures are of that night.

## Photographs

Into `public/media/`, as WebP, about 2000 px on the long side. The build makes the smaller copies. Describe each in words
(`alt`): that is what search engines and screen readers get.

The site has one look, whatever a photograph was lit with: hard black and white, only the red left. Give a new one the same. Put
it as it was shot, already as WebP or MP4 and under its final name, into a folder's `media/`, and:

```sh
python3 tools/film/grade.py FOLDER name      # without a name, all that is in the folder
```

## Films

Short, silent, H.264 in MP4, up to 1280 px wide, a megabyte or two. A film replaces a photograph only while it plays, so
its first frame should be that photograph's.

The film the home page opens with is cut from the club's others: which shots, and from where, is the list `OPENING` in
`tools/film/grade.py`. `python3 tools/film/grade.py FOLDER opening` makes it whole: the wide cut and the upright one, the light copy of
each for a slow line, and their first frames. Its two lines, and when each stands, are in `src/data/opening.ts`.

## The icons and the link preview

Drawn from the club's own artwork: `node tools/pictures/icons.mjs`, `node tools/pictures/preview.mjs`. (Both need Chrome.)
