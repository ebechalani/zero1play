import { Img, svgUrl } from '@zero1/art';
import type { CSSProperties } from 'react';
import type { Pitch } from './pitch.ts';
import { toScreen, type Place } from './place.ts';
import { towards } from './pitch.ts';
import { HAND } from './toyArt.ts';

/** A hand that shows how it works: it takes the ball, pulls it back, and the ball flies. It goes as soon as somebody touches the pitch. */
export function Invite({ place, pitch, later, calm }: { place: Place; pitch: Pitch; later: boolean; calm: boolean }) {
  const { x, y } = toScreen(place, pitch.ball);
  const angle = towards(pitch.ball, { x: pitch.goal.x, y: 0 });
  return (
    <span className="fb-invite" data-later={later || undefined} data-calm={calm || undefined} style={{ left: x, top: y, '--angle': `${angle}deg` } as CSSProperties} aria-hidden="true">
      <i className="fb-invite-ring" />
      <span className="fb-invite-turn">
        <svg viewBox="-1 -3 2 6">
          <path d="M-0.17 -0.6V-1.7H-0.5L0 -2.5L0.5 -1.7H0.17V-0.6Z" className="fb-invite-arrow" />
        </svg>
        <span className="fb-invite-pull">
          <Img src={svgUrl(HAND)} alt="" />
        </span>
      </span>
    </span>
  );
}
