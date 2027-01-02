# Game engines

An engine is a kind of game: memory, sorting, a robot on a grid. It contains no
educational content. A picture of a cow, the word "cow" and the fact that cows live
on a farm come from the library, and one engine plays with all of it.

This guide shows how to build an engine: the contract, a small complete example, the
shared parts, the rules, how to test, how to register it, and how old activities stay
playable. Read `docs/ARCHITECTURE.md` first.

## 1. How an engine works

```
template preset ──┐
chosen pictures ──┴─ createConfig ─→ config        saved in the activity
config + level + language + seed ─── plan ─→ rounds        plain data
one round ─→ Stage ─→ api.attempt(…), api.complete() ─→ the player
all rounds ─→ Worksheet ─→ paper
```

An engine has two halves. The logic has no user interface, so it also runs on the
server, in the admin portal and in tests. The view is React and is downloaded when the
game is first played. The logic of all games is loaded when the app starts, so it is kept
small: big tables (strokes of letters, tunes, maps) belong in files that only the stage and
the worksheet import, and a round holds an id.

```
packages/engines/src/<id>/
  logic.ts           EngineLogic: configuration, rounds, checks, ideas
  Stage.tsx          one round on the screen
  strings.ts         words on the stage and on paper, in three languages
  Worksheet.tsx      the same rounds on paper, when paper makes sense
  Editor.tsx         only when the content is more than lists of pictures
  view.ts            joins the visible parts
  <id>.demo.tsx      demos for the workbench
  <id>.drive.mjs     checks in a real browser
```

**The player owns everything that games share**: the instruction and its voice, the
companion, praise, sounds for right and wrong, stars, hints, pauses, time, the next
round, saving. A stage renders one round and reports what happened.

## 2. The contract

### EngineLogic (`packages/core/src/engine.ts`)

| Member | What it does | Keep in mind |
| --- | --- | --- |
| `id`, `version`, `name`, `description` | Who it is. The name begins the title of a new game ("Counting: Fruit"), so children read it. The description is for teachers. | The name is fully vowelled in Arabic. See section 8 for versions. |
| `schema` | A zod schema that completes and checks a configuration. | Every key has a default, so `schema.parse({})` works. Every number and list has a limit: files are imported from anywhere. |
| `createConfig` | A playable configuration from chosen pictures and the preset of a template. | `startingConfig` from the kit merges the preset with the administrator's level settings. |
| `instructions` | One spoken sentence for children, in three languages. | Arabic is fully vowelled and says what we do ("نَعُدُّ"), never what one boy has to do ("عُدَّ"). It may depend on the configuration, on the level when the task changes with it, and on the round when the rounds ask for different things: `instructions(config, difficulty, round)`. The friend says it again only when the words change. Without a round it says what fits all of them. Where a teacher has written or recorded one sentence for the whole game, the friend says that once, at the beginning. He adds the sentence of the first round if it differs from the general one, and later says only the sentences of the rounds, whenever they change: otherwise nobody would know how many things to collect. |
| `resourceIds` | Every resource the configuration mentions. | Forget one, and it is missing in saved activities, downloads and exports. |
| `slots` | Where the teacher puts pictures in the studio. Empty for games that are not about pictures, such as a maze: `suggest` then has no ideas. | `get` and `set` return new objects. `set(config, ids, resource)` can look up what is known about a new picture, for example to put it into the right basket. When a setting decides whether pictures are used at all, `needs(config)` says how many are needed now, or `null` for none: teachers are then not asked for them, and the place stays hidden. |
| `settings` | What teachers can change in the studio: a `toggle`, a `number`, a `choice`, several of them (`multi`), or `lines` of their own words. | `level: true` for settings that differ per difficulty. |
| `validate` | What would make the game unplayable (`error`) or confusing (`warning`). | Say what to do about it: "Add 2 more pictures." |
| `plan` | Builds the rounds. | See below. |
| `help` | What the light bulb does. `answer`: two hints, and then the solution. `tips`: a good idea as often as somebody asks, and never a solution, for board games and games of skill. `none`: free play has no light bulb. | Without it: `answer`. A game with `tips` sees `env.reveal` only when a teacher allows so many tries and no more: the round is over then, and the friend says "Never mind! On we go." |
| `levelled` | False when another level changes nothing, as on an empty page to write on: nobody is offered a level then, neither children nor teachers. | Without it, every level has to bring other rounds. A test looks at every game of the library. |
| `printable` | False when the game makes no sense on paper, such as rolling a ball. | Without it, everything can be printed. A view whose engine always says no needs no `Worksheet`. |
| `suggest` | Ideas for Zero1 Magic: which games can these pictures become, and which facts are missing for more? | Every idea must be playable as it is. |
| `retheme` | Swaps pictures that are only decoration for those of a theme. | Leave it out when the pictures are what is being learned. |
| `migrate` | Brings an old configuration up to date. | See section 8. |

`plan` is the heart of an engine:

- It is pure. Chance comes from `ctx.rng` only, never from `Math.random()` or the
  clock. The same seed gives the same rounds, and that is how a child continues a game
  tomorrow.
- Rounds are plain data: ids, numbers, words. No resources, no functions.
- `ctx.resource(id)` can be undefined. Leave such a picture out and build fair rounds
  from the others. Return an empty list when there is not enough left.
- Respect `rules.rounds` (null means: as many as the level says) and `rules.shuffle`.
- Rounds are fair: exactly one right answer, and never two things with the same name
  in the current language.

The kit in `packages/engines/src/kit` does most of this:

| Function | Purpose |
| --- | --- |
| `zIds(max?)` | A list of resource ids without repetitions |
| `zLevels(shape, defaults)`, `setLevel(config, level, patch)` | Settings that exist once per difficulty |
| `startingConfig(engineId, catalog, preset)` | Preset plus the administrator's level settings |
| `available(ids, ctx)`, `isPicture`, `allNamed`, `uniqueByName` | Finding usable pictures |
| `targetsFor(rng, items, rounds, shuffle)` | One target per round; everything comes up once before anything comes up twice |
| `distractors(rng, answer, pool, count, { lang, similar })` | Plausible wrong answers |
| `tooFew`, `nameIssues`, `missingNames` | Ready-made problems and questions |
| `haveSameShadow(one, other)` | Two boxes show things whose shadows look the same, such as two flags. In a game with shadows both are right. |

### Stage (`packages/engine-sdk/src/types.ts`)

A stage gets `config`, `round`, `roundIndex`, `roundCount`, `env` and `api`. It is
mounted afresh for every round, so its state simply starts with `useState`.

| `env` | Meaning |
| --- | --- |
| `lang`, `dir`, `numerals`, `difficulty`, `catalog`, `theme` | The world around the game |
| `resource(id)` | A resource, or undefined when it is not on this device |
| `friend` | A mascot who can act in the game, such as the robot on a board. Never the one who talks beside it. |
| `showWords` | Write the word below pictures |
| `tapMode` | Somebody prefers two taps to dragging. Dragging must keep working. |
| `reducedMotion`, `speed`, `scale` | No motion; slower or faster motion; bigger pieces |
| `hint` | How many hints were asked for in this round: 0, 1 or 2. The first narrows down, the second points at the answer. |
| `reveal` | Show the solution and ignore input. The player goes on by itself. Its button "Go on" stands beside the companion, so the stage keeps all its room. |
| `paused` | Ignore input: a menu is open, the solution is shown, or the round is over. |
| `held` | A menu lies above the game: everything stands still and is silent, also a shown solution, and goes on afterwards. |

| `api` | Meaning |
| --- | --- |
| `attempt({ question, correct, resourceId })` | Report every answer, right or wrong. The player plays the sound and lets the companion react. `question` is unique within the round. The first report for a question decides "right the first time". `resourceId` is what is being learned, for revision later. With `quiet: true` it only counts, for games that report several questions at once or say themselves how it went. |
| `complete()` | The round is solved. Call it once, right after the last correct attempt. The player celebrates and goes on. |
| `markSolved()` | Everything is right, but the game still says or shows something before `complete()`. A child who leaves in this moment keeps the round. `useEnding` calls it for you. |
| `keep({ bytes, mime, width, height })` | The child has made a picture that is worth keeping. Call it before `complete()`, and only when somebody has really painted. It goes into the album of the child; where there is none, such as in a preview, nothing happens. `canvasPicture(canvas)` and `svgPicture(svg)` make the picture. |
| `say(text)`, `sayResource(resource)`, `playSound(resource)` | Speak or play. They return promises. The friend is never cut off: words and sounds of the game wait for the end of their line. `playSound` resolves to false when a resource has no sound or nothing could be heard. |
| `ask(question)` | A second question in the same round, such as "And how many are left over?". The friend says it, and until the round is over it stands in the bubble, where it can be heard again. |
| `sfx(name)` | Small sounds such as `flip` or `drop`. Not for right and wrong, which the player plays. |
| `note(pitch, { instrument, seconds, volume })` | One note of an instrument, at once. 60 is middle C, 72 the C above it. The instruments are listed in `packages/audio/src/synth/timbres.ts`. |
| `sparkle(element)` | A burst of stars on an element |
| `mascot(expression, ms?)` | Lets the companion react |
| `announce(text)` | Tells screen readers what happened |

**Which questions to report.** One for each thing that can be right the first time: a letter,
a sum, a picture in its basket. A game with an unclear success (steering a boat, a match
against a friend) reports a few that mean something, so that whoever finishes has one star,
whoever does it well has three, and nobody gets hundreds of questions into their progress.

### Worksheet and ContentEditor

`Worksheet` gets the rounds of `plan` and prints them. Most studios need no
`ContentEditor`: slots and settings are enough. Write one when the content is a map, a
set of baskets or anything else that is not a list.

Every `onChange(config)` of an editor is one step of "undo". While somebody writes a word
or draws a line, name what is going on, for example `onChange(config, 'question')`: changes
of the same kind that follow each other quickly become one step.

## 3. A complete example

"Odd one out" shows a few pictures of one category and one of another. Three short
files, and it works with a mouse, fingers, keys, screen readers, in three languages, on
every screen and on paper. (This is its smallest form. The one in the repository can do more.)

```ts
// packages/engines/src/odd-one-out/logic.ts
import { forLevel, type EngineLogic, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, isPicture, targetsFor, text, tooFew } from '../kit/pictures.ts';

const zOddConfig = z.object({
  items: zIds(),
  levels: zLevels(
    { choices: z.number().int().min(3).max(6), rounds: z.number().int().min(1).max(20) },
    { 1: { choices: 3, rounds: 5 }, 2: { choices: 4, rounds: 6 }, 3: { choices: 6, rounds: 8 } },
  ),
});
export type OddConfig = z.output<typeof zOddConfig>;

export interface OddRound {
  choiceIds: string[];
  oddId: string;
}

/** Pictures of the same category, when there are at least two of them and something else besides. */
function families(pictures: Resource[]): Resource[][] {
  const byCategory = new Map<string, Resource[]>();
  for (const picture of pictures) byCategory.set(picture.category, [...(byCategory.get(picture.category) ?? []), picture]);
  return [...byCategory.values()].filter((family) => family.length >= 2 && family.length < pictures.length);
}

export const oddOneOut: EngineLogic<OddConfig, OddRound> = {
  id: 'odd-one-out',
  version: '1.0.0',
  name: text('Odd one out', "Trouver l'intrus", 'الصورة المختلفة'),
  description: text('Find the picture that does not belong to the others.', "Trouver l'image qui ne va pas avec les autres.", 'إيجاد الصورة التي لا تنتمي إلى المجموعة.'),
  schema: zOddConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zOddConfig.parse({ ...startingConfig('odd-one-out', catalog, preset), items: resources.filter(isPicture).map(({ id }) => id) }),
  instructions: () => text('One picture does not belong here. Which one?', "Une image n'a rien à faire ici. Laquelle ?", 'صُورَةٌ وَاحِدَةٌ لَا تَنْتَمِي إِلَى الْمَجْمُوعَةِ. مَا هِيَ؟'),
  resourceIds: (config) => config.items,

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text('Mix at least two categories.', 'Mélangez au moins deux catégories.', 'امزج بين فئتين على الأقل.'),
      kinds: ['object', 'animal', 'shape', 'number', 'letter'],
      min: 3,
      max: 60,
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'choices', type: 'number', level: true, min: 3, max: 6,
      label: text('Pictures to choose from', 'Images proposées', 'عدد الصور المعروضة'),
      get: (config, level) => config.levels[level].choices,
      set: (config, choices, level) => setLevel(config, level, { choices }),
    },
  ],

  validate: (config, ctx) => {
    const few = tooFew(config.items, ctx, 3);
    if (few.length > 0 || families(available(config.items, ctx)).length > 0) return few;
    const message = text('Add two pictures of one category and one of another.', "Ajoutez deux images d'une catégorie et une d'une autre.", 'أضف صورتين من فئة وصورة من فئة أخرى.');
    return [{ level: 'error', slotId: 'items', message }];
  },
  plan: (config, { rng, rules, difficulty, resource }) => {
    const pictures = available(config.items, { resource });
    const level = forLevel(config.levels, difficulty);
    return targetsFor(rng, families(pictures), rules.rounds ?? level.rounds, rules.shuffle).map((family) => {
      const odd = rng.pick(pictures.filter((picture) => !family.includes(picture)));
      const choices = rng.shuffle([odd, ...rng.sample(family, level.choices - 1)]);
      return { oddId: odd.id, choiceIds: choices.map(({ id }) => id) };
    });
  },

  suggest: ({ resources, catalog }) => {
    const pictures = resources.filter(isPicture);
    if (families(pictures).length === 0) return { ideas: [], missing: [] };
    return {
      ideas: [
        {
          id: 'odd-one-out:category', templateId: 'odd-one-out', engineId: 'odd-one-out',
          title: text('Which one is different?', 'Lequel est différent ?', 'أَيُّهَا مُخْتَلِفٌ؟'),
          reason: text('The pictures come from different categories.', 'Les images viennent de catégories différentes.', 'الصور من فئات مختلفة.'),
          config: oddOneOut.createConfig({ resources: pictures, catalog }),
          score: 0.6,
        },
      ],
      missing: [],
    };
  },
};
```

```tsx
// packages/engines/src/odd-one-out/Stage.tsx
import { FitPieces, PictureTile, useChoices, type StageProps } from '@zero1/engine-sdk';
import type { OddConfig, OddRound } from './logic.ts';

export function Stage({ round: { choiceIds, oddId }, env, api }: StageProps<OddConfig, OddRound>) {
  const choices = useChoices({ env, api, ids: choiceIds, answerId: oddId, resourceId: oddId });
  return (
    <FitPieces count={choiceIds.length} gap={24}>
      {choiceIds.map((id) => (
        <PictureTile
          key={id}
          resource={env.resource(id)}
          showName={env.showWords}
          state={choices.stateOf(id)}
          onPress={(tile) => choices.choose(id, tile)}
        />
      ))}
    </FitPieces>
  );
}
```

```tsx
// packages/engines/src/odd-one-out/Worksheet.tsx
import { defineStrings, useT } from '@zero1/i18n';
import { ExercisePages, PictureBox, TickCircle, type WorksheetProps } from '@zero1/engine-sdk';
import type { OddConfig, OddRound } from './logic.ts';

const S = defineStrings('odd-one-out', {
  tick: { en: 'Tick the picture that does not belong.', fr: "Coche l'intrus.", ar: 'نَضَعُ عَلَامَةً تَحْتَ الصُّورَةِ الْمُخْتَلِفَة.' },
});

export function Worksheet({ rounds, env }: WorksheetProps<OddConfig, OddRound>) {
  const t = useT();
  return (
    <ExercisePages items={rounds} perPage={5} instruction={t(S.tick)}>
      {({ choiceIds, oddId }) => (
        <div className="flex flex-1 justify-evenly">
          {choiceIds.map((id) => (
            <div key={id} className="grid justify-items-center gap-[2mm]">
              <PictureBox resource={env.resource(id)} size={24} />
              <TickCircle right={id === oddId} />
            </div>
          ))}
        </div>
      )}
    </ExercisePages>
  );
}
```

```ts
// packages/engines/src/odd-one-out/view.ts
import type { EngineView } from '@zero1/engine-sdk';
import type { OddConfig, OddRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<OddConfig, OddRound> = { engineId: 'odd-one-out', Stage, Worksheet };
```

```tsx
// packages/engines/src/odd-one-out/odd-one-out.demo.tsx
import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { oddOneOut } from './logic.ts';
import { view } from './view.ts';

const items = ['cow', 'sheep', 'horse', 'lion', 'apple', 'banana', 'pear', 'sun', 'moon', 'cloud'];

export const Game = () => <StageHarness view={view} logic={oddOneOut} config={{ items }} background="bg-forest" />;
```

## 4. The parts

Everything comes from `@zero1/engine-sdk`. The demos in `packages/engine-sdk/src/demo`
show each part in use; `drag.demo.tsx` and `connect.demo.tsx` contain three complete
games. All parts work with touch, mouse, pen, keyboard and screen readers, in both
reading directions and without motion. Use them before you write your own.

### Pieces

| Part | Most important props |
| --- | --- |
| `PictureTile` | `resource`, `showName`, `silhouette`, `state`, `onPress(tile)`, `size`, `paint` |
| `WordTile` | `text`, and those of every tile: `state`, `onPress`, `size`, `paint`, `label` |
| `NumberTile` | `value`, in the digits the reader uses |
| `Tile` | `children`: anything else, for example an `Icon`. Give it a `label`. |
| `DropZone` | `id`, `label`, `kind`: `slot` for one piece or `basket` for many, `title`, `paint`, `filled`, `hint`, `accepts` |
| `Caption` | A word on a label that can be read on every background |
| `FitText` | Text that shrinks until it fits its box. The box gets its size from outside: when it grows with its text, nothing ever shrinks. |
| `useLetters()` | How many fonts have arrived. Whoever measures words measures again when it changes, because other letters stood in for the real ones. |

`state` is `idle`, `selected`, `correct`, `retry`, `hint`, `disabled` or `matched`. Each
one has its own sign, shape and motion, so nobody has to tell colours apart. A tile with
`onPress` is a button; inside a `DragPiece` it is not, because the piece itself listens.
`paint` is a colour of the toy box (`blue`, `leaf`, `coral` …) or a hex colour from the
catalogue.

Two hooks keep track of answers:

- `useChoices({ env, api, ids, answerId, question?, resourceId?, onRight? })` is the whole
  rule of "which one is it?": it reports, shakes wrong pieces, shows hints and the
  solution, and completes the round. It returns `stateOf(id)`, `choose(id, tile)` and
  `isSolved`. With `onRight` the game decides itself what comes next.
- `useMarks(env.speed)` returns `of(id)`, `flash(id, 'retry')` for a moment,
  `set(id, 'correct')` for good, and `clear()`.

Give buttons of your own `{...usePress(onPress)}` instead of `onClick`: a touch counts as
soon as it ends, so two children can tap at the same moment.

And two parts end a round well, when a game shows or says something last:

- `await heard(api.sayResource(cow), env.speed)` waits until the name was said and there was
  time to look, but never for long when no voice comes.
- `useEnding(isRight, isHeard, env, api)` completes the round, once, as soon as both are true.
  While the game is paused it waits. The player hears of `isRight` immediately, so nobody loses
  the round who leaves before the last word.

### Layout

A round always fits the stage without scrolling, from a phone of 360x560 to a
whiteboard. Pieces are as big as possible.

| Part | Use it for |
| --- | --- |
| `StageLayout` | A question and a tray to choose from. `question` and `tray` each take `count`, `children`, `aspect` (width divided by height), `max` (ideal width on a tablet) and `cols`. It finds out whether side by side or one above the other is better. |
| `FitPieces` | One group of pieces that fills the box around it: `count`, `gap`, `aspect`, `max`, `cols`. Also inside a basket. |
| `PieceGap` | An empty place that keeps the others where they are when a piece has gone |
| `useStageSize(ref)`, `fitGrid({ count, width, height, … })`, `PieceGrid` | Your own arrangement |

`count` may be higher than the number of children. Keep it constant during a round, so
that nothing changes its size while a child is playing.

### Moving pieces

```tsx
<DragArea env={env} api={api} onDrop={({ pieceId, targetId, target }) => {
  const correct = isRight(pieceId, targetId);
  api.attempt({ question: pieceId, correct, resourceId: pieceId });
  if (!correct) return false;      // it shakes its head and flies home
  setPlaced({ ...placed, [pieceId]: targetId });   // render it there, and it glides there
}}>
  <DropZone kind="basket" id="farm" label={t(farm)} title={t(farm)}>…</DropZone>
  <DragPiece id="cow" label={t(cow.name)}><PictureTile resource={cow} /></DragPiece>
</DragArea>
```

| Part | Props |
| --- | --- |
| `DragArea` | `env`, `api`, `onDrop(drop)`, `onPick?(pieceId)`: a good moment to say a name, `onMiss?(pieceId)`. Where a tap or a key is enough because the place is known: `placeFor?(pieceId)` with the id of the target (null: this tap does not count), and `help?` with the words for screen readers. See `pattern` |
| `DragPiece` | `id`, `label`, `disabled` once it has found its place, `copy` when there are plenty of them, such as commands for a robot, `everyTap` when a tap does something with the piece where it lies |
| `DropZone`, or `DropTarget` without any look | `id`, `label`, `accepts`: true, false or `(pieceId) => boolean`. Targets may lie inside other targets; the inner one wins. `waitAt`: how high a piece floats that is carried with keys, from 0 (upper edge) to 1 (lower edge), so that it does not hide what the place shows |
| `useTargetView(id)` | `idle`, `ready` or `over`, for a target with its own look |

Tapping (tap a piece, tap a place) and keys (Enter picks up, arrows or Tab choose a
place, Enter puts down, Escape puts back) work without any further code, and so do the
announcements for screen readers. Render a placed piece as a child of its target. A
piece may be an attempt only when it was dropped on a target: one that is dropped beside
them simply flies home.

Small hands often tap twice. Two quick taps on the same spot count once, except on a stack
(`copy`), where every tap brings one more, and on a piece with `everyTap`, such as a wire that
every tap turns a little further. A piece on the way to its new place does not
catch taps: they are for what lies below it.

### Ropes

`RopeBoard` connects two columns, such as pictures and words:
`start` and `end` take `ends` (`id`, `label`, `done`, `children`) and `aspect`; `links`
are the ropes that are tied (`from`, `to`, `hint` for dots that point the way);
`onConnect(startId, endId, target)` returns false to refuse. Ropes can be pulled from
both sides. `ConnectorLayer links={…}` alone draws ropes between any elements with
`data-anchor={id}` in the box around it.

Pieces have softly rounded corners. A game with round ones sets `--piece-round: 0.5` around
the piece and its `.z1-drag-body`, so that the focus ring, the sign and the empty place
are round as well.

### Things that move by themselves

`useGameLoop({ runs, speed, step, draw })` is the clock of games with a ball, a boat or
falling letters. `step` moves the world on by exactly `STEP` seconds, so a game behaves the
same on every machine; `draw` writes `style.transform` of a few elements, once for every
picture of the screen. Keep the world in a ref and `step` in a pure function without React,
so that a test can play the game. Never set React state sixty times a second.

`useLater(env.held)` is for everything that happens a little later: the next note of a tune, a
card that turns back, a word after a sound. `later(what, ms)` works like `setTimeout`, but it
stands still while a menu is open and is forgotten when the round has gone; `wait(ms)` is the
same as a promise. A bare `setTimeout` goes on behind the menu and after the child has left.

`useShownSteps(count, wished, env)` says how many steps of the shown solution can be seen by
now. The player goes on after seven seconds (`ANSWER_TIME`), so long solutions run faster
(`showPace`), a slow computer leaves out a picture instead of being late, and the solution
stands still while a menu is open.

### Board games for two

`packages/engines/src/kit/match` does everything that board games share: the friend who plays
against the child, whose turn it is, taking a move back, tips, the switch "two children", the name
plates, the ending and its words, keys and screen readers. An engine writes the rules and draws
the board. `line-up` is the example to read.

| File | What it is for |
| --- | --- |
| `rules.ts` | `Rules<State, Move>`: `turn`, `moves`, `play`, `outcome`, `judge`, and if needed `key` for positions that come back and `isLoud` for captures. States and moves are plain data. `Side` is 0 (ring) or 1 (bar) |
| `rounds.ts` | `planMatches(rng, count, difficulty)`: who begins, and the seed. The only file that `logic.ts` may import |
| `search.ts` | `FRIENDS.careless`, `attentive` and `strong`; `growing(strength, round, rounds)` lets the friend become a little better from match to match; `bestMove` for tests |
| `useMatch.ts` | The hook: `useMatch({ rules, start, child, seed, strength, describe, env, api })` returns `state`, `turn`, `moves`, `play(move)`, `last`, `outcome` and `tip` |
| `MatchTable.tsx` | The table around the board. It gives the board its size in pixels |
| `Piece.tsx`, `places.ts` | Pieces, marks for possible places and the last move, and one Tab stop with arrows for all places |

- Nobody can move and there is no `outcome`: that is a draw. If being stuck means losing, say so
  in `outcome`.
- `moves` puts promising moves first, such as captures. That makes the friend much stronger.
- Games with hidden things, or with a move that is known to be the best, choose for the friend
  themselves with `choose(state, rng, 'answer' | 'tip')`.
- The kit reports how it went. Call neither `api.attempt` nor `api.complete`, and let
  `logic.ts` say `help: () => 'tips'`: a match has no solution to show.
- Test the rules with a few hundred matches at random, and the friends against each other.

### Keyboards and number pads

`PadStage`, `Keyboard`, `NumberPad` and `useKeys` come from `@zero1/engine-sdk`. A child
types on the screen or on a real keyboard, and the same function gets every sign:

```tsx
useKeys({ lang: env.lang, paused, signs: 'digits', onSign: write, onDelete: erase, onEnter: check });
return (
  <PadStage kind="numbers" pad={<NumberPad paused={paused} onKey={write} onDelete={erase} onEnter={check} />}>
    <TheGame />
  </PadStage>
);
```

- `PadStage` decides whether the pad lies below the game or beside it, and the game keeps a box
  of its own in which `useStageSize` works.
- Digits arrive as `0` to `9` and the decimal sign as a comma, whatever the keys show.
- `write` returns false for a sign that does not fit: then the key shakes its head.
- `glow` lets a key beckon. Use it for hints and at level 1 only. `shown` leaves only a few,
  very large keys, for example the letters of one word.
- `matches(typed, wanted, { loose })` compares words as children write them: capitals and vowel marks
  never matter, and `loose` forgives accents and hamza.
- Never listen to `keydown` yourself. The hook takes care of held keys, dialogs, eastern digits
  and of children who write Arabic on a Latin keyboard.

### Notes and instruments

`packages/engines/src/kit/music` has a `Staff` with both clefs, a `Piano`, a `Xylophone`
and a `Drum`. A pitch counts semitones as pianos do: 60 is middle C. Every white key has a colour
and a sign (`lookOf`), the same on the staff and on every instrument, and its name in each language:
C D E, do ré mi, دو ري مي. The sounds are made by the computer, so there are no recordings to load.

### Pictures and characters

| Part | Props |
| --- | --- |
| `Picture` | `resource`, `silhouette`, `still`, `expression`, `alt`. A missing file becomes a friendly placeholder with the name. |
| `CharacterView` | `id`: `zero`, `one` or a character of the library, `expression`, `talking`, `look`, `still` |
| `SceneBackdrop`, `useScene()` | A background; where its `ground` is, and whether it is `dark` |
| `useFileUrl(file)` | The address of any file for `Img` (from `@zero1/art`) or `<audio>` |

### Worksheets

Everything is measured in millimetres and black and white friendly. Solutions appear on
the teacher's copy by themselves. Whoever prints a worksheet puts a `WorksheetProvider`
with `title`, `instruction` and `answers` around it.

| Part | Props |
| --- | --- |
| `ExercisePages` | `items`, `perPage`, `instruction`, `children(item, index)`: numbered exercises on as many pages as they need |
| `WorksheetPage` | `instruction`, `page`, `pages`: one sheet of A4 with name, date and title |
| `PictureBox` | `resource`, `size`, `silhouette`, `showName`, `plain` |
| `AnswerBox`, `WritingLine`, `TickCircle` | `children` or `right`: the solution. `glue` for boxes that something is glued into, `trace` for words to trace |
| `JoinColumns` | `start`, `end`, `links`: two columns to join with a pencil |
| `CutLine`, `CutCards` | Something to cut out |

Give a worksheet its own `instruction`: on paper nobody drags or listens.

## 5. Rules

1. **Pictures come from the library.** No ids of pictures and no "if it is a cow". If a game
   needs a fact about them, it is an attribute in the catalogue. If the fact is missing,
   `suggest` asks for it. What only this engine needs, such as the pieces of a board game or
   the melodies of a music game, lies in its own folder.
2. **No pressure.** No countdowns, no lives, no "wrong". A piece that does not fit shakes
   its head and goes home, and the child tries again. A time limit exists only when a
   teacher sets one, and then the player shows it.
3. **Praise effort.** The player praises. A stage adds `api.sparkle` where something was
   right, and nothing else that competes for attention.
4. **Everything works with taps and with keys.** Dragging is never the only way. What can
   be touched is at least 64 px big, has a name for screen readers and a visible focus.
   Parts with their own look draw it with `var(--focus)` outside and `var(--focus-inside)`
   next to it: these colours can be seen in light and in dark scenes.
5. **Meaning is never carried by colour alone**, and never by sound alone.
6. **Right to left.** Use logical properties (`ms-4`, `inset-inline-start`) and look at the
   game in Arabic. Pictures, clocks, arithmetic and orders for a robot are not mirrored:
   the icon `turn-left` stays as it is, while `undo` turns around. A sum has the styles
   `direction: ltr; unicode-bidi: isolate-override`: `dir="ltr"` alone is not enough, because
   Chrome writes ٢ + ٣ from the right even there.
7. **Reduced motion.** With `env.reducedMotion` nothing moves by itself, and everything can
   still be understood. Divide your own durations by `env.speed`. Animate only `transform`
   and `opacity`.
8. **Respect `paused`, `held` and `reveal`.** The player ignores reports then, so a stage must
   not change either. While `held` is true nothing moves and nothing sounds. The shared parts
   take care of it when they get `env`.
9. **Words** for people live in `defineStrings` with English, French and Arabic, vowelled
   where children read it. From `useLocale()`, numbers go through `n()`, and names that
   stand one after the other through `listOf()`. What is **said** is the phrase itself,
   `spoken()` or `spokenCount()`, never `t()` or `tn()`: a child may read Arabic without
   vowel marks, but a voice cannot. A lonely question mark is `UNKNOWN`, because the Arabic
   one looks the other way. Words of a round that children read, such as a name, a question or
   the cards of a sentence, are shown with `t(text)`: it leaves the marks out where nobody wants
   them, and where the browser puts them in the wrong places. `marks.test.tsx` opens every kind
   of game and its worksheet to see to it.
10. **Fits every screen** without scrolling, with the largest number of pieces that the
    settings allow.
11. **Fits every scene.** Whoever makes an activity chooses where it takes place, and space
    is dark. The shared pieces can be seen anywhere. Your own words belong on a `Caption`,
    never directly on the background, and `useScene().dark` helps with everything else.

## 6. Testing

**Logic.** `packages/engines/src/logic.test.ts` runs the same checks for every registered
engine: rounds are the same for the same seed, configurations survive saving, missing
pictures are left out, every text exists in three languages, every idea is playable. Add
what is special about yours under "fair rounds", over many seeds. `extremes.test.ts` beside it
sets every setting of every template to its smallest and to its largest value: a search that
never ends would freeze the app, so a game that is not ready in time is stopped and named.

**By eye.** `StageHarness` plays an engine as it will look in the player: same size of the
stage, same bar, companion and scene. Open a demo in the workbench:

```
http://localhost:5199/?demo=engines/odd-one-out/odd-one-out&name=Game&lang=ar&level=3
```

The bar below the game changes the level and the language and shows what the stage
reports. The address can start it in any situation: `level=1..3`, `round=0…`, `hint=1`,
`reveal=1`, `paused=1`, `tap=1`, `words=1`, `numerals=arabic`, `scale=1.4`, `speed=0.5`,
`seed=7`, `scene=bg-space`, `reduced=1`, `page=worksheet`, `page=answers`, and `bare=1` without the
bar.
`node tools/screens.mjs out.png "engines/odd-one-out/odd-one-out&name=Game&bare=1&lang=ar&level=3@390x844" …`
puts any number of such screens on one picture. `--click "selector;selector"` taps first.
`createDemoLibrary(ids)` makes a library of demo pictures; pass complete resources, made
with `demoResource({ id, … })`, for special cases such as a missing file or a very long
name.

Look at 360x560, 390x844, 844x390, 1024x768, 1366x768 and 1920x1080, in English, French
and Arabic, with the fewest and the most pieces, with `hint=2`, with `reveal=1` and in the
dark (`scene=bg-space`).

**By hand.** A stage needs a real layout, so component tests without a browser see
nothing. `@zero1/engine-sdk/harness/driver.mjs` plays demos in a real one:

```js
// packages/engines/src/odd-one-out/odd-one-out.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const GAME = 'demo=engines/odd-one-out/odd-one-out&name=Game';

check('hints lead to the answer, with keys only', `${GAME}&hint=2`, async ({ page, log }) => {
  await page.locator('[data-state="hint"]').focus();
  await page.keyboard.press('Enter');
  equal('right pieces', await page.locator('[data-state="correct"]').count(), 1);
  truthy('the round is not complete', (await log()).includes('complete'));
});
await runChecks();
```

`node packages/engines/src/odd-one-out/odd-one-out.drive.mjs` plays it, and
`npm run test:games` plays those of all games. For games with pieces, the table that every
check receives also has `piece(id)`, `target(id)`, `mouse(from, to)`, `swipe(from, to)`,
`tap(locator)`, `whereIs(id)` and `settled()`; see `packages/engine-sdk/src/demo/drive.mjs`.
`sorting.drive.mjs` is a good example of a whole game: a mouse, a finger, taps, keys, a
miss, hints, the answer, a pause in the middle of the ending, a window that turns, and the
teacher's editor. With `E2E_BROWSER=webkit` in front, the checks play in the engine of
Safari. Those that move single fingers are left out there. On a Mac, its Tab key passes over
buttons, so the checks press Option and Tab.

**On paper.** Print the worksheet once, with and without answers.

## 7. Adding an engine and a template

**An engine** is code and arrives with an update of the app.

1. Build the folder as in section 1.
2. Add the id to `ENGINE_IDS` in `packages/core/src/schema/activity.ts`.
3. Run `npx tsc -p tsconfig.json`. It names every other place that has to know the new
   engine: the registry (`logic.ts` and `views.ts` in `packages/engines/src`), its place in
   a lesson (`packages/core/src/magic/lesson.ts`), and its sign and picture on the cards
   (`packages/player/src/covers/<id>.tsx`, entered in `index.ts` beside it; `Scene` in
   `parts.tsx` is a free drawing of 120 × 80). A card shows nearly all of a drawing, the round
   window of an island only an upright oval in its middle, 60 wide and 72 high, with the play
   button over its lower right. `Look` turns the window to what the game is about, and `At`
   keeps a picture of the library in its place in every shape. The letters of
   a cover are those that the child will read: `ArabicLetter` stands in for a Latin one.
4. Add at least one template, or nobody will find the game. The words that Zero1 Magic
   understands for a kind of game are in `packages/core/src/magic/vocabulary.ts`.
5. Add at least one ready-made game for children in `packages/content/src/activities/games/<id>.ts`, and
   put it under the next version in `packages/content/src/activities/newest.ts`. So it gets the sign "New".
   Every template needs one, and a test asks for it.

**A template** is data: an engine, a preset and words for teachers. It needs no code.
Those that ship with the app are in `packages/content/src/catalog/templates/`, one file for
each engine:

```ts
{
  id: 'odd-one-out', engineId: 'odd-one-out', group: 'logic', preset: {},
  name: text('Odd one out', "Trouve l'intrus", 'الصورة المختلفة'),
  description: text(
    'Children look for the picture that does not belong to the others.',
    "Les enfants cherchent l'image qui ne va pas avec les autres.",
    'يبحث الأطفال عن الصورة التي لا تنتمي إلى المجموعة.',
  ),
},
```

`preset` is merged into the configuration by `createConfig`. One engine usually has
several templates: "Match the shadows" and "What goes together" are both `drag-drop`.
Administrators can add, rename, order and switch off templates in the portal, and a
published template works in every installed app that has its engine.

## 8. Versions: how old activities stay alive

An activity remembers which engine version made it. Teachers keep activities for years,
and they travel as files between devices with older and newer apps.

| Change | New version | Old activities |
| --- | --- | --- |
| Better pictures, fixed mistakes | 1.0.1 | Play as they are |
| A new setting with a default | 1.1.0 | Play as they are: `schema` fills it in |
| A setting is renamed, moved or means something else | 2.0.0 | `migrate` brings them up to date |

`readConfig` in `packages/core/src/magic/config.ts` does this whenever an activity is
opened, played or imported:

- Made by a newer major version than this app has: the app says kindly that it needs an
  update.
- Made by an older version: `migrate(config, madeVersion)` runs on a copy, and `schema`
  checks the result.
- Whatever `schema` refuses is not played.

```ts
version: '2.0.0',
migrate(config, from) {
  if (compareVersions(from, '2.0.0') >= 0) return config;
  // Before 2.0.0 there was one number of choices for all levels.
  const { choices = 4, ...rest } = config as { choices?: number };
  return { ...rest, levels: { 1: { choices }, 2: { choices }, 3: { choices } } };
},
```

- `migrate` is called for every older version, so it looks at `from` step by step, and it
  keeps all steps for ever. An activity from version 1 may arrive after version 5.
- It gets data that nobody has checked. Be tolerant; `schema` has the last word.
- Keep a real configuration of every major version in a test, and check that it can still
  be played.
- Never remove an engine and never use its id for something else.

## 9. Templates: available and planned

[GAMES.md](GAMES.md) lists every kind of game that teachers can choose today, and what every
engine takes. `npm run games` writes it. [GAME_TEMPLATES.md](GAME_TEMPLATES.md) says what all games
have in common and what is still planned.
