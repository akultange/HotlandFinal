# The design

Made from the club's brandbook (HotLand.pdf). What each part of it became, and the rules that follow.

## The idea

The brandbook has one gesture: dark matter, concrete, black steel, velvet, with a crack in it and light coming from inside.
The L of the logo is that crack. So the site has one light, the logo's red, and it always means something: the slit in the
logo, the joint of the door, the line under the page you are on, the edge of what is chosen. It is never a fill behind
words.

The second thing is the lily, the club's secret symbol. It stands small, where one finds it: in the tab, in the concrete,
as the mark in a list.

## The 18+ door

The question is asked on every visit, once in half an hour, by a key: pressing it confirms the age. She breaks as porcelain,
the camera goes through the cracks, the wall and the door are drawn line by line as in a game, turn real from the edges to
the red joint, and the door opens on the page. One shot, without a cut. Its pieces:

|            | With a graphics card            | Without                                               | Less motion                   |
| ---------- | ------------------------------- | ----------------------------------------------------- | ----------------------------- |
| the key    | film                            | film                                                  | picture                       |
| the way in | `src/scenes/door`: one 3D scene | a film of it, where the browser has no WebGL 2 at all |                               |
| the door   | opens in the scene              | its picture parts in two                              | the concrete door slides open |

## The ground

Every page stands on one wall of the brandbook's concrete, black and lit from above, with the lilies set in it. A lamp
crosses it as the page scrolls, and each picture on the page lights the stone round it in its own colours. The wall is five
CSS layers; where a graphics card can, one WebGL canvas draws the same (`src/scripts/wallgl.ts`).

## Type

One face, Tenor Sans, one weight, in capitals; an e-mail address, a form's fields and the legal pages as written. The order
comes from size, spacing and colour: an overline, the heading, one line, the action. Names never break inside a word:
`src/data/tenor.ts` knows how wide each letter is, and the build sizes a name to its place. Chinese is set in the reader's
own system face.

|          |                                                                |
| -------- | -------------------------------------------------------------- |
| Words    | `#ececed`; long reading `#d3d6d8`; quieter `#9aa1a6`           |
| Steel    | a gradient, in the logo and the large figures; flat, `#a7aeb3` |
| Red      | `#9f0d14`, the main action only                                |
| Light    | `#e3160b`, its core `#ffe2d4`                                  |
| Bordeaux | `#3e0005`, velvet: membership                                  |
| Ground   | `#141414` under the stone; a dark room, `#0e0d0d`              |

## Pictures

On the wall: cut clean, square, inside a hairline of steel. One as wide as the screen is a room, and goes into the stone
at its top and its foot. Black and white, or with the club's red kept. Drawings are of two kinds: thin steel lines
(`src/data/lineart.ts`), and ink with burgundy, drawn live as they come into view (`InkArt.astro`, `HouseRules.astro`).

## Motion

Slow and heavy, as a door moves. Things come in once, as light coming on over them; nothing loops for its own sake. Only
transforms and opacity move. A visitor who asked for less motion gets everything in place.

## For everyone

Every control can be reached and worked with a keyboard, and shows it by the red line. Windows keep the focus and give it
back. Words keep at least 4.5:1 against the stone. Every picture that says something is described. A button is 44 px tall
or more, and nothing to press is under 24.
