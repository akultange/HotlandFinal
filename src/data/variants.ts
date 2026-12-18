// Several versions of a part of the site, side by side, while the client chooses: Luka's round and Gio's round
// each changed some parts in their own way, and new takes join them (the footer's v4 and v5).
//
// The dev server and preview builds (PUBLIC_NOINDEX=1) render every version of each part, and a small switch
// beside it, like the hero's v1 | v2 | v3. The choice is applied before the first paint (Base.astro), kept in
// localStorage ('hl-v-<name>'), and ?<name>=<version> in the address sets it (?footer=v5). A production build
// renders only the default version and no switch. To settle a part, set its `def` to the winner and mark it
// `settled`: then even the dev server and preview builds show only the winner, with no switch, while the other
// versions' markup stays in the code, out of the page, in case the client goes back (flip `settled` off to see
// them again).
export const TEST = import.meta.env.DEV || import.meta.env.PUBLIC_NOINDEX === '1';

export type VarName = 'footer' | 'contact' | 'gallery' | 'models' | 'font' | 'reach' | 'bar' | 'hover' | 'cursor' | 'key' | 'cards' | 'hand' | 'frame' | 'pics' | 'backstage' | 'drawings' | 'rules' | 'phonefit' | 'entry';
export type Opt = string;

export const VARIANTS: Record<VarName, { label: string; opts: [Opt, string][]; def: Opt; settled?: boolean }> = {
  // the last screen of every page: v4, the calling card beside the links; v5, the night's programme from 22:00
  // to 06:00 over the address, contacts and links; or the four columns of links over Luka's 3D channel-letter
  // sign or Gio's brushed-steel HOTLAND. Settled on v4 (2026-11-12): the client asked to keep the others in the
  // code but hidden, switch and all.
  footer: { label: 'Footer', opts: [['grid', 'grid · the steel grid'], ['type', 'type · the last page'], ['v4', 'v4 · card'], ['v5', 'v5 · night'], ['luka', 'Luka · 3D sign'], ['gio', 'Gio · steel']], def: 'grid', settled: true },
  // reaching the club: no number shown (request a call, ask a question), or the phone number and email shown.
  // Settled on Luka's, the call back (2026-11-13): the client asked for only his version, without the switch;
  // the phone number's markup stays in the code, hidden.
  contact: { label: 'Contact', opts: [['luka', 'Luka · call back'], ['gio', 'Gio · phone']], def: 'luka', settled: true },
  // the gallery in brief (GalleryPeek): v2, a strip of real film sliding sideways as the page scrolls; or v1, the
  // prints hung on a steel wire, with a deeper bottom edge like a Polaroid (2026-11-12: the client didn't like v1
  // as it was, asked to keep it as a version and to try the film). Settled on v2, the film (2026-11-12); the
  // prints stay in the code, hidden.
  // v3, the lantern (2026-12-01; GalleryLantern.astro, src/lantern3d), after the client's "perspective, parallax, not
  // this flat thing… webgl, 3d": the same film as a loop turning round the club's needle of light, the pictures lit
  // from inside. Shown now; the film and the prints stay in the code (the film is also the lantern's stand-in where
  // there is no 3D); to bring the film back: def 'film'.
  gallery: { label: 'Gallery', opts: [['film', 'v2 · film'], ['prints', 'v1 · prints'], ['lantern', 'v3 · lantern']], def: 'lantern', settled: true },
  // the artists (2026-11-13): v1, the row of portraits; v2, the spotlight stage (ModelsStage.astro): the artists in
  // the dark as silhouettes, one at a time in the light, the line looping on its own or under the arrows, the names
  // and a drag. The client asked for v2 as a bold idea to try. Settled on v2, the stage (2026-11-13): only the
  // stage, without the switch, framed and lit as brightly as the row was; the row stays in the code, hidden.
  // v3, the column (2026-11-30, Gio's idea; ModelsColumn.astro, src/column3d): the artists' prints pasted on a
  // concrete pillar that turns as the page scrolls. Shown in place of the stage; the stage and the row stay in the
  // code, hidden (to bring the stage back: def 'stage').
  // v4, the colonnade (2026-12-01; ModelsColonnade.astro, src/colonnade3d), after the client's "i love this column,
  // but it's like elections… images small, tabs weird… maybe 2-3 columns… more VIP clubby": a pillar for each
  // artist in a file going into the dark, her portrait big in a velvet niche cut into it, the camera walking the
  // file. Shown now; the column, the stage and the row stay in the code, hidden (to bring the column back: def
  // 'column').
  // v5, the portraits they step out of (2026-12-01; ModelsDepth.astro, src/depth3d), after "the artist section was
  // better before, it was 3D, now it's not 3D at all… try something else completely": one big portrait on a pivoting
  // steel panel seen from three quarters, the artist cut out of it and standing in front, the camera going round.
  // The colonnade and the others stay in the code (the colonnade back: def 'colonnade').
  // v6, the column opened (2026-12-01; ModelsRupture.astro, src/rupture3d), after "still hate the artist section; we
  // liked the concrete 3D model… do something else using that 3D column": take three's column, split by a crack of red
  // light, its halves parting on her portrait in its heart, closing and turning half round to the next. Shown now.
  models: { label: 'Artists', opts: [['row', 'v1 · row'], ['stage', 'v2 · spotlight'], ['column', 'v3 · column'], ['colonnade', 'v4 · colonnade'], ['depth', 'v5 · depth'], ['rupture', 'v6 · column opened']], def: 'rupture', settled: true },
  // the type of the whole site (2026-12-08, the art director's notes: "one technical face used everywhere, no
  // hierarchy: the text weighs as much as the headings, and the figures are a serif's"). manrope: Manrope alone, the
  // order made by size, weight and spacing; duo: Cormorant Garamond for the large headings, Manrope for the rest
  // (figures included); tenor: the brandbook's Tenor Sans, as it was. Nothing in the markup changes, only the
  // stylesheet (styles/type.css); the switch floats at the foot of every page (FontSwitch.astro).
  // Settled on duo (2026-12-08, Gio: "cormorant + manrope is the good version, we will 90% go with that, but keep
  // the switcher and just hide it"): the other two stay in type.css and the switch in the code; flip `settled` off
  // to bring the switch back.
  // Settled on tenor (2026-12-15, the review call: «один шрифт везде — Tenor Sans из брендбука»): the brandbook's one face
  // everywhere, in capitals, the headings spaced as its «ИНТЕРЬЕР» (styles/type-tenor.css). The pair stays in the code.
  font: { label: 'Font', opts: [['manrope', 'Manrope'], ['duo', 'Cormorant + Manrope'], ['tenor', 'Tenor Sans']], def: 'tenor', settled: true },
  // the phone menu's ways to reach the club (2026-12-13, the club's notes 1.5, N06, «варианты для выбора»): under the
  // booking and the round call, B the club's channel and its VK group as icons; A the same and WhatsApp. The club
  // chooses (N05-в: whether WhatsApp belongs in the menu is still open; the footer has none, F08). B meanwhile.
  // Settled on B (2026-12-13, Luka: "let it be tg vk only"); WhatsApp's mark stays in the code, hidden.
  reach: { label: 'Menu contacts', opts: [['b', 'B · TG + VK'], ['a', 'A · TG + VK + WhatsApp']], def: 'b', settled: true },
  // the phone's bar (2026-12-13, Luka of the red booking and the round of steel at its right: "i don't like it, do
  // different versions and show me"; the club's notes 1.5, F05/N04: the call at the right, easy to see, and a new look
  // for the booking). now: that one; A the capsule, floating, a red pill and a white round; B two blocks edge to edge,
  // the booking in shirt white and the call in red; C the brooch, a bar of the brandbook's steel with the call in red
  // enamel at its end; D the booking in red and the call framed, its word beside the phone; E the booking across the
  // bar and the call a white round floating over its corner. Only the stylesheet changes (nav.css).
  // Settled on D, the call in words (2026-12-13, Luka: "go D"); the others stay in nav.css, hidden.
  bar: { label: 'Bar', opts: [['steel', 'now'], ['capsule', 'A'], ['duo', 'B'], ['plate', 'C'], ['words', 'D'], ['fab', 'E']], def: 'words', settled: true },
  // the header's sections under the pointer (2026-12-13, the club's notes 1.5, H04, «показать два варианта наведения»):
  // A the club's own, a dark-red needle with its notch at the left of the word; B the slit of light through the word,
  // as «Забронировать» has it (H05); now, the needle lying under the word and its red rising from below, only to
  // compare. The page you are on holds the same light. Only the stylesheet changes (nav.css).
  // Settled on A (2026-12-13, Luka: "hover - left"); then on B (2026-12-15, the review call: the club chose the slit
  // through the word's middle, as the logo's cut, «чуть-чуть раздвинуть выше и ниже»); A and the old one stay in
  // nav.css, hidden.
  hover: { label: 'Hover', opts: [['needle', 'A · needle left'], ['slit', 'B · slit through'], ['under', 'now · from below']], def: 'slit', settled: true },
  // the pointer (H07, «попробовать фирменную лилию вместо курсора-стрелки», a proposal to show, not yet approved): the
  // club's lily in steel, lit red over what can be pressed; or the system's own arrow (meanwhile).
  // Settled on the arrow (2026-12-13, Luka: "cursor arrow"); the lily's rules and images stay, hidden.
  cursor: { label: 'Cursor', opts: [['arrow', 'arrow'], ['lily', 'lily']], def: 'arrow', settled: true },
  // the entrance's key, once it has stopped (the club's notes 1.5, K05, «попробовать пульсацию ключа или зажигание белой
  // подсветки; показать варианты и выбрать»): A the key's light pulses, slowly, as a call; B a white light comes on
  // behind it, once, as a lamp is struck, and stays. Only the stylesheet changes (gate.css, The key).
  // Settled on A, the pulse (2026-12-13, Luka: "remove that white light switcher, pulse is better"); the white light
  // stays in gate.css, hidden.
  key: { label: 'Key', opts: [['pulse', 'A · pulse'], ['glow', 'B · white light']], def: 'pulse', settled: true },
  // Интерьер's and Караоке's pictures with their black keyed out, on the stone itself, as the Афиша's posters (2026-12-14,
  // Luka's screenshots: "make this cards same transparent effect as we have on afisha cards"): chosen, only the six he
  // showed (Караоке's first screen, До утра, the private room, the hookah lounge, the two ways on), the rest hung as
  // prints; all, every picture on the two pages keyed (made first by mistake; Luka: "dont delete this just show me only
  // that cards, if i liked ur all cards effect more we bring it back"). SpacePrint.astro; the switch: CardsSwitch.astro.
  // Settled (2026-12-14, Luka: "leave all cards effect on karaoke page and leave my picks in interier page"): every
  // picture on Караоке keyed (KaraokePage.astro passes `cut` to them all), on Интерьер only his picks; "all" stays in the
  // code, hidden, switch and all.
  // prints (the consistency pass, 2026-12-14, Gio: "making every detail tighter"; the photos his call to make): every
  // picture inside the page hangs as a print, square, its hairline of steel and its shadow, none keyed into a soft cloud
  // on the stone; Luka's "chosen" and "all" stay in the code, one flip of `def` away.
  cards: { label: 'Cards', opts: [['prints', 'every picture a print'], ['chosen', 'your six'], ['all', 'all cards']], def: 'prints', settled: true },
  // the hand behind the glass round the pointer (2026-12-14, Luka after Simone Andreotti's "Glass Hand": "build smth
  // similar for our website"; GlassHand.astro, scripts/hand.ts): on, or the plain arrow, to compare.
  // Removed the same night (Luka: "no remove cursor i don like it"): Base.astro no longer places GlassHand, so no page
  // carries its canvas, script or picture; the component and script stay in the code (its picture: tools/hand/make.py).
  hand: { label: 'Hand', opts: [['on', 'on'], ['off', 'off']], def: 'off', settled: true },
  // the Афиша's posters on the concrete (2026-12-14, Gio: "remove the vignette effect on the afisha images, have some
  // unique border that might be good on concrete"): the whole photograph and film again, edge to edge, no fade, and
  // three ways to hang it. standoff: under glass, held off the wall by four brushed steel standoffs, its shadow on
  // the stone; niche: set into the concrete, the stone of the cut's four sides round it, lit from above; steel: in a
  // slim frame of blackened steel, mitred at the corners, its top rail catching the light. Only the stylesheet
  // differs (styles/posters.css, «The frame on the concrete»); the switch is at the foot of the screen on a computer
  // (HeaderTests.astro), ?frame= in the address on a phone. Settled the same day: Gio kept A, glass on standoffs.
  frame: { label: 'Poster frame', opts: [['standoff', 'A · glass on standoffs'], ['niche', 'B · set in the wall'], ['steel', 'C · steel frame']], def: 'standoff', settled: true },
  // the pictures inside the page (2026-12-14, Gio: "I still dont like square images/videos... Im not sure how to make them
  // more interesting, look at it as an art director"; until now each hung as a print, the finish pass's rule 1): three
  // ways for them to belong to the wall, on trial (styles/pictures.css, scripts/pictures.ts). prints: as they are. light:
  // each picture lights the stone round it in its own colours, a film's light changing as it plays (the wall's own
  // shader, scripts/wallgl.ts, as it lights the stone with the lamp). step: the singers, the flame, the dancer step out of
  // their prints onto the stone. turn: the pictures hang on pivots and turn to face you as the page carries them past.
  // Then (Gio: "A is the best - still shitty but just a bit better - try polishing it,, and create d and e versions...
  // something simular"): light now lights the stone through its own grain, from the whole of each picture, and comes up
  // as the picture reaches the middle of the screen; and two more of its kind, the wall's shader too. spot: a gallery
  // spot over each picture, its pool raking the stone round it, the picture's shadow under it. inset: each picture set
  // into the stone, a chamfer cut round it lit by its own light and by the lamp.
  // Then A was chosen (Gio: "lets try option A - but make it 10x better... do it on every image... make everything
  // click"): every picture on the site lights the stone round it, each part of its edge in its own colours, and the rooms
  // as wide as the page light it above and below them. It is the default; the switch keeps the prints without it beside
  // it, for comparing; B to E are out of the switch, their code kept (scripts/pictures.ts, styles/pictures.css).
  // Settled on the light (2026-12-15, Gio: "remove the switcher - light/no light"): no switch; the prints without
  // light stay in the code, one flip of `settled` away, and B to E's code with them.
  pics: { label: 'Pictures', opts: [['light', 'A · their light'], ['prints', 'no light']], def: 'light', settled: true },
  // «За кулисами» (2026-12-16; the review call of 15 December, Levonika: the drawn curtains as chains, «у нас просто в
  // интерьере типа цепочки вместо штор ... я попробую»): A, the club's chains (Chains.astro): swags from the lamp, the
  // wings strands of chain gathered by a tieback; B, the drawn curtain (Curtain.astro), as it was. Both in the preview,
  // with the switch, until the club chooses.
  // Settled on A (2026-12-16, Luka: "chains are good here, remove that second option or switcher"); the drawn curtain
  // (Curtain.astro) stays in the code, out of the page.
  backstage: { label: 'Backstage', opts: [['chains', 'A · chains'], ['curtain', 'B · drawn curtain']], def: 'chains', settled: true },
  // The drawings in the closing cards of Интерьер and Работа (2026-12-16; the review call of 15 December, Darya, through
  // Luka: «that sin city / comic effect» of the parties film tried instead of the line art): A, the club's own
  // photographs drawn in the film's ink (InkArt.astro: Интерьер the table before the stage, Работа the club's door at
  // night); B, the line drawings as they were (the lamp, the door ajar). With the switch, until the club chooses.
  // (2026-12-16, Luka, of the first ink drawings, photographs put through the film's look: "remove this dogshit inks ...
  // deliver better one"; now A is a panel drawn in the Sin City way for each card, InkArt.astro)
  // Settled on A (2026-12-16, Luka: "remove switches from rabota interier i like sin city panels there"); the line
  // drawings (LineArt.astro) stay in the code, out of the page.
  drawings: { label: 'Drawings', opts: [['ink', 'A · Sin City panels'], ['line', 'B · line art']], def: 'ink', settled: true },
  // The house rules' pictures (HouseObjects.astro; 2026-12-16, Luka: "can u do that comic art on this 4 aswell try more
  // into - ig : miss_kulik style direction", then "dont forget that jhon wicks / moblands charracters and MAN like they
  // want, its gentlemen club"): A, a panel for each rule in that ink, with the men of that world (made with AI on
  // Higgsfield; the club's red laid in its burgundy, tools/inkfilm/panel.py): the doorman locking the phone in its
  // pouch, the palm to the lens, the manager leading a guest to the door, the bow tie; B, the brandbook's objects as
  // they were. With the switch, until the club chooses.
  rules: { label: 'House rules', opts: [['comic', 'A · pen drawings'], ['objects', 'B · objects']], def: 'comic' },
  // The key's picture on a phone taller than 9:16 (2026-12-17): A as tall as the screen, its sides cut, so on an iPhone
  // the gate behind her left shoulder goes off the edge; B as wide as the screen (its whole width but 5% a side), her
  // whole face, the gate and its red line in, the black under the key carried on below it (gate.css, .gk-foot).
  phonefit: { label: 'Phone picture', opts: [['cover', 'A · as now'], ['fit', 'B · whole width']], def: 'cover' },
  // The entrance itself (2026-12-18, after the club saw Luka's film of 2026-12-17 and didn't like her, Luka away): A the
  // key alone, hanging on its chain in the yard, the gate far behind it (the same yard and key, drawn by Higgsfield from
  // the film's last frames with her taken out: tools/key/alone.mjs). It comes up out of the dark, only the gate's line
  // burning, and pressed, the lights go down again, the camera turns to the line in the dark and comes up in Luka's
  // flight where she has left it, so the way to the door is a second shorter (David: faster). B her lips and the key,
  // Luka's film, as it was. With the switch, until the club chooses.
  entry: { label: 'Entrance', opts: [['alone', 'A · key alone'], ['girl', 'B · her lips']], def: 'alone' },
};

export const NAMES = Object.keys(VARIANTS) as VarName[];

/** Is the client still choosing this part? Only in dev and preview, and only until it's settled. */
export const choosing = (name: VarName) => TEST && !VARIANTS[name].settled;

/** Should this version of the part be in the page? (All of them while the client is choosing; otherwise only the
 *  default.) */
export const show = (name: VarName, opt: Opt) => choosing(name) || VARIANTS[name].def === opt;

/** The version a production build shows. */
export const def = (name: VarName) => VARIANTS[name].def;

/** Before the first paint: each part's version, from ?<name>=, then localStorage, then the default. (A settled
 *  part accepts only its winner, so an old choice kept in a browser can't bring a hidden version back.) */
export const chooser = `(function (r) { var d = ${JSON.stringify(Object.fromEntries(NAMES.map((n) => [n, VARIANTS[n].def])))}; var ok = ${JSON.stringify(Object.fromEntries(NAMES.map((n) => [n, choosing(n) ? VARIANTS[n].opts.map((o) => o[0]) : [VARIANTS[n].def]])))}; var q = null; try { q = new URLSearchParams(location.search); } catch (e) {} for (var k in d) { var v = d[k]; try { var p = q && q.get(k); if (p && ok[k].indexOf(p) > -1) { v = p; localStorage.setItem('hl-v-' + k, p); } else { var s = localStorage.getItem('hl-v-' + k); if (s && ok[k].indexOf(s) > -1) v = s; } } catch (e) {} r.setAttribute('data-v-' + k, v); } })(document.documentElement);`;

/** The versions that aren't chosen stay out of sight (and out of the way of the keyboard and screen readers). (A
 *  settled part renders only its winner, so it needs none of these.) */
export const hideRules = NAMES.filter(choosing).flatMap((n) =>
  VARIANTS[n].opts.flatMap(([o]) => [
    `html[data-v-${n}]:not([data-v-${n}="${o}"]) [data-v="${n}:${o}"] { display: none !important; }`,
    ...(o === VARIANTS[n].def ? [] : [`html:not([data-v-${n}]) [data-v="${n}:${o}"] { display: none !important; }`]),
  ]),
).join('\n');
