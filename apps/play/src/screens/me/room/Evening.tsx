import { Drawing, ROOM } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { nightSvg } from './night-art.ts';
import { pointOf } from './placing.ts';
import { K } from './strings.ts';
import type { Piece } from './useRoom.ts';

/** The glass of the window. Touched, it lets the evening come, and then the morning again. */
export function Sky({ isEvening, onTouch }: { isEvening: boolean; onTouch(): void }) {
  const { t } = useLocale();
  return (
    <button type="button" className="room-sky" aria-label={t(K.window)} aria-pressed={isEvening} onClick={onTouch}>
      <Drawing svg={nightSvg} />
    </button>
  );
}

/** More lamps than these make no room brighter. */
const MOST_LAMPS = 12;
const u = (units: number) => `calc(var(--u) * ${Math.round(units)})`;

/** The dusk that lies over the room and everything around it. It leaves out what the lamps light up. */
export function Dusk({ lamps }: { lamps: readonly Piece[] }) {
  // Each hole is only as large as its light reaches: the evening would stumble in over larger ones.
  const holes = lamps.slice(0, MOST_LAMPS).map((piece) => {
    const { light, width } = piece.thing;
    const { x, y } = pointOf(piece, light!);
    const reach = 120 + ((light![2] * width * piece.item.scale) / 512) * 1.6;
    // It begins one room further to the left and one room higher.
    return `radial-gradient(closest-side, #000 15%, transparent) ${u(ROOM.width + x - reach)} ${u(ROOM.height + y - reach)} / ${u(2 * reach)} ${u(2 * reach)} no-repeat`;
  });
  return <div className="room-dusk" style={{ mask: holes.length > 0 ? `linear-gradient(#000 0 0) subtract, ${holes.join(', ')}` : undefined }} />;
}
