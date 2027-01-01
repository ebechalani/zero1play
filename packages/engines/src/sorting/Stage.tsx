import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { DragArea, DragPiece, heard, Picture, PictureTile, PieceGap, PieceGrid, Tile, useEnding, useLater, useShownSteps, useStageSize, type Drop, type StageApi, type StageEnv, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Basket } from './Basket.tsx';
import { deal } from './deal.ts';
import { basketsFor } from './help.ts';
import type { SortingConfig, SortingRound } from './logic.ts';
import { nod, shakeHead, swallow } from './moves.ts';
import type { Line } from './room.ts';
import './sorting.css';
import { S } from './strings.ts';
import { lineHeightOf, useRoom } from './useRoom.ts';
import { sayName } from './voice.ts';

type Piece = SortingRound['pieces'][number];

export function Stage({ round, roundIndex, env, api }: StageProps<SortingConfig, SortingRound>) {
  const { baskets, pieces } = round;
  const { t, n, lang, spoken, listOf } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const plan = useRoom(stage, size, round, env);
  /** In the order in which they were sorted. */
  const [sorted, setSorted] = useState<readonly string[]>([]);
  /** The piece that was touched last. */
  const [inMind, setInMind] = useState<string | null>(null);
  const [isHeard, setHeard] = useState(false);
  useEnding(sorted.length === pieces.length, isHeard, env, api);

  const inside = useRevealed(sorted, round, env, api);
  const { shelf, line } = deal(pieces.map(({ id }) => id), plan ? plan.shelf.cols * plan.shelf.rows : 0, inside);
  const isDone = sorted.length === pieces.length;
  const onShelf = shelf.filter((id) => id !== null);
  /** What a hint is about: the piece somebody got stuck with, or the first one. */
  const hint = useHint(env.hint, sorted.length);
  const hinted = hint > 0 && !env.reveal ? (onShelf.find((id) => id === inMind) ?? onShelf[0]) : undefined;
  const possible = hinted === undefined ? null : basketsFor(round, hinted, hint);

  const { resource } = env;
  const pieceOf = (id: string) => pieces.find((piece) => piece.id === id)!;
  const labelOf = ({ id, resourceId }: Piece) => t(resource(resourceId)?.name) || t(S.picture, { n: n(pieces.findIndex((each) => each.id === id) + 1) });
  const bodyOf = (basket: Element) => basket.querySelector('.sort-body');

  const tellHint = useEffectEvent(() => {
    if (hinted === undefined || possible === null) return;
    const thing = spoken(resource(pieceOf(hinted).resourceId)?.name);
    const [a, b] = baskets.filter(({ id }) => possible.includes(id)).map(({ label }) => spoken(label));
    // Without names the companion has words of its own.
    if (thing && a && (b || possible.length === 1)) void api.say(spoken(b ? S.oneOf : S.only, { thing, a, b: b ?? '' }));
  });
  useEffect(() => {
    if (env.hint > 0) tellHint();
  }, [env.hint]);

  const { later } = useLater(env.held);
  const introduce = useEffectEvent(() => {
    const names = baskets.map(({ label }) => spoken(label)).filter(Boolean);
    if (names.length > 0 && inMind === null && !env.reveal) void api.say(listOf(names));
  });
  useEffect(() => {
    // Not everybody can read what stands on the baskets. It is said once, after the question.
    if (roundIndex === 0) return later(introduce, 0);
  }, [later, roundIndex]);

  const pieceNow = (id: string) => stage.current!.querySelector(`[data-piece="${CSS.escape(id)}"]`);

  const drop = ({ pieceId, targetId, target }: Drop) => {
    const { basketId, resourceId } = pieceOf(pieceId);
    const correct = basketId === targetId;
    api.attempt({ question: pieceId, correct, resourceId });
    if (!correct) {
      shakeHead(bodyOf(target), pieceNow(pieceId), env);
      return false;
    }
    swallow(bodyOf(target), env);
    api.sparkle(target);
    setSorted([...sorted, pieceId]);
    const saying = sayName(api, baskets.find(({ id }) => id === basketId)!.label);
    if (sorted.length + 1 === pieces.length) void heard(saying, env.speed).then(() => setHeard(true));
  };
  const pick = (pieceId: string) => {
    setInMind(pieceId);
    void sayName(api, resource(pieceOf(pieceId).resourceId));
  };

  const tile = (id: string, isWaiting = false) => {
    const piece = pieceOf(id);
    return (
      <DragPiece key={id} id={id} label={labelOf(piece)} disabled={isWaiting}>
        <PictureTile resource={resource(piece.resourceId)} showName={!isWaiting && plan!.name !== null} still={isWaiting} state={id === hinted ? 'hint' : 'idle'} />
      </DragPiece>
    );
  };
  const basket = ({ id, label, color, iconId }: SortingRound['baskets'][number], i: number) => {
    const mine = inside.filter((pieceId) => pieceOf(pieceId).basketId === id);
    const name = t(label) || t(S.basket, { n: n(i + 1) });
    return (
      <Basket
        key={id}
        id={id}
        index={i}
        label={name}
        title={mine.length > 0 ? t(S.inside, { name, n: n(mine.length) }) : name}
        name={t(label)}
        icon={iconId === null ? null : (resource(iconId) ?? null)}
        color={color}
        aspect={plan!.aspect}
        height={plan!.baskets.height}
        row={{ isFirst: i % plan!.baskets.cols === 0, isLast: i === baskets.length - 1 || (i + 1) % plan!.baskets.cols === 0 }}
        tag={plan!.tag}
        room={pieces.filter(({ basketId }) => basketId === id).length}
        accepts={(pieceId) => basketsFor(round, pieceId, hint).includes(id)}
        hint={hint > 1 && possible?.includes(id) === true}
        quiet={possible !== null && !possible.includes(id)}
        onTouch={(pieceId) => {
          if (env.paused || env.reveal) return;
          if (!pieceId) nod(stage.current!.querySelector(`[data-target="${CSS.escape(id)}"] .sort-body`), env);
          void sayName(api, pieceId ? resource(pieceOf(pieceId).resourceId) : label);
        }}
      >
        {(spot) =>
          mine.map((pieceId, at) => (
            <DragPiece key={pieceId} id={pieceId} label={labelOf(pieceOf(pieceId))} disabled className="sort-thing" style={spot(at)}>
              <span className="sort-settled">
                <Tile className="sort-ghost">{null}</Tile>
                <Picture resource={resource(pieceOf(pieceId).resourceId)} still alt="" />
              </span>
            </DragPiece>
          ))
        }
      </Basket>
    );
  };

  const style = {
    '--z1-speed': env.speed,
    '--down': `${env.reducedMotion ? 0 : plan?.down}px`,
    '--line-height': lineHeightOf(lang),
    '--name-h': `${plan?.name?.height}px`,
    '--name-letters': `${plan?.name?.letters}px`,
  } as CSSProperties;
  return (
    <div ref={stage} className="sort-stage" data-done={(isDone && !env.reveal) || undefined} style={style}>
      {plan && (
        <DragArea env={env} api={api} onDrop={drop} onPick={pick}>
          <div className="sort-room">
            {/* What there is to do comes first for everybody who listens or uses keys. On the screen it is the other way round. */}
            <div
              className="z1-stage-tray sort-tray"
              data-empty={inside.length === pieces.length || undefined}
              data-beside={plan.line?.beside}
              data-single={plan.shelf.cols * plan.shelf.rows === 1 || undefined}
              style={{ padding: plan.padding, gap: plan.padding, ...lineStyle(plan.line, line.length) }}
            >
              <PieceGrid grid={plan.shelf}>{shelf.map((id, i) => (id === null ? <PieceGap key={`gap ${i}`} /> : tile(id)))}</PieceGrid>
              {plan.line && (
                <div className="sort-line">
                  {line.map((id, i) => (
                    <div key={id} className="sort-waiting" data-behind={i >= plan.line!.seen || undefined} style={{ '--at': Math.min(i, plan.line!.seen - 1), zIndex: line.length - i } as CSSProperties}>
                      {tile(id, true)}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <PieceGrid grid={plan.baskets} className="sort-baskets" style={{ '--gap': `${plan.baskets.gap}px` } as CSSProperties}>
              {baskets.map(basket)}
            </PieceGrid>
          </div>
        </DragArea>
      )}
    </div>
  );
}

/** Below the shelf the line stays in the middle. Beside it, it begins next to the shelf. */
function lineStyle(line: Line | null, waiting: number): CSSProperties | undefined {
  if (!line) return undefined;
  const start = line.beside ? 0 : (line.length - line.size - (Math.min(waiting, line.seen) - 1) * line.step) / 2;
  return { '--line-size': `${line.size}px`, '--line-step': `${line.step}px`, '--line-length': `${line.length}px`, '--line-start': `${start}px` } as CSSProperties;
}

/** A hint is about one thing. When that lies in its basket, everybody thinks again. */
function useHint(hint: number, sorted: number): number {
  const [asked, setAsked] = useState({ hint, sorted });
  if (asked.hint !== hint) setAsked({ hint, sorted });
  return asked.sorted === sorted ? asked.hint : 0;
}

/** Milliseconds between two things that go into their baskets when the answer is shown: a basket with only one thing has to say its whole name. */
const NEXT = 900;

/** What lies in the baskets: whatever was sorted, and when the answer is shown everything else as well. One basket is filled after the other, and says its name. */
function useRevealed(sorted: readonly string[], { baskets, pieces }: SortingRound, env: StageEnv, api: StageApi): readonly string[] {
  const rest = baskets.flatMap(({ id }) => pieces.filter((piece) => piece.basketId === id && !sorted.includes(piece.id)));
  const count = useShownSteps(rest.length, NEXT, env);
  const named = useRef('');
  /** The names wait for one another: behind the words of the friend each new one would take the place of the one before. */
  const names = useRef<Promise<unknown>>(Promise.resolve());
  const isOn = useRef(false);
  useEffect(() => {
    isOn.current = true;
    return () => void (isOn.current = false);
  }, []);
  const tell = useEffectEvent(() => {
    api.sfx('drop');
    // A slow computer leaves out steps, so the first thing of a basket may never have been the last one.
    const { basketId } = rest[count - 1];
    if (named.current === basketId) return;
    named.current = basketId;
    const { label } = baskets.find(({ id }) => id === basketId)!;
    names.current = names.current.then(() => isOn.current && sayName(api, label));
  });
  useEffect(() => {
    if (count > 0) tell();
  }, [count]);
  return env.reveal ? [...sorted, ...rest.slice(0, count).map(({ id }) => id)] : sorted;
}
