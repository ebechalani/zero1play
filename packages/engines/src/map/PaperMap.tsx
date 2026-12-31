// A map for the printer: thin lines, no ink wasted, and numbers in circles.
import { useLocale } from '@zero1/i18n';
import { frameFor } from './layout.ts';
import { outlineOf } from './maps.ts';
import { viewOf } from './plan.ts';

export interface Mark {
  id: string;
  /** On the map. */
  x: number;
  y: number;
  number: number;
}
/** Millimetres. */
const PAPER = { width: 184, height: 122 };
const RADIUS = 3.9;
const AWAY = 9.5;
const WAYS = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);

/** Numbers of small lands stand beside them, on the side with the most room. */
function seatsFor(marks: readonly Mark[], isSmall: (id: string) => boolean, unit: number, inside: (x: number, y: number) => boolean) {
  const seats: { x: number; y: number }[] = [];
  return marks.map(({ id, x, y }) => {
    if (!isSmall(id)) return seats[seats.push({ x, y }) - 1];
    const crowd = [...marks.filter((mark) => mark.id !== id), ...seats];
    const [best] = WAYS.map((way) => ({ x: x + Math.cos(way) * AWAY * unit, y: y + Math.sin(way) * AWAY * unit }))
      .map((seat) => ({ seat, room: inside(seat.x, seat.y) ? Math.min(...crowd.map((one) => Math.hypot(one.x - seat.x, one.y - seat.y)), 60 * unit) : -1 }))
      .sort((a, b) => b.room - a.room);
    return seats[seats.push(best.seat) - 1];
  });
}

export function PaperMap({ map, ids, marks, height = PAPER.height }: { map: string; ids: readonly string[]; marks: readonly Mark[]; height?: number }) {
  const { n } = useLocale();
  const shapes = outlineOf(map);
  const { x, y, scale, ...size } = frameFor(map, viewOf(map, ids), { width: PAPER.width * 10, height: height * 10 });
  const [wide, high] = [size.width / scale, size.height / scale];
  /** One millimetre on the map. */
  const mm = 10 / scale;
  const radiusOf = (id: string) => shapes.lands.find((land) => land.id === id)?.spot.r ?? Infinity;
  const seats = seatsFor(marks, (id) => radiusOf(id) < RADIUS * 1.15 * mm, mm, (a, b) => a > x + 5 * mm && a < x + wide - 5 * mm && b > y + 5 * mm && b < y + high - 5 * mm);
  return (
    <svg className="mp-paper-map" viewBox={`${x} ${y} ${wide} ${high}`} style={{ width: `${size.width / 10}mm`, height: `${size.height / 10}mm`, direction: 'ltr' }} aria-hidden="true">
      <rect x={x} y={y} width={wide} height={high} fill="#EAF4FC" />
      <g strokeWidth={0.32 * mm} stroke="#5C6A99" strokeLinejoin="round">
        <path d={shapes.rest} fill="#FFFFFF" />
        {shapes.lands.map(({ id, path }) => <path key={id} d={path} fill={ids.includes(id) ? '#FFF3C4' : '#FFFFFF'} />)}
      </g>
      {marks.map(({ id, x: a, y: b, number }, i) => (
        <g key={id}>
          {(seats[i].x !== a || seats[i].y !== b) && (
            <>
              <path d={`M${a} ${b}L${seats[i].x} ${seats[i].y}`} stroke="#1E2A5A" strokeWidth={0.45 * mm} />
              <circle cx={a} cy={b} r={0.8 * mm} fill="#1E2A5A" />
            </>
          )}
          <circle cx={seats[i].x} cy={seats[i].y} r={RADIUS * mm} fill="#FFFFFF" stroke="#1E2A5A" strokeWidth={0.45 * mm} />
          <text x={seats[i].x} y={seats[i].y + 1.75 * mm} fontSize={5 * mm} fontWeight="700" textAnchor="middle" fill="#1E2A5A">{n(number)}</text>
        </g>
      ))}
    </svg>
  );
}
