// What the people in the tests do, in the words that they see on the screen.
import { expect, type Locator, type Page } from '@playwright/test';
import { picturesReady } from '../../tools/lib/browser.mjs';
import { goTo } from './computers.ts';

export const button = (page: Page | Locator, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });

/** Keeps a picture of the screen for people who want to look, once all drawings are there. */
export async function photograph(page: Page, name: string) {
  await picturesReady(page);
  await page.screenshot({ path: `.artifacts/e2e/${name}.png` });
}

/** The very first start: a language and a companion, nothing else. */
export async function welcome(page: Page, companion = 'Zero') {
  await button(page, /English/).click();
  await page.locator('.companion').filter({ hasText: companion }).click();
  await button(page, 'Let us go!').click();
  await expect(button(page, 'Create')).toBeVisible();
}

/** The same in any language: the first companion, who is there already. */
export async function begin(page: Page, lang: 'en' | 'fr' | 'ar') {
  await page.locator(`.welcome-language[lang=${lang}]`).click();
  await page.locator('.companion').first().click();
  await page.locator('.welcome-actions').getByRole('button').last().click();
  await page.locator('.welcome-actions').waitFor({ state: 'detached' });
}

/** The letters that a child can choose in the settings. Those for dyslexia are wider by half. */
export const setFont = (page: Page, font: 'dyslexic' | null) =>
  page.evaluate(async (font) => {
    document.documentElement.toggleAttribute('data-font', font !== null);
    if (font) document.documentElement.dataset.font = font;
    // Only what is drawn is loaded.
    document.body.getBoundingClientRect();
    await document.fonts.ready;
  }, font);

export interface NewGame {
  /** The name of the template on the Create page. */
  template: string;
  title: string;
  pictures: string[];
  background?: string;
  character?: string;
}

/** Begins a new game and looks for a picture. Chooses nothing. */
export async function openPicker(page: Page, template: string, words: string): Promise<Locator> {
  await goTo(page, '/create');
  await button(page, new RegExp(`^${template} `)).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('searchbox').fill(words);
  return dialog;
}

/** Chooses pictures in the open dialog, in this order. */
export async function pick(page: Page, names: string[]) {
  const dialog = page.getByRole('dialog');
  for (const name of names) {
    await dialog.getByRole('searchbox').fill(name);
    await dialog.locator('.lib-tile').getByRole('button', { name, exact: true }).click();
  }
  await button(dialog, 'Use').click();
  await expect(dialog).toBeHidden();
}

/** Makes a game from pictures of the library, beginning at the home screen, without an account. */
export async function createGame(page: Page, { template, title, pictures, background, character }: NewGame) {
  await goTo(page, '/');
  await button(page, 'Create').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Create' })).toBeVisible();
  await button(page, new RegExp(`^${template} `)).click();
  await pick(page, pictures);
  await expect(page.locator('.ed-tile')).toHaveCount(pictures.length);
  await page.getByRole('textbox', { name: 'Title' }).fill(title);

  await page.getByRole('tab', { name: 'Scene' }).click();
  if (background) {
    await page.locator('.ed-scenery').click();
    await pick(page, [background]);
    await expect(page.locator('.ed-scenery')).toContainText(background);
  }
  if (character) {
    await button(page, 'Another character').click();
    await pick(page, [character]);
    await expect(button(page, character)).toHaveAttribute('aria-pressed', 'true');
  }
  // There may be hints for the teacher, but nothing that keeps children from playing.
  await expect(button(page, 'Finish')).toBeEnabled();
  await expect(page.locator('.ed-save')).toHaveText('Saved');
}

/** Plays a memory game to its end, like a child with a very good memory. `onRound` sees every round with one pair found. */
export async function playMemory(page: Page, onRound?: (round: number) => Promise<unknown>) {
  const done = page.locator('.zp-done-title');
  const cards = page.locator('.mem-card');
  const open = page.locator('.mem-card[data-open]');
  // Every round begins with a look at all the cards. After the last one there is a celebration.
  const now = async () => ((await done.isVisible()) ? 'celebration' : (await cards.count()) > 0 && (await open.count()) === 0 ? 'round' : 'waiting');
  for (let round = 1; ; round++) {
    await expect.poll(now).not.toBe('waiting');
    if ((await now()) === 'celebration') return;
    await turnAllCards(page, () => onRound?.(round));
  }
}

/** One round of a memory game, pair by pair. `onPair` sees it with one pair found. */
export async function turnAllCards(page: Page, onPair?: () => unknown) {
  const keys = await page.locator('.mem-card').evaluateAll((all) => all.map((card) => (card as HTMLElement).dataset.card!));
  for (const [turn, key] of keys.toSorted().entries()) {
    if (turn === 2) await onPair?.();
    // A card cannot be turned while the two before it are compared.
    await expect(async () => {
      const card = page.locator(`[data-card="${key}"]`);
      if ((await card.getAttribute('data-open')) === null) await card.click();
      await expect(card).toHaveAttribute('data-open', /.*/, { timeout: 500 });
    }).toPass();
  }
}

/** Unwraps all presents at the end of a game, and says what was in them. */
export async function openPresents(page: Page): Promise<string[]> {
  const names: string[] = [];
  const more = button(page, 'One more present!');
  for (let present = button(page, 'A present for you!'); ; present = more) {
    await present.click();
    await expect(page.locator('.zp-done')).toHaveAttribute('data-step', 'seen');
    names.push((await page.locator('.zp-done-title').innerText()).trim());
    if (!(await more.isVisible())) return names;
  }
}
