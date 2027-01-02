// Every screen of the app, on three kinds of devices and in three languages, with the wider letters
// for dyslexia, and with the largest letters on a small phone. Nothing may stick out or stay behind
// while scrolling, no word is cut in two, everything has a name for people who cannot see it, and
// everything is large enough for a finger.
import { expect, test, type Page } from '@playwright/test';
import { picturesReady } from '../../tools/lib/browser.mjs';
import { faultsOn, FINGER, MOUSE } from './checks.ts';
import { goTo, newComputer } from './computers.ts';
import { openInternet } from './internet.ts';
import { setFont } from './people.ts';

const DEVICES = [
  // What a browser leaves of a screen of 1366 by 768, as many laptops in schools have it.
  { name: 'laptop', lang: 'en', size: { width: 1366, height: 609 }, touch: false },
  { name: 'tablet', lang: 'fr', size: { width: 1024, height: 768 }, touch: true },
  { name: 'phone', lang: 'ar', size: { width: 390, height: 844 }, touch: true },
  { name: 'laptop', lang: 'en', size: { width: 1366, height: 609 }, touch: false, font: 'dyslexic' },
  { name: 'phone', lang: 'fr', size: { width: 390, height: 844 }, touch: true, font: 'dyslexic' },
  { name: 'phone', lang: 'fr', size: { width: 360, height: 640 }, touch: true, large: true },
] as const;

/** What a teacher has made from ours. */
interface Own {
  game: string;
  lesson: string;
  story: string;
}

const SCREENS: readonly (readonly [name: string, path: string | ((own: Own) => string)])[] = [
  ['home', '/'],
  ['players', '/players'],
  ['a new player', '/players?new=1'],
  ['the map', '/worlds'],
  ['a world', '/worlds/number-kingdom'],
  ['a world full of new games', '/worlds/game-garden'],
  ['a game', '/play/count-the-fruit'],
  ['all games', '/browse'],
  ['the board games', '/browse?group=strategy'],
  ['the newest games', '/browse?new=1'],
  ['my classroom', '/worlds/my-classroom'],
  ['the games of a world', '/browse?world=letter-forest'],
  ['a lesson', (own) => `/lesson/${own.lesson}`],
  ['a story', (own) => `/story/${own.story}`],
  ['create', '/create'],
  ['magic', '/create/magic'],
  ['a new game', '/create/new/memory-pictures'],
  ['my games', '/activities?show=games'],
  ['a game in the studio', (own) => `/create/edit/${own.game}`],
  ['my lessons', '/activities?show=lessons'],
  ['a lesson in its editor', (own) => `/activities/lesson/${own.lesson}`],
  ['my stories', '/activities?show=stories'],
  ['a story in its editor', (own) => `/activities/story/${own.story}`],
  ['a worksheet', (own) => `/print/${own.game}`],
  ['a presentation', (own) => `/present/lesson/${own.lesson}`],
  ['packs', '/packs'],
  ['a pack', '/packs/pack-farm'],
  ['my room', '/me'],
  ['my avatar', '/me/avatar'],
  ['trophies', '/me/trophies'],
  ['progress', '/me/progress'],
  ['a certificate that waits', '/me/certificate/number-kingdom'],
  ...['children', 'code', 'content', 'storage', 'about'].flatMap((part) => [[`grown-ups: ${part}`, `/grown-ups?part=${part}`], ['home', '/']] as const),
];

/** What shows everything at once, except on a phone. Children do not look for more where they see enough. */
const AT_ONCE: Readonly<Record<string, string>> = { 'the map': '.map-view', progress: '.passport-visas > ul' };

/** The tools of grown-ups. On a laptop, they are used with a mouse. */
const isTool = (path: string) => /^\/(create|activities|print|present|grown-ups)/.test(path);

/** Opens an address and waits until its screen has replaced the one before. */
async function open(page: Page, path: string) {
  await page.evaluate(() => document.querySelector('main, [role=main]')?.setAttribute('data-left', ''));
  await goTo(page, path);
  await page.locator(':is(main, [role=main]):not([data-left])').first().waitFor({ timeout: 20_000 });
  await picturesReady(page);
}

/** Makes an own version of our first game of a kind, and answers with its id. */
async function copyOf(page: Page, kind: string): Promise<string> {
  await open(page, `/browse?kind=${kind}`);
  await page.locator('.browse-card').first().getByRole('button').last().click();
  await page.getByRole('menuitem').last().click();
  await page.waitForURL((url) => /(edit|lesson|story)\//.test(url.hash));
  return new URL(page.url()).hash.split(/[/?]/).at(-1)!;
}

for (const { name, lang, size, touch, font, large } of DEVICES.map((device) => ({ font: null, large: false, ...device }))) {
  test(`every screen on a ${name}, in ${lang}${font ? ', letters for dyslexia' : ''}${large ? ', the largest letters' : ''}`, async () => {
    test.setTimeout(15 * 60_000);
    const internet = await openInternet();
    const computer = await newComputer(`screens-${name}-${font}-${large}`, { lang, size, touch, calm: true });
    try {
      const { page } = computer;
      const faults: string[] = [];
      const look = async (what: string, path = '/') => {
        if (font) await setFont(page, font);
        const found = await faultsOn(page, touch || !isTool(path) ? FINGER : MOUSE);
        faults.push(...found.map((fault) => `${what}: ${fault}`));
      };

      await page.locator('.home:not([data-waiting], [data-opening]) .welcome-language').first().waitFor();
      await look('the first start');
      await page.locator(`.welcome-language[lang=${lang}]`).click();
      await page.locator('.companion').first().click();
      await look('the companion');
      await page.locator('.welcome-actions').getByRole('button').last().click();
      await page.locator('.welcome-actions').waitFor({ state: 'detached' });
      if (large) {
        await goTo(page, '/?panel=accessibility');
        await page.locator('dialog[open] label').filter({ hasText: 'A+++' }).click();
        await look('see, hear, move', '/grown-ups');
        await page.locator('dialog[open] .z1-kid-actions button').click();
        await page.locator('dialog[open]').waitFor({ state: 'detached' });
      }

      const own: Own = { game: await copyOf(page, 'counting'), lesson: await copyOf(page, 'lesson'), story: await copyOf(page, 'story') };
      for (const [what, address] of SCREENS) {
        await test.step(what, async () => {
          const path = typeof address === 'string' ? address : address(own);
          try {
            await open(page, path);
            await look(what, path);
            const part = AT_ONCE[what];
            const hidden = part && name !== 'phone' ? await page.locator(part).evaluate((box) => box.scrollHeight - box.clientHeight) : 0;
            if (hidden > 1) faults.push(`${what}: ${hidden} px of it are below the edge`);
          } catch (error) {
            // One screen that does not open must not hide what is wrong with the others.
            faults.push(`${what}: ${(error as Error).message}`);
          }
        });
      }
      expect([...new Set(faults)]).toEqual([]);
      expect(computer.errors).toEqual([]);
      expect(computer.strangers).toEqual([]);
    } finally {
      await computer.close();
      await internet.close();
    }
  });
}
