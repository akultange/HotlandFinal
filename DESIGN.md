# HOTLAND · the site, from the brandbook

The club's brandbook (HotLand.pdf, 2026-11-30: fifteen slides, the logo files, the objects) made into a website.
This file is the reasoning: what each part of the brandbook becomes on the site, and the rules that follow. The code
says the same in its own comments.

## One gesture, one secret

The whole brandbook comes from a single gesture: dark matter (concrete, black steel, velvet) with a **rupture** in it,
and light coming from inside. The logo is that gesture (the L of HOTLAND is a crack of red light), the entrance is that
gesture (a crack running down the door and across the black floor), the business card has it (a red hairline through
the L). And there is one thing you only see up close: **the lily**, embossed in the ice, pressed into the wax, inlaid in
the concrete table. The brandbook calls it the club's secret symbol.

So the site works with two moves and nothing else:

1. **The rupture is the club's own.** The door at the start, the first screen and the artists' column open from a
   crack of red light. The pictures do not (2026-12-01, Luka: the two red lines that split every picture open were
   "bad"): a picture hangs on the wall in the dark and its lamp comes on, the dark sliding down off it from its top
   edge; a page change is the house lights going down and coming up. The red stays where it means something: the
   logo's L, the door, the line struck along a button's foot or a chosen row.
2. **The lily rewards attention.** Never decoration at full volume. It is the site's sign for "yours": the favicon,
   the seal on a sent request, the mark on a list, the one thing that glows when you find it at the foot of the page.

## The house's objects are its interface

The brandbook shows objects: a cloakroom tag, a stamp, an envelope sealed with wax, a business card, a badge, a
brooch, a lighter, two cocktails, an apron's metal plate, a concrete table. On the site each one does the job it does
in the club:

| In the brandbook | On the site | Where (built) |
|---|---|---|
| The cover: the logo on concrete, the lily small at its foot | The home page's first screen: the wall with the steel logo; as the page moves on, the needle runs the wall's height, the wall breaks and its halves part onto the film | Hero.astro (take v4), hero.css |
| The entrance with the rupture in the floor | The 18+ door (three dimensions), and About's entrance print | AgeGate.astro, src/scenes/door; about.astro |
| The reception: marble, iron lattice, the lily on the desk | About: where the door is | about.astro (.ab-entry) |
| Logo with glow, on dark and on light | Header, the first screen, the cards, the footer's card | Logo.astro (tone "steel", tools/logo/steel.py) |
| Logo without glow | Small sizes (`sign="none"`) | Logo.astro |
| Graphic element I: the rupture | The first screen's opening, the needle's seams (the current link on a desktop, a print under the pointer; not on a phone's header since 2026-12-01: "extra") | global.css (--seam-glow), hero.css |
| Graphic element II: the lily | Favicon, list marks, the cover's corner, the cloakroom tag | public/favicon.svg, global.css (.lily-list), brand.ts (LILY_MARK) |
| Steel gradient | The logo, the door's name, large figures (dates, times, prices, numbers) | global.css (--steel-grad, the figures' rule), Base.astro (#g-steel) |
| Bordeaux, red | Velvet: membership, the footer's card, the tag; red: the one colour of action | global.css (--velvet, .cloth), member-cards.css, footers.css |
| Concrete texture | The ground of every page: a wall that travels as the page scrolls, the lily cast in it, a lamp swinging over it; between sections, the club's line in light and the needle with its steel (The wall, below) | Wall.astro, wall.css, tools/wall; WallWords.astro, WallMark.astro |
| Tenor, in capitals for headings, as written for text | Every word on the site, measured so the big names always fit | fonts.css, tenor.ts |
| Cloakroom tag (number 105) | A sent booking: the tag, drawn in steel, with the guest's own number, swinging on its rod over velvet | CloakTag.astro, booking/thanks.astro, Book.astro |
| Stamp | "Принята", stamped in red on the thanks page; house rule II (no cameras) | booking/thanks.astro, HouseObjects.astro |
| Envelope with a wax seal | House rule I: the phone sealed till the end of the night | HouseObjects.astro |
| Business card | The footer's card, lying askew on velvet (a hidden take now: the footer is the club's bill over its steel name, FooterGrid.astro: five columns over the letters, the night's hours in the letters' steel and the red button over the red L, 2026-12-01) | FooterCard.astro, footers.css |
| Badge | House rule III (your own manager); careers, beside the application | HouseObjects.astro, careers.astro |
| Brooch | Not placed: membership keeps its drawings (the card, the cuff), as the club prefers them (2026-11-30) | |
| Apron with a metal plate | «За кулисами» on Вакансии and О нас: the apron hangs in the dark beside the four points of what the club gives its team (2026-12-11) | Backstage.astro, backstage.css |
| Cocktails, the concrete table, the lighter | Not placed: the bar's page keeps its drawings (the glass, the cloche, the cigar), as the club prefers them (2026-11-30) | |

Where the site already had a drawing (the line art: the bar's glass, the kitchen's cloche, the cigar, the member's
card and cuff), the drawing stays: the club prefers them to the brandbook's photographs there (2026-11-30). The
brandbook's pictures go where there was none.

The torn newspaper frames (the client's call of 2026-11-22) came before the brandbook; they are kept, switched off:
`<html class="torn">`, or `?torn` in the address (styles/cut.css).

## One language (Gio's note, 2026-11-30: "nine styles mixed: make them click")

Everything the site shows is one of two things, and each has one way of being shown:

- **An object on the wall.** A club object, a drawing, a photograph that isn't of the night: cut clean, a hairline
  of steel round it (`--edge`), its shadow on the concrete (`--on-wall`). A drawing is drawn on the wall itself, no
  plate (2026-12-01: "remove the black background, it doesn't fit our branding"), its line pale steel, its only light
  the needle's red. Velvet lies only under what is precious: the club's cards, its business card, the cloakroom tag.
- **A room you look into.** The film behind the door, the Афиша's posters, the artists' room with the pillar, the
  show, the gallery's lantern, the membership velvet on the home page, the parties' stage, the dressing room of the
  casting call, the footer: full-bleed, and it meets the wall through the house lights (scripts/house.ts: the wall
  goes down to the rooms' black as one takes the screen), never in a hard edge. The night's photographs and films
  are lit figures on black, so they hang in rooms, never on the concrete (2026-12-01, Luka: "black cards on top of
  concrete … feel off from our branding"): no frame, and their black is the room's own, #0e0d0d, baked into the
  files (tools/grade/floor.sh), so nowhere is there an edge. (Tried and dropped the same morning: keying them by
  their own light onto the concrete, which lost every black glove and dark curl, and lifting their black live with a
  blend, which cost every frame.) The inner pages follow the same day: the entrance and reception on О нас, the
  hookah lounge on Меню, the roles on Вакансии, a party's own pages, the booking page and the Афиша page's night in
  four acts (NightActs.astro: each act its own scene and film on one stage) are rooms (`.pic-room`, global.css).
  A picture's floor there is the room's black, never the page's: the photographs' lightening veil (`.photo::after`)
  takes the room's colour in a room (it had lifted the hookah lounge's black to the page's grey, a box in the dark),
  and the films are tagged with the sRGB curve, as the pictures are, so an iPhone shows their black as the room's.
- **A list of the club's rooms** stands beside the rooms drawn, not photographed (2026-12-01, Luka of the hall's
  photograph there: "this media feels off; maybe the same linear illustration"): on Членство, on О нас and in the
  booking window's first step, one drawing from the line-art set for each item, all in one place on one floor; the
  item under the pointer or the keyboard, or the one chosen, brings its drawing up and the pen draws it in again
  (RoomArt.astro). On a phone each room is a card of its own instead (below).

**A set on a phone is a row of cards to swipe** (2026-12-01, Luka of the framed cells two to a row: "these buttons
are disgusting"; of the rooms' drawing taking turns over their list: "no one will get that you need to hover titles"):
the show's numbers, the parties' scenes, the night's four acts, the club's rooms on Членство and О нас. One item to a
card, its picture or its drawing over its name (the heading's spaced capitals, over the line of light, struck as the
card comes to the front) and its words; the next card waits at the screen's edge, standing back in the dark, its words
not shown; under the row one short hairline for each card, the one in front long and white, each a way to its card.
A swipe or a tap brings the next; its film plays, or the pen draws its room in, once it is in front (scripts/rail.ts,
styles/rail.css). Never framed cells, never a list to hover: a computer keeps its own list beside the picture.

Where a computer's list takes its turns by itself (the show's numbers, the parties' scenes, the night's acts), the
time to the next is a point of light running along the chosen one's rule from left to right, white-hot with the
needle's red round it, the rule lit behind it: a fuse burning toward the next (global.css, run-light; 2026-12-01, Luka
of the red dot that grew from the middle of the rule: "this loader feels off"). Once a guest chooses, the rule simply
carries the line of light, struck from its middle. A row that answers the pointer without being a link keeps the
arrow (О нас's rooms: the text cursor over a name looked broken).

The casting call (the dressing room, on the home page, Артистки and О нас) on a phone: under the call and its words,
the roles are one list under its own name («Кого мы ищем»), a row to each across the column, the name and the steel
arrow at the row's end, steel hairlines between them; a row opens the application with its role chosen. Under them
the two ways to apply share one line: «Заполнить анкету» in red across the column, and Telegram as its mark alone in
a square at the end (2026-12-01, Luka of the roles two to a row with ragged arrows and the two buttons of an odd
width under them: "ui ux wise this sucks"). A computer keeps them as words over the room's dark half. Since
2026-12-11 (Gio: "primary learn more, going to a separate page; second button apply") the two buttons, on every
screen, are «Подробнее» in red, to Вакансии, and «Заполнить анкету» beside it, which opens the application where
you are; on a phone they share the line. Telegram stays on Вакансии and in the application.

Вакансии ends as every page does, with the closing invitation's card: the words and, drawn on the wall beside them,
the club's door ajar with its red light coming out (2026-12-01: it was a photograph of a sign plate on warm concrete,
"doesn't fit our branding"); the form's three steps are one line with a point for each, the first lit. Between the
roles and that card (2026-12-11): «За кулисами», a room where the brandbook's apron hangs in the dark beside four
points, each a name and one line under a steel hairline (also on О нас, before the casting call, so its last two
rooms run from backstage into the dressing room); then «Вопросы и ответы» on the wall, two columns of questions that
open in place, the open one's rule carrying the line of light. What the club gives and what people ask, never a
promise of pay or hours: those are said in person.

On a phone the foot of the screen is the booking (nav.css, Phone dock): the header's twin, the same black edge to
edge with its hairline along the top, «Забронировать» in the header's white capitals, and Safari carries the black
on below it (2026-12-01, Luka of the red enamel it was for a morning: "this red footer screams too much; like the
header, or the grey concrete"; the concrete is ?dock=stone, the red ?dock=red, while he chooses). At its left the
call, the phone drawn in white, and between the call and «Забронировать» the logo's own L standing as a seam of its
red light, its spur pointing to the booking, as the L glows in the header's name (the call had been a square of
black in the red bar, which sat in it like a hole; Luka: "still feels off, be creative"). There are never two ways to book in sight: while the page's own (a red «Забронировать», a room's link)
is on screen, or its own main action in red, the bar steps down (Luka: "two book buttons on one screen"); and while
you type.

The last screen is the footer, whole, on a phone too (2026-12-01, Luka: "at the last point when you scroll you must
see the whole footer"): the night on one line, the eight pages in three columns, the ways to reach the club as words
in a line, the address with its way there, the print, and the name taking what is left (footers.css).

Words on the concrete read in any light (2026-12-01, Luka: "text is not that visible"): the long reading a step
whiter (`--fg-2`), a soft dark halo round every letter of the page (inherited from `main`, never on buttons or the
steel figures), and the wall's lamp gentler at its heart (wall.css).

One ground: the wall's concrete under every section (the footer and the closing card are that concrete a shade
deeper; the sections that were graphite keep only the client's bullet holes). One gesture for pictures: the light
comes on from above. One gesture for what you press: the line of light struck along its foot, from its middle, never
past its edges (buttons, tags, a row, the artists' steel keys). A button's words stay still under it: from
2026-12-01 each letter lifted in a shallow arch as the light passed under it (Luka's pick from three); the client
asked for no text jumping on buttons on 2026-12-10, and it was taken out.

## The door and the first screen

The 18+ door carries the brandbook's cover: the concrete, the logo, the needle (three dimensions where the browser
can, flat where it can't). Behind it is the club itself: the film across the screen, and the steel logo lands on it,
its sign striking as the door's did, where the door's name stood; the line and the two buttons where the door's
question was (Hero.astro, take v5). The cover is the door's, so it is never shown twice (take v4, the wall that
opened a second time on scroll, read as a second loader and stays in the code, switched off).

## The wall (Gio, 2026-12-01: "I like the concrete, but it's too static: a pattern, animation on scroll, fillers")

The ground was one picture held still behind the page. Now it is a wall in a room, and it moves only with the page:

- **The stone travels.** The brandbook's concrete, cut into an endless evenly lit strip (tools/wall/stone.mjs), slides
  at about half the page's speed: what is on the page hangs in front of it.
- **Black, lit as black stone is lit** (2026-12-05, Gio: "almost black concrete, not a grey one, it feels more
  premium", then "darker more, black concrete like this", the art director's graphite basalt). Black is not a darker
  grey: the basalt is black in its hollows and graphite where the light catches it. A strip only taken down in tone
  (to about 24 of 255, from about 61) still read as a grey veil without one black in it. So the strip's grain is read
  as relief and lit from above (tools/wall/stone.mjs): broad faces turned to the light or away, fine grain on them,
  the hollows at 0, the faces up to about 40, the whole at about 14. The 18+ door went the same way: its 3D concrete
  at 0.06 of its colour, its relief twice as deep and a little sheen, so the lamp shows the grain as graphite and the
  pores as black (src/scenes/door/scene.js, `DARK`; `?d3k=` tries another); its posters drawn again from it; the flat
  door's light at a little over a quarter of what it was, the goodbye page's likewise.
- **The lily is cast in it.** A wide lattice of the secret symbol pressed into the concrete (tools/wall/cast.mjs):
  almost nothing in the dark, clear where the light falls. Still never decoration at full volume. On a phone the
  lilies keep to the screen's edges, half on it, the two edges taking turns down the wall: the lattice's middle column
  ran behind every card and drawing (2026-12-01, Luka: "feels out of place, move it somewhere else").
- **A lamp swings.** One cone of white light from above the screen crosses the wall from side to side as the page
  scrolls, and the stone in it is lit as stone is (its grain comes up). The room's own light, the glow from above and
  the dark corners, stays as it was.
- **Between sections (the home page)**, taking no room: the needle, small, with a hairline of steel drawing out from
  it to both sides. (The club's line thrown on the wall came off on 2026-12-01: "extra".) The needle is the only red
  on the wall.
- **Between two rooms that would meet edge to edge** (the gallery's lantern, then the artists' column): an interlude,
  a third of a screen of the rooms' own black with the same needle and steel at its middle (Interlude.astro). Each
  room goes down into that black over its last stretch, so the loop sinks into the dark, the seam of light is
  struck, and the column comes up out of it (2026-12-01, Luka: "this transition feels off … cutty and sharp").

Nothing runs by the clock, nothing follows the pointer; with reduced motion the wall simply stands, lit.

## Type

Cormorant Garamond for what is named, Manrope for what is said (since 2026-12-14; one sheet, styles/typeset.css,
loaded last, sets every role; data/overlines.ts holds the overlines' words). Words are set as written; capitals are
rationed to the small words that point, so the eye reads the order before the words:

- **Overline** (over a section's heading: what the section is, «Ближайшие вечера», «Труппа»): Manrope SemiBold,
  12px, capitals spaced .22em, steel, after a short hairline; 18px over its heading (14 on a phone). One per section,
  never over a page's name.
- **Display** (a page's name): Cormorant Light, the largest size on the page; the page's second line under it in the
  serif's italic.
- **Heading** (a section): Cormorant Regular, a step down; its quiet half in the italic, a shade dimmer.
- **Name** (a night, an artist, an occasion, a menu's group, a dialog's step): Cormorant, between heading and text.
- **Item** (a rule, a room, a role, a question): Manrope SemiBold, 16–18px, as written.
- **Lead** (the line under a heading): Manrope Light, 17–20px. **Text**: Manrope Regular, 15–16px, generous leading.
- **Capitals**, only: the overline, the label (a fact's name, a step), the button, the header's pages, the wordmark's
  tag. Never a heading, a name, a sentence or a unit.
- Figures are always the sans's lining figures; large ones (hours, dates) are steel: the brandbook's gradient in the
  letter.

## Colour

From the brandbook's own swatches and files:

| | |
|---|---|
| Concrete | #0d0d0d to #2d2d2d, and the texture itself; on the page, black lit as stone (#000 in the hollows, about #282828 on the faces, 2026-12-05) |
| Text | #ececed |
| Steel | gradient #dcdfe0 · #c4c9cc · #acb3b7 · #949ca2 · #a7aeb3 · #b5bcc1 · #8d979d; flat #a7aeb3 for quiet text |
| Bordeaux | #3e0005 |
| Red | #9f0d14 |
| The glow | the logo's own: #fff1d5 at the core, #ff6c62, #d46165, #250409 at the edge. Light only, never text |

## Motion

Slow and heavy, like the door. The door's rupture opens from a line; a picture's lamp comes on from above; light
strikes (catches, falters once, holds); steel catches a passing highlight. Nothing bounces. Everything respects "reduce motion": then the page is simply there.

## Speed (2026-12-01, Luka: PageSpeed 41 on phones, 55 on desktop, "it lags so much")

What the page must not do again, and why:

- **No `:has()` asked of `html` or `body`**, and no rule whose subject is any element at all (`:where(:has(> img))`).
  The browser re-asks such a rule at nearly every change anywhere on the page and restyles all of it: some 3,000
  elements, dozens of times while the page loaded. A state the whole page needs is a class on `html`, set by the
  script that knows it (`has-gate` from Base.astro, `gate-out` from AgeGate.astro, `.mbar.is-typing`).
- **No filter that changes nothing.** The page's picture grade is `none`; a part that wants a grade sets `--grade`
  on its own frame (colour.css).
- **3D only on a graphics card** (scripts/gpu.ts, and the same test in the head for the door's files, kept for the
  tab): software renderers, PageSpeed's own browser among them, get each room's flat stand-in and fetch nothing of
  the scene. The rooms draw at most 1.6 million pixels, step down where frames come slow, and compile their shaders
  before their first frame.
- **Nothing heavy behind the shut door:** the hero film waits for someone to be there and is held unseen until the
  door opens; the door's question is in the page in its final frame from the start.
- **What a window shows waits in a `<template>`** until the window opens (the booking window's drawings).
- **A picture used as a CSS mask or background loads with the first screen**, wherever it is: give it the class
  that says it is near (`.hob-obj.is-set`) before it gets the picture. The membership cards' finishes (the brushed
  steel and the brandbook's concrete, a quarter of a megabyte) come once the cards are a screen and a half away
  (`.vfield.is-near`, MemberCards.astro).
- **The wall's stone waits behind the shut door** (`html.wall-go`, set by AgeGate.astro once the page has loaded,
  or the door opening): the door is all a first visit sees, and the door's pictures and words have the line to
  themselves (2026-12-08, Luka: "fast on phones as well").
- **A phone gets only the middle of the wall's strip** (stone-p.avif, 480px across or less): the strip is never
  narrower than 1200px and a phone sees its middle, so it gets those pixels of the 2x strip and nothing to the
  sides, 200 KB where the whole strip was 500 (tools/wall/stone.mjs, wall.css). Re-render the stone and this file
  is re-cut with it. The phone's menu, booking window and casting form lay the same picture, at 720px (two fifths
  of the whole strip's 1800): the same stone at the same sharpness, nothing more to fetch.
- **A 3D room sets itself up at calm moments** (scripts/place.ts: `afterDoor`, `calm`, `slowLine`): nothing of it
  before the 18+ door has gone and the page has loaded; each heavy step (its pictures sent to the graphics card,
  its effects built, its first frame) waits for the page to be still, or as long as the room can wait before it is
  seen; its pictures come at low priority. The artists' room starts three screens off on a fast line, a screen and
  a half on a slow or metered one (2026-12-10: a room set up mid-scroll froze a phone for a sixth of a second).
