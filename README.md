# HOTLAND website — Just between us

Built with [Astro](https://astro.build). Russian (`/ru/`) and English (`/en/`). A static site, with one small server part for the forms.

## HotlandFinal: the brandbook

The club's final site: the LUKA LATEST site (every page, its content, the 18+ door as a place) rebuilt on the club's
brandbook (HotLand.pdf and its files, sent by David and Darya on 2026-11-30), published at
https://akultange.github.io/HotlandFinal/. `DESIGN.md` says what each part of the brandbook became here. In short:

- **One language**: every picture is an object on the concrete wall (clean edge, a hairline of steel, its shadow),
  every drawing an engraving on a steel plate; rooms (the film, the artists, the casting call) are full-bleed and
  fade into the wall; everything opens with one gesture, the rupture.
- **The door is the cover**: the 18+ door carries the brandbook's cover; behind it the film plays at once and the
  steel logo lands on it (Hero.astro, take v5).
- **Concrete** is the ground of every page (the brandbook's own stone), with its fall of light. Since 2026-12-01 it is a wall that moves with the page (`Wall.astro`, `styles/wall.css`; DESIGN.md, The wall): the stone travels at half the page's speed, the lily is cast in it, a lamp swings over it, and the home page carries fillers between its sections (`WallWords.astro`, `WallMark.astro`). Its pictures are made by `node tools/wall/stone.mjs` and `node tools/wall/cast.mjs`.
- **The logo** is the brandbook's: HOTLAND in steel, the glowing sign at the L (`tools/logo/steel.py` writes it from
  the club's file; Logo.astro, tone "steel").
- **One face, Tenor Sans**: headings in spaced capitals, text as written (`src/data/tenor.ts` measures it, so the
  big names always fit).
- **Two colours and one light**: bordeaux (velvet, the ground of membership), red (the one colour of action), and
  the rupture's red light. Large figures are steel.
- **Clean frames**: the torn newspaper frames of 2026-11-22 are kept, switched off: `<html class="torn">` (or
  `?torn` in the address) brings them back.
- **The club's objects at work**: the cloakroom tag, the stamp, the wax seal, the business card, the badge, the
  brooch, the apron, the lighter and the glasses (public/media/brand-*.webp, written by `tools/brand/prepare.py`).

## Run

```bash
npm install
npm run dev            # http://localhost:4321
npm run build:preview  # the preview, output in dist/ (a build needs the site's address: build:preview, build:timeweb,
                       # or SITE_URL=https://… npm run build:prod; a plain `astro build` without SITE_URL stops)
npm run check          # the type check: the pages and scripts, and the Cloudflare worker
npm run build:club     # the club's own site, https://hotland.su: production, without the versions on trial, and hidden
                       # from search engines until it opens (then: SITE_URL=https://hotland.su npm run build:prod)
npm run deploy         # by hand: build the preview (not indexed by search engines) and publish it to Cloudflare
```

The build does a little more after Astro (`tools/build/assets.mjs`): it makes smaller copies of the photographs and
3D icons that the pages ask for (`src/data/images.ts`; kept in `node_modules/.cache/hotland-images`, so a second build
is quick), puts each picture's and film's fingerprint in its address (`?v=…`, so a replaced photo is never shown stale
from a visitor's cache), and lists each page's scripts for the browser to fetch early. Nothing to prepare by hand: a
new photo in `public/media/` gets its copies on the next build.

The last step, `tools/build/guard.mjs`, is the site's safety: our own comments come out of the pages, the WhatsApp number
and the mail are written so that robots can't collect them (people see and use them as before), each page lists the
scripts that may run on it, and `/cms` stays out of the build unless `PUBLIC_CMS=1`. A build stops if a number or a mail
is still readable in a page.

## Code and hosting

- **Code:** this repository, `akultange/hotlandbeta`, is Luka's and Gio's working copy, copied from `gilavi/hotland` (private) on 19 November 2026. It is public: nothing secret goes in it.
- **Our copy online:** every push to `main` publishes it on GitHub Pages, https://akultange.github.io/hotlandbeta/ru/ (Settings → Pages → Source: GitHub Actions). The workflow, `.github/workflows/pages.yml`, runs `npm run build:github`: the preview build, after which `tools/build/github-pages.mjs` moves the site's addresses under the `/hotlandbeta/` folder and leaves out the Cloudflare and Timeweb files. Pages has no server, so the forms there send nothing. A run takes a few minutes; the Actions tab shows each one.
- **Hidden copies, /skhila/ and /phase/:** https://akultange.github.io/HotlandFinal/skhila/ru/ is the branch `skhila`
  (Luka's phase-1 with the 18+ entrance's key alone) and https://akultange.github.io/HotlandFinal/phase/ru/ is the
  branch `phase-1`, both built into the same publish by `tools/build/copies.mjs`; nothing links to them and the root
  stays main. A push to `phase-1` publishes again by itself (its `.github/workflows/preview.yml`), so /phase/ shows it
  a few minutes later. After a push to `skhila`, publish main again (Actions → GitHub Pages → Run workflow). Delete a
  branch and its folder goes with the next publish.
- **The club's versions** are the Cloudflare preview (built from `gilavi/hotland`) and the Timeweb copy, both below. They change only when we take the work there: a Timeweb upload built from here, and a push to `gilavi/hotland` for the Cloudflare link.
- **Site:** Cloudflare (Gio's account): https://hotland.club-site.workers.dev. The pages are static files in `dist/`. A small server function (`worker/index.ts`) handles only `/api/booking`, `/api/careers` and `/api/event`. `npm run deploy` builds the preview with `noindex` and publishes both. The first time on a machine, run `npx wrangler login`.
- **Cloudflare deploys on push** to `gilavi/hotland`: it builds every push to that repository's `main` and publishes it to the preview within a minute or two. It runs `npm run build:preview`, then `npx wrangler deploy`, from the Worker's Settings → Builds, connected to `gilavi/hotland`. Build logs are on the Worker's Deployments tab. Other branches and pull requests get their own preview link, which shows up with the build. `npm run deploy` still works for a deploy by hand.
- **The «Между» redesign for review** (branch `redesign/mezhdu`): https://hotland-mezhdu.club-site.workers.dev, a separate Worker on the same account, static pages only (no server function, no cron: its forms send nothing, and nothing reaches Telegram twice; `wrangler.mezhdu.jsonc`). `npm run deploy:mezhdu` builds and publishes it. Its pages carry a small "Гио · Лука" switch at the foot on the left (`SiteSwitch.astro`, only when `PUBLIC_SITE_SWITCH` is set) that opens the same page in Luka's version on GitHub Pages.
- **Pushing.** Here: akultange, and Gio once he is added under Settings → Collaborators. A pull request is optional, for when you want a second look first.
- **Versions side by side.** Where a part has more than one version, the preview shows them all with a small switch, and production shows only the default.
  - The hero has v1, v2 and v3, chosen in `src/components/Hero.astro` (`DEFAULT`).
  - The footer and the contact links are listed in `src/data/variants.ts` (`def`, and `opts` for the versions).
  - Adding `?footer=v5` (or another part's name and version) to the address picks a version.
  - Once a version is chosen, set it as the default. Its rivals' markup can go later, unless the client wants them kept.
  - Settled: the posters lead to the booking form (Luka's), so the night pages are gone. The VIP zones are Luka's keyhole.
  - Settled, others kept: the footer is «the last page» (`FooterType.astro`, 'type', since 2026-12-01; the client: "redesign the footer completely: remove the card, more into typography"): the sections as an index in big spaced capitals, the current page lit from below; the address, the night and the ways to reach the club set as type; HOTLAND in the brandbook's steel as wide as the page, the needle alight, the club's line under it; the small print and the lily. v4, the calling card (chosen 2026-11-12), is kept hidden. v5, Luka's 3D sign and Gio's steel stay in the code and the preview switch in case the client goes back; switching back is the `def` line.

## CMS: the nights (/cms)

A page of its own at `/cms/` (not linked from the site, never indexed) edits what the club changes most: the nights
(dates, prices, titles and texts, the poster's photo and film). The artists are not in it (the client, 2026-12-03:
"remove artists"); they stay in `src/data/artists.ts`. No accounts: a PIN. It speaks Russian or English (the switch at
the top). It was made to try the idea: builds leave it out unless `PUBLIC_CMS=1`.

- **How it works for the club:** the nights appear as the site shows them, a grid of posters. A tap opens one in its
  own editor; its «Save» puts it on the site at once (there is no separate publish step). The nights sort themselves
  by date: the coming ones in date order, the past ones (no longer on the site) folded under them, each one copyable
  into a new night («Duplicate»). Texts are written in one language; the other's fields may stay empty and take the
  first's text (shown in them in grey). A night's photo is framed by dragging it on its poster.

- **Where it lives:** `src/data/cms/events.json` (the site reads it: `content.ts`), and new photos and films in
  `public/media/cms-*.webp|jpg|mp4`. Editing that file by hand works too.
- **On your machine:** `npm run dev`, open `http://localhost:4321/cms/` (or the port shown); saving writes those files
  straight into the project (`tools/cms/cms.mjs`). The PIN there is 1234, and only this computer is answered. Commit
  and push the changes as any other.
- **Online:** the page talks to a small Cloudflare Worker of its own, `hotland-cms` (`worker/cms.ts`,
  `wrangler.cms.jsonc`), which commits each publish to this repository; GitHub Pages then rebuilds the site in about
  two minutes (the Cloudflare and Timeweb copies get it with their next deploy). One-time setup:
  1. A GitHub token that may write this repository's contents (a fine-grained token on the repository's owner with
     «Contents: Read and write», or a classic token with `repo` from an account with push access).
  2. `npx wrangler secret put GITHUB_TOKEN -c wrangler.cms.jsonc` (paste it), and the PIN,
     `npx wrangler secret put CMS_PIN -c wrangler.cms.jsonc`: 8 signs or more, without it the Worker lets nobody in.
  3. `npm run deploy:cms`. It answers at `https://hotland-cms.club-site.workers.dev/api/cms` (the address the page
     uses unless `PUBLIC_CMS_API` is set at build time). The copies allowed to call it are `CMS_ORIGINS` in
     `wrangler.cms.jsonc`; add the club's own domain there when it has one.
- **The rules** (`worker/cms-core.ts`, the same for both): both languages for every text (the page fills an empty
  one from the other before it sends); a photo for every night; only the CMS's own file names, checked to be
  the picture or film they claim, up to 8 MB a photo and 30 MB a film; a night's address name (slug) made from its
  title. Each save sends the whole content; two people saving at the same moment: the later save wins. Photos a save
  no longer names stay in `public/media` (nothing is deleted from the repository). A PIN session lasts 12 hours; the Worker allows
  five tries at the PIN a minute from one address.
- **Photos** are made smaller in the browser (2000 px on the long side) and sent as
  WebP; Safari can't write WebP, so its photos go as JPEG and every build (and the dev server) makes their `.webp`.

## Hosting in Russia: Timeweb

The club's site, https://hotland.su, lives on the club's own Timeweb hosting (the ordinary kind: Apache and PHP there, no
Node; Cloudflare is slow in Russia without a VPN).
- **Build:** `npm run build:club`, then zip what's inside `dist/` (the files themselves, not the folder) and in the
  hosting panel's «Файловый менеджер» upload it into the site's `public_html` and extract it there, replacing what's
  there. Then **delete the zip**: the host's front server would hand it to anyone who asks.
- **What runs there:** `public/.htaccess` (https only, one address without `www.`, the bare address to `/ru/`, the 404
  page, compression, how long browsers keep pages, the forms' addresses, what the pages may load, and a refusal for
  hidden files, archives and any PHP file but the forms' own) and `public/api/index.php`, which takes the forms and the
  anonymous counts there (see the next section). Upload `.htaccess` as it is (binary mode), so nothing rewrites it.
  `public/.assetsignore` keeps these files off Cloudflare.
- **Private folder:** the forms' outbox, counts and rate limits live in `public_html/api/private/`, which the PHP
  makes itself: the web server refuses that folder, and every file in it is a PHP file that shows nothing even if
  run. (Not next to `public_html`: with «Изолировать сайт» on, Timeweb doesn't let the site read there, and what it
  writes there lands in a copy only the site itself sees.) The settings: `secrets.php` (a copy of
  `public/api/secrets.example.php`, filled in) in `public_html/api/`; never in this repository. `/api/health` says
  whether the forms work; with the `X-Relay-Secret` header it also says where things are kept, whether the settings were
  found and whether the outbox is being collected.
- **What Timeweb decides:** its nginx serves the pictures, fonts, scripts and stylesheets itself, so the `.htaccess`
  rules reach only the pages and the PHP. Check after an upload (below); if `/_astro/` and `/fonts/` don't come
  back with a long lifetime, ask Timeweb's support to set one for the site. Every such file has its contents'
  fingerprint in its name or address, so any lifetime is safe.
- **SSL:** «Домены и SSL», the free certificate, once the domain points to the hosting.
- **Checks after an upload** (in a terminal; `H=https://hotland.su`):
  ```sh
  curl -sI $H/ru/ | grep -iE 'HTTP|cache-control|content-encoding|strict-transport|content-security'
  curl -sI $H/fonts/<a font file> | grep -iE 'cache-control|expires|content-type'
  for f in api/secrets.php api/private/ .htaccess .git/config site.zip; do curl -s -o /dev/null -w "%{http_code} $f\n" $H/$f; done   # 403 or 404, every one
  curl -s -X POST -H 'Content-Type: application/json' -d '{}' $H/api/booking   # {"ok":false,"error":"origin"}
  ```

## Bookings, call-backs, questions and job applications → Telegram

Every form posts to the site's own server part, which sends each request to the managers' Telegram chat. If sending
fails, everything the visitor typed stays in place with a «send again» button, and WhatsApp with the request already
written.

**Against spam and floods** (`public/api/index.php`; the audit of 22 December 2026):
- A form asks the server for a pass first (`/api/start`, `src/scripts/send.ts`). A pass is good once, from three seconds
  after it is given to three hours, and only for the address that asked for it. A request without one is not taken.
- One address may send 4 requests in 10 minutes, 8 in an hour, 15 in a day; one phone number, 5 in a day; the whole site,
  60 in an hour and 300 in a day. Past the site's limit the managers get one warning an hour, not a flood.
- The visitor's address is the one the host's front server saw, not the one the visitor claims.
- Only the site's own pages may send; consent is required; a request over 8 KB or a link in place of a name is refused;
  a link inside a question reaches the managers as plain text, not as something to tap.

- **On Cloudflare** (the preview) the worker (`worker/index.ts`) posts straight to Telegram.
- **On Timeweb** (Russia), servers can't reach Telegram (blocked since 2026), so `public/api/index.php` writes each
  request to its outbox (`api/private/outbox/`), and once a minute the Cloudflare worker, outside Russia,
  collects the outbox, posts each request to the chat and tells Timeweb which ones went. The connection goes from
  outside Russia in, which the blocks don't stop; a request waits at most a minute. Nothing is lost on the way: until it
  is posted, it stays in the outbox (30 days at most: a guest's name and number are not kept longer). The visitor is
  told it went once the worker has been collecting (it came in the last 10 minutes, and nothing waits longer than
  that); otherwise they get «send again» and WhatsApp.
- **By e-mail**, beside Telegram or alone (`MAIL_TO` in `secrets.php`), which is enough for the site to open: a request
  the e-mail took leaves nothing on the server. `MAIL_FROM` is a mailbox made on the site's own domain in the hosting's
  «Почта»; without one the letters go to spam.

One-time setup:
1. In Telegram, message @BotFather, send `/newbot`, and copy the token.
2. Add the bot to the managers' group (or press Start in a chat with it) and send any message.
3. Open `https://api.telegram.org/bot<TOKEN>/getUpdates` and copy `chat.id` (a group id starts with `-100`).
4. In Cloudflare (Workers & Pages → `hotland` → Settings → Variables and Secrets), add three secrets:
   `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, and `RELAY_SECRET` (a long random string, 40+ letters and digits).
   Or from a terminal: `npx wrangler secret put TELEGRAM_BOT_TOKEN` and so on. They are stored in Cloudflare, not in
   the code.
5. On Timeweb, in `api/secrets.php`, the same `RELAY_SECRET` (and `MAIL_TO`, if wanted).
6. The outbox's address is `OUTBOX_URL` in `wrangler.jsonc` (the Timeweb address now); with the club's own domain,
   change it there.

## Measurement

Two counts:
- **Yandex Metrika**, the counter number `metrika` in `src/data/site.ts`, in the club's own Yandex account. It loads only
  after a guest presses «Принять» in the cookie notice (`src/scripts/consent.ts`), and without its screen recorder
  (Webvisor), so what guests type is not recorded. The goals (`src/scripts/track.ts`): `booking_sent`, `callback_sent`,
  `question_sent`, `careers_sent`, `call`, `telegram`, `whatsapp`, `channel`, `vk`, `route`, `booking_open`.
- **Our own**, anonymous, with no cookies and no personal data: page views, taps on Book, Call, WhatsApp, Telegram, VK and
  Directions, forms sent or failed. On Timeweb they are in the forms' private folder, under `logs`; on Cloudflare in
  Workers & Pages, then `hotland`, then Logs, filtered by `t = event`.

## Link previews

`public/og/hotland.jpg` (1200×630) is what Telegram, WhatsApp and VK show when a link is shared: the club's logo on the site's concrete, one picture for the three languages; `tools/og/og.mjs` draws it (its header says how). The words beside it are a calling card, on every page: HOTLAND, the page's name (on the home page «Только между нами»), the address (`addressCard` in `src/data/site.ts`). Nothing there says what the club is: a guest may not be alone with his phone. Messengers remember a preview for days: after a change, Telegram's @WebpageBot refreshes it. The icons (the browser's tab, Google and Yandex, both phones' home screens) are `tools/icon/icon.mjs`'s, from the club's flower. Every page also gets prefilled WhatsApp links: event and occasion pages add their name to the message.
- Wrangler's automatic setup tries to add the `@astrojs/cloudflare` server adapter. Keep the site static: don't accept that setup.
- Why Cloudflare: its hosting rules cover illegal or harmful content but have no rule against legal adult or suggestive content. GitHub Pages bans "sexually themed or suggestive" content, and Vercel's free plan is non-commercial only.
- For launch: connect the club's own domain in Cloudflare (Workers & Pages, the `hotland` Worker, then Domains), remove `PUBLIC_NOINDEX=1` from the `build:preview` script (or build with `SITE_URL=https://… npm run build:prod`, which is indexable), and set `SITE_URL` to the real domain.

## Where to change things

| What | File |
|---|---|
| Club name, address, phone, messengers, hours, show times, currency | `src/data/site.ts` |
| Buttons, menu labels, form text, 18+ check text (RU/EN) | `src/data/i18n.ts` |
| Events, artists, menu and prices, packages, occasions, FAQ, rules, careers | `src/data/content.ts` |
| Colors, fonts, spacing | `src/styles/global.css` (tokens at the top) |
| Logo: the club's own artwork, set by `Logo.astro` (do not edit `art.ts` by hand: `tools/logo/art.py` writes it from the club's SVG files) | `src/components/Logo.astro`, `src/data/art.ts` |
| Motion (currently not loaded) | `src/scripts/motion.ts` |

## Pages

`/[lang]/` home · `about` · `program` (+ `program/[event]`) · `artists` · `menu` · `membership` (+ `birthday`, `bachelor`, `corporate`, `hire`; it lived at `/vip/` until 2026-11-20, `public/_redirects` forwards the old address) · `booking` (+ `thanks`) · `contacts` · `careers` · `privacy` · `cookies` · `terms` · `goodbye` · `404`

## Design — v9 «Между» (Between)

The direction board the designer approved on 2026-11-21, after the owner found the site too feminine (burgundy, pink glow, capsules, chrome titles, glossy props) and asked for whisky: a gentlemen's club, not a strip club; premium, never glossy; underground, techno, industrial. Named after the motto «Только между нами»: everything happens in a gap, between two slabs, between 22:00 and 06:00, between us. The system lives in `global.css` (tokens at the top, each with what it is for); the parts restyle on top of it.

- **Black first.** Leather black (`--leather` #0E0D0D) is the ground, with the concrete's texture over it as before (`--stone`); lacquer (`--lacquer`) is depth; graphite (`--graphite`) and blackened steel (`--steel`, its bright edge `--steel-hi`) are panels and controls; concrete (`--concrete` #4A4B4E) is the door. The membership sections stand on a field of blackened steel, bead-blasted to a fine matte grain (`.cloth`, named for the navy cloth it replaced on 2026-11-23). Words are shirt white (`--shirt`), the quieter ones ash (`--ash`), at least 4.5:1 (ash never on steel or concrete). Every grey neutral or a little cool; nothing burgundy, pink, purple, peach, brown or sepia. The old names (`--bordeaux`, `--metal`, `--steel-type`…) are retired: they paint flat and neutral until each part takes them out.
- **Colour is light, never paint.** Red (`--light` #FF2D2D): the door's seam, the lasers, the current page's line, keyboard focus, the needle in the logo. Amber (`--amber` #E3963A, core `--amber-core` #FFDCAB): the room, the glass, a booked table, the whole site after 04:00. Neither is ever a fill, a wash, a glow behind words or a button's colour; they meet at the door. A line of light is 2px (`--seam`), drawn in its core colour with its own bloom (`--seam-glow`).
- **The hours.** The door's script sets `html[data-hour]` from Moscow time (UTC+3) and the club's hours in `site.ts`: `open` (red light, lasers, the seam), `late` (after 04:00 the light turns amber), `closed` (from 06:00 until opening: the door shows closed, with the next opening and booking for tonight). A part follows the hour through `--lit` / `--lit-core` (the light of lines), `--lasers` and `--room`, never by reading the clock; with no script, or for anyone who asks for less motion, the club is open.
- **Three voices**, from two fonts the site serves itself (`tools/fonts/build.py`; SIL OFL), one size for one job (2026-11-23, the client: too many type styles): **Dial**, Roboto Flex at width 25 with tabular figures, in capitals, for page names (`.t-xl`, very large and hairline), section headings (`.t-l`, `--dial-head`), the closing card's title and numbers (`--dial-num` big, `--dial-num-s` in a row); **Text**, Inter Tight 400 and 500 in sentence case, in five steps: `--statement` (a line said aloud: the artists' quote), `--item` (an item's name, `.t-m`), `--item-s` (a name in a small card or a list of links), `--lead` (the line under a heading, a panel's words, a list's rows) and 16px for everything else; **Label**, Roboto Flex Label (600, width 40, capitals tracked +6%) at 12px for a mark and 13px for an action or a number in a row. A section heading is one to three words, so the Dial never sets a sentence (a preposition or an article holds to its word with a no-break space); one of four words or more falls back to the text face (`.t-l.long`, `headClass()` in `data/format.ts`). Classes `.t-dial`, `.t-label`, `.t-text`; tokens `--f-flex`, `--f-label`, `--f-text`, `--dial-wdth` and the like. Roboto Flex is cut twice: at the optical size of display type for the Dial, at that of small type for the Label (it changes a great deal with optical size). The Dial waits for its own file (`font-display: block`, preloaded) rather than flash up heavy and wide in a stand-in. The club's logo (`Logo.astro`) stays as the club drew it. No monospace, no gradient in a letter, no wide-tracked labels over every block.
- **Shape.** Square everywhere (`--pill` and the `--r-*` radii are 0), 1px lines (`--rule`, `--rule-2`), no shadow under an interface part, no frosted glass: a panel is matte black or smoked (`--smoke`, solid) with one hairline.
- **Buttons and links** (`global.css`, Buttons & links). The main action (`.btn-crimson`, `.btn-cuff`, the header's `.hdr-book`) is red enamel; the second (`.btn-line`, `.btn-silver`, `.btn-frame`) is dark with a hairline round it; a section's way on (`.lnk`) is the dark one, small, with a drawn arrow. The hover is the logo's L, one gesture in two lights (2026-12-01, the client: the old strike "looks like a bug… gaming… more premium", and liked the dark one's hover best). The needle lies along the block's foot, its spur pointing up into it, and its light rises over the face from below (2026-12-01, the client: "from below"). The dark one goes black, the needle in the logo's red; the main one stays red, its enamel deepening to the bordeaux of velvet, the needle in the logo's white-hot core. The header's words have the same (`nav.css`): under the pointer the needle grows on the line under the word and its red rises over it; the current page holds it lit (and on a phone, its place on the line and its row in the menu carry the same needle). The artwork lying down is `--needle-h` (global.css). It comes on as a heavy lamp does: the face and its light fade in over about 0.6 s, the needle grows out from its spur to both sides over 0.9 s, slowing as it reaches its length (`--grow`, an expo ease-out), and it all goes in about half a second. No flicker. The light on the face is a layer of its own (`::before`) so it can fade; the needle is `::after`. Keyboard focus and a press light it the same way and hold it; with less motion the needle doesn't grow, it only fades. A link in running text has a 1px underline that catches the red (`.tl`, and every link in `.prose`).
- **Line art** (`LineArt.astro`, `data/lineart.ts`, `styles/lineart.css`, the illustrator's): the guest's world (the rocks glass with one cube, lit amber from behind) in fine chalk-white lines on black, amber or red only where there is light. It replaces the glossy 3D props and the lily, and stands in wherever a photograph is wrong.
- **Photographs and films are black and white by default** (one grade, `--grade`, so no pink or purple light reaches the page; the pictures lit by the room take colour, next point). It sits on each picture's frame (the shared frames, and whatever element holds an `<img>` or a `<video>`), so a film over its photo and a part's own hover filter end in black and white too; keep lines of light outside a picture's frame. `.ungraded`, or `<Photo grade={false}>`, leaves a picture as it was made; on the day of the new shoot, `--grade: saturate(1)` brings the colour back everywhere. Text never sits on a photo.
- **Not every picture is grey** (2026-11-22, the client's call; `styles/colour.css`): pictures lit by the room's own warm light (the night series, the parties, the bar, champagne, candles, the corridor, the mirrors) are in colour, a touch held back; pictures where red is the light (red smoke, curtains, velvet, the red coat, the red stage, candles, the mask) are black and white with their red kept (the filter `#keep-red` in Base.astro); the rest, the blue, purple and pink neon among it, stay black and white. The lists go by file name: a new picture is black and white until its name joins one.
- **Photographs are cut from the newspaper** (the client's call on 2026-11-22, over the board's clean frames; `styles/cut.css`): a torn side wanders and shows the paper's white fibre along the tear, a cut side is a straight scissor line, and the picture is printed with a fine dot screen. Four tears (drawn by `tools/cut/tear.mjs`) take turns down a page. On the shared frame (`.photo`), the artists' portraits (`.pt-frame`) and the gallery's flat view (`.gxd-ph`); not on pictures that fade into the page, the booking's table sets, the gallery in 3D or the models' stage.
- **Surfaces:** leather (the page), graphite concrete with the formwork's joints and tie holes (`.soot`), the steel field (`.cloth`), blackened steel (`.velvet` / `.plate`). The stone is two small maps laid over a surface's own colour with `background-blend-mode: overlay` (`public/img/concrete/`, made by `tools/concrete.py`).
- **The name:** the club's logo wherever the name is set fine or small (see "The club's logo" below). The home header's giant word, which the film shows through, is our own heavy display cut, as outlines (`src/data/wordmark.ts`, written by `tools/fonts/wordmark.py`): thin letters cannot carry a film.
- **The 18+ door** (`AgeGate.astro`, `styles/gate.css`): two slabs of concrete with the club's whole logo on them: the name across the joint and, in the joint, the glowing sign (the club's own artwork), its needle ten times the name's height. The logo is given all the room above the question and sized to stand whole in it, so the needle never runs through the question; on a phone the name is as large as its longer half, LAND, fits between the joint and the screen's edge. The sign is struck when the door arrives (it catches, falters once, shoots out along the joint; the letters then light outward from it) and breathes after that. The question and the two buttons stand on the home header's own layout (`styles/first-screen.css`), so opening the door does not cut to another picture. "Yes": the sign's light runs the length of the joint and the slabs slide apart in one movement; on an upright phone's home page the two lights come to rest on the edges of the header's gap and the name's halves are carried, shrinking, onto the header's own name; everywhere else they leave with the slabs; then the header's plates and the phone's dock come in. In a wide window under 760px tall the small links (language, privacy) stand in the top right corner, clear of the buttons.
  - The opening is worked out once, at the tap, and handed to the browser as animations of transform and opacity only (Web Animations, no GSAP), so it runs off the main thread and stays even while the page starts up behind it. The comment above `open()` in `AgeGate.astro` has the timeline. The page's own set-up (`scripts/motion.ts`) is done behind the shut door and only let go at "Yes".
  - The light's hand-over: a copy of the header's own line is put into the door's group of lights and added to the door's line (`mix-blend-mode: plus-lighter`), so the cross-fade is exact, with no doubling and no dip; the door's name ends exactly on the header's name (its place and size are measured at the tap, not worked out: the door's halves are moved and scaled onto the header's).
  - Arriving: the line is struck and spreads along the joint, its light reaches the name (the letters come up in brightness where they stand, from the line outward), one band of light crosses the steel, then the question. Every piece is ONE animation of ONE property on its own element (the flicker on the core, the growth on the edge, the breathing on the group): only then does the browser play it off the main thread, which the page's own start-up holds for hundreds of milliseconds in these same seconds. While the door is shut the page behind it does not run, and is drawn only once the arrival is over.
  - The door asks on every page except the three documents (`gate={false}` on the layout, `[legal].astro`): its own «Конфиденциальность» link has to lead to a page that can be read before answering. After the door's own language link the door simply stands (`html.door-still`); no header plates are pictured over it during a page change.
- **Home hero:** the film behind frosted glass. Wide screens: HOTLAND cut clear out of the frost (no line of light across it: the club took it out on 2026-11-20, the phone keeps its gap). Under the name: one line that says what the place is and two buttons; the motto is not in the header. A phone held upright: the line grown into a gap, the film sharp inside it, the name on one line across it.
- **Header:** (fourth take, 2026-11-20) one bar with the club's mark at its centre and three sections either side, the language at the far left and "Book" at the far right; a hairline runs the window's full width along its lower edge; it is clear over the top of a page and smoked once the page scrolls under it.
- **"This one", said two ways:** where you are is the light under the word: in the header (and the phone menu), a lit stretch of its full-width line that glows up into the bar and warms the word (`.hdr-light`), gliding along the line to the new section between pages; in tabs that change what the page shows, a seam of light under the tab (`.tabs-ink`). What you chose (a tile, a chip in a form) is framed in shirt white over its lit seam. Never a filled "selected" state.
- **Sizes:** one sub-title size (`--sub`), section titles `.t-l`; the Label's capitals 11 to 15px tracked +6%, buttons 13px; lines of light 2px, every other line 1px.
- **Black liquid metal** (`public/img/metal/flow-dark.webp`): the footer's club card. Drawn from nothing by `tools/metal/flow.py` (`python3 tools/metal/flow.py out.png <seed> <steepness>`, then saved as WebP at 1920px). It was tried as the field behind the membership cards and taken out the same day: it drew the eye off the cards. That field is now blackened steel, bead-blasted (`.cloth`, `styles/member-cards.css`), the cards' heading inside it; the three cards (Выдержка 12, 18, 25) are brushed steel, blackened steel and polished black, the red seam in a milled channel.
- **No icons:** the 3D icons (stiletto, cherries, lips, key…) are retired (`Icon3d.astro` explains); where something still shows one, the line art takes its place, and until it does the grade shows it in grey.
- **No overline text:** no small caps labels above headings, no breadcrumbs, no rules over titles. A section starts with its heading.
- **Artists' stage** (`ModelsStage.astro`, `styles/spotlight.css`): crisp portraits in a row, the middle one lit, the rest dimmed by brightness only (no blur, no spotlight cone); the name under the light carries the red line.
- **House rules** (`HouseObjects.astro`, home; 2026-12-01, the client: "remove the 1 2 3 4 numbers… the framed square images over the concrete look like an old website"). The brandbook's four objects (envelope, stamp, badge, cloakroom tag) lifted out of their photographs by macOS's subject lifting (`tools/house/lift.swift`, then `tools/house/objects.mjs` → `public/media/<object>-lift.webp`) and laid on the page's concrete with their own shadows, loose, each at its own size, angle and height; the rule's name and words under each, no numerals (About's list lost its numerals too). They settle as the section comes into view, drift at their own pace as the page scrolls, and tilt toward the pointer with a glint across them. Phone: a row to swipe.
- **Phone dock** (`MobileBar.astro`, `nav.css`; 2026-12-01, the client: "only book now, floating, no need for the full footer"): one red «Забронировать» / "Book now" button floating at the foot of the screen; the call-back, WhatsApp and directions cells stay in the code, switched off (`CELLS`).
- **The gallery's lantern** (`GalleryLantern.astro`, `src/lantern3d/scene.js`, `styles/lantern.css`; take v3 of 'gallery' in `data/variants.ts`, the home page's «Галерея», shown since 2026-12-01). The client on the film running sideways through its gate: "perspective, parallax, not this flat thing… webgl, 3d". The same half-frame film (measured as the gate's), stood up as a loop of all eighteen pictures round the brandbook's needle of light, standing on the door's wet stone. The pictures are transparencies lit from inside; the black base lets a breath of red through; the sprocket holes are punched clean through; the edge print is amber (frame numbers, HOTLAND 400). Since 2026-12-01 ("make it 2-3x bigger") the camera stands close, the near frames about two thirds of the screen tall, and the section holds still on the screen for a run of scroll (`--glt-run`, lantern.css) while the loop turns ten frames and the camera rises a little round it; a fast scroll sets the film rippling and the picture fringes; the pointer moves nothing (2026-12-01, the client: "remove the hover effect on the gallery section"; it used to tilt the view and lift the frame under it), and a click on a frame opens the gallery. Light rays, bloom and grain are post passes. Without a graphics card the section holds the gate's film instead, in a room of the same size. Try other framings with `?d= ?fov= ?tx= ?ty= ?tilt= ?roll= ?el0= ?el1= ?rcut= ?rgain=`. To bring the gate's film back: `def: 'film'`.
- **The artists' column, opened** (`Residents.astro`, `src/scenes/residents/scene.js`, built on the column's own scene and assets; the words and cast styled by `styles/residents.css`; take v6 of 'models', shown since 2026-12-01). The client: "still hate the artist section; we liked the concrete 3D model… do something else using that 3D column". Take three's concrete column in its room (the wall with the red seam, the wet floor, the haze, the lamp), and nothing pasted on it: a crack of the needle's red runs down its face, it splits along it, the two halves part and her portrait stands in its heart, big, the red along the broken edges either side and a warm light inside. Between two artists it closes, turns half round (the client liked the turning) and opens on the next; the camera stands close while it is open and steps back while it turns, so the whole column is seen in its room. The words on the left (name, lines, «Познакомиться», the cast); a click on her portrait opens her story. Try other framings with `?d= ?fov= ?ty= ?pull=`. The earlier takes stay in the code (`def` in `data/variants.ts`). Since 2026-12-01 it is a slider (the client: "I love everything, however that needs to be a slider: big buttons, on mobile horizontal scroll plus buttons; the user doesn't need to scroll through everyone to get to the next section"): one screen tall, the page scrolling straight past (`.mco-slider` in `styles/residents.css`; the hidden takes keep their scrolled tracks). The room comes up as the section arrives; the artists change by two big buttons (bottom right; on a phone either side of her portrait), a name in the cast, the arrow keys, or sliding the room sideways (finger, trackpad, mouse held down), the column turning under the hand and coming to rest on the nearest. One step is one close, turn and open (1.6 s); a jump across the troupe closes and turns, is set to her while shut and side-on, and opens on her; the buttons go round the troupe. The scene takes the slider's eased position as given (`set({ pos, direct: true })`) and fetches every portrait once the room is up.
- **The house lights** (`scripts/house.ts`, global.css «The house lights»; 2026-12-01, the client, of a room's foot fading into the concrete: "we hate this kind of going from section to section, do something else"). The page's dark rooms (the hero, the gallery's lantern, the artists' column, the dressing room, the gallery page's walk, the footer's night) say so with `data-room`. Behind the page, in front of the wall, each room's own black is laid where it stands and reaches out over the concrete above and below it, dying away over a third of a screen; and as the rooms take the screen the whole wall goes down to that black and comes up again as they leave. A room's edge is always black on black: no band, no line. It follows the scroll only. A room steps out with `--room: off` (the gallery page's photographs lying flat without motion).
- **No numerals, every light lit from below** (2026-12-01, the audit after the client's "no numbers", "tabs and counters look like a startup" and "from below, as on the buttons and the navigation"). No serial numbers beside names anywhere (the show's six numbers, the club's rooms on About and Membership, the careers roles and steps, a party's lists, the films) and no counters (the gallery page's walk, the films, the club cards' meter on a phone, an artist's story, the booking and application steps; their lines still say how far). Every current thing and every row's hover is lit as the buttons and the header are: under a word, the logo's needle on its side with its red rising (menu tabs, the artists' cast); along a rule, the needle drawn in light (`--needle-line`), struck from its middle, never drawn from the left (rows, the show's chosen number, whose needle grows as its turn runs, a party's current step, the footer's rows, the chosen booking options). The closing invitation stands open, no panel round it; the show's tabs on a phone are names, not framed boxes.
- **The club's cards** (`MemberCards.astro`, `styles/member-cards.css`; 2026-12-01, the client: "cards section full width, no paddings, all red bg; make the cards a bit cooler; cards need their own native border radius, whatever real cards have"). Wherever the cards stand the section itself is the bordeaux velvet, edge to edge on every screen (the home page's panel and the phone's steel are gone), its top and foot straight lines against the concrete, never a fade (the client the same day: "I don't like gradient separation between sections, card section"; the wall's fillers either side stand clear of it). Each card is ID-1 (85.60 by 53.98 mm) with its corners rounded 3.18 mm, 3.715% of its width; metal, with a milled edge (light along the top, shadow along the foot) and its thickness under it. As the page moves each card lies tipped back a little while it is low on the screen and comes square in the middle, and a soft band of the room's light crosses it, finding the club's lily printed over the whole face in clear varnish (spot UV); under a mouse it comes up off the cloth toward the hand.
- **Artists stepping out of their portraits** (`ModelsDepth.astro`, `src/depth3d/scene.js`; the words, cast and room styled by `styles/residents.css`; take v5 of 'models' in `data/variants.ts`, shown since 2026-12-01). The client on the colonnade: "it was 3D before, now it's not 3D at all… try something else completely". One portrait at a time, big, on a two-sided panel of blackened steel standing on a pivot above the wet stone, seen from three quarters, a hairline of steel round its window and its edge. Each artist is cut out of her photograph by macOS's own person segmentation (`tools/artists3d/cutout.swift` writes the masks; `tools/artists3d/masks.mjs` makes `public/media/<photo>-mask.webp`, grey; the page makes the blurred copy itself) and stands a quarter of a metre in front of her picture, her middle a little rounded toward us, a faint warm rim on her edge, her feet and hair over the frame; where she stood, her picture is dark, her shadow. As the page scrolls the camera goes round the panel (she moves against her room), and between two artists the panel turns half round, the next artist on its other face; the pointer takes the camera a little further round. Click her (or her name, or «Познакомиться») for her story. A new portrait needs its mask: run the two tools on it. Try other framings with `?d= ?fov= ?tx= ?ty= ?swing=`. The colonnade (v4) stays in the code: `def: 'colonnade'`.
- **Artists' colonnade** (`ModelsColonnade.astro`, `src/colonnade3d/scene.js`, `styles/residents.css`; take v4 of 'models' in `data/variants.ts`, shown since 2026-12-01). The client on the turning column (v3): "I love this column, but it's like elections: the images are small, the tabs are weird… maybe 2-3 columns… more VIP clubby". So a pillar for each artist, standing in a file into the dark; her portrait set into it, big and square to the camera, in a niche lined with bordeaux velvet and lit from a hidden strip under its lip, within a hairline of steel (a picture set in the stone, not a poster pasted on it). Each pillar is lit from an uplight in the wet floor, as in the client's own picture of the corridor; the club's red seam stands in the far wall, in the gap between her pillar and the next. The section holds still while the page scrolls; the camera walks the file, stepping back between two artists so the whole colonnade is in the picture, then in to the next. On the left her name, two lines, «Познакомиться» (her story) and the troupe as a programme's cast list (no tabs, no numbers). The pointer on her portrait brings her second photograph; on another's, her name, and a click walks there. A phone: her niche big in the upper middle, her words under it, the cast one line that scrolls. No graphics card: her portrait flat in the same place, the next beside it. Try other framings with `?d= ?fov= ?eye= ?side= ?cx= ?cz= ?lamp= ?seam=`. The column (v3) stays in the code: `def: 'column'` brings it back.
- **The 18+ door as a place** (`src/scenes/door/scene.js`, 2026-11-20; a trial, to be judged live). Where the browser has a graphics card and the visitor has not asked for less motion, the door is a scene drawn in three dimensions (three.js, fetched only then: one script of about 0.6 MB and 3 MB of pictures, none of it on the page's own path): two concrete slabs thirteen metres tall, the club's sign in the joint, the name across them in steel made from the logo's outlines, the club's flower standing either side, haze, a wet floor that mirrors it. A first visit comes out of a dark passage as the sign is struck and walks up to the door; a returning visitor (`hl-door-seen` in this browser) finds it standing. "Yes" parts the slabs, someone stands in the light, we go in, the picture fills with that light and gives way to the page (3.7 s on a first visit, about 2 s after). The flat door underneath is untouched and is what everyone else gets: no graphics card (the renderer's name says so, and the scene times three small frames before it shows itself), the scene not there within five seconds, reduced motion, data saving, or any error. The question and its answers are the flat door's own elements, moved into the scene's frame at once, so the door can be answered before the picture has arrived. In the address: `?door=2d` keeps the flat door, `?door=3d` shows the scene even on a slow renderer, `?door=first` plays the first-visit arrival again. Its pictures are made by `tools/door3d`. Not yet measured on real devices: frame rate, and how long the first visit waits on a slow line.
- **The club's logo** (2026-11-20, from the files the club sent: logo for dark and for light ground, sign, flower; the brand book is still to come). It is set as the club drew it, glow and all: `Logo.astro` puts the club's own shapes and gradients into the page (`src/data/art.ts`, written from the club's SVG files by `tools/logo/art.py`; the files themselves are not in the repository). Where it stands: the 18+ door (whole, see above), the member cards (whole; all three, on brushed steel, blackened steel and polished black, carry the version for dark ground), the footer's card and the booking page's card (the sign kept close to the name), the goodbye page (whole, burning low; it comes up while the way back is under the pointer) and the share previews. The phone's home header and the door's letters are the same capitals as outlines (`data/wordmark.ts`, `LOGO`, read out of the club's SVG by `tools/logo/conv.py`), so each letter can light on its own.
  - Two things in the club's logo file for dark ground (`01_Logo Light.svg`) are put right by `art.py`, both checked against the club's own PNG: the file was exported with one decimal place, which put a hard step across the needle and lost the white-hot middle of the reflection at the L's foot. The sign is therefore taken from the club's `Sign Glow.svg` (the same sign, written finer) and the reflection's stop is set back. The top of `art.py` has the details.
  - The home header's giant word is still our own lettering, not the logo. If the brand book does not allow a second lettering of the name, that word is the place to change.
- **The sign where room is short** (`Logo.astro`, `sign`): `full` is the whole needle, five capitals above the name and five below (the door, the member cards, the goodbye page). `tight` stays within about a capital of the name, where a line is set close under it (the footer's card, the booking page's card). `short` is whole for two capitals each way and gone by three, for the name in a plate, where it breaks through the plate's edge; no page sets it at present (the header's plate carried it until the flower took its place). The fades are two masks in `Base.astro` (`#hl-short`, `#hl-tight`).
- **The header's emblem is the club's glowing flower** (2026-11-20, the club's wish; `Flower.astro`, the club's own "Flower Glow" artwork from `data/art.ts`): the lily and its glow at the bar's left end and in the phone menu, the way home. It stands free, with no plate and no rim, as the club's picture of it does; a soft patch of the page's black lies behind it, unseen on black, so that over a photograph it still stands on dark. It is 60px tall in the bar (48px on a phone). With the wide name plate gone the bar's tightening steps (`nav.css`) begin 110px later: the Russian bar, the longer of the two, has at least 40px to spare at every width from 900 up (swept in 4px steps).
- **Favicon and touch icon:** the same flower on black, so the tab and the page carry one mark. `tools/icon/icon.mjs` writes `public/favicon.svg` from `src/data/art.ts` and rasterises `apple-touch-icon.png` from it. The flower also stands tall and faint on the door's wall, at its left edge, as the club's own sheet sets it.
- **The closing invitation** ("Your table is waiting", `Footer.astro`, at the foot of every page that does not end in its own form): one card on the page's column. Its words stand in one stack on the left, the title at the card's head, the line and the two buttons at its foot; beside them, drawn in chalk on lacquer, a guest in a dark suit by his table, its lamp lit amber, and between them the logo's needle as a seam of red light in the back wall (LineArt `guest`): when the card comes into view the pen draws it, the needle is struck, then the lamp comes on, and the needle breathes slowly after (still, and whole, for anyone who asks for less motion). A phone: the drawing on top, the two buttons the card's width. The page's concrete runs on under the card to the footer's own black. Everything in it is sized by the card's own width, so the title fits its half in both languages at every width. (It was the hall edge to edge and dimmed, a "your table" tag pinned on it just over the title, and the line and the buttons alone in the far third of the page.)
- **Careers** (`pages/[lang]/careers.astro`): three parts. The title with the two ways to apply; straight under it the five roles as picture cards (each opens the application with its role chosen; the pictures are the gallery's, each drawn larger than its frame round its lit middle, `shots` in the page; a phone has them two to a row with the hall as a wide card); and how applying goes, as one card of the closing invitation's kind (`.cta-card`): three steps, when the club answers, the two buttons, and the dressing room's mirror with its free chair beside them.
- **A phone's home header has no buttons of its own** (2026-11-20): a "Book" is always on a phone's screen already, the dock under the thumb (under 900px wide) or the bar's own button on a phone held sideways, and with the header's "Book a table" there were two on one screen. So under 900px wide, and on any screen held sideways and 500px tall or less, the header is the name, the film and one line of words. On an upright phone the gap with the film runs 70px further down for it; where the big word stands on one line, the word is placed lower, with the free room split two to one again. The dock's "Book" is always the main button, the cuff (it used to go quiet while the header's was on screen). From 900px up the header keeps its two buttons.
- **Building blocks:** `Header`, `Logo`, `Flower`, `PageTitle`, `PosterCard`, `MemberCards`, `Photo`, `AgeGate`.

Media from earlier design rounds is kept in `_unused/` (ignored by git, not published).

## Before launch (TODO)

- [ ] Where bookings go: the e-mail or the CRM for `secrets.php` on the hosting. Until then a request waits in the
      outbox and the guest is offered WhatsApp
- [ ] The club's real WhatsApp, Telegram, VK and mail (`src/data/site.ts`)
- [ ] The nights: real names, dates and posters (`src/data/cms/events.json`)
- [ ] Photos and films: made for the site; the club's own shoot replaces them when there is one
- [ ] The legal texts read by the club's lawyer
- [ ] On opening day: `SITE_URL=https://hotland.su npm run build:prod` instead of `build:club`, so search engines may come
      in; then the site is added to Yandex Webmaster
- [ ] This repository made private once the club's hosting serves the site
- [x] Logo and icons, link preview, fonts on the site itself, cookie notice, Yandex Metrika with its goals, security audit
      (22 December 2026)
