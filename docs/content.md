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
night can do without a film. Where the figure stands too small or too high in the frame: `"zoom": 1.2` brings her nearer,
`"drop": 18` lowers her by that many per cent (a minus raises her), `"pos": "50% 30%"` names the part of the photograph to
keep in view.

Look at it with `npm run dev`; after `npm run build`, `npm test` says what is missing or misspelt.

A night whose date has passed leaves the site by itself. When its photographs are in the gallery, its `slug`, `date` and
`title` move to `past`, and `src/data/gallery.ts` (`takenOn`) says which pictures are of that night.

## Photographs

Into `public/media/`, as WebP, about 2000 px on the long side. The build makes the smaller copies. Describe each in words
(`alt`): that is what search engines and screen readers get.

The site has one look, whatever a photograph was lit with: purple and pink turn to the club's crimson, blue cools into
steel, skin stays warm. Give a new one the same:

```sh
python3 tools/grade/grade.py photo.jpg public/media/name.webp
python3 tools/grade/grade.py film.mov  public/media/name.mp4      # --room: for one of the page's dark rooms
```

## Films

Short, silent, H.264 in MP4, up to 1280 px wide, a megabyte or two. A film replaces a photograph only while it plays, so
its first frame should be that photograph's.

The film on the home page's first screen is `hero-line-d.mp4`, upright for a phone `hero-line-m.mp4`. It begins in the dark:
the light of the key's ring draws the man and the hall, the girl on the treadmill turns real, then come the scenes of the
club's world, and the light closes it. The page follows it by its seconds, set at the top of `src/components/Hero.astro`: when
the name comes and goes, where the needle of its L stands aside, and the moment (`real`) from which it plays for those who
don't see its beginning. The picture beside each cut, `.webp`, is of that moment. Each has a light copy, for a slow line. When
the film changes, so do all of these:

```sh
ffmpeg -i hero-line-d.mp4 -vf scale=960:-2 -c:v libx264 -preset veryslow -crf 31 -movflags +faststart -an hero-line-d-light.mp4
ffmpeg -i hero-line-m.mp4 -vf scale=480:-2 -c:v libx264 -preset veryslow -crf 31 -movflags +faststart -an hero-line-m-light.mp4
```

The gallery shows the club's evening film (`hero-d.mp4`, `hero-m.mp4`).

## The residents' room and its still

A picture of the room stands in for it until it is drawn. After a change to the room, or to the first resident's portrait:

```sh
npm run dev                                 # in one terminal
node tools/pictures/residents.mjs           # in another
```

The icons and the link preview are drawn from the club's own artwork: `node tools/pictures/icons.mjs`,
`node tools/pictures/preview.mjs`. (All three need Chrome.)
