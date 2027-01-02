# Status

As of 1 January 2027.

**Everything that was planned for the first release is built, and the complete way works:** an
administrator uploads pictures and publishes them, a teacher makes a game with them, takes it to
another computer as a file, and a child plays it there without internet. A test in a real browser
walks this way in 15 steps.

**The installers for Windows, Mac, Linux and Android are built on GitHub**, and a program installs and
plays each of them there. [USER_GUIDE.md](USER_GUIDE.md) shows teachers and parents how to install the
app and use it.

**Still open before schools get it:** a real address on the internet, real children, real
tablets, and voices that somebody has listened to. See "Never tried".

## What is there, and how it was checked

"Seen" means looked at in Chrome with the real content, on the screens of a laptop, a tablet and
a phone, in English, French and Arabic.

| Part | How it was checked |
| --- | --- |
| 198 kinds of games on three levels, made by 62 engines ([GAMES.md](GAMES.md)): 296 games on 12 islands, 5 in a story, and 74 more in 13 packs | Tests. A program plays the games of every engine with mouse, finger and keys. Seen, on every kind of screen and also with large letters. Every engine was played once more by a helper that had not built it, and repaired: about 500 repairs in all |
| Home, map, worlds, "All the games" in rows by kind, with islands and packs, the games of the class on the first screen and on the map, the sign "New", the search, choosing the level | Tests, seen |
| What the friend says in a game, the end with its presents, and the windows for children: words in the bubble and every button in sight on 16 screens, also with large letters. Fingers that swipe lead nowhere by accident | Test in a browser |
| My World: room, own look, trophies, passport, album of paintings, progress report, certificates | Tests, seen, also as printed pages |
| Create, Zero1 Magic, the editors for games, lessons and stories | Tests, seen |
| Worksheets, showing a game to the class, `.zero1` files with one game or a copy of everything | Tests, seen, also as printed pages. A test in a browser prints a sheet of every kind of game |
| Working without internet, new content, packs, keeping everything after a restart | Tests in a browser |
| Weeks of use in a random order, on a computer that is sometimes full or switched off, also with two windows open: nothing that was saved is lost | Test with 400 such weeks |
| Administration portal: every page, two people at once, earlier versions, deleting and bringing back | Tests, seen, in demo mode |
| The app for Windows (`.exe` and `.msi`) and for Android | On a fresh computer of GitHub, a program installs it, plays a game, closes it, and finds the stars on the next start. Android 15 on an imitated tablet |
| The app for Mac (one `.dmg` for both kinds) | Installed and started by a program on macOS 15 (Intel) and on the newest macOS (Apple chip). It stores its first child and keeps running. Nobody has played in it yet, because no program can look into a Mac's window |
| The app for Linux, as `.deb` and `.AppImage` | Built and used by a program, on a computer without a graphics card: playing, sound, recording a voice, saving, opening files, full screen, printing |
| Publishing: signed releases, trying the next one, going back | Tests, also against a real Postgres database |
| Every screen on three devices, and on two with the letters for dyslexia: nothing sticks out, nothing is cut off, everything is large enough to touch and has a name for screen readers | Test in a browser |
| French and Arabic texts | Read through completely, by Claude and not by a native speaker |
| Security and privacy | Reviewed. Names of children stay on the device, also when a voice from the internet reads aloud |

## Known weaknesses

- With the browser slowed down five times, the list of all games needs about five seconds until
  every picture is there.
- On a phone, some games have small things to touch: pictures with many dots, the two octaves of the
  piano, the columns of Four in a row, the board of nine men's morris, the keys of an Arabic keyboard, large
  families in the family tree. They are better on a tablet.
- The search finds the other names of a game, but forgives no typing mistakes.
- Somebody who goes back from version 0.7 to an older version can lose the pictures in the albums of the
  children: the older app does not know them and clears them away.
- When somebody opens the menu while a solution is shown, about thirty kinds of games go on showing it behind
  the menu, without a sound. The other half stands still.
- Moving pictures by dragging works everywhere in the games. The small pictures in the editor can
  be dragged with a mouse only; with a finger, tap them instead.
- In the portal, the library forgets the chosen order when the page is loaded again, and undoing in
  the translations ends there too. With 3,000 pictures, two actions take up to half a second.
- When two owners move the same row of worlds, categories, rewards or templates at the same moment,
  the later order counts. Pasting a curriculum with hundreds of lines takes up to half a minute.
- When somebody works on the same lesson or story in two windows side by side, what was saved last
  counts. Games have earlier versions for such a case, lessons and stories do not.
- The high-contrast mode of Windows is not handled. The app has a contrast setting of its own.
- The app for Linux uses the browser engine of the system. The one of Ubuntu 24.04 cannot read
  aloud, so words are only written, and only recordings are heard. It also puts the vowel marks of
  Arabic in the wrong places; the app notices that and leaves the marks out. The website in Chrome
  has neither problem.

## Never tried

- **Voices.** The names and instructions are read by the voice of the device. No person has
  listened to all of them, and nobody has recorded any yet. Sounds and music were made by a program.
- **A real Supabase project and web host.** Rules and publishing are tested with stand-ins.
  [DEPLOYMENT.md](DEPLOYMENT.md) describes the way.
- **A real tablet, a real printer, the real Safari, a person with a screen reader.** The complete way
  runs on GitHub in the browser engine of Safari and in Firefox. A program compared every game, every screen of
  the app and every page of the portal in the engine of Safari with Chrome, picture by picture and box by box,
  and played every kind of game there with a mouse, with taps and with keys.
- **Listening to the new games.** A program compared the notes of the music games. No person has heard them, nor
  the sounds of the others.
- **The installers on the devices of real people, and on macOS 14.** So far only the computers of GitHub
  have installed them. The part of the Android app that reads aloud was tested with a stand-in, not on a tablet.
- **The app for iPad** from the App Store. It needs a Mac with Xcode and an account at Apple.
- **Children.** Watching three or four of them play will show more than all tests.

## Going on

1. A person who speaks French and one who speaks Arabic read and listen through the app. Every text
   can be changed in the portal under **Translations**, without a new version.
2. Set up Supabase and the web host as in [DEPLOYMENT.md](DEPLOYMENT.md), with a test project first.
3. Install the app on a Windows computer, a Mac and a tablet of your own, with
   [USER_GUIDE.md](USER_GUIDE.md) in your hand, before you publish the release.
4. Record voices for the names of the first pictures. The library shows which ones are missing.
5. Build more kinds of games: [GAME_TEMPLATES.md](GAME_TEMPLATES.md) has ideas, and no kind of the comparison with
   GCompris is missing any more.
