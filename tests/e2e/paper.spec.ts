// One worksheet of every kind of game, with its solutions. Every sheet is one page, and nothing on it is cut off.
import { expect, test } from '@playwright/test';
import { picturesReady } from '../../tools/lib/browser.mjs';
import { BROWSER, goTo, newComputer } from './computers.ts';
import { openInternet } from './internet.ts';
import { welcome } from './people.ts';

const GAMES = {
  'count-the-fruit': 'Count the fruit',
  'first-steps': 'First steps',
  'listen-to-the-colours': 'Listen to the colours',
  'shape-shadows': 'Shape shadows',
  'whose-shadow-is-it': 'Whose shadow is it?',
  'painted-patterns': 'Painted patterns',
  'colour-baskets': 'Colour baskets',
  'colour-words': 'Colour words',
};

test('every kind of game on paper', async () => {
  test.setTimeout(3 * 60_000);
  const internet = await openInternet();
  const computer = await newComputer('paper', { calm: true });
  try {
    const { page } = computer;
    await welcome(page);
    for (const [game, title] of Object.entries(GAMES)) {
      await test.step(game, async () => {
        await goTo(page, `/print/${game}`);
        const sheets = page.locator('.z1-paper');
        await expect(sheets.first()).toContainText(title);
        const exercises = await sheets.count();
        await page.getByText('Add the answers').click();
        await expect.poll(() => sheets.count()).toBeGreaterThan(exercises);
        await picturesReady(page);

        // Only Chrome can print into a file for a test.
        if (BROWSER === 'chrome') {
          const file = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
          expect(file.match(/\/Type\s*\/Page\b/g)).toHaveLength(await sheets.count());
        }

        await page.emulateMedia({ media: 'print' });
        const room = await sheets.evaluateAll((papers) =>
          papers.map((paper) => {
            const foot = paper.querySelector('.z1-paper-foot')!.getBoundingClientRect();
            const lowest = Math.max(...[...paper.querySelectorAll('.z1-paper-body *')].map((part) => part.getBoundingClientRect().bottom));
            return { belowTheContent: foot.top - lowest, belowTheFoot: paper.getBoundingClientRect().bottom - foot.bottom };
          }),
        );
        for (const { belowTheContent, belowTheFoot } of room) {
          expect(belowTheContent).toBeGreaterThan(-1);
          expect(belowTheFoot).toBeGreaterThan(-1);
        }
        await page.emulateMedia({ media: null });
      });
    }
    expect(computer.errors).toEqual([]);
    expect(computer.strangers).toEqual([]);
  } finally {
    await computer.close();
    await internet.close();
  }
});
