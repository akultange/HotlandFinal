# The drawn film of «Ваш праздник, ваш сценарий»

Phase 8 of the club's notes (edition 1.5, pp. 14–15), our version for the call (2026-12-13). The stage of the parties
section (Parties.astro) is one film, a chapter for each occasion; `src/scripts/inkfilm.ts` draws it in the GPU as it
plays. What each chapter does, in the chapter's seconds (the clips play at 0.85 of their speed):

| | |
|---|---|
| 0 – 1.25 | a line of light rises from the floor over what was there before; under it the pen draws the clip: the contours as it passes, the hatching after them, then the light, then the red (all of it drawn some 1.5 s after the line passed) |
| until 3.5 | the drawing, the camera still moving round the hero (`real` in content.ts moves this for a shorter clip: bachelor 2.9, corporate 3.0) |
| + 1.25 | the line rises again: under it the room as it is, the drawing burning off it |
| to the end | the room as it is, until the next chapter's line rises over it |

The first chapter begins drawn (it is the still on the stage, come alive). A guest's choice plays that chapter at once
(or as soon as the line on its way has crossed), and again after itself. The script beside the stage and a phone's
cards follow the film.

## The look

The club's dark as the page (the rooms' black, #0e0d0d), the light in paper white where it is full and hatched where it
falls off (two slants, the second across the first where the light is lower, the strokes lifting and swelling as an
inker's do), crisp contours (white in the dark, ink lines inside the light) and only the club's red (velvet, the
curtains). `ink.py` is the same look in Python, for a still (where it was worked out). The line of light is the logo's:
a white-hot core (#fff1d5) in the club's red (#ff2d2d), and for a moment a mesh of light on what it passes (Darya's
video's scan, `/mnt/user-data/uploads/dd309d6f-…mp4`, rebuilt in our colours).

## The clips (Higgsfield, 2026-12-13)

Our own hero, between Harry of «Гангстерленд» and John Wick (notes V05): candidate 3 of four (Soul Cinema), swept-back
dark hair with grey, a grey beard, a black suit (job e2e60eb0-3865-41e2-bb2d-b4f101e8bc35). With him, a keyframe for each
occasion (Nano Banana): bachelor at the bar a4b0bb66-…, birthday in the booth 0b446246-…, corporate at the head of the
banquet 7696b277-…, the whole club before the main stage f9983777-…. Each clip is Seedance 2.0 Mini, 720p, 7 s, opening
on its keyframe (`start_image`), "one continuous slow cinematic orbit shot, the camera travels to the right in a smooth
arc …": club babb326e-…, bachelor 27a7d894-…, birthday 19fa631f-…, corporate 96df5a1a-… (the first try failed and was
not charged). Credits: some 36.5 in all (heroes and keyframes ~8.5, the four clips 28, 7 each).

Made for the site (`public/media/pty-film-*.mp4`):

    ffmpeg -i in.mp4 -an -vf "hqdn3d=1.5:1.5:6:6" -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p \
      -profile:v high -level 4.0 -g 48 -movflags +faststart pty-film-NAME.mp4

The bachelor clip had the model's own dissolve between two angles at frames 82–84 (a ghost of two men): those three
frames are cut (`-vf "select='not(between(n\,82\,84))',setpts=N/24/TB,hqdn3d=…" -r 24`), a clean cut in the room as it
is. The corporate clip cuts by itself at frame 88. Their `real` times put both cuts after the second line.

`levels.py clip.mp4` gives a clip's `lv` for content.ts (the light that is its black and its white).

## The stills

`public/media/pty-film-*.webp`: each chapter's first frame drawn by the film itself, 1280×720 (the stage before the
film, and without it: no WebGL, less motion asked for, data saved). `frames.py stills` draws them through the built
site (`?ptydebug`), then:

    python3 -c "from PIL import Image; Image.open('still-NAME.png').convert('RGB').save('pty-film-NAME.webp', 'WEBP', quality=80, method=6)"

## When the club's own film comes (end of January, notes V04)

The clips are the only thing that changes: their own camera moves round the rooms (720p or 1080p, 16:9, some 7 s,
one continuous move), made as above, `levels.py` for each, new stills. The same pen draws them.

## Tests

`?ptydebug` on any page with the section: the film waits, and `window.__ptyFilm.at(k, t, before)` /
`frame(k, t, src, before)` draw the frame at chapter k, t seconds in (`frame` takes the clips' frames as pictures: a
headless browser never shows a seek's frame). `frames.py preview` films the loop from the shader that way.

## One shot each (2026-12-16)

Seedance cut the bachelor and corporate clips halfway (frame 82 of 166, frame 89 of 169) and played the toast again from
another angle, so those two chapters showed it twice before the next (Luka: "it gets repeated before it goes to next").
Each now keeps its first shot alone, drawn out 1.6x with motion-compensated frames, as `pty-film-bachelor-one.mp4`
(5.4 s) and `pty-film-corporate-one.mp4` (5.9 s); `motion.py` was run again for all four:

    ffmpeg -i pty-film-bachelor.mp4 -an -vf "trim=end_frame=81,setpts=PTS-STARTPTS,minterpolate=fps=38.4:mi_mode=mci:\
      mc_mode=aobmc:me_mode=bidir:vsbmc=1,setpts=1.6*PTS,fps=24" -c:v libx264 -preset veryfast -crf 23 -pix_fmt yuv420p \
      -profile:v high -level 4.0 -g 48 -movflags +faststart pty-film-bachelor-one.mp4   (corporate: end_frame=88)

## The closing cards' panels (2026-12-16)

The closing cards of Интерьер and Работа try the film's Sin City look in place of their line drawings (data/variants.ts
'drawings', components/InkArt.astro). A first try put the club's photographs through `ink.py` and `still.py` (the tool
stays); Luka dropped it ("remove this dogshit inks"). Now each card has a graphic-novel panel made with AI on Higgsfield
(gpt-image, 4:5, a credit each): `comic-table.webp` (Интерьер: the dome lamp's cone of light on a table, a whisky,
matches, a red velvet armchair; job 55656297-c390-434a-a753-2d5debfe362b) and `comic-door.webp` (Работа: the club's door
ajar, its red slit poured across the wet cobbles, the rope, snow; job 1aa3c30c-1b16-4ab6-9fa1-23218c9da680). Their black
made see-through (alpha from the brightest channel, the colour kept at full strength) and their edges faded into the
stone over 7.5% of the panel.

Alive (2026-12-16, Luka: "cant we make patterns moving on that comics style art so it feels more alive?"): each panel's
lines boil as a hand-drawn cartoon's do, three drawings of it in turn eight times a second (`comic-*-boil.webp`: the
panel and two copies of it pushed about by a smooth random field of 1.6 px, one over another), fetched when the card
first comes into view; the snow falls before the door and specks of dust turn in the lamp's cone (CSS layers, only
while on the screen), and the light breathes (the red slit flickering, the lamp's halo swelling).

## Burgundy, and the house rules' panels (2026-12-16)

`panel.py` makes a panel ready for the stone from the original Higgsfield file, as the two closing-card panels were
made (alpha from the brightest channel on still.py's curve, the colour at full strength, a smoothstep fade over the
outer 7.5% of each side; the rebuild matches the old files to within WebP's own noise), and the boil's three drawings
with `--boil`. With `--burgundy` the red ink goes to the club's burgundy first, `#64060f`, the hue of the buttons'
lacquer, lit (Luka: "this red is too much ... change it more into burgundy so main accent still stays on button"): the
panels are drawn in black, white and red, so each pixel is read as some white (its least channel) and some red (what
its red has over that), and the red is laid again in burgundy at its strength against the panel's own full red, so the
door's bright red and the armchair's deeper crimson come out the same wine. The door's breathing light
(InkArt.astro, `.ink-glow`) went to burgundy with it.

    python3 -I tools/inkfilm/panel.py hf_…1aa3c30c….png public/media/comic-door.webp --burgundy --boil public/media/comic-door-boil.webp
    python3 -I tools/inkfilm/panel.py hf_…55656297….png public/media/comic-table.webp --burgundy --boil public/media/comic-table-boil.webp

The house rules (HouseObjects.astro, variant 'rules' A) have a panel each, made the same way, 800 px wide and lighter
(`--solid --long 800 --q 76 --aq 70`, 20 to 50 KB each; they show about 325 px wide), no boil: `rule-pouch.webp` (the doorman's
gloves lock the guest's phone in its pouch; job 79afdd8e-0c4d-478b-8acd-a5ae4fd16fc2), `rule-nophoto.webp` (a palm to
the lens; a5be4841-8bcd-4d7d-bcd5-e0d2b001befe), `rule-manager.webp` (the manager leads a guest to the door; first
208b2e47-f232-4ba5-bebd-077b9629997f, its outstretched arm redrawn with Seedream 5.5 in 796e5b34-406b-4c36-a64f-
ef59e2c8fc06, which painted the source's see-through surround white: `--unwhite` makes it black again and melts the
steps it left), `rule-bowtie.webp` (the bow tie and the passport; 9429fe98-28d6-412f-959d-1a0a43fc410f). Men in the
spirit the club wants for its guests (The Gentlemen, MobLand, John Wick), made-up faces, not the films' actors.

Solid (2026-12-16, Luka, of the house rules: "why its transparent?"): the closing cards' panels are drawn in solid black,
white and red, so their black can be the night of the stone; the house rules' are shaded drawings, and with their darks
see-through the stone's grain showed through the men's suits and gloves. `--solid` keeps the drawing whole, only its
rim melting into the stone (the empty black over the outer 15% of each side, the lit parts held to within 4.5%).

## Drawn live (2026-12-16)

Luka: "i dont like this transition when this comic art appears, i think better will be, drawing, like they are drawing
in live effect". `drawmap.py` gives each panel a map of when the pen reaches each pixel (`comic-*-draw.webp`, half
size, grey, ~20 KB): each white stroke grows along itself from its top end at one pen speed, the strokes started from
the top of the panel down with some jumping about; the burgundy is poured after the ink from the top of each of its
shapes; the faint pixels take the moment of the nearest mark. InkArt.astro draws the panel by it on a canvas (WebGL,
3.4 s) the first time it is in view, then hands over to the panel, its boil, snow and light.

    python3 -I tools/inkfilm/drawmap.py public/media/comic-door.webp public/media/comic-door-draw.webp
    python3 -I tools/inkfilm/drawmap.py public/media/comic-table.webp public/media/comic-table-draw.webp

