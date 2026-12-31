# Game templates: what they are, and what is still planned

A **template** is what a teacher chooses in the studio: "Match the shadows", "Count and
choose". Behind it stands an **engine** with ready-made settings. Several templates share
one engine, and administrators can add templates in the portal without any code.

- **[GAMES.md](GAMES.md) lists every kind of game that exists today**, with one line for each and
  with what every engine takes. It is made from the app itself.
- **What is planned stands in section 3.** The app does not show it, so nobody taps on something
  that does not work yet.

How to build an engine is explained in [ENGINES.md](ENGINES.md).

## 1. What every game has in common

These parts belong to the player, so they work the same in all games, present and future.

| | |
| --- | --- |
| **Content** | Pictures, names, plurals, facts, voices and sounds come from the library or a saved activity. An engine only brings what nobody but itself needs, such as the pieces of a board game, melodies or outlines to colour. |
| **Teacher settings** | Title, instruction, own recorded voice, feedback, companion, background, theme, music, number of rounds, time limit (off by default), tries per round, stars on or off, hints, random order, level, automatic level, age, skills, objectives. |
| **Instructions** | One sentence, written and spoken, that can be heard again at any time. A recording comes first, then the voice of the device, and the words always stand there. |
| **Feedback** | A right answer: sparkles, a sound, the companion is happy. Another answer: the piece shakes its head and returns, a soft sound, an encouraging word. Never "wrong", never a lost point. |
| **Hints** | The first narrows down, the second points at the answer. They come when a child asks, or are offered after several tries. Matches against a friend give good ideas instead, as often as somebody asks. Free painting needs none. |
| **Levels** | Three, with their own settings in every engine. With "automatic", the level follows the last results of the child. A teacher can fix it. |
| **Accessibility** | Taps instead of dragging, all keys, screen readers, larger pieces, words below pictures, slower speed, no motion, stronger contrast, a font for dyslexia. Right and other answers differ by shape, movement and sound, not by colour alone. |
| **Progress** | For every play: time, rounds, questions, right at the first try, tries, hints, stars, and what was missed. Results of a skill come from the last plays. |
| **Replay** | "Play again" makes new rounds from the same content. An interrupted game goes on in the round where it stopped. |
| **Paper** | Whatever makes sense on paper prints worksheets, with a page of answers for the teacher. Catching balloons does not. |

## 2. How complete is the collection?

GCompris, the well-known free collection of learning games, was the measure. In December 2026 we
went through the list of its activities and asked for each one whether a child finds that kind
of game here, too. Only the kinds were compared. The games, pictures, sounds, words and rules of play are our
own, and nothing was copied.

Version 26.1 of GCompris has 198 activities. **For 100 of them there is a game of that kind here**, and the other 98 are being built (section 3).
11 kinds of games go beyond that list. [GAMES.md](GAMES.md) shows them all.

## 3. Still planned

These come next, so that no kind of game from the comparison is missing:

| Engine | What children will do |
| --- | --- |
| `maze` | Find the way through a maze, also at night or with turns |
| `jigsaw` | Jigsaws from pictures, and a sliding puzzle |
| `tangram` | Fill a shape with seven pieces |
| `differences` | Find what is different between two pictures |
| `paint` | Colour a picture, paint freely, draw with a wheel |
| `grid-paint` | Paint squares, also mirrored |
| `crane` | Lift and place things as in a model |
| `football` | Shoot and save penalties |
| `balance` | Roll a ball by tilting the board |
| `codes` | Braille, morse and Roman numerals |
| `flight` | Fly through numbers and letters in order |
| `mix` | Mix paint and light |
| `lab` | The water cycle, a canal lock, energy for a town |
| `clock` | Read and set a clock |
| `shop` | Pay exactly, and give change |
| `fractions` | Colour, name and compare parts of a whole |
| `sudoku` | Sudoku with pictures, shapes or numbers |
| `traffic` | Free the way for the taxi |
| `tower` | Build the same tower, and move a tower ring by ring |
| `scales` | Balance two pans with things or weights |
| `share` | Share fairly between friends |
| `compare` | More, less or equal; even or odd |
| `number-line` | Neighbours of a number, jumps, places on a line |
| `lights` | Switch off every window of a house |
| `map-colors` | Neighbours need different colours |
| `train` | Remember a train and build it again |
| `odd-one-out` | Which one does not belong? |
| `map` | Continents, countries, animals and famous buildings; the regions of Lebanon |
| `calendar` | Find a day, and count days |
| `family` | Who is who in a family tree |
| `secret-code` | Open a lock by clever trying, and guess a number |
| `number-hunt` | Collect every number or sum that fits a rule |
| `reach` | Combine numbers until a goal is reached |
| `chess` | From the first piece to a whole match |
| `draughts` | Draughts against a friend |
| `mill` | Nine men’s morris |
| `mancala` | The old seed game of Africa |
| `last-marble` | Take marbles, but not the last one |
| `letters` | Missing letters, hidden words, letters in a word |
| `columns` | Written sums, digit under digit |
| `robot-grid` | A robot that reads turns, repeats and repairs a program |

And these are ideas for later.

Enough to start each of them: what it is made of, how a child plays, what is right, and how the
levels differ. Everything in section 1 comes with the player.

| Engine | What it is for | Configuration and content | How a child plays | Right when | Levels |
| --- | --- | --- | --- | --- | --- |
| `reading` | Understanding a text | A short text with pictures and questions | Reads or listens, then answers with pictures or words | The answer given by the teacher | one sentence, a few, a short story |
| `robot-grid` 2 | Conditions and sensors | As today; new blocks "if" and "until", fields with colours, a sensor for obstacles | Adds the new blocks to a program | The robot arrives on every map of a set | one condition, until, both |
| `mechanism` | Wheels, belts, levers and gears | Parts on a board | Builds a chain from the crank to the goal | The goal moves | one missing part, two, free |
| `stage` | Telling a story, an animated scene, an own character | Backgrounds, characters with expressions, things, the child's own voice | Places, moves and records a small scene; dresses a figure | No right and wrong | one scene, three scenes, with speech |

An activity never breaks when a new engine arrives: every file names its engine and the
version it was made with, and an older app says kindly that it needs an update.
