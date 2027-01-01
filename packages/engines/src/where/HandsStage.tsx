import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Drawing } from '@zero1/art';
import { FitText, heard, Tile, useChoices, useEnding, usePress, useStageSize, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { walkWithArrows } from '@zero1/engine-sdk/layout/arrows.ts';
import { useLocale } from '@zero1/i18n';
import { useSaidAnswer } from './answers.ts';
import { handSvg, SIDE_PAINT } from './hands.ts';
import type { HandsRound } from './logic.ts';
import { PERSON_BOX, personSvg } from './people.ts';
import type { Side } from './places.ts';
import { inPicture } from './plan.ts';
import { planHands } from './rooms.ts';
import { MARK_NAMES, S } from './strings.ts';

const SIDES: Side[] = ['left', 'right'];

/** A hand, or somebody who holds one up. Left or right? The answers stand on their own sides, in every language. */
export function HandsStage({ round: { who, side, seen, turn, skin, pictures }, env, api }: { round: HandsRound; env: StageEnv; api: StageApi }) {
  const { t, spoken } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const plan = planHands(size, env.scale);
  const [isTold, setTold] = useState(false);
  const words = side === 'left' ? S.leftHand : S.rightHand;
  const choices = useChoices({
    // With two answers the first hint cannot leave one out. It turns the picture instead.
    env: { ...env, hint: env.hint > 1 ? 2 : 0 },
    api, ids: SIDES, answerId: side, question: `${who} ${side}`,
    onRight: () => void heard(api.say(spoken(words)), env.speed).then(() => setTold(true)),
  });
  useEnding(choices.isSolved, isTold, env, api);
  useSaidAnswer(spoken(S.shown, { text: spoken(words) }), env, api);
  // Nothing glows after the first hint, so the friend says what has changed, and what helps.
  const giveTip = useEffectEvent(() => void api.say(spoken(who === 'hand' ? S.tipHand : S.tipPerson)));
  useEffect(() => {
    if (env.hint === 1) giveTip();
  }, [env.hint]);
  const isOver = choices.isSolved || env.reveal;

  /** Upright, and people from behind, as we see ourselves. The hands on the answers then show the same side as the hand in question. */
  const isHelped = env.hint > 0 || isOver;
  const facing = isHelped && who !== 'hand' ? 'back' : seen;
  const cuff = isOver ? SIDE_PAINT[side] : 'purple';
  const svg = useMemo(
    () => (who === 'hand' ? handSvg({ side, seen, turn, skin, cuff }) : personSvg(who, facing, { raised: inPicture(side, facing), mitt: isOver ? SIDE_PAINT[side] : 'yellow' })),
    [who, side, seen, facing, turn, skin, cuff, isOver],
  );
  const [hops, setHops] = useState(0);
  const press = usePress(() => {
    if (env.paused) return;
    setHops(hops + 1);
    api.sfx('tap');
  });
  const name = who === 'hand' ? t(seen === 'back' ? S.handBack : S.handPalm) : t(facing === 'back' ? S.turnedAway : S.facing, { name: t(MARK_NAMES[who]) });
  const answer = (one: Side) => (
    <Tile
      key={one}
      size={plan.answer}
      paint={SIDE_PAINT[one]}
      state={choices.stateOf(one)}
      label={t(one === 'left' ? S.leftHand : S.rightHand)}
      className="wh-half"
      onPress={(tile) => {
        if (isOver || env.paused) return;
        choices.choose(one, tile);
        if (one !== side) void api.say(spoken(one === 'left' ? S.leftHand : S.rightHand));
      }}
    >
      <span className="wh-half-parts">
        {(pictures || isHelped) && <Drawing svg={handSvg({ side: one, seen: isHelped && who === 'hand' ? seen : 'back', skin })} className="wh-half-hand" />}
        <FitText className="wh-half-word" data-big={!(pictures || isHelped) || undefined}>{t(one === 'left' ? S.left : S.right)}</FitText>
      </span>
    </Tile>
  );
  return (
    <div ref={stage} className="wh-stage" style={{ '--z1-speed': env.speed } as CSSProperties} onKeyDown={walkWithArrows}>
      {size.width > 0 && (
        // Left is left. This is never mirrored.
        <div className="wh-hands" dir="ltr" data-wide={plan.isWide || undefined} style={{ gap: plan.gap }}>
          {answer('left')}
          <button type="button" className="wh-disc" style={{ width: plan.hand, height: plan.hand }} aria-label={name} {...press}>
            <span key={hops} className="wh-disc-inner" data-hop={hops > 0 || undefined}>
              <Drawing
                key={facing}
                svg={svg}
                className={who === 'hand' ? 'wh-hand' : 'wh-person'}
                // The drawing of a hand is turned already, so that its light is right. A hint turns it back.
                style={{ rotate: `${who === 'hand' ? (isHelped ? -turn : 0) : isHelped ? 0 : turn}deg`, aspectRatio: who === 'hand' ? 1 : PERSON_BOX.width / PERSON_BOX.height }}
              />
            </span>
          </button>
          {answer('right')}
        </div>
      )}
    </div>
  );
}
