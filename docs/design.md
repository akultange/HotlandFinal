# The design

The site is one noir comic: a black page, drawings in white ink, one red. Nothing on it belongs to another style. The rules
below keep it so.

## The idea

Night, rain, a lit door. Everything the site shows is drawn: the street before the club, its rooms, its residents, its
parties. What the night leaves on the wall, cracks and her lipstick, is the ground they stand on.

**The drawings are loud; everything set round them is quiet.** Titles, words, buttons, labels and bars are upright, straight
and flat. No slanted shapes, no glow round a control, no frames at an angle: those make a game of it, and this is a club.

## Three inks

|       |                                                                                                                                         |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Black | `--ink #050505`: the page, and the black in every drawing, so a drawing has no edge                                                     |
| Paper | `--paper #f2efea`: lines, words. Long reading a step under it, `--fg-2`, `--muted`                                                      |
| Red   | `--red #e3160b`: lipstick, neon, velvet. `--red-plate` under words, `--red-lit` for a light and for small words, `--red-deep` in shadow |

Her stroke is also the only line beside a name that can be chosen (`.lip`, `src/styles/controls.css`): it is drawn in under
the pointer, stands whole under the name chosen, and where a film runs it is drawn as far as the film has come, over a dry
trace of itself. A list of such names has no dividers.

There is no grey area and no gradient: a tone between black and white is drawn, with hatching. Red has three meanings, and
only these: the main action (one red button to a view), what is chosen or current (her stroke under it), and the light in a
drawing.

## Type

One family in two widths (`src/styles/type.css`). Titles in Sofia Sans Extra Condensed, the heaviest weight, capitals, printed in worn
ink; everything else in Sofia Sans as written; labels and buttons in its small spaced capitals. One size leads in every section, one
line follows it, then the action. Chinese is set in the reader's own system face.

## The ground

Black. A section has at most two marks at its edges, half off the screen, never under words and never across the first
screen's drawing: a crack that spreads as it comes into view, or a print of lips, a smear, put on as it was made
(`Mark.astro`, `src/scripts/marks.ts`; how a mark stands: `src/styles/ground.css`). Two marks of one kind don't follow each
other, and the same print is not used twice on a page.

## Drawings

Every picture on the site is a drawing by one hand: a photograph put through the ink program (`tools/ink`,
[content.md](content.md)) or drawn in code (`src/scenes`). They stand straight on the black without a frame, and where one
meets words its edge is closed by hatched shade (`.shade`). Only a strip that tells a story has thin rules between its
panels (`.is-ruled`).

- `Spread` is a drawing beside words, `Vista` one as wide as the screen with words over it, `PosterCard` a night's poster,
  `PageTitle` a page's opening.
- Some of them move (`src/data/films.ts`): a drawing brought to life, its smoke, its lamps and its faces a little on the move,
  or a filmed shot drawn picture by picture in the same ink. It plays while it is on the screen.
- What a drawing says in words is in its description (`alt`), and nothing is written inside it.

## Motion

Drawings are hatched in, in nine steps, as a pen would fill them; titles are struck once, as type is; her stroke is drawn
under what is chosen. That is all that moves by itself, except the first screen and the drawn films. Only transforms,
opacity and masks move, and nothing waits for them: words are readable at once. Asked for less motion, everything is simply
in its place and the drawings stand still.

## The way in

The preloader goes by itself, once a visit. One drawing: she holds a key in her red lips, lets it go, and it swings on its
chain, while her lipstick is drawn across under it, as far as the page is ready. Then the key's ring opens on the page and the
drawing grows about it until one stands in the page: the key carries the whole move, and nothing is hidden in a dark moment
between. A press, a key or a turn of the wheel leads in at once (`Preloader.astro`, `src/scripts/preloader.ts`).

The 18+ question comes after it, over the page: a card of paper with her kiss on its edge. It has to be answered. «Yes» is
kept in a cookie for a year, and the guest is not asked again (`AgeGate.astro`, `src/scripts/age.ts`).

## The first screen

A splash panel drawn in code (`src/scenes/hero`): the street in the rain, a man with his back to us, the club's door. No
picture is loaded for it but one still, for a visitor without scripts or with less motion. It begins when the preloader
opens; lightning, neon, rain, passers-by and the smoke of a cigarette run at twelve drawings a second; as the page moves
on, the street steps closer to the door. It can be stopped from the keyboard.

## Controls

A button is a flat rectangle: red for the main action, a paper line round it for the second (`src/styles/controls.css`).
Links in a line of text have a scratched line under them. Under the pointer a red button is lit and a line one is filled; on
a phone nothing depends on hovering. A window (booking, a question, an application) is a sheet of paper with black words.

## For everyone

Every control can be reached and worked with a keyboard, and shows it by a red line round it. Windows keep the focus and give it back.
Words keep at least 4.5:1 against what is under them. Every drawing that says something is described. A button is 44 px tall
or more, and nothing to press is under 24.
