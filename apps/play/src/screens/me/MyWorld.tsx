import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { ROOM } from '@zero1/art';
import type { Profile } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { EffectsContext, EffectsLayer, useEffects } from '@zero1/player';
import { useApp } from '@zero1/runtime';
import { Plate } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic, useSpeak } from '../../app/sound.ts';
import { usePlayer, usePlayerSettings } from '../../parts/players.ts';
import { RewardDialog } from '../../parts/RewardDialog.tsx';
import { ScreenHead } from '../../parts/ScreenHead.tsx';
import { usePaintings } from './pictures/hanging.ts';
import { Carried } from './room/Carried.tsx';
import { Chest } from './room/Chest.tsx';
import { Child } from './room/Child.tsx';
import { Drawer } from './room/Drawer.tsx';
import { Dusk, Sky } from './room/Evening.tsx';
import { Handles } from './room/Handles.tsx';
import { depthOf, depthOnFloor, depthOnSeat, freeSpot, isHidden, outlineOf, seatOf, walkable, type Placed, type Point } from './room/placing.ts';
import { isCalm } from './room/reactions.ts';
import { RoomThing } from './room/RoomThing.tsx';
import { paperOf, RoomView } from './room/RoomView.tsx';
import { K } from './room/strings.ts';
import type { Thing } from './room/things.ts';
import { placeIn } from './room/units.ts';
import { useCompanion } from './room/useCompanion.ts';
import { useFurnishing } from './room/useFurnishing.ts';
import { useLife } from './room/useLife.ts';
import { usePresents } from './room/usePresents.ts';
import { useRemarks } from './room/useRemarks.ts';
import { useRewards } from './room/useRewards.ts';
import { useRoom } from './room/useRoom.ts';
import { useSight } from './room/useSight.ts';
import { useTouch } from './room/useTouch.ts';
import { Visitor } from './room/Visitor.tsx';
import './room/me.css';

/** The child's own room: to live in, and to furnish with everything that was won by playing. */
export function Screen() {
  const player = usePlayer();
  return player && <Room key={player.id} player={player} />;
}

/** The child and the companion need this much of the floor. */
const TWO: Thing = { kind: 'floor', width: 460, box: [0, 200, 512, 484], act: 'hop' };
const twoPlaces = (room: readonly Placed[]): Record<'child' | 'friend', Point> => {
  const { x, y } = freeSpot(TWO, room, { from: 60, to: 1540 });
  return { child: { x: x - 115, y }, friend: { x: x + 115, y } };
};
/** The wall ends and the floor begins, for somebody who touches it. */
const FLOOR = 594;
const KEYS_HELP = 'room-keys';

function Room({ player }: { player: Profile }) {
  const { audio } = useApp();
  const { t } = useLocale();
  const go = useGo();
  const speak = useSpeak();
  const { reducedMotion, tapMode } = usePlayerSettings();
  const { effects, layer } = useEffects(!reducedMotion);
  const rewards = useRewards();
  const paintings = usePaintings();
  const things = useMemo(() => [...rewards, ...paintings], [rewards, paintings]);
  const room = useRoom(player, things);
  const { pieces } = room;
  const { party, finish, fresh, takeOut } = usePresents(player);
  const companion = useCompanion(player);

  const [isFurnishing, setFurnishing] = useState(false);
  /** While somebody furnishes the room, there is light. */
  const [isLate, setLate] = useState(false);
  const isEvening = isLate && !isFurnishing;
  useMusic(isEvening ? 'calm' : 'home');
  const page = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const drawer = useRef<HTMLElement>(null);

  /* ---------- living in it ---------- */

  const { lit, touches, touch, lightUp } = useTouch(player);
  useLife(scene, pieces, !isFurnishing && !isEvening);
  const touchWindow = () => {
    talk.hush();
    audio.sfx('open');
    setLate(!isLate);
    lightUp(isLate ? [] : pieces.filter(({ thing }) => thing.light));
    void speak(isLate ? K.goodMorning : K.goodEvening);
  };
  /** Where the child and the companion are: two free places next to each other. The child may also sit on something. */
  const [places, setPlaces] = useState(() => ({ ...twoPlaces(pieces), seat: null as string | null }));
  const seat = pieces.find(({ item }) => item.id === places.seat);

  const keepThings = (origin: Element) => void go(`${paths.players}?keep=1&from=${encodeURIComponent(paths.me)}`, { origin });
  const talk = useRemarks({ rewards, hasNews: fresh.size > 0, isEmpty: pieces.length === 0, isEvening, isGuest: player.guest, onFurnish: () => furnish(true), onKeep: keepThings });

  const walk = (to: Point) => {
    talk.hush();
    audio.sfx('step');
    setPlaces((before) => ({ ...before, child: walkable(to), seat: null }));
  };

  /* ---------- furnishing it ---------- */

  const hands = useFurnishing({ isFurnishing, room, rewards, view, scene, drawer, tapMode, onUnwrap: takeOut });
  const { picked, held } = hands;

  const look = useSight(view, scene, (places.child.x + places.friend.x) / 2 / ROOM.width);
  const stood = useRef<DOMRect | null>(null);
  const furnish = (on: boolean) => {
    stood.current = scene.current!.getBoundingClientRect();
    audio.sfx(on ? 'open' : 'close');
    talk.hush();
    hands.letGo();
    setFurnishing(on);
    // Nobody stays behind the new furniture.
    if (!on) setPlaces((before) => (isHidden(before.child, pieces) || isHidden(before.friend, pieces) ? { ...before, ...twoPlaces(pieces) } : before));
  };
  // The room steps back to make space for the drawer, and comes near again.
  useLayoutEffect(() => {
    const was = stood.current;
    if (!was) return;
    look();
    // The button that was pressed is gone.
    page.current!.querySelector<HTMLElement>(isFurnishing ? '.drawer [aria-selected="true"]' : '.chest-open')?.focus({ preventScroll: true });
    if (isCalm()) return;
    const element = scene.current!;
    const now = element.getBoundingClientRect();
    element.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px) scale(${was.height / now.height})` }, { transform: 'none' }], {
      duration: 420,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });
  }, [isFurnishing, look]);

  const pieceAt = (target: EventTarget) => {
    const id = (target as Element).closest<HTMLElement>('[data-thing]')?.dataset.thing;
    return pieces.find(({ item }) => item.id === id);
  };
  const click = (event: MouseEvent) => {
    const target = event.target as Element;
    if (target.closest('.room-figure, .room-sky')) return;
    const piece = pieceAt(target);
    if (isFurnishing) {
      // Fingers and mice were followed from the first touch. Keys and screen readers only click.
      if (event.detail === 0 && piece) hands.choose(piece);
      return;
    }
    if (piece) {
      talk.hush();
      if (piece.thing.seat) setPlaces((before) => ({ ...before, seat: piece.item.id }));
      return touch(piece, target.closest('[data-thing]')!);
    }
    const at = placeIn(scene.current!, { x: event.clientX, y: event.clientY });
    if (at.y > FLOOR) walk(at);
    else talk.hush();
  };

  /* ---------- the picture ---------- */

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const { reward } of pieces) map.set(reward.id, (map.get(reward.id) ?? 0) + 1);
    return map;
  }, [pieces]);
  const depths = useMemo(() => pieces.map((piece) => depthOf(piece, pieces)), [pieces]);
  const heldBox = held && outlineOf(held);
  const title = player.guest || !player.name ? t(K.myRoom) : t(K.roomOf, { name: player.name });

  return (
    <EffectsContext value={effects}>
      <main className="me me-room" ref={page} data-furnishing={isFurnishing || undefined} data-evening={isEvening || undefined} data-talking={talk.remark ? true : undefined}>
        <div className="room-page">
          <div className="room-stage">
            {!isFurnishing && (
              <ScreenHead home onBack={(origin) => void go(paths.home, { origin, direction: 'out' })} className="room-head">
                <span />
              </ScreenHead>
            )}
            <RoomView
              view={view}
              scene={scene}
              wallpaper={room.wallpaper}
              papers={rewards.filter(({ reward }) => reward.type === 'wallpaper' && reward.image).map(({ reward }) => reward)}
              onClick={click}
              onPointerDown={isFurnishing ? (event) => hands.take(event, pieceAt(event.target)) : undefined}
            >
              {!isFurnishing && <Sky isEvening={isEvening} onTouch={touchWindow} />}
              {pieces.map((piece, index) => (
                <RoomThing
                  key={piece.item.id}
                  piece={piece}
                  depth={depths[index]}
                  name={t(piece.reward.name)}
                  lit={lit.has(piece.item.id)}
                  touched={isFurnishing ? 0 : touches[piece.item.id]}
                  selected={isFurnishing ? piece === picked : undefined}
                  away={held?.item.id === piece.item.id}
                  help={isFurnishing ? KEYS_HELP : undefined}
                  released={hands.released}
                />
              ))}
              <Child
                player={player}
                at={(seat && seatOf(seat)) ?? places.child}
                depth={seat ? depthOnSeat(seat, pieces) : depthOnFloor(places.child.y)}
                still={isFurnishing}
                onHello={() => {
                  audio.sfx('pick');
                  void (player.name ? speak(K.hello, { name: player.name }, K.helloGuest) : speak(K.helloGuest));
                }}
                onWalk={(dx, dy) => walk({ x: places.child.x + dx, y: places.child.y + dy })}
                onName={keepThings}
              />
              {!isFurnishing && party.length === 0 && (
                <Visitor
                  id={companion.id}
                  name={t(companion.name)}
                  at={places.friend}
                  depth={depthOnFloor(places.friend.y) + 1}
                  view={view}
                  remark={talk.remark}
                  talking={talk.talking}
                  onArrive={stood.current ? talk.praise : talk.next}
                  onAsk={talk.next}
                  onRepeat={talk.again}
                  onQuiet={talk.hush}
                />
              )}
              <Dusk lamps={pieces.filter(({ item, thing }) => thing.light && lit.has(item.id))} />
              {held && held.thing.kind !== 'wall' && held.thing.kind !== 'rug' && (
                <div className="room-landing" ref={hands.landing} style={{ '--w': heldBox!.right - heldBox!.left } as CSSProperties} />
              )}
            </RoomView>
            {isFurnishing && (
              <div className="room-hint" role="status">
                {hands.hint && (
                  <Plate size="md" color="yellow">
                    {hands.hint}
                  </Plate>
                )}
              </div>
            )}
            {isFurnishing && picked && !held && (
              <Handles
                piece={picked}
                room={pieces}
                view={view}
                scene={scene}
                onSize={(factor) => hands.resize(picked, factor)}
                onTurn={() => hands.turnAround(picked)}
                onFront={() => hands.bringToFront(picked)}
                onAway={() => hands.putAway(picked)}
              />
            )}
          </div>

          {isFurnishing ? (
            <>
              <h1 className="sr-only">{title}</h1>
              <p id={KEYS_HELP} className="sr-only">
                {t(K.keys)}
              </p>
              <Drawer
                drawer={drawer}
                rewards={rewards}
                fresh={fresh}
                counts={counts}
                wallpaper={room.wallpaper}
                chosen={hands.chosen}
                isOpen={hands.isOverDrawer}
                canUndo={room.canUndo}
                onTake={hands.takeNew}
                onPlace={hands.placeWithKeys}
                onPaper={(reward) => {
                  audio.sfx('flip');
                  takeOut(reward.id);
                  room.paper(paperOf(reward));
                }}
                onUndo={hands.undo}
                onDone={() => furnish(false)}
              />
            </>
          ) : (
            <Chest avatar={player.avatar} title={title} quiet={talk.talking} onOpen={() => furnish(true)} />
          )}
        </div>
      </main>
      {held && (
        <div className="room-hand" ref={hands.picture}>
          <Carried held={held} scene={scene} />
        </div>
      )}
      <EffectsLayer ref={layer} />
      <RewardDialog rewards={party} onDone={finish} />
    </EffectsContext>
  );
}
