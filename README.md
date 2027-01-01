# Zero1 Play

*Little minds. Big discoveries.*

Created by Eddy Bachaalany for Zero1 Education.

An educational universe for children aged 3 to 12, in English, French and Arabic. It runs in
a browser or as an installed app, needs no account, and works without the internet. Teachers
make their own activities without writing code. The owners of Zero1 Education publish new
pictures, games and packs from a protected portal, without a new version of the app.

**Get the app:** the installers for Windows, Mac, Linux and Android are on the page
[Releases](https://github.com/ebechalani/zero1play/releases). [The guide for teachers and
parents](docs/USER_GUIDE.md) shows how to install it, and the first steps.

What works and what is still planned is listed in [docs/STATUS.md](docs/STATUS.md).

## Try it on your computer

You need [Node.js 24](https://nodejs.org) or newer and Chrome or Edge.

```sh
npm install
npm run setup     # draws the pictures, makes the sounds, and publishes the first collection
npm run dev       # starts everything; Ctrl+C stops it
```

| Address | What it is |
| --- | --- |
| http://localhost:5173 | The app, for children and teachers |
| http://localhost:5174 | The administration portal, in demo mode |
| http://localhost:4010 | The demo content server that the portal publishes to |

The two demo administrators are in
[services/content-server/demo-admins.json](services/content-server/demo-admins.json).
Demo mode keeps everything on this computer, in `services/content-server/.data`. Running
`npm run setup` again never overwrites what somebody changed in the portal.

## Guides

| For | Guide |
| --- | --- |
| Teachers and parents: installing the app, and using it | [docs/USER_GUIDE.md](docs/USER_GUIDE.md) |
| Everybody: what is new in each version | [docs/NEWS.md](docs/NEWS.md) |
| The owners, who add and publish content | [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md) |
| Putting the website, the portal and the installers on the internet | [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |
| Knowing what the product is meant to be | [docs/PRODUCT.md](docs/PRODUCT.md) |
| Developers | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) |
| All kinds of games, and what is still planned | [docs/GAMES.md](docs/GAMES.md), [docs/GAME_TEMPLATES.md](docs/GAME_TEMPLATES.md) |
| Building a new kind of game | [docs/ENGINES.md](docs/ENGINES.md) |
| Drawing for the library | [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md), [docs/DRAWING_GUIDE.md](docs/DRAWING_GUIDE.md) |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the demo server, the app and the portal |
| `npm run check` | Types, style and all tests |
| `npm run test:e2e` | Plays the complete workflow in a real browser, from an upload to a child who plays offline |
| `npm run workbench` | Shows single parts and games on their own, at http://localhost:5199 |
| `npm run build` | Builds the website and the portal |
| `npm run package` | Builds the installer for the computer it runs on. `npm run package -- check` says what is missing for that |
| `npm run art` | Draws all pictures and makes all sounds again |

## Where things are

```
apps/play        the app            apps/admin       the administration portal
packages/core    rules, storage, content updates, .zero1 files, progress
packages/engines the kinds of games packages/engine-sdk  what they are built from
packages/studio  the activity editor and Zero1 Magic
packages/player  the game screen    packages/content     pictures, worlds and activities
services/content-server             the demo content server
supabase         database, access rules and the publishing function for the internet
```

## Privacy

Everything about a child stays on the device. The app has no accounts, no advertisements, no
tracking and no links to other places. It only downloads content, and only from the address it
was built with. A device that has no voice of its own for a language can use one from the internet.
Such a voice gets the words it reads aloud, but never the name of a child.
