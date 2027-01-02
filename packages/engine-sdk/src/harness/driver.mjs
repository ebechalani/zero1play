// Plays demos of the workbench in a real browser: with a mouse, with fingers, with two taps and
// with keys. A game needs a file with a few checks next to it, for example `sorting.drive.mjs`:
//
//   import { check, equal, runChecks } from '@zero1/engine-sdk/harness/driver.mjs';
//   check('a cow goes to the farm', 'demo=engines/sorting/sorting&name=Animals', async (table) => {
//     await table.mouse(await table.at(table.piece('cow')), await table.at(table.target('farm')));
//     await table.settled();
//     equal('the cow', await table.whereIs('cow'), 'farm');
//   });
//   await runChecks();
//
// The workbench must be running. `node <file>` plays everything, `node <file> cow farm` only
// the checks whose name contains these words. `E2E_BROWSER=webkit node <file>` plays in the
// engine of Safari, where checks that move single fingers are left out.
import { stripVTControlCharacters } from 'node:util';
import { picturesReady, withBrowser, workbenchThere } from '../../../../tools/lib/browser.mjs';

const checks = [];

/**
 * `query` is the address of a demo in the workbench, with whatever the harness understands,
 * such as `&lang=ar&tap=1`. `play` gets a table and throws when something is wrong. `options`
 * are those of a Playwright context: `{ hasTouch: true }` for fingers, `viewport` for a phone.
 */
export const check = (name, query, play, options = {}) => checks.push({ name, query, play, options });

/* ---------- What is on the table ---------- */

const middle = ({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 });

function tableOf(page) {
  let chrome;
  /** Single fingers, and the time at which something happened. Only Chrome takes such orders. */
  const session = { send: async (...order) => (chrome ??= await page.context().newCDPSession(page)).send(...order) };
  const one = (selector) => page.locator(selector).first();
  const table = {
    page,
    piece: (id) => one(`[data-piece="${id}"]`),
    target: (id) => one(`[data-target="${id}"]`),
    /** Id of the target that holds a piece, or null while it lies in the tray. */
    whereIs: (id) => page.evaluate((id) => document.querySelector(`[data-piece="${id}"]`)?.closest('[data-target]')?.dataset.target ?? null, id),
    /** How far a piece is drawn from its place in the layout. */
    offset: (id) =>
      page.evaluate((id) => {
        const body = document.querySelector(`[data-piece="${id}"]`);
        const [a, b] = [body.getBoundingClientRect(), body.parentElement.getBoundingClientRect()];
        return Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2);
      }, id),
    async at(locator) {
      return middle(await locator.boundingBox());
    },
    /** What a piece in the program is drawn like at this very moment, from the middle of the screen. */
    middleOf: (id) => page.evaluate((id) => {
      const { x, y, width, height } = document.querySelector(`[data-piece="${id}"]`).getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    }, id),
    ropes: () => page.evaluate(() => [...document.querySelectorAll('[data-from][data-shown]')].map(({ dataset }) => `${dataset.from} ${dataset.to}`)),
    isPulling: () => page.evaluate(() => document.querySelector('[data-loose]').hasAttribute('data-shown')),
    /** What the player heard from the game. The page writes it down with its next picture. */
    async log() {
      await new Promise((done) => setTimeout(done, 50));
      return page.evaluate(() => [...document.querySelectorAll('.z1-harness-log li')].map((line) => line.textContent));
    },
    /** Nothing is in the air any more. A piece in hand floats for ever, so endless movements do not count. */
    settled: () =>
      page.waitForFunction(
        () =>
          !document.querySelector('[data-lifted]') &&
          document.getAnimations().every((a) => !a.effect?.target?.dataset?.piece || a.effect.getTiming().iterations === Infinity || a.playState === 'finished'),
      ),
    focused: () => page.evaluate(() => {
      const { piece, place } = document.activeElement?.dataset ?? {};
      return piece ? `piece ${piece}` : place ? `place ${place}` : (document.activeElement?.className ?? '');
    }),
    async mouse(from, to, { steps = 12, release = true } = {}) {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps });
      if (release) await page.mouse.up();
    },
    /** A tap of a trembling hand that ends now. It says itself how long it took, because a busy computer would take much longer. */
    async wobble({ x, y }, ms = 180) {
      const start = (Date.now() - ms) / 1000;
      const send = (type, share, buttons) =>
        session.send('Input.dispatchMouseEvent', { type, x: x + 14 * share, y: y + 6 * share, button: 'left', buttons, clickCount: 1, timestamp: start + (ms * share) / 1000 });
      await send('mousePressed', 0, 1);
      await send('mouseMoved', 0.9, 1);
      await send('mouseReleased', 1, 0);
    },
    /** A tap in the middle, without waiting until a floating piece holds still. Only what is just popping up cannot be touched yet. */
    async tap(locator) {
      const isThere = (element) => getComputedStyle(element).pointerEvents !== 'none';
      await page.waitForFunction(isThere, await locator.elementHandle(), { timeout: 1000 }).catch(() => {});
      const { x, y } = await table.at(locator);
      await page.touchscreen.tap(x, y);
    },
    touch: (type, ...points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(({ x, y, id = 0 }) => ({ x, y, id })) }),
    async swipe(from, to, steps = 12) {
      await table.touch('touchStart', from);
      for (let i = 1; i <= steps; i++) {
        await table.touch('touchMove', { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps });
        await page.waitForTimeout(16);
      }
      await table.touch('touchEnd');
    },
  };
  return table;
}

export const equal = (what, is, should) => {
  if (JSON.stringify(is) !== JSON.stringify(should)) throw new Error(`${what}: expected ${JSON.stringify(should)}, got ${JSON.stringify(is)}`);
};
/** `problem` says what is wrong when the value is not true. */
export const truthy = (problem, value) => {
  if (!value) throw new Error(problem);
};

/* ---------- Run ---------- */

/** The first lines of a message, without the colours and headings of Playwright. */
const essence = (text) =>
  stripVTControlCharacters(text)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && line !== 'Call log:')
    .slice(0, 4);

/** A workbench that starts afresh in the middle of a check drops its files. That says nothing about the game. */
const WAS_AWAY = /ERR_CONNECTION|ERR_EMPTY_RESPONSE|status of (404|504)|dynamically imported module/;
const ONLY_IN_CHROME = /CDP session is only available/;
/** There the Tab key passes over buttons, unless the person asks for them in the settings. With the Option key it reaches them all. */
const IS_SAFARI_ON_A_MAC = process.platform === 'darwin' && process.env.E2E_BROWSER === 'webkit';
/** Said when a size has changed twice within one picture. The browser measures again with the next one. */
const NO_FAULT = /^ResizeObserver loop/;
let leftOut = 0;

async function run(browser, toCheck, isSecondTime = false) {
  const { name, query, play, options } = toCheck;
  await workbenchThere();
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...options });
  const page = await context.newPage();
  // Long, because the computer may be busy with other things. The first page of a day takes longest.
  page.setDefaultTimeout(120_000);
  if (IS_SAFARI_ON_A_MAC) {
    const { keyboard } = page;
    const press = keyboard.press.bind(keyboard);
    keyboard.press = (key, ...rest) => press(key.replace(/^(Shift\+)?Tab$/, '$1Alt+Tab'), ...rest);
  }
  const errors = [];
  let hasBegun = false;
  page.on('pageerror', ({ message }) => NO_FAULT.test(message) || errors.push(message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  // A workbench that has been running for a while only finds newer demo files when it is asked under a new address.
  await page.route(/\/src\/main\.tsx$/, async (route) => route.fulfill({ response: await route.fetch({ url: `${route.request().url()}?at=${Date.now()}` }) }));
  try {
    await page.goto(`http://localhost:5199/?${query}`);
    // Pieces pop up when a round begins.
    await page.waitForFunction(() => document.querySelector('#root > *') && document.getAnimations().every((a) => a.effect?.getTiming().iterations === Infinity || a.playState !== 'running'));
    await picturesReady(page);
    hasBegun = true;
    page.setDefaultTimeout(40_000);
    await play(tableOf(page));
  } catch (error) {
    if (ONLY_IN_CHROME.test(error.message) && errors.length === 0) {
      leftOut++;
      console.log(`left out  ${name}: only Chrome moves single fingers`);
      return true;
    }
    // After the complaints of the page itself, which usually explain it.
    errors.push(error.message);
    const place = /\w[\w-]*\.drive\.mjs:\d+/.exec(error.stack ?? '');
    if (place) errors.push(`in ${place[0]}`);
  } finally {
    // A page that never loaded may still be waiting for a file, and closing it would end the whole program.
    await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
    await context.close();
  }
  // On a busy computer a page may never be painted. When something is wrong with the game, it does not begin the second time either.
  if (!isSecondTime && !hasBegun) console.log(`again   ${name}: it did not begin`);
  if (!isSecondTime && (!hasBegun || errors.some((error) => WAS_AWAY.test(error)))) return run(browser, toCheck, true);
  if (errors.length === 0) console.log(`ok      ${name}`);
  else console.log(`FAILED  ${name}\n        ${errors.flatMap(essence).join('\n        ')}`);
  return errors.length === 0;
}

/** Plays everything that was registered with `check`, three at a time, and ends the program. */
export async function runChecks(words = process.argv.slice(2)) {
  const chosen = checks.filter(({ name }) => words.every((word) => name.includes(word)));
  const waiting = [...chosen];
  let failed = 0;
  await withBrowser(async (browser) => {
    const worker = async () => {
      for (let next = waiting.shift(); next; next = waiting.shift()) {
        const { name } = next;
        const isFine = await run(browser, next).catch((error) => {
          console.log(`FAILED  ${name}\n        ${essence(error.message).join('\n        ')}`);
          return false;
        });
        if (!isFine) failed++;
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  });
  const played = chosen.length - leftOut;
  console.log(failed === 0 ? `${played} checks passed${leftOut ? `, ${leftOut} left out` : ''}` : `${failed} of ${played} checks failed`);
  process.exit(failed === 0 ? 0 : 1);
}
