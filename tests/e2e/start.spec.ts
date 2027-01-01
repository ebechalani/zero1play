// The start page says what the app is called and who made it. Nothing may lie on that, whatever it asks and whatever shape the window has.
import { expect, test, type Page } from '@playwright/test';
import { goTo, newComputer } from './computers.ts';
import { openInternet } from './internet.ts';
import { begin, setFont, turnAllCards } from './people.ts';

/** Computers and tablets. Here, the line with the names is seen all the time. */
const LARGE = [[1920, 1080], [1366, 768], [1280, 960], [1180, 820], [1024, 768], [820, 1180]] as const;
/** Low windows, narrow ones and phones. Here, it may go away as a whole while something else needs the place. */
const SMALL = [
  [1536, 730], [1366, 640], [1280, 720], [1280, 600], [1024, 640], [768, 1024],
  [412, 915], [360, 640], [375, 553], [844, 390], [844, 340], [780, 310], [667, 375],
] as const;
/** Letters in the usual size, and larger ones. */
const LETTERS = [1, 1.15, 1.3, 1.5];

/** Runs in the page. Says what lies on the line with the names, and on the logo above it. Larger letters may reach up to the logo. */
function faultsOnTheName({ letters, mustBeSeen }: { letters: number; mustBeSeen: boolean }): string[] {
  const logo = document.querySelector('.home-logo')!;
  const line = document.querySelector('.home-credit')!;
  const isSeen = (element: Element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  if (letters === 1 && mustBeSeen && !(isSeen(logo) && isSeen(line))) return ['it is missing'];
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
  const texts = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  while (isSeen(line) && texts.nextNode())
    for (const { 0: word, index } of (texts.currentNode as Text).data.matchAll(/\S+/g)) {
      const at = document.createRange();
      at.setStart(texts.currentNode, index);
      at.setEnd(texts.currentNode, index + word.length);
      // Beside Arabic words Safari also names a place without any width.
      const pieces = [...at.getClientRects()].filter(({ width }) => width > 0);
      if (pieces.length > 1) faults.push(`a line break inside of ${word} at ${pieces.map(({ x, y }) => `${Math.round(x)}, ${Math.round(y)}`).join(' and ')}`);
    }
  return faults;
}

/** Runs in the page. Says what a child cannot see whole, and what it sees but cannot touch. */
function placesInTheWay(letters: number): string[] {
  const faults: string[] = [];
  const nameOf = (element: Element) => element.textContent.trim();
  const question = document.querySelector('.home-say:has(.home-faces) .z1-bubble')?.getBoundingClientRect();
  for (const answer of document.querySelectorAll('.home-faces > button, .welcome-actions button')) {
    const at = answer.getBoundingClientRect();
    if (at.left < 0 || at.right > innerWidth || at.bottom > innerHeight) faults.push(`${nameOf(answer)} is not inside the window`);
  }
  if (letters > 1) return faults;
  const buttons = document.querySelector('.home-settings')!.getBoundingClientRect();
  if (question && question.top < buttons.bottom && question.left < buttons.right && buttons.left < question.right) faults.push('the question lies on the round buttons');
  for (const place of document.querySelectorAll('.home-place')) {
    const at = place.getBoundingClientRect();
    if (!place.contains(document.elementFromPoint(at.x + at.width / 2, at.y + at.height / 2))) faults.push(`${nameOf(place)} does not answer`);
    // What is on top of every letter of its name?
    const texts = document.createTreeWalker(place.querySelector('.home-sign')!, NodeFilter.SHOW_TEXT);
    const hidden: string[] = [];
    while (texts.nextNode())
      for (const { 0: letter, index } of (texts.currentNode as Text).data.matchAll(/\S/gu)) {
        const range = document.createRange();
        range.setStart(texts.currentNode, index);
        range.setEnd(texts.currentNode, index + letter.length);
        const { x, y, width, height } = range.getBoundingClientRect();
        if (width > 1 && !place.contains(document.elementFromPoint(x + width / 2, y + height / 2))) hidden.push(letter);
      }
    if (hidden.length > 0) faults.push(`${hidden.join('')} is hidden in ${nameOf(place)}`);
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
    for (const size of [...LARGE, ...SMALL]) {
      const [width, height] = size;
      await page.setViewportSize({ width, height });
      await before?.();
      // The logo and the line come and go softly.
      await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))));
      // With wide letters, the question for the child needs its place on a small tablet.
      const isLarge = LARGE.some((large) => large === size) && !(what === 'several children, letters for dyslexia' && width === 1024);
      // A phone on its side in a browser is too low for the line, even when nobody talks.
      const mustBeSeen = isLarge || (what === 'one child' && height > 320);
      const found = [...(await page.evaluate(faultsOnTheName, { letters, mustBeSeen })), ...(await page.evaluate(placesInTheWay, letters))];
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
      // First, Zero says hello.
      await expect(page.locator('.home-say[data-open]')).toHaveCount(0);
      faults.push(...(await look(page, 'one child')));
      await setFont(page, 'dyslexic');
      faults.push(...(await look(page, 'one child, letters for dyslexia')));
      await setFont(page, null);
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
      await setFont(page, 'dyslexic');
      faults.push(...(await look(page, 'several children, letters for dyslexia')));
      expect(faults).toEqual([]);
      expect(computer.errors).toEqual([]);
    } finally {
      await computer.close();
      await internet.close();
    }
  });
}
