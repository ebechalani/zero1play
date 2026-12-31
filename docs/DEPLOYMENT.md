# Going online

Four parts, which can be set up one after the other:

| Part | What it is | Where it runs |
| --- | --- | --- |
| **Content** | Database, files and the publishing function | Supabase |
| **App** | The website that children and teachers open, also installable | Any web host with HTTPS |
| **Portal** | The administration for Eddy and Wissam | Any web host with HTTPS, at another address |
| **Installers** | The apps for Windows, macOS, Linux, Android and iPad | The page "Releases" on GitHub, your website, or the app stores |

**The app does not have to wait for the content.** Without part 1, the website and the installers hold
every game of this repository. They only get nothing new until somebody builds them again.

The app never talks to the database. It downloads signed files from a public address, so it
contains no password and no private key.

> **Not tried yet:** no Supabase project and no web host was available while this was written.
> The database rules are tested against a real Postgres, and the publishing function with
> stand-ins for Supabase. Please go through this page once with a test project first.

You need Node.js 24, this repository and `npm install`. The commands work in PowerShell and in
other terminals.

## 1. Content: Supabase

1. Create a project at [supabase.com](https://supabase.com). Choose a region near your schools.
2. **Create the database.** The long name in the address of the project page is its reference.

   ```sh
   npx supabase login
   npx supabase link --project-ref YOUR-REFERENCE
   npx supabase db push
   ```

   Without the command line: open **SQL Editor** and run the two files of
   `supabase/migrations`, in the order of their names.
3. **Close the door.** Under **Authentication > Sign In / Providers**, switch off
   *Allow new users to sign up*. Set the minimum password length to 12.
4. **Add the two administrators.** Under **Authentication > Users**, add each person with an
   e-mail address and a strong password. Then run this in the SQL Editor, with your addresses:

   ```sql
   insert into public.admins (user_id, display_name)
   select id, case email when 'FIRST-ADDRESS' then 'Eddy' else 'Wissam' end
   from auth.users where email in ('FIRST-ADDRESS', 'SECOND-ADDRESS')
   on conflict do nothing;
   ```

   An account that is not in this table can do nothing, even with the right password.
5. **Make the signing key.** The apps refuse all content that was not signed with it.

   ```sh
   npm run signing-key
   ```

   It writes the private key to `zero1-signing-key.json` and shows the public key, which you
   need in part 2. **Keep the private key in a password manager.** Without it you cannot
   publish to the apps that are already installed. Whoever has it can.
6. **Install the publishing function.**

   ```sh
   npm run supabase:functions
   npx supabase functions deploy publish
   ```

   Then add two secrets under **Edge Functions > Secrets**:

   | Name | Value |
   | --- | --- |
   | `ZERO1_SIGNING_KEY` | The whole text of `zero1-signing-key.json` |
   | `ZERO1_PORTAL_ORIGIN` | The address of the portal without a path, such as `https://admin.example.org` |

   Afterwards delete `zero1-signing-key.json` from the computer.

Repeat step 6 (without the secrets) after every change to `packages/core` or `packages/engines`.
Supabase stops a function after two seconds of computing. Publishing the first collection of
about 1,500 items takes half a second on a laptop from 2015, so there is room for several
thousand items.

## 2. The app as a website

1. Create `apps/play/.env.production`:

   ```ini
   VITE_CONTENT_URL=https://YOUR-REFERENCE.supabase.co/storage/v1/object/public/content
   VITE_CONTENT_KEYS={"KEY-ID":"PUBLIC-KEY"}
   ```

2. Publish the first collection (part 3, step 4), then put it into the app and build:

   ```sh
   npm run starter
   npm run build:play
   ```

   **Without part 1**, leave out step 1. The website then has to hold the packs too, because there is no
   place where it could get them:

   ```sh
   npm run setup
   npm run starter -- --packs
   npm run build:play
   ```

3. Upload the folder `apps/play/dist`, or let GitHub do steps 2 and 3 for you (see below). Netlify and Cloudflare Pages read the rules for caching
   in `_headers` by themselves. For nginx, in a file of its own such as
   `/etc/nginx/conf.d/zero1.conf`:

   ```nginx
   # Files whose names change with their content are kept. Everything else is asked for again.
   map $uri $zero1_cache {
     default no-cache;
     "~^/(assets|starter/files)/" "public, max-age=31536000, immutable";
   }
   server {
     server_name play.example.org;
     root /var/www/zero1-play;
     add_header Cache-Control $zero1_cache;
     add_header X-Content-Type-Options nosniff always;
     add_header Referrer-Policy no-referrer always;
     add_header Permissions-Policy "camera=(), geolocation=(), payment=(), usb=(), microphone=(self)" always;
   }
   ```

   Keep `add_header` out of any `location` that you add: nginx then forgets all of these lines there.

The address needs HTTPS. Without it browsers do not install the app and do not start it
offline. The app also works in a folder of an existing website.

**Without a server of your own, on GitHub Pages:** in the repository on GitHub, choose **Settings > Pages >
Source: GitHub Actions** once. Then start **Actions > Website > Run workflow**. After a few minutes the app
stands at `https://OWNER.github.io/REPOSITORY/`, where everybody can open it. Start the workflow again for
a new version.

**A new version of the program:** build and upload again. Open apps offer to restart. New
pictures and games need none of this: they are published from the portal.

## 3. The portal

1. Create `apps/admin/.env.production`:

   ```ini
   VITE_SUPABASE_URL=https://YOUR-REFERENCE.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   VITE_PLAY_URL=https://play.example.org
   ```

   The publishable key is under **Settings > API Keys**. **Never use a secret key or the
   `service_role` key here**, because everything in these files is visible to visitors.
2. Run `npm run art` once, which draws the pictures of the collection and makes its sounds.
   Then run `npm run build:admin` and upload `apps/admin/dist` to an address of its own, such as
   `admin.example.org`. A web host that can also ask for a password or limit who may connect
   gives a second lock. For nginx, in the same file as the app:

   ```nginx
   server {
     server_name admin.example.org;
     root /var/www/zero1-admin;
     add_header Cache-Control $zero1_cache;
     add_header X-Content-Type-Options nosniff always;
     add_header Referrer-Policy no-referrer always;
     add_header Permissions-Policy "camera=(), geolocation=(), payment=(), usb=()" always;
     # Nobody can put the portal inside a page of their own, and no search engine lists it.
     add_header X-Frame-Options DENY always;
     add_header Content-Security-Policy "frame-ancestors 'none'" always;
     add_header X-Robots-Tag "noindex, nofollow" always;
   }
   ```
3. Sign in. Open the menu with your name, choose **Password and security**, and connect an
   authenticator app. From then on the database refuses this account without its code.
4. The library is empty at first, and the portal offers to fill it with the Zero1 collection.
   Accept, then open **Releases** and publish.

## 4. Installers

The apps contain the website, everything that is published with all packs, and the settings of
`apps/play/.env.production`, if there are any. So they need no internet from the first start.

### With GitHub Actions

`.github/workflows/apps.yml` builds all of them in about 20 minutes, without any program on your
computer.

1. Raise `version` in `apps/play/package.json`, and write into [NEWS.md](NEWS.md) what is new in it. The
   page with the installers shows that text. A tag that says another version is refused.
2. Once there is a library on the internet (part 1), enter `VITE_CONTENT_URL` and `VITE_CONTENT_KEYS`
   under **Settings > Secrets and variables > Actions > Variables**. Without them the apps hold the
   games of this repository.
3. Start **Actions > Apps > Run workflow**, choose the branch `main` and tick **Put the installers on a
   draft release**. Then a draft stands under **Releases**, with every file and a text that says which
   one is for whom. Only the owners see it. A pushed tag such as `v1.0.0` does the same.
4. Look at it, try the file for your computer, and press **Publish release**. From then on everybody
   can download it. The files are always called the same, so the links in
   [USER_GUIDE.md](USER_GUIDE.md) lead to the newest version by themselves.

Without the tick the installers are only built and tried. The files are at the bottom of the page of that
run.

Before a file reaches the draft, a program installs it on a fresh computer. On Windows and on an
imitated Android tablet it plays a game, closes the app, and looks for the stars on the next start. On
macOS and Linux nothing can look inside the app from outside: there it only makes sure that the app
starts, stores its first child and keeps running. Photographs of the screens (Windows, macOS and
Android) are at the bottom of the same page.

### On your own computer

`npm run setup` and `npm run starter -- --packs` prepare the content. `npm run package` builds for the
system it runs on, `npm run package -- check` says what is missing. The results are in
`apps/play/src-tauri/target/release/bundle`.

| System | Needed | Result |
| --- | --- | --- |
| Windows | [Rust](https://rustup.rs) and the [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) | `.exe` and `.msi` |
| macOS | Rust and the Xcode command line tools | `.dmg` |
| Linux | Rust and WebKitGTK 4.1 | `.deb` and `.AppImage` |

The `.exe` installs for one person and needs no administrator. The `.msi` suits schools that
install programs on many computers at once: it puts the app into `Program Files` for everybody.
On GitHub, one `.dmg` holds the app for both kinds of Mac. It needs macOS 14 or newer: the app uses the
web engine of the system, and older ones lack parts that the app needs. Newer versions of Safari do not
change that.

### Signing

An installer that nobody has signed works, but frightens people: Windows says it does not know
the publisher, and macOS refuses the app until somebody allows it in the settings.
[USER_GUIDE.md](USER_GUIDE.md) shows what to press. For schools you want both certificates:

- **Windows:** a code signing certificate or a signing service. Set `bundle.windows.signCommand`
  or `certificateThumbprint` in `apps/play/src-tauri/tauri.conf.json`. See
  [Tauri: signing on Windows](https://v2.tauri.app/distribute/sign/windows/).
- **macOS:** an Apple Developer account. The names of the secrets are at the top of `apps.yml`.
  See [Tauri: signing on macOS](https://v2.tauri.app/distribute/sign/macos/).

### Updates of the installed app

Optional. Without this the desktop app still receives new content, but new versions of the
program have to be installed by hand.

1. `npx tauri signer generate -w zero1-app-update.key` makes a second key pair and asks for a
   password. It has nothing to do with the signing key of the content. **Keep the private key and
   its password in a password manager.** Without them the apps that are already installed never
   take an update again.
2. Set the variables `ZERO1_UPDATE_KEY` (the public key, which is the text of
   `zero1-app-update.key.pub`) and `ZERO1_UPDATE_URL` (the address of a file `latest.json`), and
   the secrets `TAURI_SIGNING_PRIVATE_KEY` (the text of `zero1-app-update.key`) and
   `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. Then delete both files from the computer.
3. Put the installers on your website, with a `latest.json` as in
   [Tauri: updater](https://v2.tauri.app/plugin/updater/#static-json-file).

### Android and iPad

Tablets can install the website: **Add to Home Screen** in the menu of the browser. For an iPad that is
the only way without the App Store, and for every tablet the one that brings new versions by itself.

- **Android, to try out:** `npm run package -- android` makes an `.apk`. It needs Android Studio. The
  release on GitHub has one too. Each computer signs it with a key of its own, so a newer file cannot be
  installed over an older one: people have to remove the app first, and what was in it goes with it.
- **Android, for Google Play or for many families:** make a key of your own and keep it as safe as the
  other keys. Set `ZERO1_KEYSTORE`, `ZERO1_KEYSTORE_PASSWORD`, `ZERO1_KEY_ALIAS` and
  `ZERO1_KEY_PASSWORD`, then run `npm run package -- android release`.
- **Android from 2027 on:** tablets begin to refuse apps whose maker is not registered with Google, also
  apps from outside the Play Store. This starts in January and reaches all countries over several months.
  A free account is enough for up to 50 tablets, the full one costs 25 dollars once. See
  [Android developer verification](https://developer.android.com/developer-verification). The website is
  not touched by this.
- **iPad:** `npm run package -- ios` on a Mac with Xcode prepares the project. Xcode signs it
  and sends it to the App Store. Nobody has tried that yet.
- **Both stores** ask why the app uses the microphone: a grown-up can record their voice for a
  game or a story. The app sends recordings nowhere.

`apps/play/android` and `apps/play/ios` are made by these commands. What differs from the
standard projects is in `apps/play/native`.

## 5. Looking after it

- **Backups.** Supabase makes backups of the database on paid plans. Files in storage are not
  part of them. `npm run starter` keeps a copy of the published core collection in
  `apps/play/public/starter`.
- **A mistake was published.** Open **Releases** in the portal and bring back an earlier one.
  Nothing has to be uploaded again.
- **An administrator leaves.** Delete the account under **Authentication > Users**. The row in
  `public.admins` disappears with it.
- **A password is forgotten, or the phone with the authenticator app is lost.** Delete the
  account, add it again with a new password, and run the lines of part 1, step 4 once more.
  Nothing that this person has made is lost. Only older entries no longer show the name.
- **The signing key became known.** Make a new one, put *both* public keys into
  `VITE_CONTENT_KEYS`, and give out new versions of the website and the apps. When everybody has
  them, change the secret, publish, and remove the old key in the next version. Until then,
  somebody with the old key and access to your storage could still publish.
