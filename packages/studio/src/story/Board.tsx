import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@zero1/art';
import { insertScenes, leadTo, moveScene, newGame, waysOf, type MapWay, type MissionScene, type StoryPlace } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { friendsOf, StoryCover } from '@zero1/player';
import { Button, Menu, type MenuEntry } from '@zero1/ui';
import { useCarry } from '../carry.ts';
import { useSceneName, useSceneWords, useStory } from './context.ts';
import { Face, type FaceProps } from './Face.tsx';
import { endingAt, helpAt, MOST_SCENES, talkAt } from './moves.ts';
import { cardAt, lineOf, neighbour, noteAt, signAt, sizeOf, type Spot } from './plan.ts';
import { S } from './strings.ts';

const BEGINNING: StoryPlace = { from: null, way: 'next' };
/** How near something has to come to a plus, in pixels, to be put there. */
const REACH = 96;
/** So near to the edge of the map it scrolls along, in pixels. */
const EDGE = 56;

const keyOf = ({ from, way }: StoryPlace) => `${from ?? ''} ${way}`;
const spotStyle = ({ x, y }: Spot) => ({ '--x': `${x}rem`, '--y': `${y}rem` }) as CSSProperties;
const isSame = (a: StoryPlace | null, b: StoryPlace) => a !== null && keyOf(a) === keyOf(b);

export interface BoardProps {
  /** Moves the open scene a step up or down. */
  onShift(step: -1 | 1): void;
  onRemove(id: string): void;
  /** Keeps room for a branch, so that nothing jumps when the first one grows. */
  roomy: boolean;
}

/** The map of a story: from its title page down to its end, with a plus wherever something can be added. */
export function Board({ onShift, onRemove, roomy }: BoardProps) {
  const { story, map, lang, selected, select, change, issues, activityOf, takeFocus } = useStory();
  const { t, dir } = useLocale();
  const wordsOf = useSceneWords();
  const root = useRef<HTMLElement>(null);
  /** The way that waits for its next scene. */
  const [linking, setLinking] = useState<StoryPlace | null>(null);
  /** While somebody looks for that scene with the keyboard. */
  const [aim, setAim] = useState<string | null>(null);
  const { carried, grab, ghost } = useSceneCarry(root, map.ways);

  const placed = useMemo(() => new Map(map.scenes.map((place) => [place.scene.id, place])), [map]);
  const lines = useMemo(() => map.ways.map((way) => ({ way, line: lineOf(way, placed.get(way.from)!, placed.get(way.to ?? '')) })), [map, placed]);
  const { width, height } = sizeOf(map, roomy ? 2 : 1);
  const troubled = new Set(issues.filter(({ code, level }) => level === 'error' || code === 'no-game').map(({ sceneId }) => sceneId));
  const speakers = story.scenes.flatMap((scene) => (scene.type === 'dialogue' ? scene.lines.map(({ speaker }) => speaker) : [])).join(' ');
  // The same two as long as nobody else speaks, so that no picture is drawn again for a letter in a text.
  const friends = useMemo(() => friendsOf(story), [speakers]);
  const faceOf = (scene: MissionScene): FaceProps => ({
    scene,
    worldId: story.worldId,
    friends,
    activity: scene.type === 'activity' ? activityOf(scene.activityId) : undefined,
    words: wordsOf(scene, 60),
    lang,
  });

  const cursor = linking ? aim : selected;
  const cardOf = (id: string | null) => root.current?.querySelector<HTMLElement>(`[data-card="${id ?? ''}"]`);
  const isNew = useRef(true);
  useLayoutEffect(() => {
    const card = cardOf(selected);
    if (takeFocus('card')) card?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: isNew.current ? 'center' : 'nearest', inline: 'nearest' });
    isNew.current = false;
    // Only when another scene is opened or it gets another place.
  }, [selected, placed.get(selected ?? '')?.row]);

  const stopLinking = () => {
    const from = linking?.from ?? null;
    setLinking(null);
    cardOf(from)?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!linking) return;
    const press = (event: globalThis.KeyboardEvent) => event.key === 'Escape' && stopLinking();
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [linking]);
  /** Whether the way that waits may lead to a scene. A game can come again for whoever found it hard. */
  const canLink = (id: string) => linking !== null && (id !== linking.from || linking.way === 'hard');
  const startLinking = (place: StoryPlace) => {
    setLinking(place);
    const first = map.scenes.find(({ scene }) => scene.id !== place.from)?.scene.id ?? place.from;
    setAim(first);
    requestAnimationFrame(() => cardOf(first)?.focus());
  };
  const press = (id: string | null) => {
    if (!linking) return select(id);
    if (id === null || !canLink(id)) return;
    change((now) => leadTo(now, linking, id));
    setLinking(null);
    select(linking.from, 'card');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!(event.target as HTMLElement).closest('[data-card]')) return;
    const across = dir === 'rtl' ? -1 : 1;
    const step = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -across], ArrowRight: [0, across] } as Record<string, [number, number] | undefined>)[event.key];
    if (step && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      if (event.altKey) {
        if (step[0] !== 0 && !linking) onShift(step[0] as -1 | 1);
        return;
      }
      const next = neighbour(map, cursor, step);
      if (next === undefined) return;
      if (!linking) return select(next, 'card');
      setAim(next);
      cardOf(next)?.focus();
    } else if ((event.key === 'Delete' || event.key === 'Backspace') && selected && !linking) {
      event.preventDefault();
      onRemove(selected);
    }
  };

  const sign = (place: StoryPlace, spot: Spot, way?: MapWay) => (
    <Sign key={keyOf(place)} place={place} spot={spot} way={way} isNear={cursor === place.from} carried={carried} onLink={() => startLinking(place)} />
  );
  return (
    <section ref={root} className="st-board" aria-label={t(S.map)} data-linking={linking !== null || undefined} data-carrying={carried !== null || undefined} onKeyDown={onKeyDown}>
      {linking && (
        <p className="st-ask" role="status">
          <Icon name="link" />
          <span>{t(S.whereTo)}</span>
          <Button size="sm" onClick={stopLinking}>
            {t(S.cancel)}
          </Button>
        </p>
      )}
      <div className="st-scroll" data-plan>
        <p id="st-map-help" className="sr-only">
          {t(S.mapHelp)}
        </p>
        <div className="st-map" style={{ width: `${width}rem`, height: `${height}rem` }}>
          <svg key={lines.map(({ line }) => line).join()} className="st-ways" viewBox={`0 0 ${width} ${height}`} aria-hidden>
            <path d={`M${signAt(-1, 0).x} ${cardAt(-1, 0).y + 1}V${cardAt(0, 0).y}`} />
            {lines.map(({ way, line }) => (
              <path key={keyOf(way)} d={line} data-way={way.way} data-waiting={isSame(linking, way) || undefined} />
            ))}
          </svg>
          <div className="st-spot" style={spotStyle(cardAt(-1, 0))}>
            <button type="button" className="st-card st-title-page" data-card="" aria-current={selected === null || undefined} aria-describedby="st-map-help" tabIndex={cursor === null ? 0 : -1} disabled={linking !== null} onClick={() => press(null)}>
              <StoryCover story={story} plain className="st-face-picture" />
              <span className="st-face-words">
                <small>{t(S.about)}</small>
                <strong>{t(story.title) || t(S.untitled)}</strong>
              </span>
            </button>
          </div>
          {sign(BEGINNING, signAt(-1, 0))}
          {map.scenes.map(({ scene, row, lane, reached }) => (
            <Fragment key={scene.id}>
              {!reached && !map.ways.some(({ to, back }) => to === scene.id && !back) && (
                <span className="st-middle st-lost" style={spotStyle({ x: signAt(row, lane).x, y: cardAt(row, lane).y - 0.5 })}>
                  <span>{t(S.lost)}</span>
                </span>
              )}
              <div className="st-spot" style={spotStyle(cardAt(row, lane))}>
                <button
                  type="button"
                  className="st-card"
                  data-card={scene.id}
                  data-kind={scene.type}
                  data-lost={!reached || undefined}
                  data-carried={carried?.id === scene.id || undefined}
                  aria-current={(!linking && selected === scene.id) || undefined}
                  aria-describedby="st-map-help"
                  tabIndex={cursor === scene.id ? 0 : -1}
                  disabled={linking !== null && !canLink(scene.id)}
                  onClick={() => press(scene.id)}
                  onPointerDown={(event) => scene.type !== 'ending' && !linking && grab(event, scene.id, <Face {...faceOf(scene)} />)}
                >
                  <Face {...faceOf(scene)} />
                  {troubled.has(scene.id) && (
                    <span className="st-card-sign">
                      <Icon name="warning" title={t(S.trouble)} />
                    </span>
                  )}
                </button>
              </div>
              {map.ways
                .filter(({ from }) => from === scene.id)
                .map((way) => (
                  <Fragment key={way.way}>
                    {way.way === 'hard' && (
                      <span className="st-middle st-note" style={spotStyle(noteAt(row, way.lane))}>
                        <span>
                          <Icon name="branch" />
                          {t(S.hard)}
                        </span>
                      </span>
                    )}
                    {sign(way, signAt(row, way.lane), way)}
                  </Fragment>
                ))}
            </Fragment>
          ))}
        </div>
      </div>
      {ghost}
    </section>
  );
}

interface Carried {
  id: string;
  /** The places where it can be put. */
  places: ReadonlySet<string>;
  /** The one it is over now. */
  over: string | null;
}

interface SignProps {
  place: StoryPlace;
  spot: Spot;
  /** Missing for the beginning. */
  way?: MapWay;
  /** The scene in front of it is the open one, so the keyboard comes here next. */
  isNear: boolean;
  carried: Carried | null;
  onLink(): void;
}

/** What stands on a way: a plus, an invitation where nothing follows yet, or a note that it leads back. */
function Sign({ place, spot, way, isNear, carried, onLink }: SignProps) {
  const { story, select, change, pickGames } = useStory();
  const { t } = useLocale();
  const nameOf = useSceneName();
  const from = story.scenes.find(({ id }) => id === place.from);
  const target = way ? way.to : story.startId;
  const full = story.scenes.length >= MOST_SCENES;
  const isOpen = target === null;

  const add = (at: StoryPlace, scenes: MissionScene[]) => {
    change((now) => insertScenes(now, at, scenes));
    select(scenes[0].id, 'words');
  };
  const addGames = async (at: StoryPlace) => {
    const ids = await pickGames();
    if (ids) add(at, ids.slice(0, MOST_SCENES - story.scenes.length).map(newGame));
  };

  const forHard: StoryPlace = { from: place.from, way: 'hard' };
  const canBranch = from?.type === 'activity' && place.way === 'next' && !from.nextIfHard;
  // Somebody who helps after a hard game often sends the children back to it.
  const helped = from && story.scenes.find((scene) => scene.type === 'activity' && scene.nextIfHard === from.id);
  const joins = target !== null && story.scenes.flatMap((scene) => waysOf(scene)).filter(({ to }) => to === target).length > 1;
  const entries: MenuEntry[] = [
    { label: t(place.way === 'hard' ? S.helper : S.talk), icon: 'talk', disabled: full, onSelect: () => add(place, [(place.way === 'hard' ? helpAt : talkAt)(story, place)]) },
    { label: t(S.game), icon: 'activities', disabled: full, onSelect: () => void addGames(place) },
    isOpen && { label: t(S.end), icon: 'finish', disabled: full, onSelect: () => add(place, [endingAt(story, place)]) },
    canBranch && { heading: t(S.hard) },
    canBranch && { label: t(S.helper), icon: 'hint', disabled: full, onSelect: () => add(forHard, [helpAt(story, forHard)]) },
    canBranch && { label: t(S.easier), icon: 'activities', disabled: full, onSelect: () => void addGames(forHard) },
    'line',
    helped && target !== helped.id && { label: t(S.backToGame), icon: 'restart', onSelect: () => change((now) => leadTo(now, place, helped.id)) },
    { label: t(S.elsewhere), icon: 'link', disabled: story.scenes.length < 2, onSelect: onLink },
    way && !isOpen && (way.back || joins || place.way === 'hard') && { label: t(S.cut), icon: 'link-off', onSelect: () => change((now) => leadTo(now, place, null)) },
    full && { heading: t(S.full) },
  ];
  const label = place.from === null ? t(S.addFirst) : t(place.way === 'hard' ? S.addHard : S.addAfter, { name: nameOf(from) });
  const key = keyOf(place);
  const takes = carried?.places.has(key);
  return (
    <span className="st-middle st-sign" style={spotStyle(spot)} data-place={key} data-takes={takes || undefined} data-over={carried?.over === key || undefined}>
      {carried?.over === key && <span className="st-landing" />}
      <Menu
        label={label}
        align="center"
        entries={entries}
        trigger={
          isOpen ? (
            <button type="button" className="st-open" tabIndex={isNear ? 0 : -1}>
              <Icon name="plus" />
              {t(S.whatNext)}
              <span className="sr-only">{label}</span>
            </button>
          ) : (
            <button type="button" className="st-plus" aria-label={label} tabIndex={isNear ? 0 : -1}>
              <Icon name="plus" />
            </button>
          )
        }
      />
      {way?.back && target && (
        <button type="button" className="st-back" tabIndex={isNear ? 0 : -1} onClick={() => select(target, 'card')}>
          <Icon name="arrow-up" />
          <span>{t(S.backTo, { name: nameOf(story.scenes.find(({ id }) => id === target), 24) })}</span>
        </button>
      )}
    </span>
  );
}

/** Carrying a scene to a plus. The map scrolls along near its edges. */
function useSceneCarry(root: RefObject<HTMLElement | null>, ways: readonly MapWay[]) {
  const { story, change, select } = useStory();
  const carry = useCarry(root);
  const [carried, setCarried] = useState<(Carried & { face: ReactNode; grip: string }) | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const at = useRef({ x: 0, y: 0 });
  const place = () => {
    if (box.current) box.current.style.transform = `translate(${at.current.x}px, ${at.current.y}px)`;
  };
  useLayoutEffect(place, [carried]);

  const grab = (event: PointerEvent<HTMLElement>, id: string, face: ReactNode) => {
    const all: StoryPlace[] = [BEGINNING, ...ways.map(({ from, way }) => ({ from, way }))];
    const open = all.filter((one) => moveScene(story, id, one) !== story);
    const places = new Set(open.map(keyOf));
    const { x: startX, y: startY } = event.currentTarget.getBoundingClientRect();
    const grip = { x: event.clientX - startX, y: event.clientY - startY };
    let over: string | null | undefined;
    let frame = 0;
    const look = (x: number, y: number) => {
      let best = { key: null as string | null, far: REACH };
      for (const sign of root.current?.querySelectorAll<HTMLElement>('[data-place]') ?? []) {
        if (!places.has(sign.dataset.place!)) continue;
        const { left, top, width, height } = sign.getBoundingClientRect();
        // How far down it is counts more than how far aside.
        const far = Math.hypot((x - left - width / 2) / 2, y - top - height / 2);
        if (far < best.far) best = { key: sign.dataset.place!, far };
      }
      if (best.key === over) return;
      over = best.key;
      setCarried({ id, places, over: best.key, face, grip: `${grip.x}px ${grip.y}px` });
    };
    const pointer = { x: event.clientX, y: event.clientY };
    let last = 0;
    const scroll = (now: number) => {
      const scroller = root.current?.querySelector('.st-scroll');
      if (!scroller) return;
      const { top, bottom, left, right } = scroller.getBoundingClientRect();
      const { x, y } = pointer;
      // The nearer to the edge, the faster, up to about a screen in a second. The same on slow computers.
      const pull = (value: number, low: number, high: number) => (Math.min(0, value - low - EDGE) + Math.max(0, value - high + EDGE)) * Math.min(now - last, 100) * 0.012;
      const [dx, dy] = [pull(x, left, right), pull(y, top, bottom)];
      last = now;
      if (dx || dy) {
        scroller.scrollBy(dx, dy);
        look(x, y);
      }
      frame = requestAnimationFrame(scroll);
    };
    carry(event, {
      move(x, y) {
        Object.assign(pointer, { x, y });
        at.current = { x: x - grip.x, y: y - grip.y };
        place();
        look(x, y);
        if (frame) return;
        last = performance.now();
        frame = requestAnimationFrame(scroll);
      },
      end() {
        cancelAnimationFrame(frame);
        setCarried(null);
      },
      drop() {
        const target = open.find((one) => keyOf(one) === over);
        if (!target) return;
        change((now) => moveScene(now, id, target));
        select(id, 'card');
      },
    });
  };
  return {
    carried,
    grab,
    ghost:
      carried &&
      createPortal(
        <div ref={box} className="st-ghost" data-away={carried.over === null || undefined}>
          <div className="st-card" style={{ transformOrigin: carried.grip }}>
            {carried.face}
          </div>
        </div>,
        document.body,
      ),
  };
}
