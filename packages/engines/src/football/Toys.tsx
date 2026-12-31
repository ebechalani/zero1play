// Whatever stands on the pitch or looks over the boards.
import type { CSSProperties } from 'react';
import { Img, svgUrl } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import type { Pitch, Spot } from './pitch.ts';
import { PLATE } from './pitchArt.ts';
import { RIM, toScreen, WALL, type Place } from './place.ts';
import { S } from './strings.ts';
import { CONE, CONE_BOX, FANS, FOOTBALL, GLOVE, PLAYER_BOX, PLAYERS } from './toyArt.ts';

/** What is nearer hides what is behind it. */
export const layerOf = (y: number) => 100 + Math.round(y * 10);

/** Something that stands on a spot: its foot is there, and its picture rises above it. */
export function standing(place: Place, spot: Spot, { width, height }: { width: number; height: number }, foot = 0.06): CSSProperties {
  const { x, y } = toScreen(place, spot);
  const { unit } = place;
  return { left: x - (width / 2) * unit, top: y - (height - foot * height) * unit, width: width * unit, height: height * unit, zIndex: layerOf(spot.y) };
}

export function Toys({ place, pitch: { things } }: { place: Place; pitch: Pitch }) {
  return things.map(({ kind, x, y }, i) => (
    <span key={i} className="fb-toy" data-toy={i} style={standing(place, { x, y }, kind === 'cone' ? CONE_BOX : PLAYER_BOX, kind === 'cone' ? 0.14 : 0.1)}>
      <i className="fb-shadow" />
      <Img src={svgUrl(kind === 'cone' ? CONE : PLAYERS[i % PLAYERS.length])} alt="" />
    </span>
  ));
}

const FAN = 0.86;
/** Friends on both sides of the goal. `cheer`: they saw a goal. */
export function Fans({ place, pitch: { goal, width }, cheer }: { place: Place; pitch: Pitch; cheer: boolean }) {
  const { unit, tilt } = place;
  const room = (width - goal.width) / 2 + RIM - 0.35;
  const count = Math.floor(room / FAN);
  const top = -RIM * tilt - WALL - 0.7;
  return [-1, 1].flatMap((side) =>
    Array.from({ length: count }, (_, i) => {
      const x = goal.x + side * (goal.width / 2 + 0.2 + ((i + 0.5) * room) / count);
      const at = toScreen({ ...place, tilt: 1 }, { x, y: top + (i % 2) * 0.12 });
      return (
        <span key={`${side}${i}`} className="fb-fan" data-cheer={cheer || undefined} style={{ left: at.x - (FAN / 2) * unit, top: at.y, width: FAN * unit, height: FAN * unit, '--turn': (i * 2 + (side + 1) / 2) % 5 } as CSSProperties}>
          <Img src={svgUrl(FANS[(i * 2 + (side > 0 ? 1 : 0)) % FANS.length])} alt="" />
        </span>
      );
    }),
  );
}

/** In a game for two, everybody counts what went well: goals on one side, balls that were caught on the other. */
export function Score({ place, pitch: { goal, width }, goals, saves }: { place: Place; pitch: Pitch; goals: number; saves: number }) {
  const { t, n } = useLocale();
  const { unit, tilt } = place;
  const wide = Math.min(1.9, (width - goal.width) / 2 + RIM - 0.25);
  const high = Math.min(1.15, wide * 0.7);
  return [
    { side: -1, sign: FOOTBALL, count: goals, label: S.goals },
    { side: 1, sign: GLOVE, count: saves, label: S.saves },
  ].map(({ side, sign, count, label }) => {
    const { x, y } = toScreen({ ...place, tilt: 1 }, { x: goal.x + side * (goal.width / 2 + 0.2 + wide / 2), y: -RIM * tilt - WALL - high + 0.12 });
    return (
      <span key={side} className="fb-plate" role="img" aria-label={t(label, { n: n(count) })} style={{ left: x - (wide / 2) * unit, top: y, width: wide * unit, height: high * unit, fontSize: high * 0.58 * unit, backgroundImage: `url("${svgUrl(PLATE)}")` }}>
        <Img src={svgUrl(sign)} alt="" />
        <b key={count}>{n(count)}</b>
      </span>
    );
  });
}
