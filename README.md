# HOTLAND, jobs and casting

The jobs page of the HOTLAND club, Moscow, for **https://hotlandjob.ru**, separate from the club's main site and leading to
it. In Russian.

The first page asks one thing: which job. On a computer it says at the left who the club is and shows its street at the
right; the five jobs begin under them, a card each, and are read by going on. On a phone all of it is on one screen, the
jobs as bands one under another. The one that is chosen opens into a page of its own: what the club gives, what it asks, how
it goes, a short application, the questions people have.
Nobody has to read about somebody else's work, and an advertisement for one job leads straight to its page:

|                |                |
| -------------- | -------------- |
| `/`            | the choice     |
| `/artists/`    | артистки шоу   |
| `/hostess/`    | хостес         |
| `/waiters/`    | официанты      |
| `/bartenders/` | бармены        |
| `/managers/`   | менеджеры зала |

Static files, built with [Astro](https://astro.build) and TypeScript, and one PHP file for the form. No framework and no
library runs in the browser, and nothing is asked of another server.

## Start

Node 22 or newer.

```sh
npm install
npm run dev        # http://localhost:4321/
```

| Command           | What it does                                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------------------------- |
| `npm run check`   | types                                                                                                      |
| `npm run build`   | the pages, into `dist/`                                                                                    |
| `npm run preview` | serves `dist/` at http://localhost:4321                                                                    |
| `npm run lint`    | ESLint and Prettier; `npm run format` puts the code in Prettier's form                                     |
| `npm test`        | tests of the built pages: their files, the form (needs PHP), the pages in a browser (needs PHP and Chrome) |
| `npm run cards`   | the pictures messengers show with a link, taken anew from the built pages (needs Chrome)                   |

## What to change where

| To change                                                                    | Go to                                                              |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| what is said about a job; a new job, or one that is filled                   | `src/data/roles.ts`: a page, a door and an address come from it    |
| the words that are the same on every page; what the club calls itself        | `src/data/words.ts`                                                |
| address, phone, Telegram, mail, hours, the Metrica counter, the legal entity | `src/data/site.ts`                                                 |
| the legal pages                                                              | `src/data/legal.ts` (and their date in `site.ts`)                  |
| a picture                                                                    | `src/assets/roles`, two sizes of it, and its numbers in `roles.ts` |
| colours, type, spacing                                                       | the variables at the top of `src/styles/base.css`                  |

After a new picture or a job's new name: `npm run build`, then `npm run cards`.

## How it works

- **One picture a job.** The same file is the card on the first page, the strip a phone shows, the large picture on the job's
  page and the close-up it comes to. The numbers beside it in `roles.ts` say which point of it matters; the stylesheet
  (`doors.css`) works out from them where the picture stands in any box, so that its edge never shows.
- **From page to page.** Where the browser can (Chrome, Safari), the chosen door opens into the job's page and closes again
  on the way back: view transitions between documents, with the picture inside the moving box carried by
  `scripts/passage.ts`. Elsewhere the page simply opens. With less motion asked for nothing moves; without scripts
  everything is still there.
- **Who the club is.** Whoever comes from an advertisement may never have heard of it, so the first screen and every job's
  page say it in one line of words and one of drawing: Novy Arbat, its four towers like open books, and the light in the
  club's own, number 21. The street is modelled in metres and drawn in perspective as the pages are built
  (`data/skyline.ts`, `components/Skyline.astro`, `styles/skyline.css`).
- **The first time** the first page is seen, a light draws the street. On a computer it does so where the street stands, and
  then the cards are lit one after another; on a phone the street is drawn large, over what the club is, and goes up to its
  place as the doors open. A touch, a key or a turn of the wheel is enough to go on: `doors.css`, «The first
  time», and `scripts/choice.ts`.
- **The form** (`components/Apply.astro`, `scripts/form.ts`, `public/api/index.php`): [docs/launch.md](docs/launch.md).
- **The last step of a build** (`tools/guard.ts`) leaves no mail and no phone number for robots to collect, and names the
  scripts that may run in the server's content policy.

## The copy for review

A push to the branch `job` publishes https://akultange.github.io/HotlandFinal/job/ a few minutes later, next to the main
site's own copy. It is kept out of the search engines and has no server behind it: the form there shows how it answers and
sends nothing.
