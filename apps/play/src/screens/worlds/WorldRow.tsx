import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import type { World } from '@zero1/core';
import { useLocale, type Translatable } from '@zero1/i18n';
import { WorldPicture } from '@zero1/player';
import { useApp } from '@zero1/runtime';
import { useSpeak } from '../../app/sound.ts';
import { K, S } from './strings.ts';

interface WorldRowProps {
  worlds: World[];
  /** Empty for all of them. */
  value: string;
  onChange(worldId: string): void;
}

/** All worlds as a row of pictures. Who cannot read yet chooses by the picture, and hears the name. */
export function WorldRow({ worlds, value, onChange }: WorldRowProps) {
  const { audio } = useApp();
  const speak = useSpeak();
  const { t } = useLocale();
  const row = useRef<HTMLDivElement>(null);
  // Where the row is longer than the screen, the chosen world comes to the middle.
  const isFirst = useRef(true);
  useLayoutEffect(() => {
    const isCalm = isFirst.current || document.documentElement.dataset.motion === 'reduced';
    row.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: isCalm ? 'instant' : 'smooth' });
    isFirst.current = false;
  }, [value]);
  const button = (id: string, name: Translatable) => ({
    type: 'button' as const,
    'aria-pressed': id === value,
    onClick: () => {
      audio.sfx('tap');
      void speak(name);
      onChange(id);
    },
  });
  return (
    <div className="browse-worlds" role="group" aria-label={t(S.world)} ref={row}>
      <button {...button('', K.allGames)}>
        <span className="browse-all">
          <Icon name="grid" />
        </span>
        <span>{t(K.allGames)}</span>
      </button>
      {worlds.map((world) => (
        <button key={world.id} {...button(world.id, world.name)} style={{ '--world': world.palette.primary } as CSSProperties}>
          <WorldPicture world={world} still />
          <span>{t(world.name)}</span>
        </button>
      ))}
    </div>
  );
}
