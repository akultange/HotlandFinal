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

The question is asked on every visit, once in half an hour, by a key: a girl holds it in her lips on a thin chain and lets it
go, and pressing it confirms the age. She is there with the page, in a picture of some forty kilobytes; the fall is a film of
her mouth, her chin and the key, laid over the picture's middle (`public/img/key/drop.mp4`), half a second to the chain's end,
and one for every screen; the two pictures are its own first and last frames. The key can be pressed at any moment of it.
Everything is placed in points of that shot (`src/styles/gate.css`).

There is one way in, the same for everyone: the club's light comes on in the key's ring, and the camera goes through the ring
straight into the page, in about a second. It needs nothing but her picture, so it begins at the press, whatever has come by
then. Asked for less motion, her picture simply gives way to the page.

What the line can carry is judged by what has come over it so far (`src/scripts/line.ts`). Her picture comes first, then her
film, and the page's own pictures wait for them. Under about 3 Mbit/s her film is left out, the key simply hanging there, and
the page's own film comes in its light copy.

The longer way in that a graphics card drew before (she broke as porcelain, and the club's door was drawn, made real and
opened) is not used any more. Its files are kept in `src/scenes/door`; the residents' room takes its wall, its floor and its
haze from there.

## The ground

Every page stands on one wall of the brandbook's concrete, almost black and lit from above, with the lilies set in it. A lamp
crosses it as the page scrolls, and each picture on the page lights the stone round it in its own colours. The wall is five
CSS layers; where a graphics card can, one WebGL canvas draws the same (`src/scripts/wallgl.ts`). How dark it is is set in two
places that must agree: `LIT` in that script, and the stone's own pictures (`public/img/wall`), which carry the same curve for
the CSS layers.

The first screen's film begins in the dark: a line of the club's red light draws the man and the hall in ink, and they turn
real from the girl outwards. The name waits for that moment, and the slit of light on the wall behind her is the needle of its
L (`public/video/hero-line-*`, `src/components/Hero.astro`).

## Type

One face, Tenor Sans, one weight. Headlines are in capitals: headings, and the names of nights, rooms and artists. So are,
small and spaced, the header, the phone's menu, the footer and the names of the house rules (`src/styles/type.css`).
Everything else is in small letters, the first one too: buttons, labels, running text, the legal pages. Both are set by style
alone, so the words are written, read aloud and copied as usual; what a guest types and the e-mail address in the footer stay
as written. The order comes from spacing, colour and steel before size: an overline, the heading, one line, the action. Headings
are cut in the brandbook's steel, and a light crosses each once as it comes in (`src/styles/type.css`, `motion.css`). Names
never break inside a word: `src/data/tenor.ts` knows how wide each letter is, and the build sizes a name to its place. Chinese
is set in the reader's own system face.

|          |                                                                |
| -------- | -------------------------------------------------------------- |
| Words    | `#ececed`; long reading `#d3d6d8`; quieter `#9aa1a6`           |
| Steel    | a gradient, in the logo, headings and figures; flat, `#a7aeb3` |
| Red      | `#9f0d14`, the main action only                                |
| Light    | `#e3160b`, its core `#ffe2d4`                                  |
| Bordeaux | `#3e0005`, velvet: membership                                  |
| Ground   | `#060606` under the stone; a dark room, `#050404`              |

## Pictures

On the wall: cut clean, square, inside a hairline of steel. One as wide as the screen is a room, and goes into the stone at
its top and its foot. The files are graded down to `#0e0d0d`, and the page takes that to the room's own black, so that no
picture stands on the wall as a grey box (`--grade`, `src/styles/prints.css`). Black and white, or with the club's red kept.
Drawings are of two kinds: thin steel lines (`src/data/lineart.ts`), and ink with burgundy, drawn live as they come into view
(`InkArt.astro`, `HouseRules.astro`).

## Motion

Slow and heavy, as a door moves. Things come in once, as light coming on over them; nothing loops for its own sake. Only
transforms and opacity move. A visitor who asked for less motion gets everything in place.

## For everyone

Every control can be reached and worked with a keyboard, and shows it by the red line. Windows keep the focus and give it
back. Words keep at least 4.5:1 against the stone. Every picture that says something is described. A button is 44 px tall
or more, and nothing to press is under 24.
