# The design

Made from the club's brandbook (HotLand.pdf). What each part of it became, and the rules that follow.

## The idea

The club is behind the wall. The brandbook's entrance is one: dark plaster laid on with a trowel, a lamp's light down it, and a red
break in it with something burning inside. The site is that wall from its first line to its last, and everything on it is one of
three things: on the wall (words, posters), in it (openings, and the club behind them), or the break itself.

The L of the logo is the break. So the site has one light, the logo's red, and it always means something: the slit in the logo,
the joint of the door, the line under the page you are on. It is never a fill behind words.

Everything else keeps quiet: one face, words as they are written, photographs, and the bare wall round them. No drawings, no
outlined boxes, no lines between things, no second shade in a heading, and nothing said twice on a page.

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

## The wall

Every page stands on it (`src/styles/wall.css`). It is one picture of plaster in full light, without colour and without a seam
(`tools/pictures/plaster.py`), and it is seen only as far as light falls on it.

- **The dark.** Where no lamp is, a ninth of the plaster's light: enough to know it is a wall, dark enough to read anything on.
  What is fixed to the window (the header, the phone's bar and menu, a window that opens) is plain, in the colour the wall has
  there, `--wall-seen`: a phone's browser paints the strips round the page in the same.
- **The lamps.** Each is the shape of a downlight on a wall (`lamp.webp`), cut out of the same plaster in the lamp's colour. A part
  of a page has one with the class `.lit`, and says where: `--lamp-x`, `--lamp-y`, `--lamp-w`. It hangs over what matters there, a
  heading or a picture, and comes on as one gets to it. They are warm; the last one, over the club's name at the page's foot,
  is red. Small words keep out of a lamp's middle.
- **The grain.** Fine and still, over the whole page, its photographs and films too, and it becomes one calm surface. A point
  of it is a point of the screen, whatever the screen (`tools/pictures/grain.mjs`).
- **The blur.** At the window's foot the page rises out of a soft one, in four steps. The first screen, a legal document and the
  page's last line are clear of it.
- **The break.** One long crack starts under the logo's light at the top, runs with the reader in jumps, the red still hot where
  it has just gone, goes round every word and behind every picture, and at the foot of the page strikes the L of the club's
  name, which lights.

A crack takes the easiest way through a wall, and so does this one (`src/scripts/break`): the wall has an uneven strength, a word
can't be crossed, and the way is found from that, once for a page and a window, in a worker (`path.ts`; what stands where,
`page.ts`). Its two edges are one jagged line drawn apart, so they fit, and it closes to a hair wherever it runs along the pull
(`shape.ts`). In a WebGL canvas it is black between them, the plaster is bare along them where the wall's dark skin came off, the
red is deep inside, and all of it is lit by the lamps it passes under (`draw.ts`). Without a graphics card the wall stays whole and
nothing else changes; with less motion asked for, it is broken from the start and holds still.

## Type

One face, Tenor Sans, one weight, set as words are written: a capital where a sentence or a name begins, never a line of
them. Only the logo is in capitals, as the club drew it. The order comes from size and tone: the heading, one line, the
action (`src/styles/type.css`). Names never break inside a word: `src/data/tenor.ts` knows how wide each letter is, and the build
sizes a name to its place. Chinese is set in the reader's own system face.

|       |                                                                              |
| ----- | ---------------------------------------------------------------------------- |
| Words | `#f3eee8`, white as a lamp has it; long reading `#e2dbd3`; quieter `#b8aea6` |
| Wall  | `#0d0b0b`, seen as `#1e1b1a` in the dark                                     |
| Lamps | warm `#a48c80`; the club's red `#96292e`                                     |
| Red   | `#860c12`, the main action only                                              |
| Light | `#e3160b`, its core `#ffe2d4`                                                |
| Steel | the logo's letters, and nothing else                                         |

## Pictures

A photograph or a film stands in an opening in the wall (`.niche`, `src/styles/prints.css`), a little way behind its face: the
edge above throws its shade on it, the lamps find the sill under it, and as the page moves the picture moves behind the opening.
Square, never outlined, never faded into the wall. Three of them are more than that.

- **The residents and the club's rooms** (`src/styles/openings.css`): slits in the wall, one of them open to the whole of what is
  behind it. On a phone a resident looks out of hers with her eyes alone. What one closes by another opens by, so the page
  never jumps.
- **The gallery** (`src/styles/gallery.css`): by night, the newest first, a night's pictures in one row at one height.
- **A film as wide as the screen** is a room, and goes into the wall's dark at its foot.

A poster hangs on the wall, under a lamp of its own, and throws a shadow. The club's three cards are things too: brushed steel,
the wall's own plaster, bordeaux lacquer.

## Motion

Slow and heavy, as a door moves. Things come in once, as light coming on; nothing loops for its own sake. Only
transforms and opacity move. A visitor who asked for less motion gets everything in place.

## For everyone

Every control can be reached and worked with a keyboard, and shows it by the red line. Windows keep the focus and give it
back. Words keep at least 4.5:1 against the wall. Every picture that says something is described. A button is 44 px tall
or more, and nothing to press is under 24.
