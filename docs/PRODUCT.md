# Zero1 Play: product definition

*Little minds. Big discoveries.*

A standalone educational universe for children aged 3 to 12. It opens in a browser
or installs on a computer or tablet, works without an account and without the
internet, and keeps growing through content that the owners of Zero1 Education
publish centrally.

It has the spirit of GCompris in a new, modern way: many small games, each started with
one tap and understood without reading, every one with levels, all of them open from the
beginning, offline and free of advertising. The drawings, characters, sounds and games
are Zero1's own.

## 1. Who uses it

| | Needs | Gets |
| --- | --- | --- |
| **Child**, 3 to 12, possibly not reading yet | To start at once, to understand by looking and listening, to feel capable | Pictures and spoken guidance everywhere, two robot friends, worlds to explore, kind feedback, a room of their own |
| **Teacher** or parent | A good activity in under two minutes, in the right language, on the whiteboard or on a USB drive | Ready templates, a rich library, instant preview, `.zero1` files, worksheets, presentation mode |
| **Super administrator**, Eddy and Wissam | To add pictures, sounds and activities and reach every device without a new app version | A protected portal, bulk upload, preview, signed releases, packs, restore |

There are deliberately no school, class, parent or student accounts, and no
subscriptions in this release.

## 2. Promises

1. A child plays within ten seconds of opening the app.
2. Everything installed works offline, always.
3. A teacher's activity never breaks because the library changed.
4. Nothing about a child leaves the device.
5. No advertisements, no outside links, no rankings, no streaks, no pressure.

## 3. Information architecture

```
Splash
└─ Home ── small controls: profile, language, sound, full screen, accessibility,
   │                        settings, offline status, content updates
   ├─ PLAY            world map ─ world ─ activity ─ completion
   │                  └─ all the games: a row of islands and downloaded packs, and the games
   │                     of the chosen one
   ├─ CREATE          (optional PIN) templates ─ studio ─ preview
   │                  ├─ Zero1 Magic: choose pictures, get activities
   │                  └─ one of our games: present it, print it, make a version of your own
   ├─ MY ACTIVITIES   saved, imported, lessons ─ play, present, print, export
   ├─ ZERO1 PACKS     available, installed, updates, import from USB
   └─ MY WORLD        room, avatar, trophies, progress, certificates

Admin portal (separate site)
└─ Overview · Library · Activities · Lessons and missions · Packs · Worlds and
   categories · Themes and templates · Curriculum · Rewards · Translations ·
   Difficulty · Releases · Activity log
```

## 4. Key journeys

**A child plays.** Open, tap PLAY, tap an island (its name is spoken), tap a stop on the
path, play, get stars. Every game of a world can be played at once; the next one glows, for
whoever wants to be led. A present opens with one tap. After a good game there is the next one
that was not played yet, or the same one a level higher. The arrow in the corner is the way out
of every screen: a game that has begun asks first and waits, any other closes at once. Only a
lesson opens step by step, because a teacher has chosen its order.

**Nobody has to say who they are.** One player without a name can play everything. What this
player wins stays until a grown-up deletes it, and a name can be added at any time.

**A teacher creates.** Open CREATE, choose "Memory", tick six pictures, pick a
background and a character, press play to try it, save. Two minutes. Then present it,
print it, or export `Farm_Animals.zero1` and carry it to another computer.

**The owners publish.** Sign in to the portal, drop thirty pictures, fill in three
names each, preview in the real app, publish. The website has them immediately. Installed
apps say "New adventures are available!" and download only what is new.

## 5. Principles for learning

- **Reward effort, improvement, curiosity and mastery.** Finishing always earns a star.
  There are badges for not giving up and for doing better than last time.
- **A mistake is information.** The game says what to try next, offers a hint, and
  finally shows the answer kindly. It never says "wrong" and never takes anything away.
- **The right difficulty.** The app moves one level at a time based on several plays. Every
  game shows its level, and a child may choose another one. A grown-up's choice always wins:
  then there is nothing to choose.
- **Independent of reading.** Every instruction can be heard. Meaning is never carried by
  colour alone, and dragging always has a two-tap and a keyboard alternative.

## 6. Status

The state of every feature is tracked in [STATUS.md](STATUS.md), which separates what
works and is tested from what is planned.
