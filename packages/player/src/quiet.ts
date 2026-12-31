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

/** The same engine, but nothing can be heard of it as long as nobody plays. */
export const sleepy = (audio: AudioEngine, isAwake: () => boolean): AudioEngine =>
  new Proxy(audio, {
    get(target, key) {
      if (key === 'say') return (...line: Parameters<AudioEngine['say']>) => (isAwake() ? target.say(...line) : Promise.resolve('none'));
      if (key === 'playUrl') return (...sound: Parameters<AudioEngine['playUrl']>) => (isAwake() ? target.playUrl(...sound) : Promise.resolve(false));
      if (key === 'sfx') return (...sound: Parameters<AudioEngine['sfx']>) => void (isAwake() && target.sfx(...sound));
      if (key === 'note') return (...sound: Parameters<AudioEngine['note']>) => void (isAwake() && target.note(...sound));
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
