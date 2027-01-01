// The start page says what the app is called and who made it. Nothing may lie on that, whatever it asks and whatever shape the window has.
import { expect, test, type Page } from '@playwright/test';
import { goTo, newComputer } from './computers.ts';
import { openInternet } from './internet.ts';
import { begin, turnAllCards } from './people.ts';

const WINDOWS = [
  [1920, 1080], [1536, 730], [1366, 768], [1366, 640], [1280, 720], [1280, 600], [1280, 960], [1180, 820], [1024, 768], [1024, 640],
  [820, 1180], [768, 1024], [412, 915], [360, 640], [844, 390],
] as const;
/** Letters in the usual size, and larger ones. */
const LETTERS = [1, 1.15, 1.3, 1.5];

/** Runs in the page. Says what lies on the line with the names, and on the logo above it. Larger letters may reach up to the logo. */
function faultsOnTheName(letters: number): string[] {
  const logo = document.querySelector('.home-logo')!;
  const line = document.querySelector('.home-credit')!;
  const isSeen = (element: Element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  if (!isSeen(logo)) return [];
  const picture = logo.querySelector('img')!.getBoundingClientRect();
  // The corners of the picture are empty.
  const [dx, dy] = [picture.width * 0.04, picture.height * 0.04];
  const words = document.createRange();
  words.selectNodeContents(line);
  const parts = isSeen(line) ? [...words.getClientRects()] : [];
  if (letters === 1) parts.push(new DOMRect(picture.x + dx, picture.y + dy, picture.width - 2 * dx, picture.height - 2 * dy));
  const faults = parts.some((part) => part.left < 0 || part.top < 0 || part.right > innerWidth || part.bottom > innerHeight) ? ['the edge of the window'] : [];
  for (const other of document.querySelectorAll('.z1-bubble, .home-settings, .home-listen, .home-sign, .home-tag, .home-carry, .welcome-language, .companion, .welcome-actions')) {
    if (!isSeen(other)) continue;
    const at = other.getBoundingClientRect();
    // All of them have round corners.
    const isNear = (part: DOMRect) => part.left < at.right - 4 && at.left + 4 < part.right && part.top < at.bottom - 4 && at.top + 4 < part.bottom;
    if (parts.some(isNear)) faults.push(`.${other.classList.value.replaceAll(' ', '.')}`);
  }
  return faults;
}

/** Plays one round of a memory game and comes back. The start page offers to go on with it. */
async function leaveGame(page: Page, id: string) {
  await goTo(page, `/play/${id}`);
  await page.locator('.mem-card').first().waitFor();
  // First, all cards are shown for a moment.
  await expect(page.locator('.mem-card[data-open]')).toHaveCount(0);
  await turnAllCards(page);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  await goTo(page, '/');
  await page.locator('.home-carry').waitFor();
}

/** `before` happens again in every window, for the friends do not talk for long. */
async function look(page: Page, what: string, before?: () => Promise<unknown>): Promise<string[]> {
  await page.locator('.home:not([data-waiting], [data-opening])').waitFor();
  const faults: string[] = [];
  for (const letters of LETTERS) {
    await page.evaluate((size) => void (document.documentElement.style.fontSize = `${size * 100}%`), letters);
    for (const [width, height] of WINDOWS) {
      await page.setViewportSize({ width, height });
      await before?.();
      // The logo and the line come and go softly.
      await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))));
      const found = await page.evaluate(faultsOnTheName, letters);
      faults.push(...found.map((fault) => `${what}, ${width} x ${height}, letters ${letters}: ${fault}`));
    }
  }
  await page.evaluate(() => document.documentElement.style.removeProperty('font-size'));
  await page.setViewportSize({ width: 1366, height: 768 });
  return faults;
}

for (const lang of ['en', 'fr', 'ar'] as const) {
  test(`nothing lies on the name of the app, in ${lang}`, async () => {
    test.setTimeout(5 * 60_000);
    const internet = await openInternet();
    const computer = await newComputer(`start-${lang}`, { lang, calm: true });
    try {
      const { page } = computer;
      const faults = await look(page, 'the languages');
      await page.locator(`.welcome-language[lang=${lang}]`).click();
      await page.locator('.companion').first().waitFor();
      faults.push(...(await look(page, 'the companions')));
      await page.reload();
      await begin(page, lang);
      faults.push(...(await look(page, 'one child')));
      // The friends say something different with every touch.
      faults.push(...(await look(page, 'One talks', () => page.locator('.home-one').dispatchEvent('click'))));
      await leaveGame(page, 'all-four-pairs');
      faults.push(...(await look(page, 'a game that was begun')));
      faults.push(...(await look(page, 'Zero talks', () => page.locator('.home-zero').dispatchEvent('click'))));

      for (let children = 1; children <= 4; children++) {
        await goTo(page, '/players?new=1');
        for (const step of ['.new-player-face', '.companion', '.new-player-name']) {
          await page.locator(step).first().waitFor();
          await page.locator('.new-player-actions button').click();
        }
        await page.locator('.new-player').waitFor({ state: 'detached' });
      }
      await goTo(page, '/');
      await page.reload();
      await page.locator('.home-faces').waitFor();
      faults.push(...(await look(page, 'several children')));
      expect(faults).toEqual([]);
      expect(computer.errors).toEqual([]);
    } finally {
      await computer.close();
      await internet.close();
    }
  });
}
