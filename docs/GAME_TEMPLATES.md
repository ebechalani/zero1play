# Game templates: available and planned

A **template** is what a teacher chooses in the studio: "Match the shadows", "Count and
choose". Behind it stands an **engine** with ready-made settings. Several templates share
one engine, and administrators can add templates in the portal without any code.

- **Available today: 23 templates on 8 engines.** They cover 21 of the 56 kinds of games in
  the plan below.
- **Planned: 35 kinds of games.** They are described here, but not built. The app does not
  show them, so nobody taps on something that does not work yet.

How to build an engine is explained in [ENGINES.md](ENGINES.md).

## 1. What every game has in common

These parts belong to the player, so they work the same in all games, present and future.

| | |
| --- | --- |
| **Content** | Only from the library or a saved activity: pictures, names, plurals, facts, voices and sounds. No engine contains a word or a picture. |
| **Teacher settings** | Title, instruction, own recorded voice, feedback, companion, background, theme, music, number of rounds, time limit (off by default), tries per round, stars on or off, hints, random order, level, automatic level, age, skills, objectives. |
| **Instructions** | One sentence, written and spoken, that can be heard again at any time. A recording comes first, then the voice of the device, and the words always stand there. |
| **Feedback** | A right answer: sparkles, a sound, the companion is happy. Another answer: the piece shakes its head and returns, a soft sound, an encouraging word. Never "wrong", never a lost point. |
| **Hints** | The first narrows down, the second points at the answer. They come when a child asks, or are offered after several tries. |
| **Levels** | Three, with their own settings in every engine. With "automatic", the level follows the last results of the child. A teacher can fix it. |
| **Accessibility** | Tap instead of drag, all keys, screen readers, larger pieces, words below pictures, slower speed, no motion, stronger contrast, a font for dyslexia. Right and other answers differ by shape, movement and sound, not by colour alone. |
| **Progress** | For every play: time, rounds, questions, right at the first try, tries, hints, stars, and what was missed. Results of a skill come from the last plays. |
| **Replay** | "Play again" makes new rounds from the same content. An interrupted game goes on in the round where it stopped. |
| **Paper** | Every engine prints worksheets, with a page of answers for the teacher. |

## 2. The eight engines

| Engine | Templates | Content it needs | Own settings (per level: ●) | What counts as right | From level 1 to level 3 |
| --- | --- | --- | --- | --- | --- |
| `memory` | Memory cards; Memory with shadows; Memory with words | 2 to 60 pictures; names for word pairs | What makes a pair, number of pairs ●, rounds ●, a look at all cards first | Two cards that belong together | 3, 6, 8 pairs |
| `drag-drop` | Match the shadows; What goes together; Match the words | 2 to 60 pictures, or pairs of things, or names | Kind of match, pictures at once ●, rounds ●, pictures that fit nowhere ● | The piece lies in its place | 3, 4, 5 pictures and one that fits nowhere |
| `counting` | Count and choose; Collect the right number; First additions; First subtractions | 1 to 40 pictures of things | What children do, smallest and largest number ●, rounds ●, numbers to choose from ●, arrangement | The right number, or exactly that many things | up to 5, 10, 20 |
| `match-words` | Find the word; Find the picture; Join pictures and words | 2 to 60 pictures with names | How to play, choices ●, rounds ● | The word of the picture | 2, 3, 4 choices |
| `sorting` | Sort into baskets; Two groups | Pictures with a common fact, or baskets filled by the teacher (2 to 6) | Question, baskets with name, colour and picture, pictures at once ●, rounds ● | Every picture is in its basket | 4, 6, 9 pictures |
| `pattern` | Continue the pattern; Find what is missing | 2 to 40 clearly different pictures | Continue or fill the gaps, kinds of patterns ●, gaps ●, rounds ●, choices ● | The picture that follows the rule | AB; also AAB and ABB; ABC, AABB and ABBC |
| `listen-select` | Listen and choose; Guess the sound | 2 to 60 pictures with names, or with a sound | Name or sound, choices ●, rounds ●, show the word | The picture that was called | 3, 4, 6 pictures |
| `robot-grid` | The robot's first steps; Robot maze; Robot loops; Repair the robot's program | Nothing is required; own robot, goal, obstacles and things to pick up; own maps | Write or repair a program, arrows or turning ●, repeat block ●, size of the map ●, obstacles ●, things to pick up ●, rounds ● | The robot arrives, with everything it should pick up | arrows on 4×3; turning on 5×4; repeating on 6×5 |

Pictures can be things, animals, characters, shapes, numbers, letters, flags and symbols.
Before a game can be played or published, its engine checks it and says what to do in plain
words, for example: "This game needs at least two pictures with a sound."

## 3. The plan: 56 kinds of games

| | Kind of game | State | Template or planned engine |
| --- | --- | --- | --- |
| | **Mouse and digital skills** | | |
| 1 | Click the correct object | available | Listen and choose |
| 2 | Double-click challenges | planned | `pointer` |
| 3 | Drag and drop | available | Match the shadows, What goes together |
| 4 | Follow a path | planned | `trace` |
| 5 | Mouse maze | planned | `trace` |
| 6 | Keyboard discovery | planned | `typing` |
| 7 | Typing challenges | planned | `typing` |
| 8 | Touch and gestures | planned | `pointer` |
| | **Matching and classification** | | |
| 9 | Match identical images | available | Memory cards |
| 10 | Match images with words | available | Find the word, Find the picture, Join pictures and words, Match the words |
| 11 | Match sounds with images | available | Guess the sound |
| 12 | Memory cards | available | Memory cards, Memory with words, Memory with shadows |
| 13 | Sort into baskets | available | Sort into baskets, Two groups |
| 14 | Find the odd one out | planned | `odd-one-out` |
| 15 | Match objects with shadows | available | Match the shadows |
| 16 | Match related objects | available | What goes together |
| | **Mathematics** | | |
| 17 | Count the objects | available | Count and choose |
| 18 | Drag the correct quantity | available | Collect the right number |
| 19 | Number sequencing | planned | `order` |
| 20 | Addition with objects | available | First additions |
| 21 | Subtraction with objects | available | First subtractions |
| 22 | Compare quantities | planned | `counting`, a new mode |
| 23 | Complete the equation | planned | `counting`, a new mode |
| 24 | Learn the clock | planned | `clock` |
| 25 | Money and shopping | planned | `shop` |
| | **Languages** | | |
| 26 | The missing letter | planned | `letters` |
| 27 | Build a word | planned | `letters` |
| 28 | Arrange a sentence | planned | `order` |
| 29 | Listen and select | available | Listen and choose |
| 30 | Letter tracing | planned | `trace` |
| 31 | Vocabulary discovery | planned | `discover` |
| 32 | Reading comprehension | planned | `reading` |
| | **Logic and problem-solving** | | |
| 33 | Complete a pattern | available | Continue the pattern, Find what is missing |
| 34 | Jigsaw puzzles | planned | `jigsaw` |
| 35 | Sequence events | planned | `order` |
| 36 | Find the differences | planned | `differences` |
| 37 | Reproduce a model | planned | `grid-paint` |
| 38 | Logical grids | planned | `logic-grid` |
| 39 | Tangram | planned | `tangram` |
| 40 | Symmetrical drawing | planned | `grid-paint` |
| | **Coding and robotics** | | |
| 41 | Program a robot on a grid | available | The robot's first steps |
| 42 | Navigate a maze | available | Robot maze |
| 43 | Block-based sequencing | available | all robot templates |
| 44 | Repeat loops | available | Robot loops |
| 45 | Conditional instructions | planned | `robot-grid` 2 |
| 46 | Debug a program | available | Repair the robot's program |
| 47 | Sensor simulation | planned | `robot-grid` 2 |
| 48 | Build a working mechanism | planned | `mechanism` |
| 49 | Connect electronic components | planned | `circuit` |
| 50 | Robot missions | available | Robot maze with things to pick up; the story "Help Zero repair his rocket" |
| | **Creativity** | | |
| 51 | Colouring | planned | `paint` |
| 52 | Pixel art | planned | `grid-paint` |
| 53 | Free drawing | planned | `paint` |
| 54 | Create a story | planned | `stage` |
| 55 | Create an animated scene | planned | `stage` |
| 56 | Design your own character | planned | `stage` |

## 4. The planned engines

Enough to start each of them: what it is made of, how a child plays, what is right, and how
the levels differ. Everything in section 1 comes with the player. The order is the one we
suggest: many new games for little new code first.

| Engine | Kinds | Configuration and content | How a child plays | Right when | Levels |
| --- | --- | --- | --- | --- | --- |
| `order` | 19, 28, 35 | Lists in their right order: numbers (start, step), sentences cut into words, or pictures of an event | Puts cards on a line, by dragging or tapping | Every card has its place; Arabic lines run from right to left | 3, 5, 7 cards; one empty place at first, then all |
| `odd-one-out` | 14 | Pictures with facts; the engine finds three that share a value and one that does not | Taps the one that does not belong | It is the one with another value. The reason is said aloud. | obvious facts (colour), then less obvious ones (where it lives) |
| `counting` 2 | 22, 23 | As today; new modes "compare" and "equation" | Chooses the group with more, less or as many; fills the gap in 3 + ? = 5 | Number | up to 5, 10, 20 |
| `letters` | 26, 27 | Pictures with names; letters of the language, with the joined forms of Arabic | Puts letters into the word below a picture | The word is complete | one gap; all letters given; with letters too many |
| `trace` | 4, 5, 30 | Paths as lines: letters, numbers, shapes, roads and mazes | Follows the path with a finger, a pen or the mouse; with keys from point to point | The points are reached in their order, close enough to the line | wide, narrower, without a model |
| `jigsaw` | 34 | One picture or background | Puts pieces together; they snap gently | Every piece has its place | 4, 9, 16 pieces |
| `grid-paint` | 37, 40, 52 | Models on a grid with a small palette; a mirror line for symmetry; or nothing at all | Fills squares by tapping or with keys | Like the model, or free: then there is no right and wrong | 5×5, 8×8, 12×12 |
| `typing` | 6, 7 | Keys, letters, or pictures with names; the layout of the keyboard (en, fr, ar) | Finds the key that is shown, types a word | The right key; no clock | one hand's keys, all letters, words |
| `pointer` | 2, 8 | Any pictures as things that open, hatch or wake up | Double-clicks, long presses, swipes, turns with two fingers; every gesture has a simple replacement | The gesture arrived, with a generous time | large and still, smaller, gently moving |
| `differences` | 36 | One background with things on it; the engine changes some of them | Taps the places that differ | All differences are found | 3, 5, 7 differences |
| `clock` | 24 | Times and what one does then | Turns the hands, or chooses the clock that fits | The time, with a tolerance on a touch screen | full, half, quarter hours |
| `shop` | 25 | Things with a price; coins and notes of a currency chosen by the teacher | Pays, then checks the change | The sum | single coins, sums up to 10, change |
| `discover` | 31 | Any collection | Turns through pictures, hears name, plural, sound and fact, and records the word | Nothing to get wrong; it counts what was discovered | number of cards |
| `reading` | 32 | A short text with pictures and questions | Reads or listens, then answers with pictures or words | The answer given by the teacher | one sentence, a few, a short story |
| `tangram` | 39 | Outlines made of seven pieces | Moves and turns pieces | The outline is filled | with lines, without lines, own figures |
| `logic-grid` | 38 | Things and two or three facts | Finds what belongs into each field: no two alike in a row | Every field follows the rules | 3×3 with clues to 4×4 |
| `robot-grid` 2 | 45, 47 | As today; new blocks "if" and "until", fields with colours, a sensor for obstacles | Adds the new blocks to a program | The robot arrives on every map of a set | one condition, until, both |
| `circuit` | 49 | Battery, switch, lamp, motor, buzzer, wires. Pretend electricity: nothing here explains real sockets | Joins parts with wires | The lamp lights up | closed circuit, switch, two lamps |
| `mechanism` | 48 | Wheels, belts, levers, gears on a board | Builds a chain from the crank to the goal | The goal moves | one missing part, two, free |
| `paint` | 51, 53 | Line drawings from the library, brushes, stamps | Colours surfaces or draws freely; saves the picture into the child's room | No right and wrong | large surfaces, small ones, empty page |
| `stage` | 54, 55, 56 | Backgrounds, characters with expressions, things, the child's own voice | Places, moves and records a small scene; dresses a figure | No right and wrong | one scene, three scenes, with speech |

An activity never breaks when a new engine arrives: every file names its engine and the
version it was made with, and an older app says kindly that it needs an update.
