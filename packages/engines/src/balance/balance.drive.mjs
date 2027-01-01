// Plays the tilting board in a real browser, with a mouse, a finger and keys.
//   node packages/engines/src/balance/balance.drive.mjs          everything
//   node packages/engines/src/balance/balance.drive.mjs finger   only the checks with this word
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/balance/balance&name=${name}${more}`;
/** A straight board: the flag is four places to the right of the ball. */
const straight = (more = '') => demo('Board', `&board=0${more}`);

const until = (table, what, isTrue, about) =>
  table.page.waitForFunction(isTrue, about).catch(async () => {
    throw new Error(`waited in vain until ${what}. The log: ${(await table.log()).join(' | ')}`);
  });
const logged = (table, line) => until(table, `the log says "${line}"`, (line) => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent === line), line);
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|solved|complete)/.test(line));
const SOLVED = ['attempt flag: correct', 'attempt no fall: correct', 'attempt one fall: correct', 'solved', 'complete'];

/** The middle of a part of the board. */
const middle = (table, selector) => table.at(table.page.locator(selector).first());
const ballAt = (table) => middle(table, '.bl-ball');

check('the joystick, pushed with a mouse, brings the ball to the flag', straight(), async (table) => {
  const { x, y } = await middle(table, '.bl-stick');
  await table.mouse({ x, y }, { x: x + 90, y }, { release: false });
  await logged(table, 'complete');
  await table.page.mouse.up();
  equal('the reports', await reports(table), SOLVED);
});

check('a finger on the board pulls the ball', straight(), async (table) => {
  const before = await ballAt(table);
  const goal = await middle(table, '.bl-goal');
  await table.touch('touchStart', { x: before.x + 60, y: before.y });
  await table.touch('touchMove', { x: before.x + 120, y: before.y });
  await until(table, 'the ball has moved', (x) => document.querySelector('.bl-ball').getBoundingClientRect().x > x, before.x + 30);
  await table.touch('touchMove', goal);
  await logged(table, 'complete');
  await table.touch('touchEnd');
  equal('the reports', await reports(table), SOLVED);
}, { hasTouch: true, viewport: { width: 1024, height: 768 } });

check('arrow keys, however the board lies on a phone', straight(), async (table) => {
  const [ball, goal] = [await ballAt(table), await middle(table, '.bl-goal')];
  const key = goal.y - ball.y > goal.x - ball.x ? 'ArrowDown' : 'ArrowRight';
  await table.page.keyboard.down(key);
  await logged(table, 'complete');
  await table.page.keyboard.up(key);
  equal('the reports', await reports(table), SOLVED);
}, { hasTouch: true, viewport: { width: 390, height: 844 } });

check('a fall is no end: the ball laughs and goes on', demo('Board', '&board=9'), async (table) => {
  // Straight ahead is a hole.
  await table.page.keyboard.down('ArrowRight');
  await logged(table, 'attempt no fall: retry');
  await table.page.keyboard.up('ArrowRight');
  await until(table, 'the ball laughs', () => document.querySelector('.bl-ball-drawing').dataset.mood === 'laughing');
  await until(table, 'the ball is happy again', () => document.querySelector('.bl-ball-drawing').dataset.mood === 'happy');
  const [ball, land] = [await ballAt(table), await table.page.locator('.bl-floor').boundingBox()];
  truthy('the ball is not at the start', ball.x < land.x + land.width / 6 && ball.y < land.y + land.height / 4);
  equal('the reports', await reports(table), ['attempt no fall: retry']);
});

check('a tap is enough: the ball goes there by itself', straight(), async (table) => {
  const before = await ballAt(table);
  await table.page.mouse.click(before.x + 180, before.y);
  await until(table, 'the ball has come', (x) => document.querySelector('.bl-ball').getBoundingClientRect().x > x, before.x + 90);
  await table.page.mouse.click((await middle(table, '.bl-goal')).x, before.y);
  await logged(table, 'complete');
}, { viewport: { width: 1024, height: 768 } });

check('the ball laughs when somebody touches it', straight('&speed=0.5'), async (table) => {
  const before = await ballAt(table);
  await table.page.mouse.click(before.x, before.y);
  await until(table, 'the ball laughs', () => document.querySelector('.bl-ball-drawing').dataset.mood === 'laughing');
  const after = await ballAt(table);
  truthy('the ball has rolled away', Math.hypot(after.x - before.x, after.y - before.y) < 8);
  equal('the reports', await reports(table), []);
});

check('footprints show the way as often as somebody asks', straight(), async (table) => {
  equal('footprints at the beginning', await table.page.locator('.bl-print').count(), 0);
  const help = table.page.locator('.z1-harness-top button');
  for (let i = 0; i < 4; i++) await help.click();
  truthy('there are no footprints', (await table.page.locator('.bl-print').count()) > 4);
  truthy('nobody was told the way', (await table.log()).includes('announce "This way: right"'));
});

check('help that is wanted while the ball lies in a hole comes when it is back, and is said', demo('Board', '&board=9'), async (table) => {
  await table.page.keyboard.down('ArrowRight');
  await logged(table, 'attempt no fall: retry');
  await table.page.keyboard.up('ArrowRight');
  await table.page.locator('.z1-harness-top button').first().click();
  await until(table, 'there are footprints', () => document.querySelector('.bl-print'));
  truthy('the voice did not tell the way', (await table.log()).some((line) => line.startsWith('say "This way')));
});

// Slow, so that the ball does not arrive before a busy computer has pressed the button.
check('nothing moves in a pause, and a key that was held does not count afterwards', straight('&speed=0.15'), async (table) => {
  const leans = (isLeaning) => until(table, `the board ${isLeaning ? 'leans' : 'is level'}`, (isLeaning) => {
    const [, angle] = /rotateY\((-?[\d.]+)deg/.exec(document.querySelector('.bl-tray').style.transform);
    return isLeaning ? Number(angle) > 8 : Math.abs(angle) < 0.1;
  }, isLeaning);
  const pause = table.page.getByRole('button', { name: 'Pause' });
  await table.page.keyboard.down('ArrowRight');
  await leans(true);
  await pause.click();
  await table.page.waitForTimeout(150);
  const before = await ballAt(table);
  await table.page.waitForTimeout(500);
  equal('the ball', await ballAt(table), before);
  await pause.click();
  await leans(false);
  equal('the reports', await reports(table), []);
});

check('a wrong number shakes, and the numbers go on', demo('Two'), async (table) => {
  // The ball is in the middle. Below it are 1, a free place, the ball, 2 and the gate.
  const hold = async (key, line) => {
    await table.page.keyboard.down(key);
    await logged(table, line);
    await table.page.keyboard.up(key);
  };
  const { y } = await middle(table, '.bl-number');
  await table.page.keyboard.down('ArrowDown');
  await until(table, 'the ball is at the lower edge', (y) => { const { top, height } = document.querySelector('.bl-ball').getBoundingClientRect(); return top + height / 2 > y - 12; }, y);
  await table.page.keyboard.up('ArrowDown');
  await hold('ArrowRight', 'attempt number 1: retry');
  await hold('ArrowLeft', 'attempt number 1: correct');
  await hold('ArrowRight', 'complete');
  equal('the last reports', (await reports(table)).slice(-4), ['attempt number 1: correct', 'attempt number 2: correct', 'solved', 'complete']);
  truthy('nobody was told of the gate', (await table.log()).includes('announce "The gate is open."'));
});

check('a knock at the closed gate says so, and shows what opens it', demo('Board', '&board=16'), async (table) => {
  await table.page.keyboard.down('ArrowRight');
  await logged(table, 'announce "The gate is still closed."');
  await table.page.keyboard.up('ArrowRight');
  truthy('the voice did not say it', (await table.log()).includes('say "The gate is still closed."'));
  equal('the reports', await reports(table), []);
});

const notes = async ({ log }) => (await log()).filter((line) => line.startsWith('note')).length;

check('behind an open menu the ball does not go on laughing', straight('&speed=0.1'), async (table) => {
  const before = await ballAt(table);
  const pause = table.page.getByRole('button', { name: 'Pause' });
  await table.page.mouse.click(before.x, before.y);
  await until(table, 'the ball laughs', () => document.querySelector('.bl-ball-drawing').dataset.mood === 'laughing');
  await pause.click();
  const heard = await notes(table);
  await table.page.waitForTimeout(3000);
  equal('the notes', await notes(table), heard);
  await pause.click();
  await until(table, 'the laugh is over', () => [...document.querySelectorAll('.z1-harness-log li')].filter(({ textContent }) => textContent.startsWith('note')).length === 3);
});

check('a tap while the ball still laughs counts as soon as it rolls again', demo('Board', '&board=9'), async (table) => {
  await table.page.keyboard.down('ArrowRight');
  await logged(table, 'attempt no fall: retry');
  await table.page.keyboard.up('ArrowRight');
  await until(table, 'the ball laughs', () => document.querySelector('.bl-ball-drawing').dataset.mood === 'laughing');
  const ball = await ballAt(table);
  const land = await table.page.locator('.bl-floor').boundingBox();
  await table.page.mouse.click(ball.x + land.width / 3, ball.y);
  await until(table, 'the ball has come', (x) => document.querySelector('.bl-ball').getBoundingClientRect().x > x, ball.x + 20);
});

check('a second finger does not take the joystick out of the hand', straight('&speed=0.6'), async (table) => {
  const { x, y } = await middle(table, '.bl-stick');
  const before = await ballAt(table);
  const stick = { x: x + 70, y, id: 1 };
  await table.touch('touchStart', { x, y, id: 1 });
  await table.touch('touchMove', stick);
  await until(table, 'the ball rolls', (x) => document.querySelector('.bl-ball').getBoundingClientRect().x > x, before.x + 10);
  await table.touch('touchStart', stick, { x: before.x, y: before.y + 40, id: 2 });
  await table.touch('touchEnd', stick);
  await table.touch('touchMove', { ...stick, x: stick.x + 2 });
  await logged(table, 'complete');
}, { hasTouch: true, viewport: { width: 1024, height: 768 } });

/** What a tablet reports that is held like this. */
const held = ({ page }, beta, gamma) => page.evaluate(([beta, gamma]) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta, gamma })), [beta, gamma]);

check('a tablet that is tilted rolls the ball, from the way in which it was held', straight(), async (table) => {
  await held(table, 40, 5);
  await table.page.locator('.bl-tilt').tap();
  await table.page.waitForTimeout(400);
  equal('the reports', await reports(table), []);
  const [ball, goal] = [await ballAt(table), await middle(table, '.bl-goal')];
  await (goal.y - ball.y > goal.x - ball.x ? held(table, 65, 5) : held(table, 36, 30));
  await logged(table, 'complete');
}, { hasTouch: true, viewport: { width: 1024, height: 768 } });

check('the tablet stays switched on in the next round', demo('Game'), async (table) => {
  const isOn = () => table.page.locator('.bl-tilt').getAttribute('aria-pressed');
  await held(table, 40, 5);
  equal('before', await isOn(), 'false');
  await table.page.locator('.bl-tilt').tap();
  await until(table, 'it is on', () => document.querySelector('.bl-tilt').ariaPressed === 'true');
  await table.page.getByRole('button', { name: 'Next round' }).click();
  await until(table, 'the second board is there', () => document.querySelector('.bl-tilt') !== null);
  equal('in the next round', await isOn(), 'true');
}, { hasTouch: true, viewport: { width: 1024, height: 768 } });

check('the ball keeps its place when the window turns', straight(), async (table) => {
  const share = () => table.page.evaluate(() => {
    const [ball, land] = ['.bl-ball', '.bl-floor'].map((selector) => document.querySelector(selector).getBoundingClientRect());
    const [x, y] = [(ball.x + ball.width / 2 - land.x) / land.width, (ball.y + ball.height / 2 - land.y) / land.height];
    return land.width > land.height ? x : y;
  });
  // A finger holds it in the middle of the board.
  const land = await middle(table, '.bl-floor');
  const ball = await ballAt(table);
  await table.mouse(ball, { x: land.x, y: ball.y }, { release: false });
  await until(table, 'the ball is in the middle', (x) => Math.abs(document.querySelector('.bl-ball').getBoundingClientRect().x - x) < 60, land.x - 30);
  await table.page.mouse.up();
  await table.page.waitForTimeout(1500);
  const before = await share();
  await table.page.setViewportSize({ width: 390, height: 844 });
  await table.page.waitForTimeout(500);
  const after = await share();
  truthy(`it was at ${before} and is at ${after}`, before > 0.3 && Math.abs(before - after) < 0.04);
});

await runChecks();
