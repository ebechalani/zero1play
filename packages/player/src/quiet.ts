import type { AudioEngine } from '@zero1/audio';

/** Knows whether somebody plays already. Until then the game is silent and its clock stands still. */
export function createAlarm(isAwake: boolean) {
  let wokenAt = isAwake ? 0 : null;
  return {
    wake: () => void (wokenAt ??= performance.now()),
    isAwake: () => wokenAt !== null,
    clock: () => (wokenAt === null ? 0 : performance.now() - wokenAt),
  };
}

/** The same engine, but nothing can be heard of it as long as nobody plays. And it stops nobody else, such as a recording that the teacher listens to beside it. */
export function sleepy(audio: AudioEngine, isAwake: () => boolean): AudioEngine {
  let voices = 0;
  const hear = async <Heard>(voice: Promise<Heard>) => {
    voices++;
    try {
      return await voice;
    } finally {
      voices--;
    }
  };
  return new Proxy(audio, {
    get(target, key) {
      if (key === 'say') return (...line: Parameters<AudioEngine['say']>) => (isAwake() ? hear(target.say(...line)) : Promise.resolve('none'));
      if (key === 'playUrl') return (...sound: Parameters<AudioEngine['playUrl']>) => (isAwake() ? hear(target.playUrl(...sound)) : Promise.resolve(false));
      if (key === 'stopVoice') return () => void (voices > 0 && target.stopVoice());
      if (key === 'sfx') return (...sound: Parameters<AudioEngine['sfx']>) => void (isAwake() && target.sfx(...sound));
      if (key === 'note') return (...sound: Parameters<AudioEngine['note']>) => void (isAwake() && target.note(...sound));
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}
