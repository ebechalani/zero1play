import { useEffect, useRef, useState } from 'react';
import { useAudio } from '@zero1/audio';
import type { FileRef } from '@zero1/core';
import { useFileUrl } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { IconButton } from '@zero1/ui';
import { S } from './strings.ts';

/** Plays a file, and stops it again. */
export function ListenButton({ file, name }: { file: FileRef; name: string }) {
  const t = useT();
  const audio = useAudio();
  const { url } = useFileUrl(file);
  const [isPlaying, setIsPlaying] = useState(false);
  const playing = useRef(false);
  // A row can go away while its sound is still playing.
  useEffect(() => () => void (playing.current && audio.stopVoice()), [audio]);
  const toggle = async () => {
    if (playing.current) return audio.stopVoice();
    playing.current = true;
    setIsPlaying(true);
    await audio.playUrl(url!);
    playing.current = false;
    setIsPlaying(false);
  };
  return <IconButton icon={isPlaying ? 'stop' : 'play'} variant="secondary" label={isPlaying ? t(S.stop) : t(S.listenTo, { name })} disabled={!url} onClick={() => void toggle()} />;
}
