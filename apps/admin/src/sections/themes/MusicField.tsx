import { useEffect, useState } from 'react';
import { MUSIC_TRACKS, useAudio } from '@zero1/audio';
import { useLibrary } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { NO_MUSIC } from '@zero1/player';
import { IconButton, SelectField } from '@zero1/ui';
import { S } from './strings.ts';

interface MusicFieldProps {
  help?: string;
  value: string | null;
  onChange(track: string | null): void;
  /** What plays when nothing is chosen: how to say it, and the track, when it is known here. */
  usual: { label: string; track: string | null };
  /** Offers to play nothing at all. */
  silence?: boolean;
}

/** One of the melodies of the app, with a button to hear it. */
export function MusicField({ help, value, onChange, usual, silence = false }: MusicFieldProps) {
  const t = useT();
  const audio = useAudio();
  const { worlds } = useLibrary().catalog;
  const [isPlaying, setIsPlaying] = useState(false);
  useEffect(() => () => audio.music(null), [audio]);

  const sounding = (track: string | null) => (track === NO_MUSIC ? null : (track ?? usual.track));
  const play = (track: string | null) => {
    audio.music(track);
    setIsPlaying(track !== null);
  };
  const nameOf = (track: string) => (track === 'home' ? t(S.zeroMelody) : track === 'calm' ? t(S.calmMelody) : t(worlds.find(({ id }) => id === track)?.name) || track);
  return (
    <div className="music-field">
      <SelectField
        label={t(S.music)}
        help={help}
        icon="music"
        value={value ?? ''}
        onChange={(track) => {
          onChange(track || null);
          if (isPlaying) play(sounding(track || null));
        }}
        options={[{ value: '', label: usual.label }, ...(silence ? [{ value: NO_MUSIC, label: t(S.noMusic) }] : []), ...MUSIC_TRACKS.map((track) => ({ value: track as string, label: nameOf(track) }))]}
      />
      <IconButton icon={isPlaying ? 'stop' : 'play'} variant="secondary" label={t(isPlaying ? S.stop : S.listen)} disabled={!isPlaying && !sounding(value)} onClick={() => play(isPlaying ? null : sounding(value))} />
    </div>
  );
}
