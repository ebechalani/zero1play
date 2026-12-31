import type { CSSProperties, Ref } from 'react';
import { useT } from '@zero1/i18n';
import type { Point } from './board.ts';
import { S } from './strings.ts';
import type { Steering } from './useSteering.ts';

/** A big soft joystick. Its knob is painted like the ball: this moves that. `invite` is where a first push would be good. */
export function Stick({ size, invite, knob, handlers }: { size: number; invite: Point | null; knob: Ref<HTMLSpanElement>; handlers: Steering['stick'] }) {
  const t = useT();
  return (
    <div
      className="bl-stick"
      role="application"
      aria-label={t(S.stick)}
      tabIndex={0}
      data-invites={invite ? '' : undefined}
      style={{ '--s': `${size}px`, '--ix': invite?.x ?? 0, '--iy': invite?.y ?? 0 } as CSSProperties}
      {...handlers}
    >
      <svg viewBox="-50 -50 100 100" className="bl-stick-base" aria-hidden="true">
        {[0, 90, 180, 270].map((angle) => (
          <path key={angle} d="M-6.4 -36.5L0 -42.5L6.4 -36.5" transform={`rotate(${angle})`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </svg>
      <span ref={knob} className="bl-knob">
        <i />
      </span>
    </div>
  );
}
