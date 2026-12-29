# Hotland

The website of the Hotland club, Moscow: **https://hotland.su**, in Russian, English and Chinese.

Static pages, built with [Astro](https://astro.build) and TypeScript, and one PHP file for the forms. The 18+ door is drawn
in 3D with three.js, and the crack that runs down the pages' wall in WebGL, on devices with a graphics card; everyone else
gets the same door as a picture and a film. No framework runs in the browser, and nothing is asked of another server until
the visitor agrees to analytics.

## Start

Node 22 or newer.

```sh
npm install
npm run dev        # http://localhost:4321/ru/
```

| Command           | What it does                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------- |
| `npm run check`   | types: the pages, the scripts, the worker                                                               |
| `npm run build`   | the site, into `dist/`                                                                                  |
| `npm run preview` | serves `dist/` at http://localhost:4321                                                                 |
| `npm run lint`    | ESLint and Prettier; `npm run format` puts the code in Prettier's form                                  |
| `npm test`        | tests of the built site: its pages, the forms (needs PHP), the site in a browser (needs PHP and Chrome) |

## Where things are

```
src/
  pages/[lang]/       a file for each page, built in the three languages
  layouts/Base.astro  what every page has: the head, the wall, the 18+ door, the header, the footer, the windows
  components/         the parts of the pages
  data/               texts, prices, nights, contacts, hours, and the drawings kept as outlines
  scripts/            behaviour, a module for each part; scripts/inline runs before a page is first drawn
  scenes/             the 3D scene: the 18+ door
  styles/             what every page shares (global, type, controls, motion, prints), then a stylesheet for each part
  assets/             what the stylesheets and the scene bring with them
public/               served as it is: photographs, films, fonts, icons, the server's rules
  .htaccess           https, caching, the content policy, what is never served
  api/index.php       the forms
relay/                a small Cloudflare Worker that carries requests to Telegram (servers in Russia can't reach it)
tools/build/          what the build adds to Astro's own work
tools/pictures/       the wall, its grain, icons, the link preview
tools/grade/          the look of new photographs and films
tests/
```

## What to change where

| To change                                                                            | Go to                                                                         |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| address, phone, messengers, hours, show times, the Metrica counter, the legal entity | `src/data/site.ts`                                                            |
| the nights on the Афиша                                                              | `src/data/events.json`: [docs/content.md](docs/content.md)                    |
| texts, menu, prices, house rules, roles                                              | `src/data/content.ts`                                                         |
| Караоке and Интерьер                                                                 | `src/data/spaces.ts`                                                          |
| the residents · the gallery                                                          | `src/data/artists.ts` · `src/data/gallery.ts`                                 |
| buttons, form fields, messages, menu names                                           | `src/data/i18n.ts`                                                            |
| the legal pages                                                                      | `src/data/legal.ts` (and their date in `site.ts`)                             |
| colours, sizes, spacing                                                              | the variables at the top of `src/styles/global.css` and `src/styles/type.css` |

Photographs and films: [docs/content.md](docs/content.md).

## How a page comes up

1. A small script in the head (`src/scripts/inline/head.ts`) settles what the stylesheets need before anything is drawn:
   whether the 18+ question was answered in the last half hour, whether the visitor asked for less motion. It also fetches
   early what the first screen needs.
2. With the question unanswered the page stands behind the door (`AgeGate.astro`, `src/scripts/gate.ts`), out of reach of
   the keyboard and of screen readers, and is set up piece by piece in the browser's idle moments
   (`src/scripts/door.ts`), so that pressing the key is one light step. The line carries first what the door needs, its film
   and its scene, then the page's own film.
3. Once the page is free, the way the wall breaks is worked out for it, in a worker, and drawn as the page scrolls
   (`src/scripts/break`).

Without scripts every page can be read. With less motion asked for, everything is simply there.

To look at it in a test browser: `?gl=3d` draws the door's scene and the crack even without a graphics card, `?gl=off` shows
the site as it is without one.

Made for Safari 16.4, Chrome and Edge 117, Firefox 128 and newer.

## The build

`tools/build/` runs inside `astro build`: smaller copies of the photographs for the widths the pages name; two stylesheets
a page, the shared one and its own; each page's scripts listed for early fetching; a fingerprint in every picture's and
film's address, so that a replaced one is never shown stale; files no page names left out; the few scripts that stand
inside the pages named in the content policy, so that no other can run; and phone numbers and mail addresses written so
that robots can't collect them. The build stops if one can still be read.

Packages are at their latest, TypeScript at the last one its checkers take. three.js alone stays at 0.170: the light of the
door's scene was set by eye on it, so a newer one means looking at it again.

## Publishing

- **hotland.su** is the club's own hosting (Timeweb: Apache and PHP). [docs/hosting.md](docs/hosting.md): uploading, the
  forms' settings, Telegram, what to check afterwards.
- **GitHub Pages** carries a copy for review: every push to `main` publishes it (`.github/workflows/pages.yml`), after the
  checks. It has no server, so the forms there send nothing, and search engines are told to leave it alone.

[docs/launch.md](docs/launch.md) lists what the club has yet to give before the opening.

## Licences

Tenor Sans by Denis Masharov, SIL Open Font License (`public/fonts/OFL.txt`). three.js and Lenis, MIT. GSAP, its standard
free licence. The club's name, logo, photographs, films and texts belong to the club.
