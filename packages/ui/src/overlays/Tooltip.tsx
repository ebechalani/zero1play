import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Kbd } from '../actions/Kbd.tsx';
import { extend, type Trigger } from '../lib/extend.ts';
import { Floating, type Side } from '../lib/Floating.tsx';

/** Milliseconds a pointer has to rest before the first tooltip appears. */
const DELAY = 450;
/** Moving on to the next control within this time shows its tooltip at once. */
const WARM = 400;
/** Time to move the pointer from the control into the tooltip. */
const GRACE = 120;
let lastSeen = -Infinity;

export interface TooltipProps {
  label: ReactNode;
  /** Keyboard shortcut, such as `Ctrl+Z`. */
  keys?: string;
  side?: Side;
  /** The label repeats the name of the control, so screen readers need no extra description. */
  names?: boolean;
  /** The control it explains. */
  children: Trigger;
}

/** A few words about a control, on hover and on keyboard focus. Never the only place for something important. */
export function Tooltip({ label, keys, side = 'top', names = false, children }: TooltipProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const later = (ms: number, next: HTMLElement | null) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAnchor(next), ms);
  };
  const hide = () => {
    if (anchor) lastSeen = performance.now();
    window.clearTimeout(timer.current);
    setAnchor(null);
  };

  return (
    <>
      {extend(children, {
        'aria-description': !names && typeof label === 'string' ? label : undefined,
        onPointerEnter: (event) => {
          if (event.pointerType === 'touch') return;
          later(performance.now() - lastSeen < WARM ? 0 : DELAY, event.currentTarget);
        },
        onPointerLeave: () => {
          if (anchor) lastSeen = performance.now();
          later(GRACE, null);
        },
        onPointerDown: hide,
        // Somebody arrived with the Tab key. A focus that was set by a dialog does not count.
        onKeyUp: (event) => {
          if (event.key === 'Tab') later(0, event.currentTarget);
        },
        onBlur: hide,
        onKeyDown: (event) => {
          if (event.key !== 'Escape' || !anchor) return;
          // Only the tooltip goes away, not the dialog around it.
          event.preventDefault();
          hide();
        },
      })}
      {anchor && (
        <Floating
          anchor={anchor}
          side={side}
          align="center"
          gap={8}
          role="tooltip"
          className="z1-tooltip"
          onPointerEnter={() => window.clearTimeout(timer.current)}
          onPointerLeave={hide}
        >
          {label}
          {keys && <Kbd keys={keys} />}
        </Floating>
      )}
    </>
  );
}
