import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { DragArea, DragPiece, PictureTile, PieceGap, StageLayout, useEnding, useShownSteps, useStageSize, type Drop, type Grid, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import './drag-drop.css';
import { helpWith, isAside } from './help.ts';
import type { DragConfig, DragRound } from './logic.ts';
import { Board, lettersOf, PairPlace, Settled, ShadowPlace, sizesOf, WordPlace } from './places.tsx';
import { S } from './strings.ts';
import { haveSameShadow } from '../kit/shadow.ts';
import { exchange } from './twins.ts';
import { lineHeightOf, usePlan } from './usePlan.ts';
import { useNames } from './voice.ts';

type Piece = DragRound['pieces'][number];

/** Milliseconds between two pictures that go to their places when the answer is shown. */
const NEXT = 1100;

const pieceOn = (stage: HTMLElement, id: string) => stage.querySelector(`[data-piece="${CSS.escape(id)}"]`)!;

/** A hint is about one picture. When that is in its place, everybody thinks again. */
function useHint(hint: number, placed: number): number {
  const [asked, setAsked] = useState({ hint, placed });
  if (asked.hint !== hint) setAsked({ hint, placed });
  return asked.placed === placed ? asked.hint : 0;
}

export function Stage({ round: planned, env, api }: StageProps<DragConfig, DragRound>) {
  /** Two things with the same shadow may change their places. */
  const [round, setRound] = useState(planned);
  const { mode, targets, pieces } = round;
  const { t, n, spoken, lang } = useLocale();
  const room = useRef<HTMLDivElement>(null);
  const size = useStageSize(room);
  const plan = usePlan(room, size, planned, env);
  const named = plan?.text !== undefined;
  const [placed, setPlaced] = useState<readonly string[]>([]);
  /** The piece that was touched last. */
  const [inMind, setInMind] = useState<string | null>(null);
  /** The piece of every miss. */
  const [missed, setMissed] = useState<readonly string[]>([]);
  const [isHeard, setHeard] = useState(false);
  const names = useNames(env, api);
  useEnding(placed.length === targets.length, isHeard, env, api);

  const rest = targets.flatMap(({ id }) => pieces.filter((piece) => piece.targetId === id && !placed.includes(piece.id)));
  const shown = useShownSteps(rest.length, NEXT, env);
  const found = [...placed, ...rest.slice(0, shown).map(({ id }) => id)];
  const tellShown = useEffectEvent(() => {
    api.sfx('drop');
    names.sayUnlessBusy(...wordsOf(rest[shown - 1]!));
  });
  useEffect(() => {
    if (shown > 0) tellShown();
  }, [shown]);

  const isDone = found.length === targets.length;
  const hint = useHint(env.hint, placed.length);
  const help = helpWith(round, found, hint, inMind);
  const { resource } = env;
  const nameOf = (id: string) => t(resource(id)?.name);
  /** What is said about a picture in its place: its name, and that of its partner. */
  const wordsOf = ({ resourceId, targetId }: Piece) => (mode === 'pairs' ? [resourceId, targets.find(({ id }) => id === targetId)!.resourceId] : [resourceId]);
  const tellHint = useEffectEvent(() => {
    const piece = pieces.find(({ id }) => id === help.pieceId);
    const thing = spoken(resource(piece?.resourceId ?? '')?.name);
    // Without a name the companion has words of its own.
    if (thing) void api.say(spoken(help.placesFor(piece!.id).length > 1 ? S.either : S.here, { thing }));
  });
  useEffect(() => {
    if (env.hint > 0) tellHint();
  }, [env.hint]);

  const drop = ({ pieceId, targetId, target }: Drop) => {
    const piece = pieces.find(({ id }) => id === pieceId)!;
    const isTwin = mode === 'shadow' && piece.targetId !== targetId && haveSameShadow(pieceOn(room.current!, pieceId), target);
    const correct = piece.targetId === targetId || isTwin;
    api.attempt({ question: pieceId, correct, resourceId: piece.resourceId });
    if (!correct) {
      const misses = [...missed, pieceId];
      setMissed(misses);
      if (isAside(piece, env.hint, misses)) {
        void api.say(spoken(S.aside));
        // A screen reader says only the last thing, and "Try another place" would be wrong now.
        queueMicrotask(() => api.announce(t(S.aside)));
      }
      return false;
    }
    api.sparkle(target);
    if (isTwin) setRound(exchange(round, pieceId, targetId));
    setPlaced([...placed, pieceId]);
    const toSay = wordsOf({ ...piece, targetId });
    if (placed.length + 1 < targets.length) void names.say(...toSay);
    else void names.sayLast(...toSay).then(() => setHeard(true));
  };
  const pick = (pieceId: string) => {
    setInMind(pieceId);
    // The name of a picture is the word that a beginning reader looks for. Only with a hint it is said before it was found.
    if (mode !== 'words' || hint > 0) void names.say(pieces.find(({ id }) => id === pieceId)!.resourceId);
  };

  const labelOf = ({ id, resourceId }: Piece) => nameOf(resourceId) || t(S.picture, { n: n(pieces.findIndex((each) => each.id === id) + 1) });
  const inTray = (piece: Piece) => {
    if (found.includes(piece.id)) return <PieceGap key={piece.id} />;
    const isResting = isDone || isAside(piece, env.hint, missed);
    return (
      <DragPiece key={piece.id} id={piece.id} label={labelOf(piece)} disabled={isResting}>
        <PictureTile resource={resource(piece.resourceId)} showName={named} state={isResting ? 'disabled' : piece.id === help.pieceId ? 'hint' : 'idle'} />
      </DragPiece>
    );
  };

  const possible = help.pieceId === undefined ? null : help.placesFor(help.pieceId);
  const place = ({ id, resourceId }: DragRound['targets'][number], i: number, { cols, rows }: Grid) => {
    const piece = pieces.find((each) => each.targetId === id);
    const isFound = piece !== undefined && found.includes(piece.id);
    const name = nameOf(resourceId);
    const settled = isFound ? (
      <DragPiece key={piece.id} id={piece.id} label={labelOf(piece)} disabled>
        <Settled resource={resource(piece.resourceId)} named={named} />
      </DragPiece>
    ) : null;
    return {
      id,
      order: i,
      label: !name ? t(S.picture, { n: n(i + 1) }) : mode === 'pairs' ? name : t(mode === 'shadow' ? S.shadow : S.word, { name }),
      accepts: (pieceId: string) => help.placesFor(pieceId).includes(id),
      // Below the last row is the tray, or the edge of the screen when the tray stands beside it.
      waitAt: plan!.direction === 'row' && i >= cols * (rows - 1) ? 0 : 1,
      resource: resource(resourceId),
      named,
      hint: hint > 1 && !isFound && possible?.[0] === id,
      quiet: possible !== null && !isFound && !possible.includes(id),
      children: settled,
    };
  };

  const question = (grid: Grid) => {
    const inside = plan!.inside(grid);
    const { tile } = inside;
    if (mode === 'shadow') return <Board grid={grid} inside={inside}>{targets.map((target, i) => <ShadowPlace key={target.id} tile={tile} {...place(target, i, grid)} />)}</Board>;
    const Look = mode === 'pairs' ? PairPlace : WordPlace;
    return targets.map((target, i) => (
      <div key={target.id} className="dd-cell" style={{ ...sizesOf(inside), width: grid.width, height: grid.height }}>
        <Look tile={tile} lying={plan!.lying} {...place(target, i, grid)} />
      </div>
    ));
  };

  const style = { '--z1-speed': env.speed, '--line-height': lineHeightOf(lang), ...lettersOf(plan?.text) } as CSSProperties;
  return (
    <div ref={room} className="dd-stage" data-done={(isDone && !env.reveal) || undefined} style={style}>
      {plan && (
        <DragArea env={env} api={api} onDrop={drop} onPick={pick}>
          <StageLayout env={env} direction={plan.direction} question={{ count: targets.length, ...plan.places, children: question }} tray={{ count: pieces.length, ...plan.pieces, children: pieces.map(inTray) }} />
        </DragArea>
      )}
    </div>
  );
}
