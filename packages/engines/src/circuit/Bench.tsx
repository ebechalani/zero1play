// The board with its studs, the shelf with the parts, and how fingers and keys move them.
import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { DragArea, DragPiece, DropTarget, PieceGap, usePress, useTargetView, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Paints } from './Paints.tsx';
import { RIM, shown, TILE_GAP, type Plan } from './layout.ts';
import { at, isConsumer, isSwitch, type Cell, type Kind, type Part, type Placed } from './parts.ts';
import { PartView } from './PartView.tsx';
import type { Result } from './solver.ts';
import { PARTS, S } from './strings.ts';

const SHELF = 'shelf';
const cellId = ({ x, y }: Cell) => `stud:${x}:${y}`;

export interface ShelfItem {
  id: string;
  part: Pick<Part, 'kind' | 'rot' | 'mark'>;
  /** It lies on the board, and its place stays free. */
  isAway?: boolean;
  /** There are plenty of these. */
  isCopy?: boolean;
  look?: 'hint' | 'aside';
}

export interface BenchProps extends Pick<StageProps, 'env' | 'api'> {
  plan: Plan;
  cols: number;
  rows: number;
  parts: readonly Placed[];
  result: Result;
  closed: readonly string[];
  /** Parts that are taken out to show what happens without them. */
  out?: readonly string[];
  isActive: boolean;
  /** Can be moved. */
  isLoose(part: Placed): boolean;
  /** Fixed, but it can be turned. */
  isTurnable(part: Placed): boolean;
  /** Null: every stud that is not taken by a fixed part. */
  places: readonly Cell[] | null;
  shelf: readonly ShelfItem[];
  chosen?: string | null;
  /** Studs that invite. */
  glowing: readonly Cell[];
  /** What belongs on a stud, shown like glass. */
  ghost?: Placed | null;
  /** A part on the board that wants to be touched. */
  wanted?: string | null;
  onTap(part: Placed): void;
  onTurn(part: Placed): void;
  /** Null: back to the shelf. */
  onMove(pieceId: string, cell: Cell | null): void;
  goal?: ReactNode;
  tools?: ReactNode;
}

const styleOf = ({ x, y, width, height }: { x: number; y: number; width: number; height: number }) => ({ left: x, top: y, width, height });

export function Bench(props: BenchProps) {
  const { env, api, plan, cols, rows, parts, result, closed, out = [], isActive, isLoose, isTurnable, places, shelf, chosen, glowing, ghost, wanted, onTap, onTurn, onMove, goal, tools } = props;
  const { t, n } = useLocale();
  const area = useRef<HTMLDivElement>(null);
  const { cell, turn } = plan;
  const onBoard = (id: string) => parts.find((part) => part.id === id);
  const spots = Array.from({ length: cols * rows }, (_, i): Cell => ({ x: i % cols, y: Math.floor(i / cols) }));
  const targets = (places ?? spots).filter((spot) => {
    const part = at(parts, spot);
    return !part || isLoose(part);
  });
  const boxOf = (spot: Cell): CSSProperties => {
    const { x, y } = shown(spot, rows, turn);
    return { left: (x + RIM) * cell, top: (y + RIM) * cell, width: cell, height: cell };
  };
  const has = (list: readonly Cell[], { x, y }: Cell) => list.some((other) => other.x === x && other.y === y);
  const label = (part: Placed) => labelOf(part, result, closed, { t, n });
  const view = (part: Placed) => <PartView part={part} turn={turn} tone={isLoose(part) ? 'orange' : 'blue'} reading={out.includes(part.id) ? undefined : result.readings.get(part.id)} isClosed={closed.includes(part.id)} isHot={result.hot.includes(part.id)} />;
  const looks = (part: Placed) => ({ 'data-id': part.id, 'data-turns': (isActive && isTurnable(part)) || undefined, 'data-chosen': part.id === chosen || undefined, 'data-wanted': part.id === wanted || undefined, 'data-out': out.includes(part.id) || undefined });

  const place = places?.length === 1 ? places[0] : null;
  const placeFor = (pieceId: string) => {
    const part = onBoard(pieceId);
    if (!part) return place ? cellId(place) : undefined;
    onTap(part);
    // The part stays where it is: a tap does something with it.
    return null;
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-piece], [data-part]');
    const part = onBoard(target?.dataset.piece ?? target?.dataset.part ?? '');
    if (event.key.startsWith('Arrow') && target?.dataset.part) return walk(event, target);
    if (!part || event.repeat || !isActive) return;
    if (event.key === 'r' || event.key === 'R') return onTurn(part);
    if ((event.key === 'Delete' || event.key === 'Backspace') && isLoose(part)) {
      event.preventDefault();
      onMove(part.id, null);
      area.current!.querySelector<HTMLElement>('.ci-shelf [data-piece][tabindex="0"]')?.focus();
    }
  };

  return (
    <DragArea
      env={{ ...env, paused: !isActive }}
      api={api}
      help={t(S.help)}
      placeFor={placeFor}
      onDrop={({ pieceId, targetId }) => {
        const [, x, y] = targetId.split(':').map(Number);
        onMove(pieceId, targetId === SHELF ? null : { x, y });
      }}
      onMiss={(pieceId) => onBoard(pieceId) && onMove(pieceId, null)}
      onKeyDown={key}
    >
      <Paints />
      {/* A circuit looks the same in every language. */}
      <div ref={area} className="ci-table" dir="ltr">
        <div className="ci-board" role="group" aria-label={t(S.board, { cols: n(plan.turn ? rows : cols), rows: n(plan.turn ? cols : rows) })} style={{ ...styleOf(plan.board), '--c': `${cell}px`, '--piece-w': `${cell}px` } as CSSProperties}>
          {spots.map((spot) => (
            <i key={cellId(spot)} className="ci-stud" style={boxOf(spot)} />
          ))}
          {parts
            .filter((part) => !isLoose(part))
            .map((part) => {
              const canPress = isSwitch(part.kind) || isTurnable(part);
              return canPress ? (
                <FixedButton key={part.id} part={part} label={label(part)} style={boxOf(part)} looks={looks(part)} disabled={!isActive} onPress={() => isActive && onTap(part)}>
                  {view(part)}
                </FixedButton>
              ) : (
                <div key={part.id} className="ci-fixed" role="img" aria-label={label(part)} style={boxOf(part)} {...looks(part)}>
                  {view(part)}
                </div>
              );
            })}
          {targets.map((spot) => {
            const part = at(parts, spot);
            const seen = shown(spot, rows, turn);
            return (
              <Stud key={cellId(spot)} cell={spot} label={t(S.stud, { x: n(seen.x + 1), y: n(seen.y + 1) })} style={boxOf(spot)} isGlowing={has(glowing, spot)} isEmpty={!part}>
                {ghost && has([ghost], spot) && !part && (
                  <span className="ci-ghost">
                    <PartView part={ghost} turn={turn} tone="orange" />
                  </span>
                )}
                {part && (
                  <DragPiece id={part.id} label={label(part)} everyTap>
                    <span className="ci-held" {...looks(part)}>
                      {view(part)}
                    </span>
                  </DragPiece>
                )}
              </Stud>
            );
          })}
        </div>
        {shelf.length > 0 && (
          <DropTarget id={SHELF} label={t(S.shelf)} role="group" aria-label={t(S.shelf)} accepts={(id) => onBoard(id) !== undefined} className="ci-shelf" style={{ ...styleOf(plan.shelf), '--piece-w': `${plan.shelf.tile}px` } as CSSProperties}>
            <i className="z1-stage-tray ci-tray" />
            <div className="ci-tiles" style={{ gridTemplateColumns: `repeat(${plan.shelf.cols}, ${plan.shelf.tile}px)`, gap: plan.shelf.tile * TILE_GAP }}>
              {shelf.map(({ id, part, isAway, isCopy, look }) =>
                isAway ? (
                  <PieceGap key={id} />
                ) : (
                  <DragPiece key={id} id={id} label={nameOf(part, { t, n })} copy={isCopy} disabled={look === 'aside' || env.reveal}>
                    <span className="ci-tile" data-look={look}>
                      <PartView part={part} tone="orange" />
                    </span>
                  </DragPiece>
                ),
              )}
            </div>
          </DropTarget>
        )}
        {goal}
        {tools}
      </div>
    </DragArea>
  );

  /** From a part that cannot be moved the arrow keys go on as well. */
  function walk(event: KeyboardEvent, from: HTMLElement) {
    event.preventDefault();
    const side = { ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowUp: [0, -1] }[event.key]!;
    const middle = (element: Element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return [x + width / 2, y + height / 2];
    };
    const [x, y] = middle(from);
    const others = [...area.current!.querySelectorAll<HTMLElement>('[data-piece][tabindex="0"], [data-part]')].flatMap((element) => {
      const [dx, dy] = [middle(element)[0] - x, middle(element)[1] - y];
      const [ahead, aside] = [dx * side[0] + dy * side[1], Math.abs(dx * side[1] + dy * side[0])];
      return ahead > 4 ? { element, away: ahead + 2 * aside } : [];
    });
    others.sort((a, b) => a.away - b.away)[0]?.element.focus({ preventScroll: true });
  }
}

interface StudProps {
  cell: Cell;
  label: string;
  style: CSSProperties;
  isGlowing: boolean;
  isEmpty: boolean;
  children: ReactNode;
}
function Stud({ cell, label, style, isGlowing, isEmpty, children }: StudProps) {
  const id = cellId(cell);
  const view = useTargetView(id);
  return (
    <DropTarget id={id} label={label} className="ci-place" style={style} data-glow={(isGlowing && view !== 'over') || undefined} data-empty={isEmpty || undefined}>
      <i className="ci-ring" />
      {children}
    </DropTarget>
  );
}

interface FixedButtonProps {
  part: Placed;
  label: string;
  style: CSSProperties;
  looks: object;
  disabled: boolean;
  onPress(): void;
  children: ReactNode;
}
const FixedButton = ({ part, label, style, looks, disabled, onPress, children }: FixedButtonProps) => (
  <button type="button" className="ci-fixed ci-press" data-part={part.id} aria-label={label} aria-disabled={disabled} style={style} {...looks} {...usePress(onPress)}>
    {children}
  </button>
);

type Words = Pick<ReturnType<typeof useLocale>, 't' | 'n'>;
export const nameOf = ({ kind, mark }: { kind: Kind; mark?: number }, { t, n }: Words) => (mark === undefined ? t(PARTS[kind]) : t(S.marked, { part: t(PARTS[kind]), mark: n(mark) }));
/** The name, and what it is doing. */
export function labelOf(part: Placed, { readings, hot }: Result, closed: readonly string[], words: Words): string {
  const { t } = words;
  const power = readings.get(part.id)?.power ?? 0;
  const state = (() => {
    if (part.kind === 'battery') return hot.includes(part.id) ? S.tired : null;
    if (isSwitch(part.kind)) return closed.includes(part.id) ? S.on : S.off;
    if (!isConsumer(part.kind)) return null;
    if (part.kind === 'motor') return power > 0 ? S.runs : S.still;
    if (part.kind === 'buzzer') return power > 0 ? S.sounds : S.still;
    return power === 0 ? S.dark : power > 0.8 ? S.bright : S.dim;
  })();
  return state ? t(S.state, { part: nameOf(part, words), state: t(state) }) : nameOf(part, words);
}
