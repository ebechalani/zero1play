# Status

As of 26 December 2026. Work stopped here because a usage limit was reached.

**Not ready for children or teachers yet.** The app opens and parts of it can be tried out,
but one game has no screens, half of the admin portal is missing, and the activity editor
freezes in an ordinary Chrome window (see Known faults). None of the 15 acceptance steps is
verified from start to end. Nothing is committed.

The type check reports no errors. All automated tests pass: 2,966, with 1 skipped. They cover
rules, storage and data much better than screens.

## Working

"Seen" means looked at in a browser with the real content, mostly at 1366x768 in English.

| Part | How it was checked |
| --- | --- |
| Storage, progress, rewards, levels, Zero1 Magic, `.zero1` files, content releases | Tests |
| Rules of the eight games | Tests |
| Word game: screens, worksheets, French and Arabic | Played in the real app, 12 browser checks. Not reviewed by a second person |
| Library data: pictures, 12 worlds, 7 packs, 62 rewards, sample curriculum | Tests. A native speaker should proofread the French and Arabic |
| Create, Zero1 Magic, activity editor, picture picker | Tests, seen. Freezes with hardware drawing |
| A present at the end of a game or story, chosen by the teacher | Tests, choosing it was seen |
| World map, a world, activity browser, packs, settings for grown-ups | Seen, few tests |
| Installed website starts without internet, after a restart of the browser | Tried once with a finished build |
| Admin portal: sign-in, navigation, saving, conflicts, earlier versions, deleting, Collections | Tests, tried in demo mode |

## Stopped partway

These load and pass the type check. How complete each one is has not been checked.

| Part | State |
| --- | --- |
| Memory, drag and drop, counting, patterns, robot, sorting | Screens written in part or in full, not reviewed |
| Home screen, My World (room and avatar) | Same |
| Portal: Library (uploading), Overview, Releases (publishing), Log | Same |
| Story editor for teachers | Rules are done and tested (`packages/core/src/story`). No screens |
| Test of the 15 steps (`tests/e2e/workflow.spec.ts`) | Gets through steps 5 to 7, then stops at the freeze. Steps 1 to 4 are not written |

## Not started

- Listening game: only its rules exist
- Trophies, progress and certificates
- Portal: activities, lessons and stories, packs, worlds, categories, themes, templates,
  curriculum, rewards, translations
- Reviews of the games, accessibility, languages and security
- `docs/ADMIN_GUIDE.md`, although the README links to it

Stand-ins for missing screens are marked `STUB_SCREEN` or `STUB_VIEW` in the code.

## Known faults

1. **The activity editor freezes.** In Chrome with hardware drawing, the finished build shows
   0 to 4 frames a second from the Scene tab on, and the picture picker stops reacting. With
   `--disable-gpu` it runs at 60. Measured on one computer (Intel i7-6700HQ), also with nothing
   else running. The cause is not known. Suspected: the detailed vector backgrounds, each with
   about 400 shapes and 50 clipping paths. To try first: show them as bitmaps in lists.
2. **The first tap can get lost.** A tap on a language while the opening animation runs ends the
   animation, the buttons move, and the tap does nothing (`screens/home/Opening.tsx`).
3. The message "New adventures have arrived!" appears in the middle of a game and covers
   answers on phones (`apps/play/src/app/News.tsx`).
4. `FitText` makes some long words far too small, and measures the wrong size when reduced
   motion is on (`packages/engine-sdk/src/shared`).

## Never tried

- Desktop app (Tauri), Android and iPad: prepared, never compiled
- A real Supabase project or web host: access rules and publishing were tested locally only
- Sounds, music and spoken texts: no person has listened to them
- Safari, Firefox, a real tablet, a screen reader, a printer

## Going on

1. Fix faults 1 and 2, then resume the two stopped workflow runs of the building session:
   `wf_05aa25c8-cec` (games) and `wf_3c88dc36-314` (home, My World, portal).
2. Finish the story editor: player views, saving and `.zero1` files, editor, app screens.
3. Review the games and screens, then complete and pass the test of the 15 steps.
4. Delete `packages/content/build`, run `npm run art` and `npm run setup`, package, write the
   admin guide.

A Windows installer needs Rust and the Microsoft C++ Build Tools, which are not on this
computer. Installing them needs the owner's permission.
