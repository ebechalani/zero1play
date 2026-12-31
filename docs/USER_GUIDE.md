# Zero1 Play: the guide for teachers and parents

Zero1 Play is a collection of small learning games for children aged 3 to 12, in English, French
and Arabic. It has no advertisements and asks for no account. Once it is installed, it works
without the internet, and everything a child does stays on the device.

| I want to… | Go to |
| --- | --- |
| get the app onto a computer or a tablet | [1. Choose your file](#1-choose-your-file), then the chapter for your device: [Windows](#2-windows), [Mac](#3-mac), [Android](#4-android-tablet), [Linux](#5-linux), [iPad or browser](#6-ipad-chromebook-or-nothing-to-install) |
| let children play | [7. The first minutes](#7-the-first-minutes) and [8. The page for grown-ups](#8-the-page-for-grown-ups) |
| make my own games and lessons | [9. For teachers](#9-for-teachers-your-own-games-and-lessons) |
| keep everything up to date and safe | [10. New versions](#10-new-versions) and [11. A copy of your work](#11-a-copy-of-your-work) |
| solve a problem | [12. When something does not work](#12-when-something-does-not-work) |
| remove the app | [13. Removing the app](#13-removing-the-app) |

## 1. Choose your file

| Your device | File |
| --- | --- |
| Windows 10 or 11 | [**Zero1-Play-Windows.exe**](https://github.com/ebechalani/zero1play/releases/latest/download/Zero1-Play-Windows.exe) |
| Mac with macOS 12 or newer | [**Zero1-Play-Mac.dmg**](https://github.com/ebechalani/zero1play/releases/latest/download/Zero1-Play-Mac.dmg) |
| Tablet with Android 8 or newer | [**Zero1-Play-Android-trial.apk**](https://github.com/ebechalani/zero1play/releases/latest/download/Zero1-Play-Android-trial.apk) |
| Linux: Ubuntu, Debian, Mint | [**Zero1-Play-Linux.deb**](https://github.com/ebechalani/zero1play/releases/latest/download/Zero1-Play-Linux.deb) |
| Any other Linux | [**Zero1-Play-Linux.AppImage**](https://github.com/ebechalani/zero1play/releases/latest/download/Zero1-Play-Linux.AppImage) |
| Many Windows computers in a school | [**Zero1-Play-Windows-for-schools.msi**](https://github.com/ebechalani/zero1play/releases/latest/download/Zero1-Play-Windows-for-schools.msi) |
| iPad, iPhone or Chromebook | No file. [Chapter 6](#6-ipad-chromebook-or-nothing-to-install) shows the way. |

Every file holds the whole app with all its games. You can copy it to a USB stick and install it on
a computer without the internet.

If a link answers "Not Found", the download page is not open yet. Ask the person who gave you this
guide.

### Why your computer asks questions

Windows, Mac and Android know programs by a signature that their makers pay for. Zero1 Play does
not have one yet, so each of them asks whether you really want this app. The chapters below show
every question and what to press. Three rules keep you safe:

1. Only take the file from the links above, or from somebody you know who took it from there.
2. Never switch off the antivirus or any other protection. It is not needed.
3. Stop when a message says **virus** or **damaged**, or that the file **is** dangerous. Delete the file
   and tell the person who gave you this guide. If Chrome only says that it **may be** dangerous (*peut
   être dangereux*), it does not know the file yet, and you can go on.

The words in brackets are the French ones, for computers in French.

## 2. Windows

1. Click the link in chapter 1. The browser may stop the file, because few people have it yet:
   - **Edge:** press Ctrl+J to see the list of downloads. Press **…** beside the file, then **Keep**
     (*Conserver*). In the next window press **Show more** (*Afficher plus*) or the small arrow
     beside **Delete**, then **Keep anyway** (*Conserver quand même*).
   - **Chrome:** click the file in the list of downloads, then **Download suspicious file**
     (*Télécharger le fichier suspect*).
2. Open the file. If a blue window says **Windows protected your PC** (*Windows a protégé votre
   ordinateur*), press **More info** (*Informations complémentaires*), then **Run anyway**
   (*Exécuter quand même*). "Unknown publisher" only means that the signature is missing.
3. Choose the language of the installer and press **OK**. Then press **Next** three times, and
   **Finish**. The app opens.

You need no administrator password. From now on, the app is on the desktop and in the Start menu.

| If Windows says… | Then |
| --- | --- |
| "Smart App Control blocked an app that may be unsafe" | This protection of some Windows 11 computers cannot let a single app through. Use another computer or the browser ([chapter 6](#6-ipad-chromebook-or-nothing-to-install)). |
| "The app you're trying to install isn't a Microsoft-verified app" | Press **Install anyway**, if it is there. If not, open Settings > Apps > Advanced app settings and let apps come from **Anywhere**. |
| something about "S mode" | This Windows only takes apps from the Microsoft Store. Use the browser. |
| "This app can't run on your PC" | This is probably an old 32-bit Windows, and the app needs a 64-bit one. Use another computer. |
| "blocked by your system administrator" | The computer belongs to a school or company. Its technician has to install the app. |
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

1. Click the link in chapter 1, then open **Zero1-Play-Mac.dmg** in the folder Downloads.
2. A window opens. Drag the app along the arrow onto **Applications**.
3. Open **Zero1 Play** in Applications. The Mac says **"Zero1 Play" Not Opened**. Press **Done**
   (*Terminé*), not "Move to Trash".
4. Open the Apple menu > **System Settings** > **Privacy & Security** (*Réglages Système >
   Confidentialité et sécurité*) and scroll down to **Security**. Beside **"Zero1 Play" was blocked to
   protect your Mac** press **Open Anyway** (*Ouvrir quand même*).
5. The Mac asks a last time. Press **Open Anyway** and enter the password of the Mac (in a school, that of
   an administrator). The app opens.

The button **Open Anyway** stays for about an hour. If it is gone, begin again with step 3.

On macOS 12, 13 and 14 it is shorter: hold the Control key, click the app, choose **Open**, and press
**Open** again. Please install all updates of these systems first.

The file is right for every Mac, with a processor from Apple or from Intel.

## 4. Android tablet

1. Open this guide on the tablet and tap the link in chapter 1. If Chrome says **File might be
   harmful** (*Fichier potentiellement dangereux*), tap **Download anyway** (*Télécharger quand même*).
2. Open the file. The first time, Android says that this source may not install apps. Tap
   **Settings**, switch on **Allow from this source**, go back, and tap **Install**.
3. If Google Play Protect wants to look at the app first, let it: tap **Scan app**. Then tap **Open**.
4. Go back to the same settings and switch **Allow from this source** off again.

On a Samsung tablet, **Auto Blocker** may stop the file. Switch it off under Settings > Security and
privacy, install the app, and switch it on again.

If Play Protect says **App blocked to protect your device**, the app cannot be installed there. Do not
switch Play Protect off. Use the browser ([chapter 6](#6-ipad-chromebook-or-nothing-to-install)).

> **Good to know:** this file is a trial version. A newer one cannot be laid over it: you have to
> remove the app first, and everything that was stored in it goes with it. Save a copy before that
> ([chapter 11](#11-a-copy-of-your-work)). For tablets that children use every day, the way in chapter 6
> is better, because it keeps everything.

## 5. Linux

- **Ubuntu 22.04, Debian 12, Mint 21 or newer:** open the `.deb` file, or type
  `sudo apt install ./Zero1-Play-Linux.deb` in the folder it is in.
- **Any other Linux:** allow the `.AppImage` to run (right click > Properties > Permissions, or
  `chmod +x Zero1-Play-Linux.AppImage`), then open it.

On Linux the installed app cannot read words aloud. In Chrome it can, if the computer has voices.

## 6. iPad, Chromebook, or nothing to install

Nobody can install a file on an iPad, because Apple does not allow it. But Zero1 Play is also a
website. It can be put beside the other apps, and then starts without the internet.

For this, somebody has to put the website on the internet once. **There is no public address yet.** Ask
the person who gave you this guide. How it is done is written in
[DEPLOYMENT.md](DEPLOYMENT.md#2-the-app-as-a-website).

With the address:

- **iPad** (iPadOS 17 or newer): open the address in Safari. Tap the button **Share** (*Partager*), then
  **Add to Home Screen** (*Sur l'écran d'accueil*). If you do not see it, tap **View More** first. Leave
  **Open as Web App** switched on and tap **Add**.
- **Android tablet:** open the address in Chrome. Tap **⋮**, then **Install and create shortcut** or
  **Add to Home screen**, and **Install**.
- **Chromebook, Windows or Mac:** open the address in Chrome or Edge. In the app, open
  **For grown-ups** > **About** and press **Install**.

Then open the app by its new picture, once with the internet. After that it works without. Put the app
on the home screen first and let the children play afterwards: it does not know what was played in
Safari before.

## 7. The first minutes

1. **Choose a language.** You can change it at any time at the top of the start page.
2. **Press Play.** You see a map with islands. Every island is open, and every game too.
3. **Tap an island, then a game.** Zero and One show what to do. A child does not have to read.

What the children find:

| | |
| --- | --- |
| **Light bulb** | Gives a hint, then a second one, and then shows the answer. |
| **Level** | Easy, medium or hard, at the top of the game. The app chooses, and the child may choose too. |
| **Stars** | One to three at the end of each game. They open presents: badges, and things for the child's own room. |
| **Going on later** | A game that was left waits where it was. |

Nothing in the app calls a child wrong, and no clock is running.

**Several children, one device:** tap **Who is playing?** on the start page, then **New player**. A child
chooses a picture and a nickname. For a whole class at one computer, **Just play** is enough.

**So that small children stay in the app:** press the button for the full screen on the start page. On an
iPad use *Guided Access* (Settings > Accessibility), on Android *App pinning* (Settings > Security).

## 8. The page for grown-ups

Press the gear **For grown-ups** on the start page.

| Part | What you can do there |
| --- | --- |
| **Children** | Add a child, choose the age, the language and the level, see the progress, and save all results as a table for Excel. |
| **Code and history** | Choose a code of 4 digits, so that children cannot open this page, "Create" and "My activities". Choose how long results are kept. |
| **Content and packs** | See the installed packs. New ones come with a new version of the app. |
| **Storage and privacy** | See what is stored, save a copy of your work, or delete everything. |
| **About** | See the version, and install the app from the browser. |

**Level: Automatic** looks at how the last games went. A level that you choose always wins.

**You have forgotten the code?** Press **I forgot the code** and solve the multiplication. The code only
keeps children out.

## 9. For teachers: your own games and lessons

Press **Create** on the start page.

- **Change one of our games:** choose **Use one of our games**. You get your own copy, and can change the
  pictures, the words, the numbers and the level.
- **Begin with pictures:** open **Zero1 Magic**, choose a few pictures, and see every game they can
  become. You can also write what you want, such as "Count farm animals up to 5".
- **Use your own pictures and your own voice:** in the editor, take a photo from your computer, and press
  **Record** to speak a word or the instruction.
- **Put a lesson together:** several games in a row, with notes that only you see.
- **Tell a story:** Zero and One lead the children from game to game.

Everything you make is in **My activities**. The menu beside each game offers:

| | |
| --- | --- |
| **Present on the board** | For the projector or the interactive board. It works with the finger, the pen, the mouse and the keyboard. |
| **Print a worksheet** | The same exercise on paper, with an answer sheet. |
| **Save as a file** | A `.zero1` file for a colleague or another computer. There, **Open a file** in My activities brings it in. |
| **Show to children** | The game then stands on the island **My Classroom**. |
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
button is only there if you have made something yourself.

To bring it back, or to move to another computer, open **My activities** there and press **Open a file**.

The copy does **not** hold the children, their stars and results: they stay on the device where they
played. You can save their results as a table under **For grown-ups** > **Children**.

## 12. When something does not work

| What happens | What helps |
| --- | --- |
| **No sound** | Press the loudspeaker on the start page, and look at the volume of the device. |
| **No voice, or the wrong one** | The app speaks with the voices of the device. See below. |
| **The app says that something has to be updated** | On Android, update **Chrome** and **Android System WebView** in the Play Store. On a Mac, install the updates of the system. On an iPad you need iPadOS 17 or newer. |
| **"Zero1 Play" is damaged** (Mac) | Do not open it. Delete the file and download it again. If the message comes back, tell the person who gave you this guide. |
| **The app is already open in another window** | Close one of the two. |
| **My games are gone** | They belong to one user of one device. Look whether somebody else is signed in to the computer, and open your copy ([chapter 11](#11-a-copy-of-your-work)). |
| **A child wants to see something again** | Tap **?** or the friend beside the game. |

**Add a voice:**

- **Windows 11:** Settings > Time & language > Language & region > **Add a language**. Choose Arabic or
  French, and leave **Text-to-speech** ticked.
- **Mac:** System Settings > Accessibility > **Read & Speak** (on older systems *Spoken Content*) > System
  voice > Manage Voices.
- **Android:** Settings > Accessibility > **Text-to-speech output**, then the settings of the Google voice >
  Install voice data. On Samsung: Settings > General management > Text-to-speech.

Close the app and open it again afterwards. Teachers can also record every word themselves.

## 13. Removing the app

Save a copy first, if you made games of your own.

- **Windows 11:** Settings > Apps > Installed apps > **…** beside Zero1 Play > **Uninstall**. **Windows 10:**
  Settings > Apps > Zero1 Play > **Uninstall**. Tick **Delete the application data** only if the children,
  stars and games shall go too.
- **Mac:** drag Zero1 Play from Applications into the Trash. What was stored stays in the folder
  `~/Library/Application Support/com.zero1education.play`.
- **Android:** Settings > Apps > Zero1 Play > **Uninstall**. Everything that was stored is deleted.
- **Linux:** `sudo apt remove zero1-play`, or delete the `.AppImage`.
- **iPad:** hold the picture of the app and choose to delete it. Everything that was stored is deleted.

To delete everything but keep the app: **For grown-ups** > **Storage and privacy** > **Delete everything…**
