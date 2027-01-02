# Zero1 Play: the guide for teachers and parents

Zero1 Play is a collection of small learning games for children aged 3 to 12, in English, French
and Arabic. It has no advertisements and asks for no account. Once it is installed, it works
without the internet, and everything a child does stays on the device.

Created by Eddy Bachaalany for Zero1 Education.

| I want to… | Go to |
| --- | --- |
| get the app onto a computer or a tablet | [1. Choose your file](#1-choose-your-file), then the chapter for your device: [Windows](#2-windows), [Mac](#3-mac), [Android](#4-android-tablet), [Linux](#5-linux), [iPad or browser](#6-ipad-chromebook-or-nothing-to-install) |
| let children play | [7. The first minutes](#7-the-first-minutes) and [8. The page for grown-ups](#8-the-page-for-grown-ups) |
| show a game on the board, print a worksheet, or make my own games and lessons | [9. For teachers](#9-for-teachers-the-board-worksheets-and-your-own-games) |
| keep everything up to date and safe | [10. New versions](#10-new-versions) and [11. A copy of your work](#11-a-copy-of-your-work) |
| solve a problem | [12. When something does not work](#12-when-something-does-not-work) |
| remove the app | [13. Removing the app](#13-removing-the-app) |

## 1. Choose your file

| Your device | File |
| --- | --- |
| Windows 10 or 11 | [**Zero1-Play-Windows.exe**](https://github.com/ebechalani/zero1play/releases/latest/download/Zero1-Play-Windows.exe) |
| Mac with macOS 14 or newer (Apple menu > **About This Mac**, *À propos de ce Mac*) | [**Zero1-Play-Mac.dmg**](https://github.com/ebechalani/zero1play/releases/latest/download/Zero1-Play-Mac.dmg) |
| Tablet with Android 8 or newer | [**Zero1-Play-Android-trial.apk**](https://github.com/ebechalani/zero1play/releases/latest/download/Zero1-Play-Android-trial.apk) |
| Linux: Ubuntu, Debian, Mint | [**Zero1-Play-Linux.deb**](https://github.com/ebechalani/zero1play/releases/latest/download/Zero1-Play-Linux.deb) |
| Any other Linux | [**Zero1-Play-Linux.AppImage**](https://github.com/ebechalani/zero1play/releases/latest/download/Zero1-Play-Linux.AppImage) |
| Many Windows computers in a school | [**Zero1-Play-Windows-for-schools.msi**](https://github.com/ebechalani/zero1play/releases/latest/download/Zero1-Play-Windows-for-schools.msi) |
| iPad, iPhone, Chromebook or an older Mac | No file: these need the website, which has no public address yet. See [chapter 6](#6-ipad-chromebook-or-nothing-to-install). |

Every file holds the whole app with all its games, for Windows and Android in only about 10 MB. You can
copy it to a USB stick and install it on a computer without the internet.

If a link answers "Not Found", the download page is not open yet. Ask the person who gave you this
guide.

### Why your computer asks questions

Windows and Mac know programs by a signature that their makers pay for, and Android trusts the Play
Store. Zero1 Play has neither yet, so each of them asks whether you really want this app. The chapters
below show every question and what to press. Three rules keep you safe:

1. Only take the file from the links above, or from somebody you know who took it from there.
2. Never switch off the antivirus or any other protection. It is not needed, except for one switch on
   Samsung tablets ([chapter 4](#4-android-tablet)).
3. Stop when a message says **virus** or **damaged**, or that the file **is** dangerous. Delete the file
   and tell the person who gave you this guide. If Chrome only says that it **may be** dangerous (*peut
   être dangereux*), it does not know the file yet, and you can go on.

The words in brackets are the French ones, for computers in French.

## 2. Windows

1. Click the link in chapter 1. The browser may stop the file, because few people have it yet:
   - **Edge:** press Ctrl+J to see the list of downloads. Point at the file, press the **…** that appears
     beside it, then **Keep** (*Conserver*). In the next window press **Show more** (*Afficher plus*) or
     the small arrow beside **Delete**, then **Keep anyway** (*Conserver quand même*).
   - **Chrome:** click the file in the list of downloads, then **Download suspicious file**
     (*Télécharger le fichier suspect*).
2. Open the file. If a blue window says **Windows protected your PC** (*Windows a protégé votre
   ordinateur*), press **More info** (*Informations complémentaires*), then **Run anyway**
   (*Exécuter quand même*). "Unknown publisher" only means that the signature is missing.
3. Choose the language of the installer and press **OK**. Then press **Next** (*Suivant*) three times, and
   **Finish** (*Fermer*). The app opens.

You need no administrator password. From now on, the app is on the desktop and in the Start menu. Go on
with [chapter 7](#7-the-first-minutes).

| If Windows says… | Then |
| --- | --- |
| "Smart App Control blocked an app that may be unsafe" (*Contrôle intelligent des applications*) | This protection of some Windows 11 computers cannot let a single app through. Use another computer or the browser ([chapter 6](#6-ipad-chromebook-or-nothing-to-install)). |
| "The app you're trying to install isn't a Microsoft-verified app" | Press **Install anyway**, if it is there. If not, open Settings > Apps > Advanced app settings (on Windows 10: Apps & features) and let apps come from **Anywhere** (*N'importe où*). |
| something about "S mode" (*mode S*) | This Windows only takes apps from the Microsoft Store. Use another computer or the browser. |
| "This app can't run on your PC" (*Cette application ne peut pas s'exécuter sur votre PC*) | This is probably an old 32-bit Windows, and the app needs a 64-bit one. Use another computer. |
| "blocked by your system administrator" (*bloquée par votre administrateur système*) | The computer belongs to a school or company. Its technician has to install the app. |
| something about "WebView2" | An older Windows 10 has to fetch this part from Microsoft first. Connect it to the internet and install again. |

### For the technician of a school

**Zero1-Play-Windows-for-schools.msi** puts the app into `C:\Program Files\Zero1 Play`, for everybody
who uses the computer. It can be handed out with Intune or a group policy. By hand, open a Command
Prompt as administrator, go to the folder of the file, and type:

```
msiexec /i Zero1-Play-Windows-for-schools.msi /qn /norestart
```

This asks no question, but it shows no error either.

- **New version:** the same command with the newer file. **Removing:** the same command with `/x` instead
  of `/i`. The children, stars and games stay both times.
- **What it needs:** a 64-bit Windows and Microsoft Edge WebView2, which is part of Windows 11 and of
  nearly every Windows 10. Where it is missing, the installer fetches it from Microsoft. Without the
  internet it then installs nothing: put Microsoft's *Evergreen Standalone Installer* of WebView2 on that
  computer first.
- **What it stores:** every Windows user has their own children, stars and games, in the folder
  `%APPDATA%\com.zero1education.play`. It follows a roaming profile, and is lost with a mandatory one. Do
  not redirect it to a network drive: the database in it is not made for that. To move everything to
  another computer, close the app and copy this folder.
- **Network:** the app needs no address on the internet, so nothing has to be opened in the firewall.
- **If a teacher already has the app from the `.exe`:** remove that copy first, without the tick box of
  [chapter 13](#13-removing-the-app). Otherwise this teacher has the app twice.

## 3. Mac

1. Click the link in chapter 1, then open **Zero1-Play-Mac.dmg** in the folder Downloads. If Chrome stops
   the file, do the same as in [chapter 2](#2-windows).
2. A window opens. Drag the app along the arrow onto **Applications**.
3. Open **Zero1 Play** in Applications. The Mac says **"Zero1 Play" Not Opened** and speaks of malware
   (*logiciel malveillant*). This only means that Apple has not checked the app. Press **Done**
   (*Terminé*), not the blue button **Move to Trash** (*Placer dans la corbeille*).
4. Open the Apple menu > **System Settings** > **Privacy & Security** (*Réglages Système >
   Confidentialité et sécurité*) and scroll down to **Security**. Beside **"Zero1 Play" was blocked to
   protect your Mac** press **Open Anyway** (*Ouvrir quand même*).
5. The Mac asks a last time. Press **Open Anyway** and enter the password of the Mac (in a school, that of
   an administrator). The app opens.

The button **Open Anyway** stays for about an hour. If it is gone, begin again with step 3.

On macOS 14 it is shorter: in the folder Applications, hold the Control key, click the app, choose
**Open** (*Ouvrir*), and press **Open** again. If that button is missing, do the same once more.

The file is right for processors from Apple and from Intel. On macOS 13 or older the app cannot run:
there the browser is the way ([chapter 6](#6-ipad-chromebook-or-nothing-to-install)).

## 4. Android tablet

1. Open this guide on the tablet and tap the link in chapter 1. If Chrome says **File might be
   harmful** (*Fichier potentiellement dangereux*), tap **Download anyway** (*Télécharger quand même*).
2. Open the file. If you cannot find it, tap **⋮** in Chrome, then **Downloads** (*Téléchargements*). The
   first time, Android says that this source may not install apps. Tap **Settings** (*Paramètres*), switch
   on **Allow from this source** (*Autoriser depuis cette source*), go back, and tap **Install**
   (*Installer*). If the switch cannot be used on a Samsung tablet, first do what stands below this list.
3. If Google Play Protect wants to look at the app first, let it: tap **Scan app** (*Analyser l'appli*) and
   wait for the result. Then tap **Open** (*Ouvrir*).
4. Switch **Allow from this source** off again. To find it, type **unknown** (*inconnues*) into the search
   field of Settings, open **Install unknown apps**, and tap **Chrome**.

On a Samsung tablet, **Auto Blocker** (*Bloqueur automatique*) may stop the file or the switch. Switch it off under
Settings > Security and privacy (*Sécurité et confidentialité*), install the app, and switch it on again.

If Play Protect says **App blocked to protect your device**, the app cannot be installed there. Do not
switch Play Protect off. Use the browser ([chapter 6](#6-ipad-chromebook-or-nothing-to-install)). During
2027 Android also begins to refuse apps whose makers are not registered with Google. Then the browser is
the way, too.

> **Good to know:** this file is a trial version. It does not run out, but a newer one cannot be laid over
> it: you have to remove the app first, and everything that was stored in it goes with it. Save a copy
> before that ([chapter 11](#11-a-copy-of-your-work)). As soon as the website has an address, the way in
> chapter 6 is better for tablets that children use every day, because it keeps everything.

## 5. Linux

- **Ubuntu 22.04, Debian 12, Mint 21 or newer:** open the `.deb` file, or type
  `sudo apt install ./Zero1-Play-Linux.deb` in the folder it is in.
- **Any other Linux:** allow the `.AppImage` to run (right click > Properties > Permissions, or
  `chmod +x Zero1-Play-Linux.AppImage`), then open it.

On Linux the installed app cannot read words aloud. In Chrome it can, but only in English and French, and
only with the internet.

## 6. iPad, Chromebook, or nothing to install

Nobody can install a file on an iPad, because Apple does not allow it. But Zero1 Play is also a
website. It can be put beside the other apps, and then starts without the internet.

For this, somebody has to put the website on the internet once. **There is no public address yet,** so the
app cannot be used on these devices today. Ask the person who gave you this guide when it will come. For
technicians: [DEPLOYMENT.md](DEPLOYMENT.md#2-the-app-as-a-website) shows how it is done.

With the address:

- **iPad and iPhone** (version 17 or newer): open the address in Safari. Tap the button **Share**
  (*Partager*). On an iPhone it can be behind the three lines or dots beside the address. Then tap **Add to
  Home Screen** (*Sur l'écran d'accueil*). If you do not see it, tap **View More** first. Leave **Open as
  Web App** switched on and tap **Add**.
- **Android tablet:** open the address in Chrome. Tap **⋮**, then **Install and create shortcut** or
  **Add to Home screen**, and **Install**.
- **Chromebook, Windows or Mac:** open the address in Chrome or Edge. In the app, open
  **For grown-ups** > **About** and press **Install**. If there is no such button, the same page says
  where you find it in the browser.

Then open the app by its new picture, once with the internet. After that it works without. Put the app
on the home screen first and let the children play afterwards: it does not know what was played in
Safari before.

## 7. The first minutes

1. **Choose a language,** then a friend, Zero or One. You can change the language at any time with the globe
   at the top of the start page, also for the games alone. This guide names the buttons in English. In
   French and Arabic they have the same pictures.
2. **Press Play.** You see a map with islands. Every island is open, and every game too.
3. **Tap an island, then a game.** Zero and One show what to do. A child does not have to read.

What the children find:

| | |
| --- | --- |
| **Light bulb** | Gives a hint, then a second one, and then shows the answer. |
| **Level** | Easy, medium or hard: the button with three bars at the top of the game. The app chooses, and the child may choose too, unless you have chosen a level for this child. Only the empty page for writing has no levels. |
| **Stars** | One to three at the end of each game. They open presents: badges, and things for the child's own room in **My world**. |
| **Album** | A finished painting is kept. It hangs in the album in **My world**, where the child can look at it, save it as a picture, print it, hang it up in the room, or throw it away. The newest 60 pictures of each child stay. |
| **Going on later** | A game that was left waits where it was. |
| **All the games** | The button with four small squares, on the start page and on the map (on a phone only on the map). The games stand in rows: first those of your class, then the new ones, then one row for each kind, such as numbers, words or board games. Tap the name of a row to see all of it. On an island the same button shows the games of this island. The magnifier finds games by title, by kind (chess, puzzle, memory) and by picture. |
| **The games of your class** | What a teacher or a parent has made is easy to see. The newest game waits on the start page, beside One. Three of them float on the map around the island **My Classroom**, and one tap starts them. They wear the sign **New** for four weeks, or until the child has played them. |
| **New games** | They wear a pink sign, **New**, until the child has played them to the end. A pink number on the map says how many wait on an island. In **All the games**, the pink button shows them all at once. |
| **Playing against somebody** | On the island **Game Garden**, children play board games against Zero or One, or against a friend who sits beside them. The small switch beside the board, with the two pictures, changes between the two. |
| **Zero1 Packs** | More games in sets, such as kindergarten, the Arabic alphabet, French words and Lebanon. The button is on the start page. |

Nothing in the app calls a child wrong, and no clock is running.

**Several children, one device:** tap **Who is playing?** at the top of the start page, then **New player**. A
child chooses a picture and a nickname. From then on this button shows the name of the child: tap it to
change to another one. A whole class at one computer needs no name: just press **Play**.

**For a child who sees or moves differently:** the button with the little person at the top of the start page
offers larger letters, stronger contrast, less movement, and tapping instead of dragging.

**So that small children stay in the app:** press the round button with four corners at the top of the start
page. The app then fills the whole screen, and the same button ends it. On an iPad use *Guided Access*
(Settings > Accessibility), on Android *App pinning* (type "pin", in French "épingl", into the search field
of Settings).

## 8. The page for grown-ups

Press the gear **For grown-ups** on the start page.

| Part | What you can do there |
| --- | --- |
| **Children** | Add a child, choose the age, the language of the games and the level, see and print the progress, and save all results as a table for Excel. |
| **Code and history** | Choose a code of 4 digits, so that children cannot open this page, "Create" and "My activities". Choose how long results are kept. |
| **Content and packs** | See the installed packs. New ones come with a new version of the app. |
| **Storage and privacy** | See what is stored, save a copy of your work, or delete everything. The children's results and pictures stay on this device: a picture leaves it only when somebody saves or prints it. |
| **About** | See the version, and install the app from the browser. |

**Level: Automatic** looks at how the last games went. A level that you choose always wins.

**Before a child gets the device,** press **Lock now** under **Code and history**. Otherwise the pages behind
the code stay open for five minutes after you have left them.

**You have forgotten the code?** Press **I forgot the code** and solve the multiplication. The code only
keeps children out.

## 9. For teachers: the board, worksheets and your own games

**For tomorrow's lesson:** press **Create** on the start page, then **Use one of our games**. You see all our
games and lessons. Choose an age, or a collection such as **Kindergarten Level 2**, and press **…** under a
game:

| | |
| --- | --- |
| **Present on the board** | For the projector or the interactive board. The app has to be on the computer that is connected to it. It works with the finger, the pen, the mouse and the keyboard. **Teams and turns** shows whose turn it is, and counts points. |
| **Print a worksheet** | The same exercise on paper, also in black and white. Switch on **Add the answers** for an answer sheet. Most games have one. The Android app cannot print. |
| **Make my own version** | Your own copy. You can change the pictures, the words, the numbers and the level. |

**Your own games:** the page **Create** has more ways to begin.

- **Begin with pictures:** open **Zero1 Magic**, choose a few pictures, and see every game they can
  become. You can also write what you want, such as "Count farm animals up to 5".
- **Begin with a kind of game:** under **Choose a game to begin** you find every kind of game that Zero1
  Play knows, in groups such as **Numbers** or **Words and sounds**. Choose one, then its pictures, words or
  numbers.
- **Use your own voice:** in the editor, open **Words** and press **Record** to speak the instruction. What
  changes in every round, such as how many eggs to collect, the friend adds. In a story you can speak for Zero
  and One. All pictures come from the app: photos of your own cannot be added.
- **Put a lesson together:** several games in a row, with notes for yourself. On the board nobody sees
  them until you open the list of the games and press **Show my notes**.
- **Tell a story:** Zero and One lead the children from game to game.

Everything you make is saved by itself and stands in **My activities**. Press **…** under a game there. The
board and the worksheet are in this menu too, and also:

| | |
| --- | --- |
| **Save as a file** | A `.zero1` file for a colleague or another computer. There, **Open a file** in My activities brings it in. |
| **Hide from children** | A finished game is there for the children at once: on the start page, on the map, on the island **My Classroom** and in the first row of **All the games**. This takes it away, and **Show to children** brings it back. |
| **Earlier versions** | The last twenty versions of the game, if a change was a mistake. |

## 10. New versions

The app does not look for new versions by itself. To get the newest one, download the file again from
[chapter 1](#1-choose-your-file).

- **Windows:** close the app and open the new file. When the installer says that an older version is
  there, choose **Do not uninstall** (*Ne pas désinstaller*) and press **Next**.
- **Mac:** close the app, drag the new one onto **Applications**, and choose **Replace**.
- **Linux:** close the app and install the new file over the old one.

Children, stars and your own games stay each time. The questions of chapters 2 and 3 come again.

- **Android:** save a copy ([chapter 11](#11-a-copy-of-your-work)), remove the app, install the new file,
  and open the copy. The names of the children and their stars begin afresh.
- **In a school** where the technician has installed the app, the technician brings the new version too.
- **The website** (chapter 6) brings its new version by itself.

## 11. A copy of your work

Open **For grown-ups** > **Storage and privacy** > **A copy of your work** and press **Save a copy**. You get
one file with all your games, lessons and stories. Keep it on a USB stick or in your own storage. The
button is only there if you have made something yourself. On Android a window for sharing opens: send the
file to your own storage on the internet or to yourself by e-mail, and look whether it has arrived.

To bring it back, or to move to another computer, open **My activities** there and press **Open a file**.

The copy does **not** hold the children, their stars and results: they stay on the device where they
played. You can save their results as a table under **For grown-ups** > **Children**. The pictures that they
have painted are not in the copy either: save those that matter one by one, in the album in **My world**.

## 12. When something does not work

| What happens | What helps |
| --- | --- |
| **No sound** | If the loudspeaker at the top of the start page has a small cross, press it. Then look at the volume of the device. On an iPad or iPhone, also switch the silent mode off in the Control Center: it silences the games. |
| **No voice, or the wrong one** | The app speaks with the voices of the device. See below. |
| **"This browser is too old for Zero1 Play"** | On Android, update **Chrome** and **Android System WebView** in the Play Store. On a Mac, the installed app needs macOS 14 or newer: on an older one use Chrome ([chapter 6](#6-ipad-chromebook-or-nothing-to-install)). On an iPad you need iPadOS 17 or newer. |
| **"Zero1 Play" is damaged** (Mac) | Do not open it. Delete the file and download it again. If the message comes back, tell the person who gave you this guide. |
| **"Zero1 Play could not start"** | Close all other windows of the app, then press **Try again**. |
| **My games are gone** | They belong to one user of one device. Look whether somebody else is signed in to the computer, and open your copy ([chapter 11](#11-a-copy-of-your-work)). |
| **A child wants to hear again what to do** | Tap the yellow loudspeaker in the speech bubble, or the friend beside the game. |

**Add a voice:**

- **Windows:** Settings > Time & language > Language & region (on Windows 10: Language) > **Add a
  language**. Choose **Arabic (Saudi Arabia)** or **French (France)**, because not every country has a
  voice. Leave **Text-to-speech** (*Synthèse vocale*) ticked, but not **Set as my Windows display
  language** (*langue d'affichage*).
- **Mac and iPad:** there is nothing to add. French and Arabic voices come with the device, and the app can
  use only those. Do not download better ones: the old voice may then disappear from the app.
- **Android:** Settings > Accessibility > **Text-to-speech output**, then the settings of the Google voice >
  Install voice data. On Samsung: Settings > General management > Text-to-speech.

Close the app and open it again afterwards. In your own games you can also speak the instruction yourself.

## 13. Removing the app

Save a copy first, if you made games of your own.

- **Windows 11:** Settings > Apps > Installed apps > **…** beside Zero1 Play > **Uninstall**. **Windows 10:**
  Settings > Apps > Zero1 Play > **Uninstall**. Tick **Delete the application data** only if the children,
  stars and games shall go too (*Supprimer les données de l'application*).
- **Mac:** drag Zero1 Play from Applications into the Trash. What was stored stays in the folder
  `~/Library/Application Support/com.zero1education.play`.
- **Android:** Settings > Apps > Zero1 Play > **Uninstall**. Everything that was stored is deleted.
- **Linux:** `sudo apt remove zero1-play`, or delete the `.AppImage`.
- **iPad:** hold the picture of the app and choose to delete it. Everything that was stored is deleted.

To delete everything but keep the app: **For grown-ups** > **Storage and privacy** > **Delete everything…**
