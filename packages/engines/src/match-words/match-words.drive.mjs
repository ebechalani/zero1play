// Plays the three ways of this game with a mouse, with fingers and with keys only.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const GAME = 'demo=engines/match-words/match-words&name=';
/** The first round of both asks for the star. On level 1 the other choice is a banana. */
const WORD = `${GAME}FindTheWord`;
const PICTURE = `${GAME}FindThePicture`;
/** The first round on level 1 joins star, rainbow and elephant. */
const CONNECT = `${GAME}Connect`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

const choice = (page, name) => page.locator('.mw-asking').getByRole('button', { name, exact: true });
const tool = (page, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true });
/** The name of the thing that is asked for. The names in these demos are their ids with a capital letter. */
const asked = (page) =>
  page.evaluate(() => {
    const question = document.querySelector('.mw-listen');
    return question.querySelector('img')?.alt ?? question.querySelector('.z1-fit-text').textContent;
  });
const right = (name) => `attempt ${name.toLowerCase()}: correct (${name.toLowerCase()})`;

/** What the player was told, without words that were said. */
const reports = async (table) => (await table.log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
/** The line below the word is being drawn. It has no height, so it never counts as visible. */
const reading = (page) => page.locator('.mw-line').first().waitFor({ state: 'attached' });

/** Waits until so many rounds are over and the next one has begun: a second report would have been seen. */
async function finish({ page }, rounds = 1) {
  await page.waitForFunction((rounds) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent === 'complete').length >= rounds, rounds);
  await page.waitForFunction(() => !document.querySelector('.mw-together, [data-from][data-shown]'));
  await page.waitForFunction(() => document.getAnimations().every((a) => a.effect.getTiming().iterations === Infinity || a.playState === 'finished'));
}

const pull = async (table, from, to) => table.mouse(await table.at(table.piece(from)), await table.at(table.target(to)));

/** Walks with the Tab key until something has the focus. */
async function tabTo(page, name) {
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    const label = await page.evaluate(() => {
      const { ariaLabel, textContent } = document.activeElement;
      return ariaLabel ?? (document.activeElement.querySelector('img')?.alt || textContent);
    });
    if (label === name) return;
  }
  throw new Error(`the Tab key does not lead to "${name}"`);
}

/* ---------- One picture and words, one word and pictures ---------- */

for (const [thing, demo] of [['word', WORD], ['picture', PICTURE]]) {
  check(`choose the ${thing}`, demo, async (table) => {
    const { page } = table;
    // A miss first.
    await choice(page, 'Banana').click();
    truthy('it does not say what was chosen', (await table.log()).includes('sayResource banana'));
    await choice(page, 'Star').click();
    await reading(page);
    truthy('the word is not said', (await table.log()).includes('sayResource star'));
    truthy('it is over before the word was heard', !(await reports(table)).includes('complete'));
    await finish(table);

    const second = await asked(page);
    await tabTo(page, second);
    await page.keyboard.press('Enter');
    await finish(table, 2);

    const third = await asked(page);
    await tool(page, 'Pause').click();
    await choice(page, third).click();
    await tool(page, 'Pause').click();
    await choice(page, third).click();
    // In the middle of the ending, which has to wait.
    await tool(page, 'Pause').click();
    await reading(page);
    await page.waitForFunction(() => document.getAnimations().every((a) => !a.effect.target.closest('.mw-line')));
    await tool(page, 'Pause').click();
    await finish(table, 3);
    equal('reports', await reports(table), ['attempt star: retry (star)', right('Star'), 'complete', right(second), 'complete', right(third), 'complete']);
  });

  check(`choose the ${thing} with quick fingers`, `${demo}&level=3`, async (table) => {
    const { page } = table;
    const [answer, other] = [await table.at(choice(page, 'Star')), await table.at(choice(page, 'Flower'))];
    for (const { x, y } of [answer, answer, other, answer]) await page.touchscreen.tap(x, y);
    await finish(table);
    equal('reports', await reports(table), [right('Star'), 'complete']);
  }, PHONE);

  check(`help with the ${thing}`, `${demo}&level=3`, async (table) => {
    const { page } = table;
    const glowing = () => page.locator('.mw-asking [data-state="hint"]').count();
    const loudspeaker = page.locator('.mw-asking').getByRole('button', { name: 'Listen: Star' });
    // A word that should be read is only heard with a hint.
    equal('loudspeakers', await loudspeaker.count(), thing === 'word' ? 1 : 0);
    await tool(page, 'Hint').click();
    equal('the first hint', await glowing(), 2);
    await loudspeaker.click();
    truthy('it was not said', (await table.log()).includes('sayResource star'));
    await tool(page, 'Hint').click();
    equal('the second hint', await glowing(), 1);
    await tool(page, 'Hint').click();
    await reading(page);
    for (const tile of await page.locator('.mw-asking .z1-tile').all()) await tile.click({ force: true });
    equal('reports', await reports(table), []);
  });
}

/* ---------- Ropes ---------- */

check('ropes with the mouse, then with keys', CONNECT, async (table) => {
  const { page } = table;
  await pull(table, 'star', 'word elephant');
  equal('ropes after a miss', await table.ropes(), []);
  await pull(table, 'star', 'word star');
  // From the other side, and before the first word was read to its end.
  await pull(table, 'word elephant', 'elephant');
  await pull(table, 'star', 'word rainbow');
  equal('ropes', await table.ropes(), ['star word star', 'elephant word elephant']);
  await pull(table, 'word rainbow', 'rainbow');
  await finish(table);
  equal('reports', await reports(table), ['attempt star: retry (star)', right('Star'), right('Elephant'), right('Rainbow'), 'complete']);

  const press = (key) => page.keyboard.press(key);
  const pictures = await page.evaluate(() => [...document.querySelectorAll('[data-piece]')].map((piece) => piece.dataset.piece).filter((id) => !id.includes(' ')));
  await table.piece(pictures[0]).focus();
  for (const id of pictures) {
    equal('focus', await table.focused(), `piece ${id}`);
    await press('Enter');
    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp']) if ((await table.focused()) !== `place word ${id}`) await press(key);
    await press('Enter');
  }
  await finish(table, 2);
  equal('completed', (await reports(table)).filter((line) => line === 'complete').length, 2);
});

check('ropes with taps, and on a phone that is turned', `${CONNECT}&lang=ar&tap=1`, async (table) => {
  const { page } = table;
  await table.tap(table.piece('star'));
  await table.tap(table.target('word star'));
  equal('ropes', await table.ropes(), ['star word star']);
  await page.setViewportSize({ width: 844, height: 390 });
  await table.settled();
  await table.swipe(await table.at(table.piece('word elephant')), await table.at(table.target('elephant')));
  await table.swipe(await table.at(table.piece('rainbow')), await table.at(table.target('word rainbow')));
  await finish(table);
  equal('reports', await reports(table), [right('Star'), right('Elephant'), right('Rainbow'), 'complete']);
}, PHONE);

check('help with ropes', CONNECT, async (table) => {
  const { page } = table;
  await tool(page, 'Hint').click();
  equal('words that glow', await page.locator('.mw-word[data-state="hint"]').count(), 2);
  equal('dots', await page.locator('[data-hint]').count(), 0);
  await tool(page, 'Hint').click();
  equal('dots', await page.locator('[data-hint]').count(), 1);
  await tool(page, 'Hint').click();
  equal('ropes', (await table.ropes()).length, 3);
  await pull(table, 'star', 'word star');
  equal('reports', await reports(table), []);
});

/* ---------- The longest names on a small phone, without motion ---------- */

for (const demo of ['FindTheLongWord', 'FindTheLongPicture', 'ConnectLong'])
  check(`long names, ${demo}`, `${GAME}${demo}&level=3&lang=fr&reduced=1`, async ({ page }) => {
    // The stage is planned again when the real letters have arrived.
    await page.evaluate(() => document.fonts.ready);
    const isReadable = () => {
      const words = [...document.querySelectorAll('.mw-word .z1-fit-text > *')];
      return words.length > 0 && words.every((word) => parseFloat(getComputedStyle(word).fontSize) >= 18);
    };
    await page.waitForFunction(isReadable, null, { timeout: 8000 }).catch(() => {
      throw new Error('there are letters below 18 pixels');
    });
    const lost = await page.locator('.mw-stage .z1-tile').evaluateAll((tiles) =>
      tiles.filter((tile) => {
        const { x, y, right, bottom } = tile.getBoundingClientRect();
        return x < 0 || y < 0 || right > innerWidth || bottom > innerHeight;
      }).length);
    equal('pieces outside of the window', lost, 0);
  }, { viewport: { width: 360, height: 640 } });

await runChecks();
