import { useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { Drawing, Icon, type IconName } from '@zero1/art';
import { usePress, useStageSize, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ToyButton, type ToyColor } from '@zero1/ui';
import { PAD, planTable, type Room, type Shelf } from './layout.ts';
import type { PaperKind } from './logic.ts';
import './paint.css';
import { S } from './strings.ts';
import type { Finish } from './useFinish.ts';

/** A crayon, a pot, a tool, a stamp or a wheel: something that can be taken. */
export interface Thing {
  id: string;
  label: string;
  /** A drawing, or anything else. */
  look: string | ReactNode;
  isTaken: boolean;
  onTake(): void;
}
export interface Command {
  id: string;
  label: string;
  look: IconName | { art: ReactNode };
  color?: ToyColor;
  isOff?: boolean;
  onPress(): void;
}

export interface TableProps {
  env: StageEnv;
  /** Colours, or stamps in their place. */
  tray: Thing[];
  /** Crayons and pots stand in wood, stamps lie on it. */
  trayKind: 'crayons' | 'pots' | 'stamps';
  trayLabel: string;
  tools: Thing[];
  toolsLabel: string;
  commands: Command[];
  /** Somebody painted something. */
  isMade: boolean;
  finish: Finish;
  /** Width of the sheet divided by its height. */
  aspect?: number;
  isRound?: boolean;
  paper: PaperKind;
  /** Lies on the sheet, below the paint. */
  scene?: ReactNode;
  children: ReactNode;
}

const [LEFT, RIGHT] = [-1.4, 1.4].map((turn) => ({ transform: `rotate(${turn}deg) scale(1.01)` }));
const NUDGE = [{ transform: 'none' }, LEFT, RIGHT, LEFT, RIGHT, { transform: 'none' }];

const placed = ({ x, y, width, height }: Room) => ({ insetInlineStart: x, top: y, width, height });

/** The place where painters work: a sheet of paper, and around it colours, tools and buttons. */
export function Table({ env, tray, trayKind, trayLabel, tools, toolsLabel, commands, isMade, finish, aspect, isRound = false, paper, scene, children }: TableProps) {
  const { t } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const now = useStageSize(stage);
  // What is hidden for a moment has no size. The sheet stays, or the painting would be gone.
  const known = useRef(now);
  if (now.width > 0) known.current = now;
  const { width, height } = known.current;
  // The number of colours stays the same while stamps lie in their place.
  const room = useRef(tray.length);
  room.current = Math.max(room.current, tray.length);
  const count = room.current;
  const plan = useMemo(
    () => (width > 0 ? planTable(width, height, { tray: count, tools: tools.length, buttons: commands.length + 1, aspect, scale: env.scale }) : null),
    [width, height, count, tools.length, commands.length, aspect, env.scale],
  );
  const { isFramed, tooEarly } = finish;
  // A wrong moment for "ready": the empty sheet asks for attention.
  useEffect(() => {
    if (tooEarly > 0 && !env.reducedMotion) sheet.current?.animate(NUDGE, { duration: 520 / env.speed, easing: 'ease-in-out' });
  }, [tooEarly, env.reducedMotion, env.speed]);
  // The last step is taken back, and its button goes to sleep: whoever works with keys paints on from the sheet.
  useLayoutEffect(() => {
    const active = document.activeElement;
    if (active instanceof HTMLButtonElement && active.disabled && stage.current?.contains(active)) sheet.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  });
  return (
    <div ref={stage} className="pt-stage" data-framed={isFramed || undefined} style={{ '--z1-speed': env.speed } as CSSProperties}>
      {plan && (
        <>
          <div ref={sheet} className="pt-sheet" data-round={isRound || undefined} data-nudge={tooEarly > 0 || undefined} style={placed(plan.sheet)}>
            <i className="pt-frame" aria-hidden />
            <div className="pt-paper" data-paper={paper}>
              {scene}
              {children}
            </div>
          </div>
          <Things shelf={plan.tray} things={tray} label={trayLabel} kind={trayKind} isOff={isFramed} />
          {plan.tools && <Things shelf={plan.tools} things={tools} label={toolsLabel} kind="tools" isOff={isFramed} />}
          <div className="pt-buttons" role="group" aria-label={t(S.buttons)} data-column={plan.buttons.isColumn || undefined} style={shelfStyle(plan.buttons)}>
            {commands.map((command) => (
              <CommandButton key={command.id} {...command} isOff={command.isOff || isFramed} />
            ))}
            <CommandButton id="done" label={t(S.done)} look="check" color={isMade ? 'leaf' : 'white'} glows={isMade && !isFramed} onPress={() => finish.finish(sheet.current)} />
          </div>
        </>
      )}
    </div>
  );
}

function shelfStyle(shelf: Shelf): CSSProperties {
  const { isColumn, lines, along, across } = shelf;
  const [line, thing] = [`repeat(${lines}, ${across}px)`, `${along}px`];
  // Lines fill up one after the other, whichever way they run.
  const grid: CSSProperties = isColumn ? { gridTemplateColumns: line, gridAutoRows: thing } : { gridTemplateRows: line, gridAutoColumns: thing, gridAutoFlow: 'column' };
  return { ...placed(shelf), ...grid, padding: PAD, '--thing': `${Math.min(along, across)}px` } as CSSProperties;
}

function Things({ shelf, things, label, kind, isOff }: { shelf: Shelf; things: Thing[]; label: string; kind: string; isOff: boolean }) {
  return (
    <div className="pt-shelf" role="group" aria-label={label} data-kind={kind} data-column={shelf.isColumn || undefined} style={shelfStyle(shelf)}>
      {things.map((thing) => (
        <ThingButton key={thing.id} {...thing} isOff={isOff} />
      ))}
    </div>
  );
}

function ThingButton({ id, label, look, isTaken, onTake, isOff }: Thing & { isOff: boolean }) {
  const press = usePress<HTMLButtonElement>(onTake);
  return (
    <button type="button" className="pt-thing" data-id={id} aria-label={label} aria-pressed={isTaken} disabled={isOff} {...press}>
      <span className="pt-look">{typeof look === 'string' ? <Drawing svg={look} /> : look}</span>
    </button>
  );
}

function CommandButton({ id, label, look, color = 'white', isOff, glows, onPress }: Command & { glows?: boolean }) {
  const press = usePress<HTMLButtonElement>(onPress);
  return (
    <ToyButton className="z1-toy-round pt-button" color={color} aria-label={label} disabled={isOff} data-id={id} data-glow={glows || undefined} {...press}>
      {typeof look === 'string' ? <Icon name={look} /> : look.art}
    </ToyButton>
  );
}
