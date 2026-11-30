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

1. **The rupture reveals.** Nothing on the site simply fades in. It is uncovered through a slit of light that opens:
   the door at the start, the first screen, the pictures, the move from page to page. Always the same gesture, always
   the same red at its edge.
2. **The lily rewards attention.** Never decoration at full volume. It is the site's sign for "yours": the favicon,
   the seal on a sent request, the mark on a list, the one thing that glows when you find it at the foot of the page.

## The house's objects are its interface

The brandbook shows objects: a cloakroom tag, a stamp, an envelope sealed with wax, a business card, a badge, a
brooch, a lighter, two cocktails, an apron's metal plate, a concrete table. On the site each one does the job it does
in the club:

| In the brandbook | On the site | Where (built) |
|---|---|---|
| The cover: the logo on concrete, the lily small at its foot | The home page's first screen: the wall with the steel logo; as the page moves on, the needle runs the wall's height, the wall breaks and its halves part onto the film | Hero.astro (take v4), hero.css |
| The entrance with the rupture in the floor | The 18+ door (three dimensions), and About's entrance print | AgeGate.astro, src/door3d; about.astro |
| The reception: marble, iron lattice, the lily on the desk | About: where the door is | about.astro (.ab-entry) |
| Logo with glow, on dark and on light | Header, the first screen, the cards, the footer's card | Logo.astro (tone "steel", tools/logo/steel.py) |
| Logo without glow | Small sizes (`sign="none"`) | Logo.astro |
| Graphic element I: the rupture | The first screen's opening, the needle's seams (the current link, the dock, a print under the pointer) | global.css (--seam-glow), hero.css |
| Graphic element II: the lily | Favicon, list marks, the cover's corner, the cloakroom tag | public/favicon.svg, global.css (.lily-list), brand.ts (LILY_MARK) |
| Steel gradient | The logo, the door's name, large figures (dates, times, prices, numbers) | global.css (--steel-grad, the figures' rule), Base.astro (#g-steel) |
| Bordeaux, red | Velvet: membership, the footer's card, the tag; red: the one colour of action | global.css (--velvet, .cloth), vip.css, footers.css |
| Concrete texture | The ground of every page: a wall that travels as the page scrolls, the lily cast in it, a lamp swinging over it; between sections, the club's line in light and the needle with its steel (The wall, below) | Wall.astro, wall.css, tools/wall; WallWords.astro, WallMark.astro |
| Tenor, in capitals for headings, as written for text | Every word on the site, measured so the big names always fit | fonts.css, tenor.ts |
| Cloakroom tag (number 105) | A sent booking: the tag, drawn in steel, with the guest's own number, swinging on its rod over velvet | CloakTag.astro, booking/thanks.astro, Book.astro |
| Stamp | "Принята", stamped in red on the thanks page; house rule II (no cameras) | booking/thanks.astro, HouseObjects.astro |
| Envelope with a wax seal | House rule I: the phone sealed till the end of the night | HouseObjects.astro |
| Business card | The footer's card, lying askew on velvet | FooterCard.astro, footers.css |
| Badge | House rule III (your own manager); careers, beside the application | HouseObjects.astro, careers.astro |
| Brooch | Not placed: membership keeps its drawings (the card, the cuff), as the club prefers them (2026-11-30) | |
| Apron with a metal plate | Careers (still to place: the badge stands there now) | |
| Cocktails, the concrete table, the lighter | Not placed: the bar's page keeps its drawings (the glass, the cloche, the cigar), as the club prefers them (2026-11-30) | |

Where the site already had a drawing (the line art: the bar's glass, the kitchen's cloche, the cigar, the member's
card and cuff), the drawing stays: the club prefers them to the brandbook's photographs there (2026-11-30). The
brandbook's pictures go where there was none.

The torn newspaper frames (the client's call of 2026-11-22) came before the brandbook; they are kept, switched off:
`<html class="torn">`, or `?torn` in the address (styles/cut.css).

## One language (Gio's note, 2026-11-30: "nine styles mixed: make them click")

Everything the site shows is one of two things, and each has one way of being shown:

- **An object on the wall.** A photograph, a poster, a club object, a film, a drawing: cut clean, a hairline of
  steel round it (`--edge`), its shadow on the concrete (`--on-wall`). A drawing is an engraving on a plate of
  blackened steel (`--plate-steel`), its line pale steel, its only light the needle's red. Velvet lies only under
  what is precious: the club's cards, its business card, the cloakroom tag.
- **A room you look into.** The film behind the door, the artists' room with the pillar, the dressing room of the
  casting call, a detail page's band: full-bleed, and it meets the wall softly (a fade), never in a hard edge.

One ground: the wall's concrete under every section (the footer and the closing card are that concrete a shade
deeper; the sections that were graphite keep only the client's bullet holes). One gesture: every object opens from a
line of the needle's light down its middle, the rupture, as the door does and as a page change does.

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
- **The lily is cast in it.** A wide lattice of the secret symbol pressed into the concrete (tools/wall/cast.mjs):
  almost nothing in the dark, clear where the light falls. Still never decoration at full volume.
- **A lamp swings.** One cone of white light from above the screen crosses the wall from side to side as the page
  scrolls, and the stone in it is lit as stone is (its grain comes up). The room's own light, the glow from above and
  the dark corners, stays as it was.
- **Between sections (the home page)**, taking no room: the club's line, «Только между нами», thrown on the wall in
  light and sliding as the page passes; and the needle, small, with a hairline of steel drawing out from it to both
  sides. Never two of a kind in a row. The needle is the only red on the wall.

Nothing runs by the clock, nothing follows the pointer; with reduced motion the wall simply stands, lit.

## Type

Tenor Sans, one weight, as the brandbook sets it. Hierarchy comes from size, case and spacing, never from weight:

- **Display** (a page's name): capitals, spaced .16em, the largest size on the page.
- **Heading** (a section): capitals, spaced .12em.
- **Item** (a card, a room, a rule): Tenor as written, a step up from the text.
- **Label** (dates, prices, buttons, small facts): capitals, small, spaced .2em.
- **Text**: Tenor as written, generous leading.
- Large figures (dates, prices, numbers on cards and tags) are steel: the brandbook's steel gradient in the letter.

## Colour

From the brandbook's own swatches and files:

| | |
|---|---|
| Concrete | #0d0d0d to #2d2d2d, and the texture itself |
| Text | #ececed |
| Steel | gradient #dcdfe0 · #c4c9cc · #acb3b7 · #949ca2 · #a7aeb3 · #b5bcc1 · #8d979d; flat #a7aeb3 for quiet text |
| Bordeaux | #3e0005 |
| Red | #9f0d14 |
| The glow | the logo's own: #fff1d5 at the core, #ff6c62, #d46165, #250409 at the edge. Light only, never text |

## Motion

Slow and heavy, like the door. A rupture opens from a line; light strikes (catches, falters once, holds); steel
catches a passing highlight. Nothing bounces. Everything respects "reduce motion": then the page is simply there.
