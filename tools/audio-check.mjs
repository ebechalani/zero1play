// Measures in a real browser what children will hear, because nobody can listen to
// every bar of music after every change.
//   node tools/audio-check.mjs                    everything
//   node tools/audio-check.mjs effects            loudness, clicks, silence and speed of every effect
//   node tools/audio-check.mjs music --track calm --bars 32 --seed 5
//   node tools/audio-check.mjs engine             the living engine: first touch, fading, voices, recording
//   node tools/audio-check.mjs engine --steps firstTouch,speech
// The workbench has to be running (npm run workbench), and the sounds of things have to be built (npm run art).
import { chromium } from '@playwright/test';
import { CHANNEL, withBrowser } from './lib/browser.mjs';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const chosen = args.filter((arg, i) => !arg.startsWith('--') && !args[i - 1]?.startsWith('--'));
const wants = (name) => chosen.length === 0 || chosen.includes(name);
const ORIGIN = 'http://localhost:5199';
/** Where the workbench serves the files of this package. */
const FILES = `/@fs/${decodeURIComponent(new URL('../packages/audio', import.meta.url).pathname).replace(/^\//, '')}`;

const problems = [];
const note = (where, what) => problems.push(`${where}: ${what}`);
const n = (value, digits = 1) => (Number.isFinite(value) ? value.toFixed(digits) : '-');
const show = (rows) => {
  const heads = Object.keys(rows[0]);
  const widths = heads.map((head) => Math.max(head.length, ...rows.map((row) => String(row[head]).length)));
  const line = (cells) => cells.map((cell, i) => (i === 0 ? String(cell).padEnd(widths[i]) : String(cell).padStart(widths[i]))).join('  ');
  console.log([line(heads), ...rows.map((row) => line(Object.values(row)))].join('\n'), '\n');
};
const listClicks = (clicks) => clicks.slice(0, 4).map(({ at, size }) => `${n(at, 3)} s (${n(size, 0)}x)`).join(', ');

async function checkSounds(browser) {
  const page = await browser.newPage();
  page.on('pageerror', (error) => note('page', error.message));
  await page.goto(`${ORIGIN}/?demo=none`);
  const run = (name, ...input) =>
    page.evaluate(async ([file, call, values]) => (await import(file))[call](...values), [`${FILES}/test/check-sounds.ts`, name, input]);

  if (wants('effects')) {
    const effects = await run('checkEffects');
    show(
      effects.map((e) => ({
        effect: e.name, seconds: n(e.seconds, 2), 'answers ms': n(e.answersAfter * 1000, 0), LUFS: n(e.loudness), wanted: n(e.wanted), peak: n(e.peak, 2),
        'end dB': n(e.end, 0), clicks: e.clicks.length, 'work ms': n(e.work),
      })),
    );
    for (const e of effects) {
      if (Math.abs(e.loudness - e.wanted) > 1) note(e.name, `is ${n(e.loudness - e.wanted)} dB away from its loudness`);
      if (e.peak > 0.76) note(e.name, `reaches ${n(e.peak, 2)}`);
      if (e.clicks.length > 0) note(e.name, `clicks at ${listClicks(e.clicks)}`);
      if (e.end > -60) note(e.name, `ends at ${n(e.end)} dB`);
      if (e.gaps > 0) note(e.name, 'has a hole');
    }
  }

  if (wants('music')) {
    const tracks = option('track') ? [option('track')] : await run('trackNames');
    const reports = [];
    for (const track of tracks) reports.push(await run('checkMusic', track, Number(option('bars', 24)), Number(option('seed', 1))));
    show(
      reports.map((m) => ({
        music: m.track, 'bar s': n(m.seconds, 2), LUFS: n(m.loudness), softest: n(m.softest), loudest: n(m.loudest), peak: n(m.peak, 2), clicks: m.clicks.length,
        'gap s': n(m.longestGap, 2), 'seam dB': n(m.seam, 0), repeated: m.repeated, 'work ms': n(m.work, 0), 'step ms': n(m.step),
      })),
    );
    for (const m of reports) {
      if (Math.abs(m.loudness + 20) > 0.7) note(m.track, `has ${n(m.loudness)} LUFS instead of -20`);
      if (m.peak > 0.9) note(m.track, `reaches ${n(m.peak, 2)}`);
      if (m.clicks.length > 0) note(m.track, `clicks at ${listClicks(m.clicks)}`);
      if (m.longestGap > 0.5) note(m.track, `is silent for ${n(m.longestGap, 2)} s`);
      if (m.seam > -50) note(m.track, `has seams that are ${n(-m.seam)} dB below the music`);
      // A bar may come back once in a while, as in any song, but never twice in a row.
      if (m.twins > 0 || m.repeated > m.bars / 8) note(m.track, `repeats ${m.repeated} of ${m.bars} bars, ${m.twins} of them at once`);
      if (m.work > m.seconds * 100) note(m.track, `needs ${n(m.work, 0)} ms for a bar`);
    }
    const crowd = await run('checkCrowd');
    console.log(`Nine effects at once over loud music: peak ${n(crowd.peak, 2)}, ${crowd.clicks.length} clicks\n`);
    if (crowd.peak >= 1 || crowd.clicks.length > 0) note('mixer', `peak ${n(crowd.peak, 2)}, clicks at ${listClicks(crowd.clicks)}`);
  }
  await page.close();
}

/** Needs a browser of its own: one with a pretended microphone, that stays silent until somebody touches the page. */
async function checkEngine() {
  const browser = await chromium.launch({
    channel: CHANNEL,
    args: ['--mute-audio', '--autoplay-policy=document-user-activation-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  });
  try {
    const page = await browser.newPage();
    const messages = [];
    let arrived = () => {};
    page.on('pageerror', (error) => note('page', error.message));
    page.on('console', (message) => {
      const text = message.text();
      if (text.startsWith('audio-check:')) messages.push(text.slice('audio-check:'.length));
      else if (message.type() === 'error' && !text.startsWith('Failed to load resource')) note('console', text);
      arrived();
    });
    const nextMessage = async (seconds) => {
      const giveUp = Date.now() + seconds * 1000;
      while (messages.length === 0) {
        if (Date.now() > giveUp) throw new Error('The page does not answer.');
        await Promise.race([new Promise((resolve) => (arrived = resolve)), new Promise((resolve) => setTimeout(resolve, 1000))]);
      }
      return messages.shift();
    };
    // Nothing may be evaluated in the page from here: the browser would take that for a touch.
    const address = `${ORIGIN}/audio-check.html`;
    await page.route(`${address}*`, (route) => route.fulfill({ contentType: 'text/html', body: `<!doctype html><script type="module" src="${FILES}/test/check-engine.ts"></script>` }));
    await page.route('**/missing/*', (route) => route.fulfill({ status: 404 }));
    await page.route('**/unreachable/*', (route) => route.abort());
    await page.goto(option('steps') ? `${address}?steps=${option('steps')}` : address);
    await nextMessage(30);
    await page.mouse.click(200, 200);
    const findings = JSON.parse(await nextMessage(150));
    for (const { what, ok, seen } of findings) {
      console.log(`${ok ? 'ok  ' : 'BAD '} ${what}: ${seen}`);
      if (!ok) note(what, seen);
    }
    console.log();
  } finally {
    await browser.close();
  }
}

if (wants('effects') || wants('music')) await withBrowser(checkSounds);
if (wants('engine')) await checkEngine();

console.log(problems.length === 0 ? 'No problems found.' : `${problems.length} problems:\n${problems.join('\n')}`);
process.exit(problems.length === 0 ? 0 : 1);
