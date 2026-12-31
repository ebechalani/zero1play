import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Drawing } from '@zero1/art';
import { usePress, type Size, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { usePlaces, type Place } from '../kit/match/places.ts';
import { other } from '../kit/match/rules.ts';
import type { Match } from '../kit/match/useMatch.ts';
import { HANDS, SEEDS } from './drawings.ts';
import { beckoning, chance, handAt, inHand, inPit, inTray, RX, SEED, trayEnds, type Layout, type Lying } from './geometry.ts';
import type { MancalaRound } from './logic.ts';
import { enough, sideOf, sow, type Board, type Game } from './rules.ts';
import type { useSowing } from './sowing.ts';
import { S } from './strings.ts';
import { Wood } from './Wood.tsx';

interface SeedBoardProps {
  match: Match<Board, number>;
  round: MancalaRound;
  game: Game;
  layout: Layout;
  sowing: ReturnType<typeof useSowing>;
  size: Size;
  env: StageEnv;
  api: StageApi;
}

const put = ({ x, y }: Place) => ({ '--x': x, '--y': y }) as CSSProperties;

/** The board with its seeds. Whoever lets go of a pit sows it; as long as the finger stays, it shows where the last seed will fall. */
export function SeedBoard({ match, round, game, layout, sowing: { frame, frames, at, piles }, size, env, api }: SeedBoardProps) {
  const { t, n, spoken } = useLocale();
  const { cols } = game;
  const { state, moves, tip, count, last, child, names } = match;
  const box = useRef<HTMLDivElement>(null);
  /** The pits as the child sees them: its own row is always below. */
  const pitAt = (place: number) => (place + child * cols) % (2 * cols);
  const placeOf = (pit: number) => (pit + child * cols) % (2 * cols);
  const open = frame ? [] : moves;
  const canPlay = open.length > 0;
  const places = usePlaces(layout.pits, Math.floor(cols / 2));

  /** What a finger, a mouse or the keys point at. */
  const [aim, setAim] = useState<number | null>(null);
  const shown = tip ?? (round.look !== 'nothing' && aim !== null && open.includes(aim) ? aim : null);
  const plan = shown !== null && canPlay ? sow(state, shown, game) : null;
  /** Nothing moves in calm mode, so the last move leaves its trace. */
  const path = plan?.path ?? (env.reducedMotion ? frames.filter(({ kind }) => kind === 'sow').map(({ pit }) => pit) : []);
  const landing = path.at(-1);
  const ripe = plan && (tip !== null || round.look === 'harvest') ? plan.taken : [];

  const shake = (pit: number) => {
    api.sfx('bump');
    if (env.reducedMotion) return;
    for (const element of box.current!.querySelectorAll(`[data-lies="${pit}"] .mc-bean, .mc-sign[data-of="${pit}"]`)) {
      element.animate([0, -9, 9, -5, 5, 0].map((x) => ({ translate: `${x}%` })), { duration: 360 / env.speed, easing: 'ease-out' });
    }
  };
  const choose = (pit: number) => {
    setAim(null);
    if (env.paused || match.turn === null) return;
    if (!frame && match.play(pit)) return;
    shake(pit);
    // An own pit with seeds, and still it cannot be sown: that needs a word.
    if (canPlay && sideOf(pit, cols) === state.turn && state.pits[pit]! > 0) void api.say(spoken(S.feed));
  };
  const press = usePress<HTMLButtonElement>((button) => choose(pitAt(Number(button.dataset.place))));

  /** A finger that slides goes over to another pit, and one that leaves the board changes its mind. */
  const held = useRef<{ id: number; from: number | null } | null>(null);
  const under = ({ clientX, clientY }: PointerEvent): number | null => {
    const { left, top, width } = box.current!.getBoundingClientRect();
    const [x, y] = [((clientX - left) / width) * layout.width, ((clientY - top) / width) * layout.width];
    const place = layout.pits.findIndex((pit) => Math.abs(pit.x - x) <= 0.5 && Math.abs(pit.y - y) <= layout.ry + 0.1);
    return place < 0 ? null : pitAt(place);
  };
  const slide = {
    onPointerDown(event: PointerEvent) {
      held.current = { id: event.pointerId, from: under(event) };
      setAim(under(event));
    },
    onPointerMove(event: PointerEvent) {
      if (event.pointerType === 'mouse' || held.current?.id === event.pointerId) setAim(under(event));
    },
    onPointerUp(event: PointerEvent) {
      const [hold, pit] = [held.current, under(event)];
      held.current = null;
      if (event.pointerType !== 'mouse') setAim(null);
      // Whoever has not moved has pressed the button of this pit.
      if (hold?.id === event.pointerId && hold.from !== null && pit !== null && pit !== hold.from) choose(pit);
    },
    onPointerCancel() {
      held.current = null;
      setAim(null);
    },
    onPointerLeave: () => setAim(null),
  };

  const mover = canPlay || last === null ? state.turn : sideOf(last, cols);
  const isUp = mover === child;
  const isSowing = frame?.kind === 'lift' || frame?.kind === 'sow';
  /** The hand beckons to a good idea, and on the first level also before the first move. */
  const isNew = count === 0 && aim === null && env.difficulty === 1;
  const invited = canPlay ? (tip ?? (isNew ? open[0]! : null)) : null;
  const handPit = frame?.pit ?? last;
  const hand = invited !== null ? beckoning(layout, placeOf(invited), isUp) : handPit === null ? null : handAt(layout, placeOf(handPit), isUp);

  const need = enough(state);
  /** Where every seed lies, by its number. Always the same elements, so that they can fly. */
  const seeds: (Lying & { pile: number; level: number })[] = [];
  piles.forEach((pile, index) =>
    pile.forEach((seed, i) => {
      const spot = index < 2 * cols ? inPit(layout, placeOf(index), i, pile.length, seed) : inTray(layout.trays[index - 2 * cols === child ? 0 : 1], i, need, seed);
      seeds[seed] = { ...spot, pile: index, level: i };
    }),
  );
  frame?.hand.forEach((seed, i) => void (seeds[seed] = { ...inHand(hand!, i, seed), pile: -1, level: 60 + i }));
  const amount = (pile: number) => piles[pile]!.length;
  const nameOf = (place: number) => names[place < cols ? child : other(child)];

  return (
    <div
      ref={box}
      className="mc-board"
      role="group"
      aria-label={t(S.board)}
      data-open={canPlay || undefined}
      {...slide}
      style={{ '--u': `${size.width / layout.width}px`, '--step': `${frame ? Math.min(Math.max(frame.time * 0.9, 90), 700) : 320}ms`, '--seed': SEED, '--rx': RX, '--ry': layout.ry, '--sign': layout.sign } as CSSProperties}
    >
      <Wood layout={layout} cols={cols} child={child} isFull={amount(2 * cols) >= need ? FULL[0] : amount(2 * cols + 1) >= need ? FULL[1] : FULL[2]} />
      {layout.pits.map((spot, place) => {
        const pit = pitAt(place);
        return (
          <button
            key={place}
            type="button"
            className="mc-pit"
            style={put(spot)}
            data-open={open.includes(pit) || undefined}
            data-tip={(tip === pit && canPlay) || undefined}
            data-from={(aim === pit && open.includes(pit)) || undefined}
            data-path={path.includes(pit) || undefined}
            data-landing={landing === pit || undefined}
            data-ripe={ripe.includes(pit) || (frame?.kind === 'take' && frame.pit === pit) || undefined}
            data-stays={(frame?.kind === 'spare' && frame.pit === pit) || undefined}
            aria-label={t(S.holds, { name: nameOf(place), pit: n((place % cols) + 1), n: n(state.pits[pit]!) })}
            {...press}
            {...places.of(place)}
            onFocus={({ currentTarget }) => {
              places.of(place).onFocus();
              if (currentTarget.matches(':focus-visible')) setAim(pit);
            }}
            onBlur={() => setAim(null)}
          />
        );
      })}
      <div className="mc-seeds" aria-hidden="true">
        {seeds.map(({ x, y, turn, pile, level }, seed) => (
          <span key={seed} className="mc-seed" data-lies={pile} style={{ ...put({ x, y }), zIndex: frame?.moving.includes(seed) ? 100 + level : level }}>
            <span className="mc-hop" data-hop={frame?.moving.includes(seed) ? (at % 2 === 0 ? 'a' : 'b') : undefined}>
              <span className="mc-turn" style={{ rotate: `${Math.round(turn)}deg` }}>
                <Drawing svg={SEEDS[Math.floor(chance(seed, 11) * SEEDS.length)]!} className="mc-bean" />
              </span>
            </span>
          </span>
        ))}
        {hand && (
          <span className="mc-hand" data-shown={isSowing || invited !== null || undefined} data-invite={invited !== null || undefined} style={{ ...put(hand), '--way': isUp ? 1 : -1 } as CSSProperties}>
            <Drawing svg={HANDS[mover]![isUp ? 'up' : 'down']} className="mc-mitten" />
          </span>
        )}
      </div>
      {layout.signs.map((spot, place) => {
        const pit = pitAt(place);
        // Without numbers a finger can still ask how many there are, for nobody can count a big heap.
        return (
          (round.numbers || aim === pit) && (
            <span key={place} className="mc-sign" data-of={pit} data-ripe={ripe.includes(pit) || undefined} style={put(spot)} aria-hidden="true">
              {n(amount(pit))}
            </span>
          )
        );
      })}
      {layout.trays.map((tray, below) => {
        const side = below === 0 ? child : other(child);
        return (
          <span key={below} className="mc-sign mc-score" data-side={side} style={put(trayEnds(tray).sign)} role="img" aria-label={t(S.store, { name: names[side], n: n(state.stores[side]) })}>
            {n(amount(2 * cols + side))}
          </span>
        );
      })}
    </div>
  );
}

/** Always the same lists, so that the wood is drawn only once. */
const FULL: readonly (readonly [boolean, boolean])[] = [[true, false], [false, true], [false, false]];
