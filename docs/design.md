# The design

Made from the club's brandbook (HotLand.pdf). What each part of it became, and the rules that follow.

## The idea

The brandbook has one gesture: dark matter, concrete, black steel, velvet, with a crack in it and light coming from inside.
The L of the logo is that crack. So the site has one light, the logo's red, and it always means something: the slit in the
logo, the joint of the door, the line under the page you are on, the edge of what is chosen. It is never a fill behind
words.

Everything else keeps quiet: one plain wall, one face, words as they are written, a picture or a line, and room round them.

The second thing is the lily, the club's secret symbol. It stands small, where one finds it: in the tab, at the foot of the
first screen, as the mark in a list.

## The 18+ door

The question is asked on every visit, once in half an hour, by a key: a girl holds it in her lips on a thin chain and lets it
go, and pressing it confirms the age. She is there with the page, in a picture of some forty kilobytes; the fall is a film of
her mouth, her chin and the key, laid over the picture's middle (`public/img/key/drop.mp4`), half a second to the chain's end,
and one for every screen; the two pictures are its own first and last frames. The key can be pressed at any moment of it.
Everything is placed in points of that shot (`src/styles/gate.css`). There are two ways in from there, and both are one shot
without a cut.

- **The scene** (`src/scenes/door`), where a graphics card draws it and the line has brought it in time. She breaks as
  porcelain, the camera goes through the cracks, the wall and the door are drawn line by line as in a game, turn real from the
  edges to the red joint, and the door opens on the page: three and a half seconds in all.
- **The short way**, for everyone else: no graphics card, a slow line, data being saved, an old browser. The club's light comes
  on in the key's ring, and the camera goes through the ring into the page. It needs nothing but her picture, so it begins at
  the press, whatever has come by then.

Asked for less motion, her picture simply gives way to the page.

What the line can carry is judged by what has come over it so far (`src/scripts/line.ts`). Her picture comes first, then her
film, then the scene, and the page's own pictures wait for them. Under about 5 Mbit/s the scene is left out; under about 3 her
film is too, the key simply hanging there, and the page's own film comes in its light copy.

## The ground

Every page stands on one plain wall, almost black, without a picture in it, so that everything on it can be read and the
photographs come out of the same dark (`src/styles/wall.css`). Its colour is written once, `--wall` in `src/styles/global.css`.

- **The grain.** Fine and still, over the whole page, its photographs and films too: it lifts black a little and leaves white
  alone, and the page becomes one calm surface. A point of it is a point of the screen, whatever the screen
  (`tools/pictures/grain.mjs`). What is fixed to the window (the header, the phone's bar and menu, a window that opens) stands
  above it, plain, in the colour the wall is seen in: a phone's browser paints the strips round the page in the same.
- **The light.** Soft, where a page begins and where it ends, and along the break: there the wall can be seen to be one. The
  first two are made of the same grain, lying thicker, because a gradient that dim goes down in steps. For the same reason
  nothing on the wall throws a black shadow.
- **The blur.** At the window's foot the page rises out of a soft one, in four steps. The first screen, a legal document and the
  page's last line are clear of it.
- **The break.** One long crack starts under the logo's light at the top, runs with the reader in jumps, the red still hot where
  it has just gone, goes round every word and behind every picture, and at the foot of the page strikes the L of the club's
  name, which lights.

A crack takes the easiest way through a wall, and so does this one (`src/scripts/break`): the wall has an uneven strength, a word
can't be crossed, and the way is found from that, once for a page and a window, in a worker (`path.ts`; what stands where,
`page.ts`). Its two edges are one jagged line drawn apart, so they fit, and it closes to a hair wherever it runs along the pull
(`shape.ts`). In a WebGL canvas it is black between them, the plaster is bare along them where the wall's dark skin came off, and
the red is deep inside (`draw.ts`). Without a graphics card the wall stays whole and nothing else changes; with less motion asked
for, it is broken from the start and holds still.

## Type

One face, Tenor Sans, one weight, set as words are written: a capital where a sentence or a name begins, never a line of
them. Only the logo is in capitals, as the club drew it. The order comes from size and tone: the heading, one line, the
action. A heading is white with a breath of the logo's steel at the foot of its line, and the second half of a two-part one is
said more quietly (`src/styles/type.css`). Names never break inside a word: `src/data/tenor.ts` knows how wide each letter is,
and the build sizes a name to its place. Chinese is set in the reader's own system face.

|          |                                                              |
| -------- | ------------------------------------------------------------ |
| Words    | `#ececed`; long reading `#d3d6d8`; quieter `#9aa1a6`         |
| Steel    | a gradient, in the logo; flat, `#a7aeb3`, in marks and icons |
| Red      | `#860c12`, the main action only                              |
| Light    | `#e3160b`, its core `#ffe2d4`                                |
| Bordeaux | `#3e0005`, velvet: membership                                |
| Ground   | `#030303`, seen as `#0a0a0a` under its grain                 |

## Pictures

On the wall: cut clean, square, inside a hairline of steel. One as wide as the screen is a room, and goes into the wall
at its top and its foot. Black and white, or with the club's red kept. Drawings are thin steel lines (`src/data/lineart.ts`);
only the house rules are in ink with burgundy, drawn live as they come into view (`HouseRules.astro`).

## Motion

Slow and heavy, as a door moves. Things come in once, as light coming on over them; nothing loops for its own sake. Only
transforms and opacity move. A visitor who asked for less motion gets everything in place.

## For everyone

Every control can be reached and worked with a keyboard, and shows it by the red line. Windows keep the focus and give it
back. Words keep at least 4.5:1 against the wall. Every picture that says something is described. A button is 44 px tall
or more, and nothing to press is under 24.
