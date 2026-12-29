# The design

Made from the club's brandbook (HotLand.pdf) and from what the club asked for since: less. What each part of it became, and the rules
that follow.

## The idea

A man comes in from the city, and the door closes behind him. The site is that film: black and white, one hard light, nothing
that explains itself, and cuts where another site would fade. He is in it from the first shot to the last party.

Three things carry it, and there is nothing else:

- **a shot**, from edge to edge of the screen, with nothing round it;
- **words**, large and heavy, on black;
- **the wall**, seen only where a light is thrown on it, with a name painted across it, and broken through.

The red is one line. It is the slit of light a door lets in: the key opens on it, it stands in the L of the club's name, runs from there
into the wall below as the break, comes out of the last wall at the foot of the page, and ends in the L again.

## The rules

- One thing to a screen. A shot fills it or it is not there; pictures that stand together touch.
- No frames, cards, shadows, round corners, thin lines, icons, or a gradient that is not the dark a word stands on.
- Words as they are written: a capital where a sentence or a name begins, never a line of them. Only the logo is in capitals, as the
  club drew it.
- Red is what is pressed, what is chosen, and the light. It is never a mood.
- Nothing is said twice on a page, and nothing is promised that the club has not said.
- No tobacco in a picture.

## The way in

The 18+ question is asked once a visit by a key: a girl holds it in her lips on a chain and lets it go, and pressing it confirms the
age. She is there with the page, in a picture of some forty kilobytes; the fall is a film of her mouth, her chin and the key, laid over
the picture's middle (`public/img/key/drop.mp4`). The two pictures are its own first and last frames, and the key can be pressed at any
moment of it. Everything is placed in points of that shot (`src/styles/gate.css`).

Pressed, it turns out that her picture is a door. A slit of red light stands where the key hung, from the ceiling to the floor, and the
two halves go apart on the opening film, already running: a man in black before an empty stage, «Город остаётся за дверью». Half a
second and a beat, and it needs nothing but her picture (`src/scripts/gate.ts`). With less motion asked for, the door is simply gone.

What the line can carry is judged by what has come over it so far (`src/scripts/line.ts`). On a slow one her film is left out, the key
hanging there from the start, and the opening film comes in its light copy.

## The signs

A page's name, and three times on the home page a part's (`src/components/Sign.astro`). In the dark the words are only just there. The
light strikes, the wall is seen, and it is hit: the break runs out from the blow in a quarter of a second, the word's halves jump apart,
the ground shakes, and that is all. Each once.

The wall is a real one: a map of heights, cracked by rules a wall would follow and lit in Blender ([tools/wall](../tools/wall/README.md)).
Only the light on it goes to the page. It is multiplied over dark stone and white paint, so the words are text, in any language. The
wall is there twice, whole and broken, and the blow uncovers the broken one.

## The look

Every photograph and film goes through one look (`tools/film`): silver kept in the film, as it is called in a laboratory. Hard, nearly
black and white, only the red left alive, blacks that are black. Purple and pink light turn to white. A still, fine grain lies over the
page, its pictures and its black alike, so all of it is one print (`tools/pictures/grain.mjs`).

|       |                                                                                                              |
| ----- | ------------------------------------------------------------------------------------------------------------ |
| Black | `#060708`, the ground; `#000`, a picture's own; `#141618`, what is filled in or pressed                      |
| Bone  | `#ebe8e3`, the words: 16:1 on the ground; quieter `#a0a2a5`, 7.5:1; a name not chosen, large only, `#64676a` |
| Red   | `#c1130b`, what is pressed, white on it 6:1; `#ee2413`, the light, and what is chosen                        |

## Type

One family, TikTok Sans, open and drawn for Cyrillic too, in two cuts made for the site (`tools/type/cut.py`), eighty kilobytes in all.
**Display** is heavy, narrow and set close: what is said. **Text** is plain and small: what is explained. There is no size between them
that is not one or the other (`src/styles/type.css`).

A name is as large as its place: the build knows how wide each letter is (`src/data/letters.ts`), so a word fills its line in every
language and never breaks inside. Chinese is set in the reader's own system face, at its heaviest.

## The parts

- **The opening** (`Hero.astro`): nine shots of the club's own films, cut hard; two lines as subtitles, there with their shot and gone
  with it (`src/data/opening.ts`, `tools/film/grade.py`).
- **The bill** (`Bill.astro`): upright shots in a row, a heavy name on each. Pointed at, one stays lit and the rest go dark; on a phone
  they are swiped, one to a screen.
- **The cast** (`Cast.astro`): names as in a film's titles, and one picture, cut from one to the next. The residents, the club's rooms.
- **The party** (`Parties.astro`): one man, four evenings, one after another until a guest chooses.
- **The shot** (`Shot.astro`): a room of the club, and an inner page's opening.
- **The cards** (`MemberCards.astro`): 12, 18, 25, as a whisky's years, on steel, black and red.
- **The gallery** (`Gallery.astro`): by night, the newest first, a row at one height, nothing between.

## Motion

None, but three: the door opens, the wall is hit, the films run. Everything else changes at once, as a cut does: a picture for another, a
button under the pointer, a page for the next. A visitor who asked for less motion gets the wall already broken and films that wait to
be played.

## For everyone

Every control can be reached and worked with a keyboard, and shows it by a red line. Windows keep the focus and give it back. Words keep
at least 4.5:1 against what they stand on, large ones 3:1. Every picture that says something is described, and what is painted twice on
the wall is said once. A button is 44 px tall or more, and nothing to press is under 24.
