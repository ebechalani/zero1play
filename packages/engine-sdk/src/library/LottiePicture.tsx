import { useEffect, useEffectEvent, useRef } from 'react';
import type { FileRef } from '@zero1/core';
import type { AnimationItem } from 'lottie-web';
import { useLibrary } from './context.tsx';

export interface LottiePictureProps {
  file: FileRef;
  label: string;
  /** True once the animation is on the screen and can take the place of the still picture. */
  onPlaying(playing: boolean): void;
}

/**
 * Plays an animation from the library. The light player draws shapes only: it has no
 * way to run the expressions that a Lottie file may contain. When anything goes
 * wrong, nothing is drawn, and the still picture simply stays.
 */
export function LottiePicture({ file, label, onPlaying }: LottiePictureProps) {
  const library = useLibrary();
  const box = useRef<HTMLSpanElement>(null);
  const report = useEffectEvent(onPlaying);

  useEffect(() => {
    let player: AnimationItem | undefined;
    let gone = false;
    const start = async () => {
      const [{ default: lottie }, blob] = await Promise.all([import('lottie-web/build/player/lottie_light'), library.fileBytes(file)]);
      if (gone || !blob) return;
      player = lottie.loadAnimation({
        container: box.current!,
        renderer: 'svg',
        animationData: JSON.parse(new TextDecoder().decode(blob.bytes)),
      });
      player.addEventListener('DOMLoaded', () => report(true));
      player.addEventListener('data_failed', () => report(false));
    };
    start().catch(() => !gone && report(false));
    // Nobody watches an animation that has left the screen.
    const watcher = new IntersectionObserver(([entry]) => (entry.isIntersecting ? player?.play() : player?.pause()));
    watcher.observe(box.current!);
    return () => {
      gone = true;
      watcher.disconnect();
      player?.destroy();
      report(false);
    };
    // The hash stands for the file.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [library, file.hash]);

  return <span ref={box} className="z1-picture-lottie" role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} />;
}
