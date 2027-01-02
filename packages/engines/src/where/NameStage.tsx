import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { cx } from '@zero1/ui';
import { FitText, heard, Picture, Tile, useChoices, useEnding, useLater, usePress, useStageSize, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { walkWithArrows } from '@zero1/engine-sdk/layout/arrows.ts';
import { useLocale } from '@zero1/i18n';
import { useSaidAnswer } from './answers.ts';
import { Ask, useQuestion } from './Ask.tsx';
import { layoutOf, spotAt } from './layout.ts';
import type { NameRound } from './logic.ts';
import { Mini } from './Mini.tsx';
import type { PlaceId } from './places.ts';
import { planName } from './rooms.ts';
import { boxStyle, frameOf, SceneView } from './SceneView.tsx';
import { S } from './strings.ts';
import { useTouched } from './useTouched.ts';
import { questionFor, wordsFor } from './words.ts';

/** How long one can see what the wrong words would mean. */
const GHOST = 1500;

/** "Where is the cat?" Something hides in the picture, and the child finds the words. */
export function NameStage({ round: { world, thingId, answer, choices: places, pictures }, env, api }: { round: NameRound; env: StageEnv; api: StageApi }) {
  const { t, spoken, lang } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const thing = env.resource(thingId);
  const answerId = places.includes(answer) ? answer : answer.replace(':other', '');
  const [isTold, setTold] = useState(false);

  const choices = useChoices({
    env, api, ids: places, answerId, question: answer,
    onRight: () => void heard(api.say(spoken(S.itIs, { place: wordsFor(world, answerId, spoken) })), env.speed).then(() => setTold(true)),
  });
  useEnding(choices.isSolved, isTold, env, api);
  const isOpen = !choices.isSolved && !env.reveal;
  const hasPictures = pictures || env.hint > 0;
  const answers = hasPictures ? [] : places.map((place) => wordsFor(world, place, spoken));
  const question = useQuestion({ spoken: thing ? questionFor(thing, lang, spoken) : '', answers, isOpen, env, api });
  useSaidAnswer(spoken(S.shown, { text: wordsFor(world, answerId, spoken) }), env, api);

  const [ghost, setGhost] = useState<{ place: PlaceId; key: number } | null>(null);
  const { later } = useLater(env.held);
  useEffect(() => (ghost ? later(() => setGhost(null), GHOST / env.speed) : undefined), [ghost, later, env.speed]);
  const choose = (place: PlaceId, tile: HTMLElement) => {
    if (!isOpen || env.paused) return;
    question.stop();
    choices.choose(place, tile);
    if (place === answerId) return;
    void api.say(spoken(S.thatIs, { place: wordsFor(world, place, spoken) }));
    setGhost({ place, key: (ghost?.key ?? 0) + 1 });
  };

  const layout = useMemo(() => layoutOf(world), [world]);
  const plan = planName(size, places.length, hasPictures, env.scale, world.person !== null && world.marks.length > 0);
  const frame = frameOf(layout, plan.scene.width, plan.scene.height);
  const spot = spotAt(layout, answer);
  const { touched, onPointerUp } = useTouched({ layout, frame, person: world.person, onTouched: question.stop, env, api });

  const [hops, setHops] = useState(0);
  const pressThing = usePress(() => {
    if (!thing || env.paused) return;
    setHops(hops + 1);
    question.stop();
    void api.playSound(thing).then((wasHeard) => { if (!wasHeard) void api.sayResource(thing); });
  });
  const isFound = !isOpen;
  return (
    <div ref={stage} className="wh-stage" style={{ '--z1-speed': env.speed } as CSSProperties} onKeyDown={walkWithArrows}>
      {size.width > 0 && (
        <div className="wh-name" data-wide={plan.isWide || undefined} style={{ gap: plan.gap }}>
          <div className="wh-side" style={{ width: plan.scene.width + 2 * plan.frame, gap: plan.gap }}>
            <Ask text={thing ? questionFor(thing, lang, t) : ''} isHeard={question.isHeard} style={{ height: plan.ask }} onPress={question.ask}>
              <Picture resource={thing} still alt="" className="wh-ask-thing" />
            </Ask>
            <div className="wh-frame" style={{ width: plan.scene.width + 2 * plan.frame, height: plan.scene.height + 2 * plan.frame, padding: plan.frame }}>
              <div className="wh-inner" onPointerUp={onPointerUp}>
                <SceneView world={world} layout={layout} frame={frame} touched={touched}>
                  {ghost && (
                    <span key={`ghost ${ghost.key}`} className="wh-ghost" style={boxStyle(frame, spotAt(layout, ghost.place).box, spotAt(layout, ghost.place).layer)}>
                      <Picture resource={thing} still alt="" />
                    </span>
                  )}
                  <button type="button" key={`thing ${hops}`} className="wh-thing" data-found={isFound || undefined} data-hop={hops > 0 || undefined} aria-label={t(thing?.name)} style={boxStyle(frame, spot.box, spot.layer)} {...pressThing}>
                    <Picture resource={thing} alt="" />
                  </button>
                </SceneView>
              </div>
            </div>
          </div>
          <div role="group" aria-label={t(S.answers)} className="wh-answers" style={{ gap: plan.gap, gridTemplateColumns: `repeat(${plan.cols}, ${plan.tile.width}px)` }}>
            {places.map((place, i) => (
              <Tile key={place} size={plan.tile} state={choices.stateOf(place)} label={wordsFor(world, place, t)} className={cx('wh-answer', question.answer === i && 'wh-answer-heard')} onPress={(tile) => choose(place, tile)}>
                <span className="wh-answer-row" data-stacked={plan.isStacked || undefined}>
                  {hasPictures && <Mini world={world} place={place === answerId ? answer : place} width={plan.mini.width} height={plan.mini.height} />}
                  <FitText className="wh-answer-words">{wordsFor(world, place, t)}</FitText>
                </span>
              </Tile>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
