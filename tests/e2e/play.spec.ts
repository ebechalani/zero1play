// What every game has around it: words, windows and an end that fit on every screen, in every language and
// with large letters, and fingers that swipe where there is nothing to swipe.
import { expect, test, type Page } from '@playwright/test';
import { BROWSER, goTo, newComputer } from './computers.ts';
import { openInternet } from './internet.ts';
import { begin, button, playMemory, setFont } from './people.ts';

const SCREENS = [
  // Tablets.
  [1024, 768], [1180, 820], [1280, 960], [768, 1024], [600, 960],
  // Computers. The second one is what a browser leaves of the first.
  [1366, 768], [1366, 609], [1280, 720], [1920, 1080],
  // Phones.
  [390, 844], [360, 640], [320, 568], [844, 390], [932, 430], [667, 375], [568, 320],
] as const;

/** Runs in the page. Which of the words and buttons at the end somebody has to look for. */
function hiddenAtTheEnd(): string[] {
  const end = document.querySelector('.zp-done')!;
  const friend = document.querySelector('.zp-done-friend');
  const beside = friend && getComputedStyle(friend).position === 'absolute' && friend.checkVisibility() ? friend.getBoundingClientRect() : null;
  const hidden = [...document.querySelectorAll('.zp-done :is(.z1-stars, .zp-done-title, .zp-reveal), .zp-done-actions > *')].filter((part) => {
    const { left, right, top, bottom } = part.getBoundingClientRect();
    if (left < -1 || top < -1 || right > innerWidth + 1 || bottom > innerHeight + 1) return true;
    // The picture of the friend is a little wider than the friend.
    const edge = (beside?.width ?? 0) * 0.14;
    return beside !== null && !part.matches('.z1-stars, .zp-reveal') && left < beside.right - edge && right > beside.left + edge && top < beside.bottom && bottom > beside.top;
  });
  const words = hidden.map((part) => part.getAttribute('aria-label') ?? (part.textContent?.trim() || part.className));
  // The sentence about a present can be read, and its words do not run into each other.
  const sentence = document.querySelector('.zp-done-text');
  const text = sentence && (document.createTreeWalker(sentence, NodeFilter.SHOW_TEXT).nextNode() as Text | null);
  if (text) {
    const size = parseFloat(getComputedStyle(text.parentElement!).fontSize);
    if (size < 18) words.push(`letters of ${size} pixels`);
    const gaps = [...text.data.matchAll(/ /g)].map(({ index }) => {
      const gap = document.createRange();
      gap.setStart(text, index);
      gap.setEnd(text, index + 1);
      return gap.getBoundingClientRect().width;
    });
    if (Math.max(...gaps) < size * 0.15) words.push('no gaps between the words');
  }
  return end.scrollHeight > end.clientHeight + 1 ? [...words, `${end.scrollHeight - end.clientHeight} pixels to scroll`] : words;
}

/** Runs in the page. What nobody can see or read in the open window. Only a long text or list may move on below the buttons. */
function hiddenInTheWindow(): string[] {
  const parts = [...document.querySelectorAll('dialog[open] :is(button, h2, h3, p, label)')].filter((part) => part.checkVisibility());
  const hidden = parts.filter((part) => {
    const { left, right, top, bottom } = part.getBoundingClientRect();
    const stays = part.matches('h2, .z1-kid-close, .z1-kid-actions > *');
    const words = part.querySelector('.z1-toy-content');
    return left < -1 || right > innerWidth + 1 || (stays && (top < -1 || bottom > innerHeight + 1)) || (words !== null && words.scrollWidth > words.clientWidth + 1);
  });
  return parts.length === 0 ? ['no window'] : hidden.map((part) => part.getAttribute('aria-label') ?? part.textContent!.trim());
}

/** Runs in the page. Words of the friend that hang out of the bubble, or that nobody sees without searching. */
function wordsOutsideTheBubble(): string[] {
  const bubble = document.querySelector('.zp-bubble')!;
  const text = bubble.querySelector('.z1-bubble-text')!;
  const words = document.createRange();
  words.selectNodeContents(text);
  const [box, all] = [bubble.getBoundingClientRect(), words.getBoundingClientRect()];
  const flow = bubble.querySelector('.z1-bubble-flow');
  const faults: string[] = [];
  if (all.left < box.left || all.right > box.right) faults.push('words beside the bubble');
  // Many words may go on below, by a line at most.
  if (flow ? flow.scrollHeight - flow.clientHeight > parseFloat(getComputedStyle(text).lineHeight) : all.bottom > box.bottom + 1 || all.top < box.top - 4) faults.push('words above or below the bubble');
  return faults;
}

/** Looks at the same thing on every screen, with usual and with large letters, and with those for dyslexia. Says where something is hidden. */
async function lookEverywhere(page: Page, step: string, hiddenParts: () => string[]): Promise<string[]> {
  const faults: string[] = [];
  for (const font of ['dyslexic', null] as const) {
    await setFont(page, font);
    for (const [width, height] of SCREENS) {
      await page.setViewportSize({ width, height });
      for (const letters of [1, 1.5]) {
        await page.evaluate(async (scale) => {
          document.documentElement.style.setProperty('--z1-text-scale', String(scale));
          await new Promise((ready) => requestAnimationFrame(() => requestAnimationFrame(ready)));
        }, letters);
        const hidden = await page.evaluate(hiddenParts);
        if (hidden.length > 0) faults.push(`${step}, ${width}x${height}, letters ${letters}${font ? ' for dyslexia' : ''}: ${hidden.join(', ')}`);
      }
    }
  }
  await page.evaluate(() => document.documentElement.style.removeProperty('--z1-text-scale'));
  await page.setViewportSize({ width: 1366, height: 768 });
  return faults;
}

for (const { lang, game } of [
  { lang: 'fr', game: 'letter-pairs' },
  // Its certificate brings the most buttons.
  { lang: 'ar', game: 'word-memory' },
] as const) {
  test(`everything at the end of a game is in sight, in ${lang}`, async () => {
    const internet = await openInternet();
    const computer = await newComputer(`end-${lang}`, { lang, calm: true, touch: true });
    try {
      const { page } = computer;
      const faults: string[] = [];
      const look = async (step: string) => void faults.push(...(await lookEverywhere(page, step, hiddenAtTheEnd)));
      await begin(page, lang);
      await goTo(page, `/play/${game}`);
      await playMemory(page);
      const end = page.locator('.zp-done');
      const actions = page.locator('.zp-done-actions > *');
      await look('the stars');
      // One touch unwraps a present. The next button waits until everybody has seen what was in it.
      do {
        await actions.first().click();
        await expect(end).toHaveAttribute('data-step', 'seen');
        await look('a present');
      } while ((await actions.count()) === 1);
      expect(faults).toEqual([]);
      expect(computer.errors).toEqual([]);
    } finally {
      await computer.close();
      await internet.close();
    }
  });
}

for (const lang of ['fr', 'ar'] as const) {
  test(`the friend's words stay in the bubble, in ${lang}`, async () => {
    const internet = await openInternet();
    const computer = await newComputer(`words-${lang}`, { lang, calm: true, touch: true });
    try {
      const { page } = computer;
      const faults: string[] = [];
      await begin(page, lang);
      // A few words, the same with a long word in Arabic, and more of them.
      for (const game of ['listen-to-the-colours', 'flag-pairs', 'first-steps', 'painted-patterns']) {
        await goTo(page, `/play/${game}`);
        await page.locator('.zp-bubble').waitFor();
        faults.push(...(await lookEverywhere(page, game, wordsOutsideTheBubble)));
      }
      expect(faults).toEqual([]);
      expect(computer.errors).toEqual([]);
    } finally {
      await computer.close();
      await internet.close();
    }
  });
}

for (const lang of ['en', 'ar'] as const) {
  test(`the buttons of every window for children stay in sight, in ${lang}`, async () => {
    const internet = await openInternet();
    const computer = await newComputer(`windows-${lang}`, { lang, calm: true, touch: true });
    try {
      const { page } = computer;
      const window = page.locator('dialog[open]');
      const faults: string[] = [];
      const look = async (step: string) => {
        await window.waitFor();
        faults.push(...(await lookEverywhere(page, step, hiddenInTheWindow)));
      };
      await begin(page, lang);
      await page.locator('.home-puff').first().click();
      await look('the languages');
      await page.keyboard.press('Escape');
      await expect(window).toHaveCount(0);

      // Presents are waiting in the room.
      await goTo(page, '/me');
      await look('a present');

      await goTo(page, '/play/count-the-fruit');
      await page.locator('.zp-stage button').first().click();
      await page.locator('.zp-tools button').first().click();
      await look('a way out of a game');
      expect(faults).toEqual([]);
      expect(computer.errors).toEqual([]);
    } finally {
      await computer.close();
      await internet.close();
    }
  });
}

/** Draws a finger over the screen. */
async function swipe(page: Page, from: [x: number, y: number], to: [x: number, y: number]) {
  const screen = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: { x: number; y: number }[]) => screen.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', { x: from[0], y: from[1] });
  for (let step = 1; step <= 10; step++) {
    await page.waitForTimeout(20);
    await touch('touchMove', { x: from[0] + ((to[0] - from[0]) * step) / 10, y: from[1] + ((to[1] - from[1]) * step) / 10 });
  }
  await touch('touchEnd');
  await screen.detach();
  // The browser takes a moment to go back.
  await page.waitForTimeout(1200);
}

test('a swipe moves the map, and never leads out of it or out of a game', async () => {
  test.skip(BROWSER !== 'chrome', 'Only Chrome can be told to draw a finger over the screen.');
  const internet = await openInternet();
  const computer = await newComputer('swipes', { size: { width: 1024, height: 768 }, touch: true, calm: true });
  try {
    const { page } = computer;
    await begin(page, 'en');
    await button(page, /^Play/).click();
    const map = page.locator('.map-view');
    await map.waitFor();
    const position = () => map.evaluate((view) => Math.round(view.scrollLeft));
    await swipe(page, [750, 730], [250, 735]);
    const right = await position();
    expect(right).toBeGreaterThan(50);
    for (let i = 0; i < 3; i++) await swipe(page, [250, 730], [750, 735]);
    await expect(map).toBeVisible();
    expect(await position()).toBe(0);

    await goTo(page, '/play/count-the-fruit');
    await page.locator('.zp-stage button').first().waitFor();
    // From the friend to the fruit, as if it could be pulled.
    await swipe(page, [130, 560], [560, 580]);
    await swipe(page, [560, 580], [130, 560]);
    expect(new URL(page.url()).hash).toBe('#/play/count-the-fruit');
    await expect(page.locator('.zp-stage button').first()).toBeVisible();
    expect(computer.errors).toEqual([]);
  } finally {
    await computer.close();
    await internet.close();
  }
});
