import type { CSSProperties } from 'react';
import { Caption, DragPiece, DropTarget, Tile, useIsAsking } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { BUTTON_GAP, BUTTON_LIP, commandRoom, PLAY, type StagePlan } from './layout.ts';
import type { NewBead } from './program.ts';
import { OrderMark } from './OrderMark.tsx';
import { COMMANDS, S } from './strings.ts';
import { isStoneOrder, type StoneOrder } from './wheel.ts';

/** The shelf of the wheel has two orders more. */
type ShelfBead = NewBead | StoneOrder;

const NEW = 'new:';
/** The id that a command has on the shelf, and the command of such an id. Null: this is a bead on the string. */
export const pieceOf = (type: ShelfBead) => `${NEW}${type}`;
export const newBeadOf = (pieceId: string) => (pieceId.startsWith(NEW) ? (pieceId.slice(NEW.length) as NewBead) : null);

export const SHELF = 'shelf';
/** How much of the gap to its neighbours the tray may take, on every side. */
const TRAY = 0.45;

/** The commands in one, two or more columns, as areas of a grid. In every language left is on the left, and up is above down. */
const ARROWS = [['up', 'left', 'right', 'down', 'repeat'], ['up down', 'left right', 'repeat repeat'], ['. up repeat', 'left down right'], ['left up down right', '. repeat repeat .'], ['left up down right repeat']];
const TURNS = [['ahead', 'left', 'right', 'repeat'], ['ahead repeat', 'left right'], ['left ahead right', '. repeat .'], ['left ahead right repeat']];
const STONES = [['ahead', 'left', 'right', 'stoneleft', 'stoneright'], ['ahead ahead', 'left right', 'stoneleft stoneright'], ['left ahead right', 'stoneleft . stoneright'], ['left stoneleft stoneright right', '. ahead ahead .'], ['left stoneleft ahead stoneright right']];
const AREAS: Record<ShelfBead, string> = { 'stone-left': 'stoneleft', 'stone-right': 'stoneright', 'go-up': 'up', 'go-down': 'down', 'go-left': 'left', 'go-right': 'right', forward: 'ahead', 'turn-left': 'left', 'turn-right': 'right', repeat: 'repeat' };

interface ShelfProps {
  plan: StagePlan;
  commands: readonly ShelfBead[];
  words: boolean;
  /** The command that belongs on the string next. */
  wanted: ShelfBead | null;
  /** The string has no room for another bead. */
  full: boolean;
  still: boolean;
}

/** The commands to choose from. A bead that is dropped here leaves the string. */
export function Shelf({ plan, commands, words, wanted, full, still }: ShelfProps) {
  const { t } = useLocale();
  const isAsking = useIsAsking();
  const { palette: room, tile, tileCols: cols } = plan;
  const { width: column, height: row, word } = commandRoom(tile, words);
  const areas = (commands.some(isStoneOrder) ? STONES : commands.includes('forward') ? TURNS : ARROWS)[cols - 1].slice(0, Math.ceil(commands.length / cols));
  // Without a ring beside it, "forward" stands in the middle above both turns.
  if (!commands.includes('repeat') && areas[0] === 'ahead repeat') areas[0] = 'ahead ahead';
  const [width, height] = [cols * column, areas.length * row];
  /** A command takes the place of the bead that the hint marks, or of the one in hand. That needs no room. */
  const isClosed = (type: ShelfBead) => full && type !== wanted && !(isAsking && type !== 'repeat');
  return (
    <DropTarget
      id={SHELF}
      label={t(S.shelf)}
      role="group"
      aria-label={t(S.shelf)}
      accepts={(pieceId) => newBeadOf(pieceId) === null}
      className="rg-shelf"
      style={
        {
          insetInlineStart: room.x + (room.width - width) / 2,
          top: room.y + (room.height - height) / 2,
          '--piece-w': `${tile}px`,
          '--air': `${plan.gap * TRAY}px`,
          '--column': `${column}px`,
          '--row': `${row}px`,
        } as CSSProperties
      }
    >
      <i className="z1-stage-tray rg-tray" />
      <div className="rg-commands" dir="ltr" style={{ gridTemplateAreas: areas.map((line) => `"${line}"`).join(' '), gridAutoColumns: column, gridAutoRows: row }}>
        {commands.map((type) => {
          const { name, short, paint } = COMMANDS[type];
          return (
            <div key={type} className="rg-command" style={{ gridArea: AREAS[type] }}>
              <DragPiece id={pieceOf(type)} label={t(name)} copy disabled={still || isClosed(type)}>
                <Tile paint={paint} state={type === wanted ? 'hint' : isClosed(type) ? 'disabled' : 'idle'}>
                  <OrderMark type={type} />
                </Tile>
              </DragPiece>
              {words && <Caption style={{ fontSize: word }}>{t(short)}</Caption>}
            </div>
          );
        })}
      </div>
    </DropTarget>
  );
}

interface ButtonsProps {
  plan: StagePlan;
  walking: boolean;
  canUndo: boolean;
  canClear: boolean;
  canRun: boolean;
  /** Everything is ready to start. */
  glowing: boolean;
  /** Before one of them does something. */
  onTouch(): void;
  onUndo(): void;
  onClear(): void;
  onStep(): void;
  onPlay(): void;
}

export function Buttons({ plan, walking, canUndo, canClear, canRun, glowing, onTouch, onUndo, onClear, onStep, onPlay }: ButtonsProps) {
  const { t } = useLocale();
  const { buttons: room, button: size, buttonShape: shape } = plan;
  const style = (px: number) => ({ '--cap': `${Math.round(px)}px`, '--lip': `${Math.round(px * BUTTON_LIP)}px` }) as CSSProperties;
  return (
    <div className="rg-buttons" data-shape={shape} onClickCapture={onTouch} style={{ insetInlineStart: room.x, top: room.y, width: room.width, height: room.height, '--gap': `${size * BUTTON_GAP}px` } as CSSProperties}>
      <RoundButton icon="undo" color="white" label={t(S.undo)} disabled={!canUndo} onClick={onUndo} style={style(size)} />
      <RoundButton icon="trash" color="white" label={t(S.clear)} disabled={!canClear} onClick={onClear} style={style(size)} />
      <RoundButton icon="skip" color="white" label={t(S.step)} disabled={!canRun} onClick={onStep} style={style(size)} />
      <RoundButton
        icon={walking ? 'stop' : 'play'}
        color={walking ? 'orange' : 'leaf'}
        label={t(walking ? S.stop : S.play)}
        disabled={!canRun && !walking}
        onClick={onPlay}
        style={style(size * PLAY)}
        className="rg-play"
        data-glow={glowing || undefined}
      />
    </div>
  );
}
