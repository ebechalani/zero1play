# Zero1 Play: architecture

Zero1 Play is a standalone, offline-first educational application. There are no
schools, classrooms, parent accounts or student accounts. One shared codebase
produces a website, an installable web app, a Windows, macOS and Linux app and
Android and iPad apps. A separate, protected admin portal publishes content.

```
                     ADMIN PORTAL (apps/admin)          Eddy and Wissam only
                              │  signs in, edits drafts, publishes
                              ▼
               CONTENT BACKEND  (one of two, same interface)
               ├─ Supabase: Auth, Postgres, Storage, Edge Function
               └─ services/content-server: local demo mode, Node + SQLite
                              │  writes immutable, signed releases
                              ▼
               STATIC CONTENT  channels/stable.json → files/<sha256>
                              │  plain HTTPS downloads, no keys, no accounts
                              ▼
   PLAY APP (apps/play)  ── web + PWA ── Tauri (Windows, macOS, Linux) ── Capacitor (Android, iPad)
   everything below runs offline on the device
   ├─ Student mode: home, worlds, player, My World
   ├─ Teacher mode: Create studio, My Activities, worksheets, presentation
   └─ Local storage: profiles, progress, activities, packs, files
```

## 1. Principles

1. **One engine, unlimited content.** Engines contain no educational content.
   Every picture, word, sound, background and character comes from the library.
2. **Offline first.** The app starts, plays, creates and saves without a network.
   The starter collection ships inside the app. The network only adds content.
3. **Data, never code.** Packs and `.zero1` files are validated data. Nothing
   that is downloaded or imported is ever executed.
4. **Content is immutable and addressed by hash.** A file is named by the SHA-256
   of its bytes. Integrity checks, deduplication, incremental downloads and
   rollback all follow from this.
5. **No secrets in the app.** The app only knows a public URL and a public
   verification key. It has no database key because it never talks to a database.
6. **Nothing about a child leaves the device.**

## 2. Repository

| Path | Responsibility | May import |
| --- | --- | --- |
| `packages/core` | Types and schemas (zod), storage adapters, content sync, `.zero1` files, progress, adaptive learning, rewards, magic, themes. No React, no DOM beyond Web Crypto and IndexedDB. | – |
| `packages/i18n` | Interface texts in three languages, `useT`, direction, numerals. | core |
| `packages/audio` | Synthesised effects and music, speech, recording. | core |
| `packages/ui` | Design system: tokens, fonts, components. | core, i18n, art |
| `packages/art` | Drawing kit, mascots, icons, avatars, islands, rewards. | core |
| `packages/content` | Starter and demo pack content and its artwork, build scripts. | core, art |
| `packages/engine-sdk` | Contracts and shared parts for games: pictures, drag and drop, layout. | core, audio, ui, art, i18n |
| `packages/engines` | The eight engines, one folder each, and the registry. | engine-sdk and below |
| `packages/player` | Full-screen game player, completion screen, presentation mode, worksheets. | engines and below |
| `packages/studio` | Activity editor, resource picker, Zero1 Magic. Used by Play and Admin. | player and below |
| `packages/runtime` | App services: library, content sync, profiles, progress, settings, platform adapters, React hooks. | core, audio, i18n |
| `apps/play` | The application: routes and screens. | all packages |
| `apps/admin` | Super admin portal. Built and deployed separately. | all packages |
| `apps/workbench` | Development only: shows any `*.demo.tsx` in isolation. | all packages |
| `services/content-server` | Local content backend for demo mode and development. | core, engines (logic only), content |
| `supabase` | Migrations, row level security, publishing function. | core |

Imports only go down this list. Engines never import apps, storage or each other.

## 3. Content model

The full definitions are the zod schemas in `packages/core/src/schema`. The most
important ones:

- **Resource**: one library item (apple, cow, jungle background, Zero). Names in
  three languages, category, tags, attributes such as `habitat: farm`, picture,
  expressions, pronunciations, rights.
- **Activity**: engine id and version, texts, scene, rules, level, engine
  configuration, and `snapshots`: frozen copies of the resources it uses.
- **Sequence**: a lesson, an ordered list of activities. **Mission**: a story with
  dialogue, activities and branches.
- **Catalogue**: worlds, categories, attributes, themes, templates, curriculum,
  rewards, collections, translations, difficulty presets.
- **Pack**: a versioned, self-contained set of the above. `zero1-core` is the pack
  every installation has. The others are optional ZERO1 PACKS.
- **Release**: a numbered list of pack versions.

### Why snapshots

When a teacher saves an activity, the resources it uses are copied into it, and
the files it points at are protected from clean-up. An administrator can rename,
redraw or delete the cow afterwards, and a pack can be removed, and the teacher's
activity still plays exactly as it was saved.

## 4. Publishing and updating content

Static files below the content base URL:

```
channels/stable.json      Channel: newest release number, hash of its manifest, signature
files/<sha256>            Release manifest, pack manifests, pictures, sounds
```

`channels/stable.json` is the only file that ever changes. Everything else is
immutable and can be cached forever.

**Chain of trust.** The channel's signature (ECDSA P-256) covers the hash of the
release manifest, which contains the hash of each pack manifest, which contains
the hash of every file. The app ships the public key. Changing one byte anywhere
breaks the chain and the app refuses the content.

**Update steps** in the app (`packages/core/src/content`):

1. Read the channel. Newer than the installed release? Verify the signature,
   fetch the release manifest and verify its hash.
2. Compare packs. Changed installed packs are updates, unknown ones are new.
3. Show "New adventures are available!". The website applies core updates by
   itself; installed apps ask first.
4. Download only files that are missing, four at a time, with retries. Each file
   is verified and stored under its hash, so an interrupted download continues
   where it stopped, even after a restart.
5. Switch in a single storage transaction: old packs move to `previousPacks`, new
   ones to `packs`. There is no moment with half an update.
6. The first start after an update must finish loading, otherwise the app rolls
   back by itself. A grown-up can also restore the previous content in Settings.
7. Clean up files that no installed pack, previous pack, activity, or recording
   uses.

**Compatibility.** Packs state the oldest app and engine versions they need. The
app shows "Needs a newer app" and leaves such packs alone.

**App updates are separate.** The service worker or the Tauri updater replaces
the program. Content sync never touches it.

**Two builds of the same app.** `npm run build:play` makes the website with its
service worker. `npm run build:app` makes the files inside the installed apps, which
have neither a service worker nor a policy in the page, because Tauri and Capacitor
bring their own. The Android and iPad projects are generated by `tools/package.ts`;
only our additions are kept, in `apps/play/native`. One of them lends the voices of the
tablet to the page (`DeviceVoicePlugin.java`), because the web view of Android cannot
read aloud.

## 5. Files that travel

- **`.zero1`** (`application/vnd.zero1.activity+zip`): a ZIP with `manifest.json`,
  `content.json` (one or more activities, optionally a sequence), and
  `files/<sha256>`. Resources whose rights do not allow embedding are listed but
  not included.
- **`.zero1pack`** (`application/vnd.zero1.pack+zip`): a complete signed pack, for
  USB drives.

Both readers treat every file as hostile: size, count and expansion limits, a
fixed list of media types checked against the actual bytes, hash checks, strict
schemas, engine configuration validation and SVG sanitising. Pictures are always
shown through `<img>`, which never runs scripts.

## 6. Engines

`EngineLogic` (in core, no UI) defines the configuration schema, the studio's
slots and settings, validation, deterministic round planning, magic suggestions
and retheming. `EngineView` (in engine-sdk) adds the React `Stage`, the printable
`Worksheet`, and an optional `ContentEditor`. The registry joins both. Adding an
engine means adding a folder and one registry line. See `docs/ENGINES.md`.

The player owns everything the games share: instructions, companion, progress,
hints, timing, scoring, resuming, completion, presentation tools. A `Stage` only
renders one round and reports what happened.

**Templates** are data: an engine plus a preset. "Match objects with their
shadows" and "Match related things" are two templates of the `drag-drop` engine.
The administrator can enable, disable, rename and add templates.

## 7. Storage

Games and screens only know the `ZeroStorage` interface
(`packages/core/src/storage/types.ts`).

| Platform | Documents | Files |
| --- | --- | --- |
| Browser, PWA, Capacitor | IndexedDB | IndexedDB |
| Tauri | SQLite | App data folder |
| Preview, tests | memory | memory |

All adapters pass the same contract tests.

## 8. Modes and access

| Mode | Where | Protection |
| --- | --- | --- |
| Student | `apps/play` | none, plays immediately |
| Teacher | `apps/play`, Create and My Activities | optional local PIN (PBKDF2, growing delays) |
| Super admin | `apps/admin`, separate site | Supabase Auth with two accounts, or the local server's own accounts in demo mode |

Teacher mode never writes to the shared library. Facts and names that a teacher
adds to a picture are kept in local notes on top of it.

## 9. Security summary

- Admin rights are checked on the server: row level security plus an `admins`
  table in Supabase, session cookies in the local server. The portal's code
  contains no secrets.
- The signing key exists only on the server. The app contains the public key.
- Content Security Policy without `unsafe-eval`; no third-party scripts, no
  analytics, no advertisements, no outgoing links in student mode.
- Uploaded and imported SVG files are sanitised.

## 10. Conventions

- TypeScript, strict, ES modules. Relative imports carry their extension
  (`./thing.ts`), because Node runs these files directly. Only erasable syntax:
  no enums, no parameter properties, no namespaces.
- React function components. State that several screens share lives in zustand
  stores inside `packages/runtime`.
- Interface texts are never written inline. Each feature has a
  `strings.ts` with `defineStrings('feature', { key: { en, fr, ar } })`.
- Layout uses logical properties (`ms-4`, `inset-inline-start`), so Arabic mirrors
  by itself. Text is sized in `rem` so the text size setting works.
- Styling: Tailwind utilities with the tokens in `packages/ui`, plus a CSS file
  next to a component when utilities get in the way. Animate only `transform` and
  `opacity`.
- Every interactive element works with touch, mouse and keyboard, has a visible
  focus ring and an accessible name, and is at least 48 px (64 px for children).
- Meaning is never carried by colour alone.
- Tests sit next to the code as `*.test.ts(x)` and run with Vitest. Browser
  journeys are in `tests/e2e`.
