import type { Face as Spot } from './figures.ts';
import type { Point } from './geometry.ts';

/** Two eyes and a smile, or one eye for whoever is seen from the side: with it, a finished picture comes to life. */
export function Face({ face: { size = 1, side = false, x = 0, y = 0 }, at, unit }: { face: Spot; at: Point; unit: number }) {
  const wide = size * unit;
  return (
    <svg className="tg-face" width={wide} height={wide} viewBox="-50 -50 100 100" style={{ left: at.x + x * unit - wide / 2, top: at.y + y * unit - wide / 2 }} aria-hidden="true">
      {side ? (
        <>
          <ellipse className="tg-ink" cx="0" cy="-8" rx="12" ry="15" />
          <circle cx="-4" cy="-14" r="4.6" fill="#fff" />
          <ellipse className="tg-cheek" cx="16" cy="20" rx="10" ry="7" />
        </>
      ) : (
        <>
          <ellipse className="tg-ink" cx="-19" cy="-6" rx="8.4" ry="10.8" />
          <ellipse className="tg-ink" cx="19" cy="-6" rx="8.4" ry="10.8" />
          <circle cx="-22" cy="-10.5" r="3.3" fill="#fff" />
          <circle cx="16" cy="-10.5" r="3.3" fill="#fff" />
          <ellipse className="tg-cheek" cx="-31" cy="11" rx="8" ry="5.6" />
          <ellipse className="tg-cheek" cx="31" cy="11" rx="8" ry="5.6" />
          <path className="tg-smile" d="M-11 10Q0 22 11 10" />
        </>
      )}
    </svg>
  );
}
