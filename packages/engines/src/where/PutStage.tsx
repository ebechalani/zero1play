import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { DragArea, DragPiece, DropTarget, heard, Picture, useEnding, useIsAsking, useShownSteps, useStageSize, useTargetView, type Drop, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useToldSteps } from './answers.ts';
import { Ask, useQuestion } from './Ask.tsx';
import { layoutOf, type Spot } from './layout.ts';
import type { PutRound } from './logic.ts';
import { Mini } from './Mini.tsx';
import { isTrueAt, type PlaceId } from './places.ts';
import { planPut } from './rooms.ts';
import { boxStyle, frameOf, SceneView } from './SceneView.tsx';
import { S } from './strings.ts';
import { useTouched } from './useTouched.ts';
import { wishFor, wordsFor } from './words.ts';

/** Milliseconds for each thing in the solution: long enough to hear where it goes. */
const SHOW = 2800;

const pieceId = (index: number) => `thing-${index}`;

/** "Put the ball under the table." One thing after the other finds its place. */
export function PutStage({ round: { world, errands, pictures }, env, api }: { round: PutRound; env: StageEnv; api: StageApi }) {
  const { t, spoken, lang } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  /** Where things were put, in the order of the errands. */
  const [placed, setPlaced] = useState<readonly PlaceId[]>([]);
  /** Things whose words were heard. The next wish waits for that. */
  const [told, setTold] = useState(0);
  const count = placed.length;
  const isDone = count === errands.length;
  const current = env.reveal ? undefined : errands[count];
  // The solution goes on where the child has stopped, one thing after the other.
  const shown = useShownSteps(errands.length - count, SHOW, env);
  const shownCount = count + shown;
  /** What the line above the room is about. */
  const errand = env.reveal ? errands[Math.max(count, shownCount - 1)] : current;
  const thing = errand && env.resource(errand.thingId);

  // Every thing starts with its own hints.
  const [helped, setHelped] = useState(0);
  const hint = isDone ? 0 : env.hint - helped;
  const question = useQuestion({ spoken: current && thing ? wishFor(thing, world, current.place, lang, spoken) : '', isOpen: current !== undefined && told === count, env, api });
  useEnding(isDone, told === errands.length, env, api);

  const layout = useMemo(() => layoutOf(world), [world]);
  const plan = planPut(size, env.scale);
  const frame = frameOf(layout, plan.scene.width, plan.scene.height);
  const { touched, onPointerUp } = useTouched({ layout, frame, person: world.person, env, api });

  const put = ({ targetId, target }: Drop): boolean => {
    if (!current) return false;
    const correct = isTrueAt(world, current.place, targetId);
    api.attempt({ question: `${count + 1}: ${current.place}`, correct });
    const words = wordsFor(world, targetId, spoken);
    if (!correct) {
      void api.say(spoken(S.thatIs, { place: words }));
      return false;
    }
    setPlaced([...placed, targetId]);
    setHelped(env.hint);
    api.sparkle(target);
    void heard(api.say(spoken(S.itIs, { place: wordsFor(world, current.place, spoken) })), env.speed).then(() => setTold(count + 1));
    return true;
  };

  // Whoever plays with keys goes on with the next thing, which was not there yet when this one was put down.
  useEffect(() => {
    if (count === 0) return;
    const timer = setTimeout(() => {
      if (document.activeElement?.matches('.wh-put')) stage.current?.querySelector<HTMLElement>('.wh-piece [tabindex]')?.focus({ preventScroll: true });
    });
    return () => clearTimeout(timer);
  }, [count]);

  useToldSteps({ shown, textOf: (step) => wordsFor(world, errands[count + step].place, spoken), env, api });

  /** What lies on a spot: things that were put there, and those that the solution has shown by now. */
  const thingsOn = (place: PlaceId) => errands.flatMap((errand, i) => ((placed[i] ?? (i < shownCount ? errand.place : null)) === place ? [i] : []));
  /** The first hint leaves two places, the second one only the right one. */
  const glows = useMemo(() => {
    if (hint < 1 || !current) return [];
    const free = layout.spots.map(({ place }) => place).filter((place) => !placed.includes(place));
    const right = free.filter((place) => isTrueAt(world, current.place, place));
    const wrong = free.filter((place) => !isTrueAt(world, current.place, place));
    return hint > 1 ? right.slice(0, 1) : [...right.slice(0, 1), ...wrong.slice(count % Math.max(1, wrong.length)).slice(0, 1)];
  }, [hint, current, layout, placed, world, count]);

  const nameOf = (index: number) => t(env.resource(errands[index].thingId)?.name);
  return (
    <div ref={stage} className="wh-stage" style={{ '--z1-speed': env.speed } as CSSProperties}>
      {size.width > 0 && (
        <DragArea env={env} api={api} onDrop={put} className="wh-put">
          <div className="wh-put-parts" style={{ gap: plan.gap }}>
            <Ask text={thing && errand ? wishFor(thing, world, errand.place, lang, t) : t(S.done)} isHeard={question.isHeard} style={{ height: plan.ask }} onPress={question.ask}>
              {!errand && (
                <span className="wh-ask-done">
                  <Icon name="check" />
                </span>
              )}
              {errand && (pictures || hint > 0 || env.reveal) && <Mini world={world} place={errand.place} width={Math.round(plan.ask * 1.35)} height={Math.round(plan.ask * 0.84)} />}
              {errand && !pictures && hint === 0 && !env.reveal && <Picture resource={thing} still alt="" className="wh-ask-thing" />}
            </Ask>
            <div className="wh-put-table" data-wide={plan.isWide || undefined} style={{ gap: plan.gap }}>
              <div className="wh-frame" style={{ width: plan.scene.width + 2 * plan.frame, height: plan.scene.height + 2 * plan.frame, padding: plan.frame }}>
                <div className="wh-inner" onPointerUp={onPointerUp}>
                  <SceneView world={world} layout={layout} frame={frame} touched={touched}>
                    {layout.spots.map((spot) => {
                      const things = thingsOn(spot.place);
                      return (
                        <DropTarget
                          key={spot.place}
                          id={spot.place}
                          label={wordsFor(world, spot.place, t)}
                          accepts={!placed.includes(spot.place)}
                          className="wh-spot"
                          style={boxStyle(frame, spot.hit, spot.layer)}
                          data-hint={glows.includes(spot.place) || undefined}
                        >
                          {things.length === 0 && <Pad spot={spot} hint={glows.includes(spot.place)} style={inside(spot, frame.scale)} />}
                          {things.map((index) => (
                            <DragPiece key={index} id={pieceId(index)} label={`${nameOf(index)}, ${wordsFor(world, spot.place, t)}`} disabled className="wh-placed" style={inside(spot, frame.scale)}>
                              <Picture resource={env.resource(errands[index].thingId)} alt="" />
                            </DragPiece>
                          ))}
                        </DropTarget>
                      );
                    })}
                  </SceneView>
                </div>
              </div>
              <div className="wh-tray" style={{ width: plan.tray.width, height: plan.tray.height }}>
                {current && (
                  <span className="wh-plinth" style={{ width: plan.piece, height: plan.piece }}>
                    <DragPiece key={count} id={pieceId(count)} label={nameOf(count)} className="wh-piece" style={{ '--piece-w': `${plan.piece}px` } as CSSProperties}>
                      <Picture resource={thing} alt="" />
                    </DragPiece>
                  </span>
                )}
                {errands.length > 1 && (
                  <span className="wh-waiting">
                    {errands.map(({ thingId }, i) => (
                      <span key={i} data-done={i < shownCount || undefined} data-now={(i === count && !env.reveal) || undefined}>
                        {i < shownCount ? <Icon name="check" /> : <Picture resource={env.resource(thingId)} still alt="" />}
                      </span>
                    ))}
                  </span>
                )}
              </div>
            </div>
          </div>
        </DragArea>
      )}
    </div>
  );
}

/** The picture of a spot, seen from the corner of the place where one may let go. */
const inside = ({ box, hit }: Spot, scale: number): CSSProperties =>
  ({ left: (box.x - hit.x) * scale, top: (box.y - hit.y) * scale, width: box.width * scale, height: box.height * scale, '--piece-w': `${box.width * scale}px` }) as CSSProperties;

/** A soft bubble that shows where something may be put. Behind a table one sees only the upper half of it. */
function Pad({ spot, hint, style }: { spot: Spot; hint: boolean; style: CSSProperties }) {
  const view = useTargetView(spot.place);
  const isAsking = useIsAsking();
  return (
    <span className="wh-pad" data-view={view} data-hint={hint || undefined} data-asking={isAsking || undefined} style={style}>
      <i />
    </span>
  );
}
