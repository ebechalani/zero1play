import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Icon } from '@zero1/art';
import type { World } from '@zero1/core';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { LocaleProvider, useLocale } from '@zero1/i18n';
import { Button, IconButton, Segmented, Toggle } from '@zero1/ui';
import { Stage } from '../themes/Stage.tsx';
import { CLASSROOM, type Game } from './games.ts';
import { layoutOf, MARGIN, onPicture, onScreen, pagesOn, reachOf, SCREENS, SCREEN_IDS, shownAt, whatIsAt, type Layout, type Point, type ScreenId } from './layout.ts';
import { S } from './strings.ts';
import { WorldScene } from './WorldScene.tsx';

export type Find = World['surprises'][number];

/** The picture that all measures refer to, before one is chosen. */
const PLAIN = { width: 1600, height: 900 };
export function useWorldPicture(world: World) {
  const { width, height } = useLibrary().resource(world.backgroundId ?? '')?.image ?? {};
  return width && height ? { width, height } : PLAIN;
}

interface BoardProps {
  world: World;
  /** What children find on the path. */
  games: readonly Game[];
  chosen: string | null;
  onChoose(id: string): void;
  onMove(id: string, spot: Point): void;
  /** Somebody touched the picture where nothing is hidden yet. */
  onHide(spot: Point): void;
  /** There is no picture yet, and somebody wants one. */
  onBackground(): void;
}

/** The world on the screens of children. What is hidden in it can be dragged around. */
export function Board({ world, games, chosen, onChoose, onMove, onHide, onBackground }: BoardProps) {
  const { t, n, lang, dir } = useLocale();
  const [screenId, setScreenId] = useState<ScreenId>('computer');
  const [wantedPage, setPage] = useState(0);
  const [isFirstVisit, setIsFirstVisit] = useState(false);
  const picture = useWorldPicture(world);
  const screen = SCREENS[screenId];
  const isClassroom = world.id === CLASSROOM;
  const pages = isClassroom ? 1 : pagesOn(screen, games.length);
  const page = Math.min(wantedPage, pages - 1);
  const layout = layoutOf(screen, games.length, page, dir === 'rtl');
  const hidden = isFirstVisit ? shownAt(layout, picture, world.surprises) : null;
  return (
    <div className="stage-place">
      <div className="stage-tools">
        <Segmented hideLabel label={t(S.screen)} value={screenId} onChange={setScreenId} options={SCREEN_IDS.map((id) => ({ value: id, label: t(S[id]) }))} />
        {!isClassroom && <Toggle label={t(S.asChild)} checked={isFirstVisit} onChange={setIsFirstVisit} />}
      </div>
      <Stage
        screen={screen}
        className="board"
        over={(scale) =>
          !world.backgroundId ? (
            <div className="board-empty">
              <Button variant="primary" icon="image" onClick={onBackground}>
                {t(S.noPicture)}
              </Button>
            </div>
          ) : (
            !isFirstVisit && !isClassroom && <Spots {...{ world, layout, picture, scale, chosen, onChoose, onMove, onHide }} />
          )
        }
      >
        {/* Children read Arabic with all its vowel marks. */}
        <LocaleProvider lang={lang} tashkeel>
          <WorldScene world={world} games={games} layout={layout} hidden={hidden} />
        </LocaleProvider>
      </Stage>
      {pages > 1 && (
        <div className="stage-tools">
          <IconButton icon="previous" label={t(S.previousPart)} disabled={page === 0} onClick={() => setPage(page - 1)} />
          <span role="status">{t(S.part, { n: n(page + 1), count: n(pages) })}</span>
          <IconButton icon="next" label={t(S.nextPart)} disabled={page === pages - 1} onClick={() => setPage(page + 1)} />
        </div>
      )}
    </div>
  );
}

interface SpotsProps extends Pick<BoardProps, 'world' | 'chosen' | 'onChoose' | 'onMove' | 'onHide'> {
  layout: Layout;
  picture: { width: number; height: number };
  scale: number;
}

/** What is hidden, in the place where somebody put it, with a line to where the app shows it. */
function Spots({ world, layout, picture, scale, chosen, onChoose, onMove, onHide }: SpotsProps) {
  const { t, n } = useLocale();
  const library = useLibrary();
  const [drag, setDrag] = useState<{ id: string; spot: Point; from: Point } | null>(null);
  const [message, setMessage] = useState('');
  const finds = world.surprises.map((find) => (find.id === drag?.id ? { ...find, ...drag.spot } : find));
  const shown = shownAt(layout, picture, finds);
  const { path, points } = layout;

  const pointOf = (event: PointerEvent): Point => {
    const box = event.currentTarget.closest('.board')!.getBoundingClientRect();
    return { x: (event.clientX - box.left) / scale, y: (event.clientY - box.top) / scale };
  };
  const grab = (event: PointerEvent, find: Find) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    onChoose(find.id);
    const [at, now] = [pointOf(event), onScreen(layout, picture, find)];
    setDrag({ id: find.id, spot: { x: find.x, y: find.y }, from: { x: now.x - at.x, y: now.y - at.y } });
  };
  const pull = (event: PointerEvent) => {
    if (!drag) return;
    const at = pointOf(event);
    setDrag({ ...drag, spot: onPicture(layout, picture, { x: at.x + drag.from.x, y: at.y + drag.from.y }) });
  };
  const drop = () => {
    if (!drag) return;
    const before = world.surprises.find(({ id }) => id === drag.id);
    if (before && (before.x !== drag.spot.x || before.y !== drag.spot.y)) onMove(drag.id, drag.spot);
    setDrag(null);
  };
  const press = (event: KeyboardEvent, find: Find) => {
    const [x, y] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key] ?? [0, 0];
    if (x === 0 && y === 0) return;
    event.preventDefault();
    const step = event.shiftKey ? 80 : 16;
    const now = onScreen(layout, picture, find);
    const spot = onPicture(layout, picture, { x: now.x + x * step, y: now.y + y * step });
    onChoose(find.id);
    onMove(find.id, spot);
    setMessage(t(S.place, { x: n(Math.round(spot.x * 100)), y: n(Math.round(spot.y * 100)) }));
  };

  return (
    <div className="board-spots" data-dragging={drag !== null || undefined} onPointerDown={(event) => event.target === event.currentTarget && event.button === 0 && onHide(onPicture(layout, picture, pointOf(event)))}>
      <svg viewBox={`0 0 ${layout.screen.width} ${layout.screen.height}`} aria-hidden>
        <g className="board-zones">
          <rect x={path.left + MARGIN / 2} y={path.top + MARGIN / 2} width={path.width - MARGIN} height={path.height - MARGIN} rx={MARGIN} />
          {points.map(({ x, y }) => (
            <circle key={x} cx={x} cy={y} r={reachOf(layout) - 30} />
          ))}
        </g>
        {finds.map((find, i) => {
          const from = onScreen(layout, picture, find);
          return find.id === chosen && Math.hypot(from.x - shown[i].x, from.y - shown[i].y) > 60 && <path key={find.id} d={`M${from.x} ${from.y}L${shown[i].x} ${shown[i].y}`} />;
        })}
      </svg>
      {finds.map((find, i) => {
        const from = onScreen(layout, picture, find);
        if (find.id !== chosen || Math.hypot(from.x - shown[i].x, from.y - shown[i].y) <= 60) return null;
        return (
          <span key={find.id} className="board-shown" title={t(S.shownHere)} style={{ left: shown[i].x * scale, top: shown[i].y * scale, width: 72 * scale }}>
            <Picture resource={library.resource(find.resourceId)} silhouette still alt="" />
          </span>
        );
      })}
      {finds.map((find, i) => {
        const resource = library.resource(find.resourceId);
        const { x, y } = onScreen(layout, picture, find);
        const isMoved = whatIsAt(layout, picture, find, finds.slice(0, i)) !== null;
        return (
          <button
            key={find.id}
            type="button"
            className="board-spot"
            data-chosen={find.id === chosen || undefined}
            data-dragged={find.id === drag?.id || undefined}
            aria-label={t(S.marker, { name: t(resource?.name) || t(S.lostThing) })}
            aria-pressed={find.id === chosen}
            style={{ left: x * scale, top: y * scale, width: Math.max(36, 84 * scale) }}
            onPointerDown={(event) => grab(event, find)}
            onPointerMove={pull}
            onPointerUp={drop}
            onPointerCancel={() => setDrag(null)}
            onKeyDown={(event) => press(event, find)}
            onClick={() => onChoose(find.id)}
          >
            <Picture resource={resource} still alt="" />
            {isMoved && <Icon name="info" />}
          </button>
        );
      })}
      <span className="sr-only" role="status">
        {message}
      </span>
    </div>
  );
}
