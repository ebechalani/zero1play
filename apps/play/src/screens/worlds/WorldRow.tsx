import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import type { PackSummary, World } from '@zero1/core';
import { useLocale, type Translatable } from '@zero1/i18n';
import { WorldPicture } from '@zero1/player';
import { useApp } from '@zero1/runtime';
import { useSpeak } from '../../app/sound.ts';
import { PackCover } from '../packs/PackBox.tsx';
import type { Place } from './place.ts';
import { K, S } from './strings.ts';

/** A world, a pack, what is new, a group, or nothing of that for all the games. */
type Where = Pick<Place, 'worldId' | 'packId' | 'isNew' | 'group'>;
const ANYWHERE: Where = { worldId: '', packId: '', isNew: false, group: '' };

interface WorldRowProps {
  worlds: World[];
  /** What was downloaded stands behind the islands. */
  packs: PackSummary[];
  /** Whether there are games with the sign "New". */
  hasNew: boolean;
  value: Where;
  onChange(where: Where): void;
}

/** All worlds and packs as a row of pictures. Who cannot read yet chooses by the picture, and hears the name. */
export function WorldRow({ worlds, packs, hasNew, value, onChange }: WorldRowProps) {
  const { audio } = useApp();
  const speak = useSpeak();
  const { t } = useLocale();
  const row = useRef<HTMLDivElement>(null);
  // Where the row is longer than the screen, the chosen picture comes to the middle.
  const isFirst = useRef(true);
  useLayoutEffect(() => {
    const isCalm = isFirst.current || document.documentElement.dataset.motion === 'reduced';
    row.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: isCalm ? 'instant' : 'smooth' });
    isFirst.current = false;
  }, [value.worldId, value.packId, value.isNew, value.group]);
  const button = (name: Translatable, place: Partial<Where>) => {
    const where = { ...ANYWHERE, ...place };
    return {
      type: 'button' as const,
      'aria-pressed': where.worldId === value.worldId && where.packId === value.packId && where.isNew === value.isNew && where.group === value.group,
      onClick: () => {
        audio.sfx('tap');
        void speak(name);
        onChange(where);
      },
    };
  };
  return (
    <div className="browse-worlds" role="group" aria-label={t(S.worlds)} ref={row}>
      <button {...button(K.allGames, ANYWHERE)}>
        <span className="browse-all">
          <Icon name="grid" />
        </span>
        <span>{t(K.allGames)}</span>
      </button>
      {hasNew && (
        <button {...button(K.newGames, { isNew: true })}>
          <span className="browse-all browse-new">
            <Icon name="sparkles" />
          </span>
          <span>{t(K.newGames)}</span>
        </button>
      )}
      {worlds.map((world) => (
        <button key={world.id} {...button(world.name, { worldId: world.id })} style={{ '--world': world.palette.primary } as CSSProperties}>
          <WorldPicture world={world} still />
          <span>{t(world.name)}</span>
        </button>
      ))}
      {packs.map((pack) => (
        <button key={pack.id} {...button(pack.name, { packId: pack.id })} style={{ '--pack': pack.color } as CSSProperties}>
          <span className="browse-pack">
            <PackCover summary={pack} />
          </span>
          <span>{t(pack.name)}</span>
        </button>
      ))}
    </div>
  );
}
