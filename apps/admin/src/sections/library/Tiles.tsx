import { memo, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { Icon, Mascot } from '@zero1/art';
import { LANG_INFO, LANGS, type Resource } from '@zero1/core';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { useCategoryName } from './CategoryField.tsx';
import { gapsOf, isNeeded, type Gap, type Thing } from './find.ts';
import { shelf } from './shelf.ts';
import { GAP_NAMES, S } from './strings.ts';
import type { Selection } from './useSelection.ts';

interface TilesProps {
  things: readonly Thing[];
  /** How many of them are on the page already. */
  count: number;
  selection: Selection;
  /** The one that was opened last. It has the focus when somebody comes back. */
  start: string | null;
}

/**
 * The library as a shelf of toys. For the keyboard it is one stop: arrows go from tile to
 * tile, Space chooses, Shift with an arrow chooses on the way, Enter opens.
 */
export function Tiles({ things, count, selection, start }: TilesProps) {
  const { t, dir } = useLocale();
  const { categories } = useLibrary().catalog;
  const list = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(start);
  const nameOf = useCategoryName();
  const known = new Set(categories.map(({ id }) => id));
  const shown = things.slice(0, count);
  const active = shown.some(({ id }) => id === at) ? at : (shown[0]?.id ?? null);
  useEffect(() => {
    if (start) list.current!.querySelector<HTMLElement>('a[tabindex="0"]')?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const tiles = [...list.current!.children] as HTMLElement[];
    const index = tiles.findIndex((tile) => tile.contains(event.target as Node));
    if (index === -1) return;
    const inRow = tiles.findIndex((tile) => tile.offsetTop !== tiles[0].offsetTop);
    const columns = inRow === -1 ? tiles.length : inRow;
    const forward = dir === 'ltr' ? 1 : -1;
    const steps: Partial<Record<string, number>> = { ArrowRight: forward, ArrowLeft: -forward, ArrowDown: columns, ArrowUp: -columns, Home: -index, End: tiles.length - 1 - index };
    const step = steps[event.key];
    if (step !== undefined) {
      const next = tiles[index + step];
      if (next) {
        const id = things[index + step].id;
        if (event.shiftKey) {
          if (!selection.chosen.has(things[index].id)) selection.toggle(things[index].id);
          if (!selection.chosen.has(id)) selection.toggle(id);
        }
        next.querySelector('a')!.focus({ preventScroll: true });
        next.scrollIntoView({ block: 'nearest' });
      }
    } else if (event.key === ' ') selection.toggle(things[index].id, event.shiftKey);
    else if (event.key === 'a' && (event.ctrlKey || event.metaKey)) selection.set(things.map(({ id }) => id));
    else if (event.key === 'Escape' && selection.chosen.size > 0) selection.set([]);
    else return;
    event.preventDefault();
  };

  return (
    <ul ref={list} className="library-tiles" onKeyDown={onKeyDown}>
      {shown.map((thing) => (
        <Tile
          key={thing.id}
          thing={thing}
          place={nameOf(thing.data) ?? t(S.noCategory)}
          gaps={gapsOf(thing.data, known).filter(isNeeded).join()}
          isChosen={selection.chosen.has(thing.id)}
          isActive={thing.id === active}
          onTick={selection.toggle}
          onReach={setAt}
        />
      ))}
    </ul>
  );
}

interface TileProps {
  thing: Thing;
  place: string;
  /** What it needs before it can go out, as one text, so that nothing is drawn again for an equal list. */
  gaps: string;
  isChosen: boolean;
  /** The one tile that Tab stops at. */
  isActive: boolean;
  onTick: Selection['toggle'];
  onReach(id: string): void;
}

const Tile = memo(function Tile({ thing, place, gaps, isChosen, isActive, onTick, onReach }: TileProps) {
  const { t, listOf } = useLocale();
  const { id, data, status } = thing;
  const name = t(data.name) || id;
  const missing = gaps ? (gaps.split(',') as Gap[]) : [];
  const onClick = (event: MouseEvent) => {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey) return void (shelf.last = id);
    event.preventDefault();
    onTick(id, event.shiftKey);
  };
  return (
    <li className="library-tile" data-chosen={isChosen || undefined}>
      <a href={`#/library/${encodeURIComponent(id)}`} draggable={false} tabIndex={isActive ? 0 : -1} aria-keyshortcuts="Space" onClick={onClick} onFocus={() => onReach(id)}>
        <span className="library-tile-look" data-kind={data.kind}>
          <Look resource={data} />
        </span>
        <strong>{name}</strong>
        <span className="library-tile-place" data-missing={missing.includes('category') || undefined}>
          {place}
        </span>
        {missing.length > 0 && <span className="sr-only">{listOf(missing.map((gap) => t(GAP_NAMES[gap])))}</span>}
      </a>
      <label className="library-tick">
        <input type="checkbox" className="z1-check" tabIndex={-1} aria-label={t(S.choose, { name })} checked={isChosen} onChange={(event) => onTick(id, (event.nativeEvent as globalThis.MouseEvent).shiftKey)} />
      </label>
      {status !== 'published' && <StatusBadge status={status} />}
      <Marks missing={missing} />
    </li>
  );
});

/** What is not there yet: a dashed sign for each language without a name, and for the rights. */
function Marks({ missing }: { missing: readonly Gap[] }) {
  const { t } = useLocale();
  const langs = LANGS.filter((lang) => missing.includes(`name-${lang}`));
  const noRights = missing.includes('rights');
  if (langs.length === 0 && !noRights) return null;
  return (
    <span className="library-marks" aria-hidden>
      {langs.map((lang) => (
        <span key={lang} title={t(GAP_NAMES[`name-${lang}`])}>
          {LANG_INFO[lang].shortName}
        </span>
      ))}
      {noRights && (
        <span title={t(GAP_NAMES.rights)}>
          <Icon name="shield" />
        </span>
      )}
    </span>
  );
}

/** A picture, or a sign for what cannot be seen. */
export function Look({ resource }: { resource: Resource }) {
  if (resource.rig) return <Mascot who={resource.rig} still />;
  if (resource.kind === 'sound' && !resource.image) return <Icon name="waveform" className="library-sign" />;
  if (resource.kind === 'video' && !resource.image) return <Icon name="video" className="library-sign" />;
  return <Picture resource={resource} still alt="" />;
}
