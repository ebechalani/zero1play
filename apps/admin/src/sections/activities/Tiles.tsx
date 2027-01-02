import { memo, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { Icon } from '@zero1/art';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ActivityCover, engineIcon, WorldPicture } from '@zero1/player';
import { Badge } from '@zero1/ui';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { S as L } from '../library/strings.ts';
import type { Selection } from '../library/useSelection.ts';
import { COUNTED } from '../releases/kinds.ts';
import { R } from '../releases/strings.ts';
import { gamesIn, type Game } from '../worlds/games.ts';
import { hasNoHome } from './find.ts';
import { stepInGrid } from './grid.ts';
import type { Check } from './inspector/index.ts';
import { gameName, S } from './strings.ts';

interface TilesProps {
  games: readonly Game[];
  /** Every game there is, to tell the places on the paths. */
  all: readonly Game[];
  /** How many of them are on the page already. */
  count: number;
  /** In sections, each with its island. */
  byWorld: boolean;
  checks: ReadonlyMap<string, Check>;
  brought: ReadonlySet<string>;
  selection: Selection;
  /** The one that was opened last. It has the focus when somebody comes back. */
  start: string | null;
  onOpen(id: string): void;
}

/**
 * The games as covers. For the keyboard they are one stop: arrows go from tile to tile,
 * Space chooses, Shift with an arrow chooses on the way, Enter opens.
 */
export function Tiles({ games, all, count, byWorld, checks, brought, selection, start, onOpen }: TilesProps) {
  const { t, tn } = useLocale();
  const { worlds } = useLibrary().catalog;
  const list = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(start);
  const shown = games.slice(0, count);
  const active = shown.some(({ id }) => id === at) ? at : (shown[0]?.id ?? null);
  useEffect(() => {
    if (start) list.current!.querySelector<HTMLElement>('a[tabindex="0"]')?.focus({ preventScroll: true });
  }, []);

  /** Where each game stands on the path of its world. */
  const places = useMemo(() => new Map(worlds.flatMap(({ id }) => gamesIn(all, id).map((game, i) => [game.id, i + 1] as const))), [worlds, all]);
  const sections = useMemo(() => {
    if (!byWorld) return [{ world: null, games: shown, total: games.length }];
    const known = new Map(worlds.map((world) => [world.id, world]));
    const keyOf = ({ data }: Game) => (known.has(data.worldId ?? '') ? data.worldId! : '');
    const totals = new Map<string, number>();
    for (const game of games) totals.set(keyOf(game), (totals.get(keyOf(game)) ?? 0) + 1);
    return [...new Set(shown.map(keyOf))].map((key) => ({ world: known.get(key) ?? null, games: shown.filter((game) => keyOf(game) === key), total: totals.get(key)! }));
  }, [byWorld, games, count, worlds]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const tiles = [...list.current!.querySelectorAll<HTMLElement>('.game-tile > a')];
    const index = tiles.indexOf(event.target as HTMLElement);
    if (index === -1) return;
    const next = stepInGrid(tiles, index, event.key);
    const idOf = (tile: number) => shown.length > tile ? tiles[tile].dataset.id! : '';
    if (next !== null) {
      if (event.shiftKey) for (const id of [idOf(index), idOf(next)]) if (!selection.chosen.has(id)) selection.toggle(id);
      tiles[next].focus({ preventScroll: true });
      tiles[next].parentElement!.scrollIntoView({ block: 'nearest' });
    } else if (event.key === ' ') selection.toggle(idOf(index), event.shiftKey);
    else if (event.key === 'a' && (event.ctrlKey || event.metaKey)) selection.set(games.map(({ id }) => id));
    else if (event.key === 'Escape' && selection.chosen.size > 0) selection.set([]);
    else return;
    event.preventDefault();
  };

  return (
    <div ref={list} className="games-shelves" onKeyDown={onKeyDown}>
      {sections.map(({ world, games: some, total }) => (
        <section key={world?.id ?? ''} aria-label={byWorld ? t(world?.name) || t(S.noWorld) : undefined}>
          {byWorld && (
            <h2>
              {world && (
                <span aria-hidden>
                  <WorldPicture world={world} still />
                </span>
              )}
              {t(world?.name) || t(S.noWorld)}
              <small>{tn(COUNTED.activity, total)}</small>
            </h2>
          )}
          <ul className="games-tiles">
            {some.map((game) => (
              <Tile
                key={game.id}
                game={game}
                place={byWorld && world ? places.get(game.id) : undefined}
                check={checks.get(game.id)}
                isHomeless={hasNoHome(game, brought)}
                isChosen={selection.chosen.has(game.id)}
                isActive={game.id === active}
                onTick={selection.toggle}
                onReach={setAt}
                onOpen={onOpen}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

interface TileProps {
  game: Game;
  /** On the path of its world, counted from 1. */
  place: number | undefined;
  check: Check | undefined;
  /** Ready, but nobody gets it. */
  isHomeless: boolean;
  isChosen: boolean;
  /** The one tile that Tab stops at. */
  isActive: boolean;
  onTick: Selection['toggle'];
  onReach(id: string): void;
  onOpen(id: string): void;
}

const Tile = memo(function Tile({ game, place, check, isHomeless, isChosen, isActive, onTick, onReach, onOpen }: TileProps) {
  const { t, n } = useLocale();
  const library = useLibrary();
  const { id, data, status } = game;
  const title = t(data.title) || t(R.untitled);
  const problems = [
    ...(check?.drafts.map((one) => t(S.draftPicture, { name: t(library.resource(one)?.name) || one })) ?? []),
    ...(check?.issues.map(({ message }) => t(message)) ?? []),
    ...(isHomeless ? [t(S.noHome)] : []),
  ];
  const onClick = (event: MouseEvent) => {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey) return onOpen(id);
    event.preventDefault();
    onTick(id, event.shiftKey);
  };
  return (
    <li className="game-tile" data-chosen={isChosen || undefined}>
      <a className="game-tile-card" href={`#/activities/${encodeURIComponent(id)}`} data-id={id} draggable={false} tabIndex={isActive ? 0 : -1} aria-keyshortcuts="Space" onClick={onClick} onFocus={() => onReach(id)}>
        <ActivityCover activity={data} plain />
        <strong>
          {place !== undefined && <i>{n(place)}</i>}
          <span>{title}</span>
        </strong>
        <span className="game-tile-kind">
          <Icon name={data.mastery ? 'trophy' : engineIcon(data.engine.id)} />
          {t(data.mastery ? S.challengeShort : gameName(data.engine.id))}
          {data.isNew && <Badge tone="pink">{t(S.newShort)}</Badge>}
        </span>
        {problems.length > 0 && <span className="sr-only">{problems.join(' ')}</span>}
      </a>
      <label className="game-tick">
        <input type="checkbox" className="z1-check" tabIndex={-1} aria-label={t(L.choose, { name: title })} checked={isChosen} onChange={(event) => onTick(id, (event.nativeEvent as globalThis.MouseEvent).shiftKey)} />
      </label>
      {status !== 'published' && <StatusBadge status={status} />}
      {problems.length > 0 && (
        <span className="game-tile-problem" title={problems.join('\n')} aria-hidden>
          <Icon name="warning" />
        </span>
      )}
    </li>
  );
});
