// Plays the quiz in a real browser: node packages/engines/src/quiz/quiz.drive.mjs [words of a name]
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { SENTENCES } from './sentences.ts';

const demo = (name, more = '', speed = 2) => `demo=engines/quiz/quiz&speed=${speed}&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

/* ---------- What is on the stage ---------- */

const attempts = async ({ log }) => (await log()).filter((line) => /^(ignored: )?attempt/.test(line));
const count = async ({ log }, line) => (await log()).filter((other) => other === line).length;
const isLogged = ({ page }, line) => page.waitForFunction((line) => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent === line), line);
/** In the ready-made questions, answer 0 is the right one. */
const answer = ({ page }, id) => page.locator(`[data-answer="${id}"] button`);
const wrong = ({ page }) => page.locator('[data-answer]:not([data-answer="0"]) button').first();
const pause = ({ page }) => page.getByRole('button', { name: 'Pause' });
/** The words of a class in the sentence that lies there now. Some browsers show Arabic without its vowel marks. */
async function wordsOf({ page }, lang, sign) {
  const plain = (text) => text.replace(/\p{M}/gu, '');
  const said = await page.locator('[data-word]').allInnerTexts();
  const sentence = [1, 2, 3].flatMap((level) => SENTENCES[lang][level]).find((one) => plain(one.replace(/\/[a-z]/g, '')) === plain(said.map((word) => word.trim()).join(' ')));
  return sentence.split(' ').flatMap((token, i) => (token.includes(`/${sign}`) ? i : []));
}
const word = ({ page }, index) => page.locator(`[data-word="${index}"] button`);

/* ---------- Questions ---------- */

check('a mistake is no drama, and the right answer tells more', demo('Game'), async (table) => {
  await pause(table).click();
  await answer(table, 0).click({ force: true });
  equal('reports while the game is paused', await attempts(table), []);
  await pause(table).click();
  const miss = wrong(table);
  await miss.click();
  await miss.click({ force: true });
  equal('one report for the same mistake', await attempts(table), ['attempt answer: retry']);
  const before = await table.page.locator('.quiz-says').innerText();
  await answer(table, 0).click();
  await answer(table, 0).click({ force: true });
  truthy('no new sentence on the board', before !== (await table.page.locator('.quiz-says').innerText()));
  await isLogged(table, 'complete');
  equal('reports', await attempts(table), ['attempt answer: retry', 'attempt answer: correct']);
  equal('complete', await count(table, 'complete'), 1);
});
// Slowly, so that the arrow is still there on a busy computer.
check('the arrow goes on at once', demo('Game', '&level=3', 0.25), async (table) => {
  await answer(table, 0).click();
  await table.page.getByRole('button', { name: 'Go on' }).click();
  await isLogged(table, 'complete');
  equal('complete', await count(table, 'complete'), 1);
});
check('hints take answers away until two are left', demo('Game', '&level=3&hint=1&round=5'), async (table) => {
  const away = table.page.locator('[data-answer] [data-state="disabled"]');
  await away.first().waitFor();
  equal('taken away by the first hint', await away.count(), 1);
});
check('the second hint leaves two', demo('Game', '&level=3&hint=2&round=5'), async (table) => {
  const away = table.page.locator('[data-answer] [data-state="disabled"]');
  await away.nth(1).waitFor();
  equal('answers left', (await table.page.locator('[data-answer]').count()) - (await away.count()), 2);
  equal('the right one is still there', await table.page.locator('[data-answer="0"] [data-state="disabled"]').count(), 0);
});
check('own questions with a finger', demo('Own'), async (table) => {
  await table.page.locator('[data-answer] button').first().waitFor();
  const button = answer(table, 0);
  await table.tap(button);
  await isLogged(table, 'attempt answer: correct');
  await isLogged(table, 'complete');
}, PHONE);
check('keys alone answer a question', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  await page.locator('.quiz-button').focus();
  for (let i = 0; i < 8 && !(await answer(table, 0).evaluate((one) => one === document.activeElement)); i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await isLogged(table, 'complete');
  equal('reports', await attempts(table), ['attempt answer: correct']);
});

/* ---------- Word detectives ---------- */

for (const [lang, sign, level] of [['en', 'n', 2], ['fr', 'n', 2], ['ar', 'n', 2]]) {
  check(`all nouns of a sentence in ${lang}`, demo('Grammar', `&lang=${lang}&level=${level}`), async (table) => {
    const { page } = table;
    // The first round that asks for nouns: its sign is blue.
    const kind = await page.locator('.quiz-sign radialGradient').first().getAttribute('id');
    const asks = { noun: 'n', verb: 'v', particle: 'h' }[kind.split('-').at(-1)] ?? sign;
    const targets = await wordsOf(table, lang, asks);
    const others = Array.from({ length: await page.locator('[data-word]').count() }, (_, i) => i).filter((i) => !targets.includes(i));
    await word(table, others[0]).click();
    equal('a miss', await attempts(table), ['attempt word 1: retry']);
    for (const index of targets.toReversed()) await word(table, index).click();
    await word(table, targets[0]).click({ force: true });
    await isLogged(table, 'complete');
    equal('reports', await attempts(table), ['attempt word 1: retry', ...targets.map((_, i) => `attempt word ${i + 1}: correct`)]);
    equal('complete', await count(table, 'complete'), 1);
  });
}
check('keys find the words', demo('Grammar', '&level=1'), async (table) => {
  const { page } = table;
  await page.locator('.quiz-button').focus();
  await page.keyboard.press('Tab');
  for (let i = 0; i < 6 && !(await table.log()).includes('complete'); i++) {
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(300);
  }
  await isLogged(table, 'complete');
});

/* ---------- Quick eyes ---------- */

/** Remembers what appears, and answers what is asked. The log knows the words, because a busy computer may be too slow to read them. */
async function playWords(table, press) {
  const { page } = table;
  await press(page.locator('.quiz-start button'));
  await page.locator('.quiz-choices').waitFor();
  const shown = new Set((await table.log()).flatMap((line) => /^announce "([^"“«]+)"$/.exec(line)?.[1] ?? []));
  const names = [];
  while (!(await table.log()).includes('complete')) {
    const picture = await page.locator('.quiz-seen').innerText().catch(() => '');
    const name = /[“«]\s?(.+?)\s?[”»]/.exec(picture)?.[1];
    if (name && !names.includes(name)) {
      names.push(name);
      await press(page.locator('.quiz-choices button').nth(shown.has(name) ? 0 : 1));
    }
    await page.waitForTimeout(80);
  }
  return { shown, names };
}
check('words appear, and what was seen is known', demo('Spot', '&level=1'), async (table) => {
  const { shown, names } = await playWords(table, (button) => button.click());
  equal('words', shown.size, 4);
  equal('all answers are right', (await attempts(table)).map((line) => /: (\w+)/.exec(line)[1]), names.map(() => 'correct'));
});
check('Arabic words in a column with a finger', demo('Column', '&level=2&lang=ar'), async (table) => {
  const { shown, names } = await playWords(table, (button) => table.tap(button));
  equal('words', shown.size, 7);
  equal('all answers are right', (await attempts(table)).map((line) => /: (\w+)/.exec(line)[1]), names.map(() => 'correct'));
}, PHONE);
// Slow, because the test has to press pause while a word is there.
check('pause holds the words, and they can be seen again', demo('Spot', '&level=1', 0.25), async (table) => {
  const { page } = table;
  await page.locator('.quiz-start button').click();
  await page.locator('.quiz-window[data-open]').waitFor();
  await pause(table).click();
  const open = await page.locator('.quiz-window[data-open]').innerText();
  await page.waitForTimeout(2500);
  equal('the open window', await page.locator('.quiz-window[data-open]').innerText(), open);
  await pause(table).click();
  await page.locator('.quiz-choices').waitFor();
  await page.getByRole('button', { name: 'See the words again' }).click();
  await page.locator('.quiz-window[data-open]').waitFor();
  await page.locator('.quiz-choices').waitFor();
  equal('reports', await attempts(table), []);
});

check('keys alone play a list of words', demo('Spot', '&level=1'), async (table) => {
  const { page } = table;
  await page.locator('.quiz-start button').focus();
  await page.keyboard.press('Enter');
  await page.locator('.quiz-choices').waitFor();
  truthy('the focus is not on Yes', await page.waitForFunction(() => document.activeElement?.matches('.quiz-choices button')));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent.startsWith('attempt word 1')));
});

/* ---------- Everything fits ---------- */

const SIZES = [[340, 480], [360, 640], [390, 844], [667, 375], [844, 390], [1024, 768], [1920, 1080]];
for (const [name, more] of [['AllQuestions', ''], ['AllSentences', ''], ['Longest', ''], ['LongList', ''], ['LongList', '&reveal=1']]) {
  check(`${name}${more} fits every screen`, demo(name, `&level=3&bare=1${more}`), async (table) => {
    const { page } = table;
    const problems = [];
    page.setDefaultTimeout(120_000);
    for (const lang of name === 'Longest' ? ['en'] : ['en', 'fr', 'ar']) {
      if (lang !== 'en') await page.goto(`http://localhost:5199/?${demo(name, `&level=3&bare=1&lang=${lang}${more}`)}`);
      for (const [width, height] of SIZES) {
        await page.setViewportSize({ width, height });
        await page.locator('.quiz-board').waitFor();
        await page.waitForTimeout(300);
        await page.waitForFunction(() => document.getAnimations().every((a) => a.effect?.getTiming().iterations === Infinity || a.playState === 'finished'));
        const look = () => page.evaluate(() => {
          const stage = document.querySelector('.quiz-stage').getBoundingClientRect();
          const out = (selector) => [...document.querySelectorAll(selector)].filter((one) => {
            const { left, right, top, bottom } = one.getBoundingClientRect();
            return left < stage.left - 1 || right > stage.right + 1 || top < stage.top - 1 || bottom > stage.bottom + 1;
          }).map((one) => `${one.className} is outside of ${Math.round(stage.width)}x${Math.round(stage.height)}`);
          // The words inside of their card, their window or their board.
          const over = [['.quiz-says', '.quiz-sheet'], ['.quiz-card .z1-tile-cap > span', '.z1-tile-cap'], ['.quiz-word .z1-tile-cap > span', '.z1-tile-cap'], ['.quiz-window', '.quiz-sheet'], ['.quiz-choices > span', '.quiz-panel'], ['.quiz-seen-words > *', '.quiz-seen']].flatMap(([inner, outer]) =>
            [...document.querySelectorAll(inner)].flatMap((one) => {
              const [a, b] = [one.getBoundingClientRect(), one.closest(outer).getBoundingClientRect()];
              const most = Math.max(b.left - a.left, a.right - b.right, b.top - a.top, a.bottom - b.bottom, inner.startsWith('.quiz-choices') ? 0 : one.scrollWidth - one.clientWidth); // A ring of light may reach over.
              return most > 1.5 ? `${one.textContent.slice(0, 20)} ${Math.round(most)}` : [];
            }),
          );
          return [...out('.quiz-stage button, .quiz-board'), ...over];
        });
        // A busy computer needs a moment for a new size. What stays wrong is wrong.
        let found = await look();
        for (let i = 0; i < 20 && found.length > 0; i++) {
          await page.waitForTimeout(250);
          found = await look();
        }
        problems.push(...found.map((problem) => `${lang} ${width}x${height}: ${problem}`));
      }
    }
    equal('problems', problems, []);
  });
}

await runChecks();
