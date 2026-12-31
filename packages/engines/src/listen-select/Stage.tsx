import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Caption, PictureTile, useChoices, useEnding, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { walkWithArrows } from '@zero1/engine-sdk/layout/arrows.ts';
import { useLocale } from '@zero1/i18n';
import { clamp } from '../kit/pictures.ts';
import { Answer } from './Answer.tsx';
import { READABLE, usePen } from './letters.ts';
import './listen-select.css';
import { useListening } from './listening.ts';
import type { ListenConfig, ListenRound } from './logic.ts';
import { planStage } from './room.ts';
import { S } from './strings.ts';
import { Toy } from './Toy.tsx';

/** Around the stage, for the rings and signs of the outer pictures. */
const EDGE = 10;
/** Pictures that are smaller are hard to touch. */
const TOUCHABLE = 64;
/** Somebody plays with keys. Every round is a new stage, so this is remembered outside of it. */
let hasKeys = false;

export function Stage({ round: { targetId, choiceIds, prompt, showWord }, env, api }: StageProps<ListenConfig, ListenRound>) {
  const { t, n, lang } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const toy = useRef<HTMLButtonElement>(null);
  const { width, height } = useStageSize(stage);
  const capsuleFor = usePen();
  const nameOf = (id: string) => t(env.resource(id)?.name);
  const labelOf = (id: string) => nameOf(id) || t(S.picture, { n: n(choiceIds.indexOf(id) + 1) });

  // What glows with the first hint is decided here, so it only hears of the second one.
  const choices = useChoices({
    env: { ...env, hint: env.hint > 1 ? 2 : 0 },
    api,
    ids: choiceIds,
    answerId: targetId,
    resourceId: targetId,
    onRight: () => api.announce(t(S.right, { name: labelOf(targetId) })),
  });
  const isOver = choices.isSolved || env.reveal;
  const isAsking = !isOver && !env.paused;
  const listening = useListening({ target: env.resource(targetId), prompt, env, api, isAsking });
  const press = usePress(listening.ask);
  const [isTold, setTold] = useState(false);
  useEnding(choices.isSolved, isTold, env, api);

  const [missed, setMissed] = useState<readonly string[]>([]);
  const choose = (id: string, tile: HTMLElement) => {
    choices.choose(id, tile);
    if (id === targetId || !isAsking) return;
    setMissed([...missed, id]);
    api.announce(t(S.again, { name: labelOf(id) }));
    listening.askAgain();
  };

  /* ---------- Hints ---------- */

  /** One of two cannot become quiet without telling the answer, so the word is written instead. */
  const isPair = choiceIds.length === 2;
  const [resting, setResting] = useState<readonly string[]>([]);
  const isQuiet = (id: string) => !isOver && env.hint > 0 && !isPair && (resting.includes(id) || missed.includes(id));
  const help = useEffectEvent((hint: number) => {
    if (isOver) return;
    if (hint > 1) api.announce(t(S.glows, { name: labelOf(targetId) }));
    else if (isPair) api.announce(t(S.read, { word: labelOf(targetId) }));
    else {
      // Half of them stay and glow, at least two. Those that were tried already go first.
      const open = choiceIds.filter((id) => id !== targetId && !missed.includes(id));
      const next = open.slice(Math.max(2, Math.ceil(choiceIds.length / 2)) - 1);
      setResting(next);
      const names = choiceIds.filter((id) => id === targetId || (open.includes(id) && !next.includes(id))).map(labelOf);
      api.announce(t(S.oneOf, { names: names.join(lang === 'ar' ? '، ' : ', ') }));
    }
    listening.askAgain();
  });
  useEffect(() => {
    if (env.hint > 0) help(env.hint);
  }, [env.hint]);
  const lookOf = (id: string) => {
    const state = choices.stateOf(id);
    return state === 'idle' && env.hint === 1 && !isPair && !isQuiet(id) ? 'hint' : state;
  };
  const tellAnswer = useEffectEvent(() => api.announce(t(S.shown, { name: labelOf(targetId) })));
  useEffect(() => {
    if (env.reveal) tellAnswer();
  }, [env.reveal]);

  /* ---------- Room for everything ---------- */

  const names = choiceIds.map(nameOf).join('\n');
  const letters = Math.max(READABLE, Math.min(width, height) * 0.038) * env.scale;
  const { scale, dir, showWords } = env;
  /** Where nothing can be heard, names below the pictures help to find the word on the toy. Their room is there before them, so that nothing moves. */
  const { isSilent } = listening;
  const hasNames = showWords || (isSilent && (env.hint > 0 || env.difficulty === 1));
  const plan = useMemo(() => {
    if (width === 0) return null;
    const words = names.split('\n');
    const wishes = { width: width - 2 * EDGE, height: height - 2 * EDGE, count: words.length, scale, dir, feet: [capsuleFor(words, letters, 1), capsuleFor(words, letters, 2)] };
    const plain = planStage(wishes);
    if (!(showWords || isSilent) || !plain) return plain && { ...plain, label: null };
    const [one, two] = ([1, 2] as const).map((lines) => {
      const label = capsuleFor(words, letters, lines);
      const named = planStage({ ...wishes, label: { width: label.width, height: label.height * 0.72 } });
      return named && { ...named, label };
    });
    // Names on one line are easier to read. When there is no room for names at all, the pictures count more.
    const named = one && one.disc > (two?.disc ?? 0) * 0.8 ? one : two;
    return named && named.disc > Math.max(TOUCHABLE, plain.disc * 0.6) ? named : { ...plain, label: null };
  }, [width, height, names, letters, scale, dir, showWords, isSilent, capsuleFor]);

  const isReady = plan !== null;
  const enter = useEffectEvent(() => {
    // What had the focus is gone with the last round. Whoever plays with keys begins here, and nobody else needs to see it.
    if (hasKeys && document.activeElement === document.body) toy.current!.focus({ preventScroll: true });
    if (env.reducedMotion || isOver) return;
    // Nobody can touch what is not to be seen yet.
    [toy.current!, ...stage.current!.querySelectorAll('[data-piece]')].forEach((element, i) =>
      element.animate([{ opacity: 0, scale: 0.6, pointerEvents: 'none' }, { opacity: 1, pointerEvents: 'auto', offset: 0.5 }, { scale: 1, pointerEvents: 'auto' }], {
        duration: 340 / env.speed,
        delay: (i * clamp(240 / choiceIds.length, 20, 60)) / env.speed,
        easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)',
        fill: 'backwards',
      }),
    );
  });
  useLayoutEffect(() => {
    if (isReady) enter();
  }, [isReady]);

  const word = showWord || isSilent || (isPair && env.hint > 0) ? nameOf(targetId) : undefined;
  return (
    <div
      ref={stage}
      className="ls-stage"
      data-over={isOver || undefined}
      style={{ '--z1-speed': env.speed } as CSSProperties}
      onKeyDownCapture={() => void (hasKeys = true)}
      onPointerDownCapture={() => void (hasKeys = false)}
      onKeyDown={walkWithArrows}
    >
      {plan && (
        <div className="ls-table">
          <button
            ref={toy}
            type="button"
            className="ls-button"
            style={{ width: plan.ring.size, height: plan.ring.size, left: plan.ring.x - plan.ring.size / 2, top: plan.ring.y - plan.ring.size / 2 }}
            aria-label={word ? t(S.read, { word }) : t(S.listen)}
            aria-disabled={!isAsking || undefined}
            {...press}
          >
            <Toy size={plan.ring.size} foot={plan.foot} word={word} isLit={isPair && env.hint === 1} isHeard={listening.isHeard && !isOver} icon={isSilent ? 'sound-off' : prompt === 'sound' ? 'waveform' : 'sound'} />
          </button>
          <div role="group" aria-label={t(S.pictures)} className="ls-pictures">
            {choiceIds.map((id, i) => (
              <span
                key={id}
                data-piece={id}
                className="ls-picture"
                data-quiet={isQuiet(id) || undefined}
                style={{ left: plan.spots[i].x - plan.disc / 2, top: plan.spots[i].y - plan.disc / 2, width: plan.disc, height: plan.disc }}
              >
                <PictureTile resource={env.resource(id)} size={plan.disc} state={lookOf(id)} label={labelOf(id)} className="ls-disc" onPress={(tile) => choose(id, tile)} />
                {hasNames && plan.label && (
                  <span className="ls-name" style={{ fontSize: letters, width: plan.label.width }} aria-hidden>
                    <Caption style={{ fontSize: 'inherit' }}>{nameOf(id)}</Caption>
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}
      {isOver && (
        <Answer
          resource={env.resource(targetId)}
          toy={toy}
          picture={() => stage.current?.querySelector(`[data-piece="${targetId}"]`)}
          env={env}
          api={api}
          listening={listening}
          onTold={() => setTold(true)}
        />
      )}
    </div>
  );
}
