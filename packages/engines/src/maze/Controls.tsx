import { useEffect, useRef, type CSSProperties } from 'react';
import { Drawing } from '@zero1/art';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { LANTERN } from './drawings.ts';
import { LIP, type StagePlan } from './layout.ts';
import type { Order } from './maze.ts';
import { ORDERS, S } from './strings.ts';

type Buttons = NonNullable<StagePlan['buttons']>;
const capOf = (size: number) => ({ '--cap': `${size}px`, '--lip': `${size * LIP}px`, fontSize: size * 0.4 }) as CSSProperties;
const styleOf = ({ x, y, width, height, size, gap, tray }: Buttons) =>
  ({ insetInlineStart: x, top: y, width, height, gap, padding: tray, ...capOf(size) }) as CSSProperties;

/** Whoever keeps "forward" pressed wants to go on. The first step comes at once, the others after this time and then at every beat. */
const HOLD = 420;
const BEAT = 90;

interface OrderPadProps {
  buttons: Buttons;
  /** The order that helps now. */
  wanted: Order | null;
  onOrder(order: Order, isHeld: boolean): void;
}

/** Forward, left and right: those of the friend, not those of the child. */
export function OrderPad({ buttons, wanted, onOrder }: OrderPadProps) {
  const { t } = useLocale();
  const order = useRef(onOrder);
  useEffect(() => {
    order.current = onOrder;
  });
  const held = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wasDown = useRef(false);
  const release = () => clearTimeout(held.current);
  useEffect(() => release, []);
  const goOn = () => {
    order.current('forward', true);
    held.current = setTimeout(goOn, BEAT);
  };
  return (
    <div className="mz-orders" dir="ltr" data-row={buttons.isRow || undefined} style={styleOf(buttons)}>
      {(['left', 'forward', 'right'] as const).map((name) => (
        <RoundButton
          key={name}
          icon={ORDERS[name].icon}
          color={ORDERS[name].color}
          label={t(ORDERS[name].name)}
          sound={null}
          data-order={name}
          style={capOf(buttons.size)}
          data-glow={wanted === name || undefined}
          // A finger or a mouse is heard when it comes down, as on a remote control. A click without that comes from a key.
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            wasDown.current = true;
            onOrder(name, false);
            release();
            if (name === 'forward') held.current = setTimeout(goOn, HOLD);
          }}
          onPointerUp={release}
          onPointerLeave={release}
          onPointerCancel={release}
          onContextMenu={(event) => event.preventDefault()}
          onClick={() => {
            if (!wasDown.current) onOrder(name, false);
            wasDown.current = false;
          }}
        />
      ))}
    </div>
  );
}

interface LanternProps {
  buttons: Buttons;
  isLit: boolean;
  /** How much oil it has, from 0 to 1. Walking fills it. */
  oil: number;
  /** It is worth trying now. */
  isCalling: boolean;
  still: boolean;
  /** Says whether it shines now. */
  onLight(): boolean;
}

/** Shows the whole maze for a moment. */
export function Lantern({ buttons, isLit, oil, isCalling, still, onLight }: LanternProps) {
  const { t } = useLocale();
  const body = useRef<HTMLSpanElement>(null);
  const press = usePress(() => {
    if (onLight() || still) return;
    body.current?.animate([{ rotate: '0deg' }, { rotate: '-9deg' }, { rotate: '8deg' }, { rotate: '-5deg' }, { rotate: '0deg' }], { duration: 420 });
  });
  return (
    <button
      type="button"
      className="mz-lantern"
      aria-label={t(S.lantern)}
      data-lit={isLit || undefined}
      data-empty={(oil < 1 && !isLit) || undefined}
      data-glow={isCalling || undefined}
      style={{ ...styleOf(buttons), '--oil': `${oil * 360}deg` } as CSSProperties}
      {...press}
    >
      <span ref={body}>
        <Drawing svg={LANTERN} />
      </span>
    </button>
  );
}
