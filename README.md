# HOTLAND

The website of the HOTLAND club, Moscow: **https://hotland.su**, in Russian, English and Chinese.

The site is one noir comic: black, white ink, one red ([docs/design.md](docs/design.md)). Static pages, built with
[Astro](https://astro.build) and TypeScript, and one PHP file for the forms. The first screen and the residents' column are drawn
in code, on a plain canvas; everything else is drawings. No framework runs in the browser, and nothing is asked of another
server until the visitor agrees to analytics.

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
  layouts/Base.astro  what every page has: the head, the preloader and the 18+ question, the header, the footer, the windows
  components/         the parts of the pages
  data/               texts, prices, nights, contacts, hours, the signs, the marks on the ground
  scripts/            behaviour, a module for each part; scripts/inline runs before a page is first drawn
  scenes/             what is drawn in code: the first screen, the residents' column
  styles/             what every page shares (global, type, controls, motion, panels), then a stylesheet for each part
public/               served as it is: drawings, films, fonts, icons, the server's rules
  .htaccess           https, caching, the content policy, what is never served
  api/index.php       the forms
relay/                a small Cloudflare Worker that carries requests to Telegram (servers in Russia can't reach it)
tools/build/          what the build adds to Astro's own work
tools/ink/            makes drawings of photographs and films
tools/pictures/       icons, the link preview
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

Drawings and films: [docs/content.md](docs/content.md).

## How a page comes up

1. A small script in the head (`src/scripts/inline/head.ts`) settles what the stylesheets need before anything is drawn:
   whether the preloader is to play, whether the 18+ question was answered before, whether the visitor asked for less motion.
   It also fetches early what the first screen needs.
2. The preloader (`Preloader.astro`, `src/scripts/preloader.ts`) plays by itself, once a visit. Behind it the page is set up
   piece by piece in the browser's idle moments (`src/scripts/door.ts`). The line carries first the preloader's drawing, then
   the page's own pictures. It takes a little over two seconds, more on a slow line, ten at the most; then its ring opens on
   the page and the drawing grows about the ring until one is through.
3. The 18+ question stands over the page as a window (`AgeGate.astro`, `src/scripts/age.ts`) until it is answered, with the
   page out of reach of the keyboard and of screen readers. The answer is a cookie, `hotland_18`, kept for a year from the
   last visit (`src/scripts/age-kept.ts`); Safari keeps such a cookie for a week. To see both again, open a private window.

Without scripts every page can be read. With less motion asked for, everything is simply there.

Made for Safari 16.4, Chrome and Edge 117, Firefox 128 and newer.

## The build

`tools/build/` runs inside `astro build`: smaller copies of the pictures for the widths the pages name; two stylesheets
a page, the shared one and its own; each page's scripts listed for early fetching; a fingerprint in every picture's and
film's address, so that a replaced one is never shown stale; files no page names left out; the few scripts that stand
inside the pages named in the content policy, so that no other can run; and phone numbers and mail addresses written so
that robots can't collect them. The build stops if one can still be read.

Packages are at their latest, TypeScript at the last one its checkers take.

## Publishing

- **hotland.su** is the club's own hosting (Timeweb: Apache and PHP). [docs/hosting.md](docs/hosting.md): uploading, the
  forms' settings, Telegram, what to check afterwards.
- **GitHub Pages** carries a copy for review: every push to `main` publishes it (`.github/workflows/pages.yml`), after the
  checks. It has no server, so the forms there send nothing, and search engines are told to leave it alone.

[docs/launch.md](docs/launch.md) lists what the club has yet to give before the opening.

## Licences

Sofia Sans and Sofia Sans Extra Condensed by Lettersoup, and the rouble sign of JetBrains Mono: SIL Open Font License
(`public/fonts/OFL.txt`). Lenis, MIT. The WhatsApp sign is from Simple Icons, CC0. The club's name,
logo, photographs, films, texts and the drawings made of them belong to the club.
