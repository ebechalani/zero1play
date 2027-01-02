# Working on Zero1 Play

## Commands

| Command | What it does |
| --- | --- |
| `npx tsc -p tsconfig.json` | Type-checks everything (about five seconds) |
| `npx vitest run packages/core` | Runs the tests below one folder |
| `npm run test:e2e` | Builds the app and the portal, and tries them in a real browser. With `E2E_LANE=1` in front, a second run has folders and addresses of its own |
| `npm run test:games` | Plays every kind of game in a real browser, which takes about an hour. `npm run test:games -- chess` plays one. On GitHub, **Actions > Browsers** does it on several computers |
| `node tools/shot.mjs engines/memory/memory --name Easy --lang ar --size 1366x768 --out .artifacts/x.png` | Picture of one demo from the workbench |
| `node tools/screens.mjs .artifacts/x.png "engines/memory/memory&name=Game&lang=ar&level=3@390x844" …` | Many screens on one picture: every level, language and size at a glance |
| `npm run games` | Writes the list of all kinds of games, [GAMES.md](GAMES.md). Needed after every change of a template or of the settings of an engine, a test compares |
| `node tools/sheet.mjs "<glob>" --out .artifacts/x.png` | Contact sheet of drawings |

The workbench (`npx vite --config apps/workbench/vite.config.ts`, port 5199) shows
every exported component of any `*.demo.tsx` file under `packages/*/src` and
`apps/*/src`. Write a demo for each visual component: it is how you check your work.
It sends a demo as a few files, put together anew after every change, so that pictures are quick. With
`&modules` in the address every module comes by itself, which is easier to read in the browser's tools.

## Rules

1. Read `docs/ARCHITECTURE.md` and, for anything visible, `docs/ART_DIRECTION.md`.
2. The contracts in `packages/core/src/schema`, `core/src/engine.ts`,
   `core/src/library.ts`, `core/src/storage/types.ts`, `engine-sdk/src/types.ts` and
   `audio/src/types.ts` are shared by everybody. Do not change them alone.
3. Relative imports carry the file extension. Only erasable TypeScript syntax.
4. No interface text in components. Use `defineStrings` with English, French and
   Arabic, Arabic fully vowelled wherever children read it. Arabic orders speak to one boy
   or to one girl, so children read "we" instead ("نَضَعُ", "لِنَبْحَثْ"); the tests find the
   usual orders. Write the texts out as plain literals: the portal offers all of them for
   rewording, and `tools/lib/phrases.ts` reads them from the source code. What has to be
   computed is listed there under `COMPUTED`.
5. No emoji anywhere in the product. No stock pictures. Icons come from
   `packages/art`.
6. A control that does nothing must not exist. Never report a success that did not
   happen.
7. Look at the result: at 1366x768, at 1024x768, on a phone (390x844), and in Arabic.
8. Never a bare `<img>`. `Picture` shows things of the library, `Img` any other file and
   `Drawing` what the drawing kit makes. In Chrome and its relatives they draw a bitmap of
   the right size in the background; without that, screens freeze and shrunken pictures
   can turn pale or into coloured blocks (`packages/art/src/bitmap.ts` tells why).
   Whatever is printed, or enlarged by a transform, sets `--z1-detail` around its pictures
   (3 for paper). Tools that photograph the screen wait with `picturesReady(page)`.
9. What people can touch stays where it is. When a screen comes in, a button may fade in
   or grow around its own middle, and it has `pointer-events: none` until it can be seen.
   Otherwise the finger comes down on one button and leaves from another.
10. Measure speed in an ordinary Chrome window. The browsers of the tools and tests hide
    most troubles of the graphics chip.
11. Every box that scrolls has `position: relative`. Otherwise what is placed absolutely
    inside it (also every `.sr-only` text) does not scroll along and makes the page higher
    than the window. Grids that scroll have `grid-auto-rows: max-content`, or their rows
    get squashed.
12. What tells something about a child stays on the device. A voice may come from the
    internet, so a text with a nickname is only read aloud with `toStrangers`: the words
    for such a voice, without the name. `useSpeak` asks for them, and the tests of the app
    fail when a name would get out.
13. The styles of the design system stand in the layer `components.kit`. Whoever changes one
    of its parts writes in `components` or in no layer at all, and wins. Without that, the
    finished app decides otherwise than the development server: it loads its style sheets in
    another order. Judge sizes and places in the finished app.
14. Safari measures three things in its own way. A box with `aspect-ratio` and a border or an
    inner margin is a grid (`display: grid`): otherwise a circle becomes an egg. A box with
    `aspect-ratio` and margins beside it has a `width`. An invisible tick box over its label has
    `appearance: none`, or a `width` and a `height`. `tools/styles.test.ts` finds all three.
    No test finds these two: the grid in a `fieldset` with a visible title is a box of its own,
    because the title would take one of its places. And where things flow in CSS `columns`, the
    parent of a hidden label has `position: relative`, or the page grows far below its end.
15. In Safari, a button does not take the focus from a finger or the mouse, and in Arabic the
    arrow keys go the wrong way. `setUpKeyboard()` in `@zero1/ui` puts both right for a whole
    app. So give the focus with `focus()`, as anywhere else, and do not ask after a tap where
    the focus is. Words that are fitted to their place use `useLetters()`: that engine never
    says when its letters have arrived.
16. Names and words that somebody has typed may be Arabic in an English or French app. Where
    they stand alone, give them `lang={langOf(name)}`. `SpeechBubble`, `Plate` and `Dialog` do
    it for the Arabic words in a sentence. Without it, the letters for dyslexia squeeze them.
    A line that may end in three dots has `dir="auto"` as well, or it loses its beginning.
17. French words are long, the letters for dyslexia are wider, and everything must also have room
    with the largest letters. `1rem` grows with them, so a phone of 360 pixels is only 15rem wide
    then, and less than 30rem high: a rule for phones that lie on their side needs
    `(orientation: landscape)` as well. A word that does not fit is cut in two without a sign, or
    runs out of its button. `minmax(min-content, 1fr)` keeps the words of a grid whole. Where there
    is no room at all, `hyphens: auto` with `hyphenate-limit-chars: 13` gives the longest words a
    hyphen. `faultsOn` in `tests/e2e/checks.ts` finds words that are cut or stick out.
