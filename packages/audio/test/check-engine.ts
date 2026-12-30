// Runs inside a browser of its own, see tools/audio-check.mjs: plays with the living
// engine like an impatient child and listens to what reaches the speakers.
import { countRate, createAudioEngine, createRecorder, RecorderError, type AudioEngine } from '../src/index.ts';
import { averageLoudness, peak } from '../src/synth/loudness.ts';
import { findClicks, levels, partials, silences, spectrumOf, type Click } from '../src/synth/measure.ts';
import { SAMPLE_RATE, type Samples } from '../src/synth/tone.ts';
import { encodeWav } from '../src/synth/wav.ts';
import { Wiretap } from './wiretap.ts';

export interface Finding {
  what: string;
  ok: boolean;
  seen: string;
}

const findings: Finding[] = [];
const expect = (what: string, ok: boolean, seen: string) => findings.push({ what, ok, seen });
const sleep = (seconds: number) => new Promise<void>((resolve) => setTimeout(resolve, seconds * 1000));
const dB = (value: number) => `${value.toFixed(1)} dB`;
const ms = (seconds: number) => `${Math.round(seconds * 1000)} ms`;
const list = (clicks: Click[]) => (clicks.length === 0 ? 'no clicks' : `clicks at ${clicks.map(({ at, size }) => `${at.toFixed(3)} s (${size.toFixed(0)}x)`).join(', ')}`);

// What the engine leaves to chance falls the same way every time, so that a finding can be looked at again.
Math.random = () => 0.5;
Object.defineProperty(crypto, 'getRandomValues', { value: (numbers: Uint32Array) => numbers.fill(7) });
globalThis.AudioContext = Wiretap;
/** Barely audible for whoever sits at this computer. The voices of the device ignore a muted browser. */
const WHISPER = 0.02;
const engine: AudioEngine = createAudioEngine({ settings: { music: 1, effects: 1, voice: WHISPER, voiceRate: 1.2 } });
const context = () => Wiretap.all[0];

/** Listens for a while and tells how loud it was, over time and altogether. */
async function listen(seconds: number) {
  const from = context().currentTime;
  await sleep(seconds);
  return heard(from);
}
async function heard(from: number, to = context().currentTime) {
  const rate = context().sampleRate;
  const channels = await context().between(from, to);
  // The excerpt begins and ends in the middle of the music, which is no fault of the engine.
  const inside = ({ at }: Click) => at > 0.01 && at < to - from - 0.01;
  return {
    channels,
    rate,
    loudness: averageLoudness(channels, rate),
    curve: levels(channels, rate, 0.1),
    clicks: channels.flatMap((side) => findClicks(side, rate, 12)).filter(inside),
    gap: Math.max(0, ...silences(channels, rate, 0.05).map((span) => span.to - span.from)),
  };
}

/** Turns the music off and waits until its last tone has gone. */
async function silence(): Promise<void> {
  engine.music(null);
  for (let i = 0; i < 20 && (await listen(0.2)).loudness > -Infinity; i++);
}

/** A file that only the ear of the engine notices: far too quiet to disturb the measurements of the music. */
function soundFile(seconds: number, level: number, hz = 440): string {
  const samples = new Float32Array(seconds * SAMPLE_RATE);
  for (let i = 0; i < samples.length; i++) samples[i] = level * Math.sin((2 * Math.PI * hz * i) / SAMPLE_RATE) * Math.min(1, i / 480, (samples.length - i) / 480);
  return URL.createObjectURL(new Blob([encodeWav(samples, SAMPLE_RATE)], { type: 'audio/wav' }));
}

async function beforeTheTouch(): Promise<void> {
  engine.music('home');
  engine.sfx('tap');
  expect('No sound device is opened before it is needed', Wiretap.all.length === 0, `${Wiretap.all.length} contexts`);
  engine.unlock();
  await sleep(0.1);
  expect('Without a touch the browser keeps the sound off, and nothing breaks', context().state === 'suspended', context().state);
}

async function firstTouch(): Promise<void> {
  const frames: number[] = [];
  let last = performance.now();
  let watching = true;
  requestAnimationFrame(function look(now) {
    frames.push(now - last);
    last = now;
    if (watching) requestAnimationFrame(look);
  });

  const start = performance.now();
  while (context().state !== 'running' && performance.now() - start < 2000) await sleep(0.005);
  expect('The first touch turns the sound on', context().state === 'running', `${context().state} after ${Math.round(performance.now() - start)} ms`);
  await context().ready;
  const music = await listen(3.5);
  const first = music.curve.findIndex((level) => level > -50) * 0.1;
  expect('The music asked for before the touch comes in', first >= 0 && first < 1, `after ${first.toFixed(1)} s, ${dB(music.loudness)}`);
  watching = false;
  const slow = frames.slice(1).sort((a, b) => b - a);
  expect('The screen stays smooth while all sounds are prepared', slow[0] < 70, `longest frames ${slow.slice(0, 3).map((time) => `${Math.round(time)} ms`).join(', ')}`);
}

async function crossFade(): Promise<void> {
  const from = context().currentTime;
  engine.music('letter-forest');
  await sleep(4.5);
  const { curve, clicks, gap, channels } = await heard(from);
  const lowest = Math.min(...curve.slice(0, 35));
  expect('One piece fades into the other without a hole', gap < 0.15 && lowest > -52, `softest moment ${dB(lowest)}, longest gap ${ms(gap)}`);
  expect('… without a click, and without getting too loud', clicks.length === 0 && peak(channels) < 0.95, `${list(clicks)}, peak ${peak(channels).toFixed(2)}`);
  engine.music('letter-forest');
  engine.music('no-such-piece');
  engine.music('letter-forest');
  const after = await listen(4);
  expect('Changing the mind quickly does no harm', after.clicks.length === 0 && after.loudness > -30, `${dB(after.loudness)}, ${list(after.clicks)}`);
}

async function ducking(): Promise<void> {
  const before = await listen(2.5);
  const start = context().currentTime;
  const done = engine.playUrl(soundFile(2.6, 0.0003));
  await done;
  const end = context().currentTime;
  const during = await heard(start + 0.5, end - 0.05);
  await sleep(2.4);
  const after = await listen(2);
  expect(
    'The music steps back for a voice and returns afterwards',
    during.loudness < before.loudness - 7 && after.loudness > before.loudness - 4,
    `${dB(before.loudness)} before, ${dB(during.loudness)} during, ${dB(after.loudness)} after`,
  );
  const all = await heard(start);
  expect('… smoothly', all.clicks.length === 0, list(all.clicks));
}

async function recording(): Promise<void> {
  const before = await listen(1.5);
  const recorder = createRecorder();
  await recorder.start();
  const start = context().currentTime;
  const meter: number[] = [];
  for (let i = 0; i < 24; i++) {
    await sleep(0.05);
    meter.push(recorder.level);
    if (i === 14) engine.sfx('win');
  }
  const { loudness: effect } = await heard(start + 0.6);
  const shown = recorder.elapsedMs;
  const isRecording = recorder.recording;
  const result = await recorder.stop();
  const decoded = await context().decodeAudioData(result.bytes.slice().buffer);
  const quiet = averageLoudness([decoded.getChannelData(0)], decoded.sampleRate);
  expect('A recording works', result.bytes.length > 2000 && result.mime === 'audio/webm' && isRecording && !recorder.recording, `${result.mime}, ${result.bytes.length} bytes, ${result.durationMs} ms`);
  expect('… is as long as it says and not empty', Math.abs(decoded.duration * 1000 - result.durationMs) < 250 && quiet > -50, `${Math.round(decoded.duration * 1000)} ms decoded, ${dB(quiet)}`);
  expect('… shows a level and the time', Math.max(...meter) > 0.3 && Math.min(...meter) < 0.3 && shown > 1000, `level ${Math.min(...meter).toFixed(2)} to ${Math.max(...meter).toFixed(2)}, ${Math.round(shown)} ms`);
  expect('Everything else is silent meanwhile', effect < -60, dB(effect));
  await sleep(2.2);
  const after = await listen(1.5);
  expect('The music returns after the recording', after.loudness > before.loudness - 5, `${dB(before.loudness)} before, ${dB(after.loudness)} after`);

  let ended = 0;
  // The pretended microphone beeps every half a second. On a busy computer it begins late.
  const short = createRecorder({ maxSeconds: 1.2, onEnded: () => ended++ });
  await short.start();
  await sleep(1.6);
  const rest = await short.stop();
  expect('A recording ends by itself when the time is up', ended === 1 && Math.abs(rest.durationMs - 1200) < 200, `${ended} notice, ${rest.durationMs} ms`);

  // As if it were the browser engine of Linux, which cannot write files.
  const { MediaRecorder: usual } = globalThis;
  Object.assign(globalThis, { MediaRecorder: undefined });
  const plain = createRecorder();
  await plain.start();
  await sleep(1.2);
  const samples = await plain.stop();
  Object.assign(globalThis, { MediaRecorder: usual });
  const sound = await context().decodeAudioData(samples.bytes.slice().buffer);
  const loud = averageLoudness([sound.getChannelData(0)], sound.sampleRate);
  expect('A browser that cannot write files records as well', samples.mime === 'audio/wav' && Math.abs(sound.duration * 1000 - samples.durationMs) < 450 && loud > -50, `${samples.mime}, ${samples.bytes.length} bytes, ${Math.round(sound.duration * 1000)} of ${samples.durationMs} ms, ${dB(loud)}`);

  const cancelled = createRecorder();
  const starting = cancelled.start().then(() => 'started', (error: unknown) => (error instanceof RecorderError ? error.code : String(error)));
  cancelled.cancel();
  const outcome = await starting;
  const stopping = await cancelled.stop().then(() => 'stopped', (error: unknown) => (error instanceof RecorderError ? error.code : String(error)));
  expect('A recording can be cancelled before it begins', outcome === 'cancelled' && stopping === 'cancelled', `${outcome}, ${stopping}`);
  await sleep(1.5);
}

async function mute(): Promise<void> {
  const start = context().currentTime;
  engine.update({ muted: true });
  await sleep(0.65);
  const fading = await heard(start);
  const silentAfter = fading.curve.findIndex((level) => level < -60) * 0.1;
  await sleep(0.5);
  expect('Mute silences everything quickly', silentAfter > 0 && silentAfter < 0.6 && fading.clicks.length === 0, `after ${silentAfter.toFixed(1)} s, ${list(fading.clicks)}`);
  expect('… and lets the device rest', context().state === 'suspended', context().state);
  engine.sfx('win');
  const spoken = await engine.say('Nobody hears this', 'en');
  expect('Nothing speaks while muted', spoken === 'none' && context().state === 'suspended', spoken);
  engine.update({ muted: false });
  await sleep(0.3);
  const back = await listen(2.5);
  expect('Music comes back after muting', context().state === 'running' && back.loudness > -32, `${context().state}, ${dB(back.loudness)}`);
}

async function hiddenPage(): Promise<void> {
  let hidden = false;
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
  const turn = (now: boolean) => {
    hidden = now;
    document.dispatchEvent(new Event('visibilitychange'));
  };
  const talking = engine.playUrl(soundFile(5, 0.0003));
  await sleep(0.3);
  const start = performance.now();
  turn(true);
  await talking;
  expect('A hidden page stops talking', performance.now() - start < 300, `after ${Math.round(performance.now() - start)} ms`);
  await sleep(1.2);
  expect('… and rests', context().state === 'suspended', context().state);
  turn(false);
  await sleep(0.3);
  const back = await listen(2.5);
  expect('Coming back brings the music back', context().state === 'running' && back.loudness > -32, `${context().state}, ${dB(back.loudness)}`);
}

async function effects(): Promise<void> {
  await silence();
  const quiet = await listen(0.3);
  expect('Without music there is silence', quiet.loudness === -Infinity, dB(quiet.loudness));

  const delays: number[] = [];
  for (const name of ['tap', 'pick', 'correct'] as const) {
    const start = context().currentTime;
    engine.sfx(name);
    await sleep(0.4);
    const { channels, rate } = await heard(start);
    delays.push(channels[0].findIndex((value) => Math.abs(value) > 0.002) / rate);
  }
  expect('A touch is answered at once', delays.every((delay) => delay >= 0 && delay < 0.03), delays.map(ms).join(', '));

  await sleep(1);
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const melody = async (play: (index: number) => void) => {
    const line: string[] = [];
    for (let i = 0; i < 8; i++) {
      const start = context().currentTime;
      play(i);
      await sleep(0.45);
      const { channels, rate } = await heard(start + 0.03);
      const tones = partials(spectrumOf(channels[0], rate, 8192), 30);
      const lowest = tones.reduce((a, b) => (b.decibels > a.decibels ? b : a));
      const pitch = Math.round(69 + 12 * Math.log2(lowest.hz / 440));
      line.push(`${names[pitch % 12]}${Math.floor(pitch / 12) - 1}`);
    }
    return line.join(' ');
  };
  const scale = 'C5 D5 E5 F5 G5 A5 B5 C6';
  engine.sfx('open');
  await sleep(0.8);
  const byItself = await melody(() => engine.sfx('count'));
  expect('Counting climbs the scale by itself', byItself === scale, byItself);
  const byRate = await melody((i) => engine.sfx('count', { rate: countRate(i) }));
  expect('… and with countRate', byRate === scale, byRate);

  const from = context().currentTime;
  for (let i = 0; i < 12; i++) engine.sfx('tap');
  await sleep(0.5);
  const once = peak((await heard(from)).channels);
  expect('Twelve requests at the same moment sound like one', once < 0.5, `peak ${once.toFixed(2)}`);
}

/** A slider that somebody moves while nothing can be heard, as in the settings. */
async function sliders(): Promise<void> {
  await silence();
  const url = soundFile(0.5, 0.1);
  await engine.playUrl(url);
  const seen: string[] = [];
  const drifts: number[] = [];
  for (const voice of [1, 0.2, WHISPER]) {
    engine.update({ voice });
    await sleep(0.5);
    const from = context().currentTime;
    await engine.playUrl(url);
    const { channels, rate } = await heard(from);
    const curve = levels(channels, rate);
    const start = curve.findIndex((level) => level > -90);
    // Right after the sound has come in, and in the middle of it.
    const [first, later] = [curve[start + 3], curve[start + 30]];
    drifts.push(Math.abs(first - later));
    seen.push(`${dB(first)} and ${dB(later)}`);
  }
  expect('A slider moved in silence has arrived before the next sound', Math.max(...drifts) < 0.5, seen.join(', '));
}

/** Sounds that packages/content/scripts/build-sounds.ts has made, on their way through the app. */
async function things(): Promise<void> {
  await silence();
  engine.update({ voice: 1 });
  await sleep(0.3);
  /** How much of its full height a sound reaches in its first moment. */
  const attack = (samples: Samples, rate: number) => {
    const highest = peak([samples]);
    const start = samples.findIndex((value) => Math.abs(value) > highest * 0.05);
    return peak([samples.subarray(start, start + rate * 0.02)]) / highest;
  };
  const loudness: number[] = [];
  for (const id of ['drum', 'keyboard', 'guitar', 'car', 'rain']) {
    const url = `/sounds/${id}.wav`;
    const file = await context().decodeAudioData(await (await fetch(url)).arrayBuffer());
    const from = context().currentTime;
    await engine.playUrl(url);
    const { channels, rate, loudness: loud } = await heard(from);
    const [written, played] = [attack(file.getChannelData(0), file.sampleRate), attack(channels[0], rate)];
    loudness.push(loud);
    expect(`The first moment of the ${id} is not swallowed`, Math.abs(played / written - 1) < 0.2, `${written.toFixed(2)} in the file, ${played.toFixed(2)} heard`);
  }
  expect('All things are about equally loud', Math.max(...loudness) - Math.min(...loudness) < 4, loudness.map(dB).join(', '));
  engine.update({ voice: WHISPER });
}

/** A device takes its time before it begins to speak, on a busy computer more than a second. */
function firstWord(): Promise<void> {
  return new Promise((resolve) => {
    const stopListening = engine.onSpeaking((speaking) => {
      if (!speaking) return;
      stopListening();
      setTimeout(resolve, 300);
    });
  });
}

async function speech(): Promise<void> {
  const mouth: boolean[] = [];
  const stopListening = engine.onSpeaking((speaking) => mouth.push(speaking));
  const timed = async (run: () => Promise<unknown>) => {
    const start = performance.now();
    const result = await run();
    return { result, seconds: (performance.now() - start) / 1000 };
  };

  const voices = (['en', 'fr', 'ar'] as const).map((lang) => [lang, engine.canSpeak(lang)] as const);
  for (const [lang, can] of voices) {
    const { result, seconds } = await timed(() => engine.say({ en: 'Hello', fr: 'Bonjour', ar: 'مَرْحَبًا' }[lang], lang));
    expect(`say() in ${lang}, ${can ? 'with' : 'without'} a voice on this device`, result === (can ? 'device' : 'none') && (can || seconds < 0.2), `${String(result)} after ${seconds.toFixed(1)} s`);
  }

  engine.update({ voice: 1 });
  const from = context().currentTime;
  const recorded = await timed(() => engine.say('Hello', 'en', { recording: soundFile(0.8, 0.01, 500) }));
  const voice = await heard(from);
  expect('A recording is preferred', recorded.result === 'recording' && Math.abs(recorded.seconds - 0.8) < 0.25, `${String(recorded.result)}, ${recorded.seconds.toFixed(2)} s`);
  expect('… and a quiet one is made louder', voice.loudness > -30 && voice.loudness < -15 && voice.clicks.length === 0, `${dB(averageLoudness([new Float32Array(SAMPLE_RATE).map((_, i) => 0.01 * Math.sin(i * 0.13))], SAMPLE_RATE))} in the file, ${dB(voice.loudness)} heard`);
  engine.update({ voice: WHISPER });

  const nonsense = URL.createObjectURL(new Blob([new Uint8Array(4000).fill(7)], { type: 'audio/wav' }));
  for (const [what, url] of [['does not exist', '/missing/voice.mp3'], ['is damaged', nonsense], ['cannot be reached', '/unreachable/voice.mp3']] as const) {
    const { result, seconds } = await timed(() => engine.say('Hello', 'en', { recording: url }));
    expect(`The device speaks when the recording ${what}`, result === 'device', `${String(result)} after ${seconds.toFixed(1)} s`);
  }
  const silent = await timed(() => engine.playUrl('/missing/sound.mp3'));
  expect('A missing sound is simply skipped', silent.seconds < 1, `${silent.seconds.toFixed(2)} s`);

  const long = engine.say('This is a long sentence that nobody wants to hear until its very end.', 'en');
  await firstWord();
  const second = engine.say('Stop', 'en');
  const first = await timed(() => long);
  const next = await second;
  expect('A new text interrupts the old one', first.result === 'device' && first.seconds < 0.3 && next === 'device', `${String(first.result)} until ${ms(first.seconds)} later, then ${next}`);

  const order: string[] = [];
  await Promise.all([
    engine.say('One', 'en', { recording: soundFile(0.4, 0.001) }).then(() => order.push('one')),
    engine.say('Two', 'en', { recording: soundFile(0.3, 0.001), interrupt: false }).then(() => order.push('two')),
    engine.say('Three', 'en', { recording: soundFile(0.2, 0.001), interrupt: false }).then(() => order.push('three')),
  ]);
  expect('Polite texts wait for their turn', order.join(' ') === 'one two three', order.join(' '));

  const stopped = engine.say('This sentence is stopped long before it has come to an end.', 'en');
  await firstWord();
  engine.stopVoice();
  const { result: by, seconds } = await timed(() => stopped);
  expect('stopVoice() is obeyed', by === 'device' && seconds < 0.3 && !engine.speaking, `${String(by)} until ${ms(seconds)} later`);
  stopListening();
  const alternates = mouth.every((value, i) => value === (i % 2 === 0));
  expect('Lips move only while somebody speaks', alternates && mouth.at(-1) === false, `${mouth.length} changes`);
}

const STEPS = { firstTouch, crossFade, ducking, recording, mute, hiddenPage, effects, sliders, things, speech };

async function run(): Promise<void> {
  const chosen = new URLSearchParams(location.search).get('steps')?.split(',');
  // The other steps begin with music that has fully come in.
  if (chosen && !chosen.includes('firstTouch')) await sleep(3.5);
  for (const [name, step] of Object.entries(STEPS)) {
    if (chosen && !chosen.includes(name)) continue;
    try {
      await step();
    } catch (error) {
      expect(name, false, String(error instanceof Error ? error.stack : error));
    }
  }
  console.log(`audio-check:${JSON.stringify(findings)}`);
}

await beforeTheTouch();
addEventListener(
  'pointerdown',
  () => {
    engine.unlock();
    engine.sfx('tap');
    void run();
  },
  { once: true },
);
console.log('audio-check:ready');
