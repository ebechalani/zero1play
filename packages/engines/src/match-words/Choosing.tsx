import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { PictureTile, StageLayout, useChoices, useEnding, useLater, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { WordsConfig, WordsRound } from './logic.ts';
import { planChoosing, useRoom } from './room.ts';
import { S } from './strings.ts';
import { Listen, Word, Zero } from './things.tsx';
import { Together } from './Together.tsx';

type ChoosingProps = Pick<StageProps<WordsConfig, WordsRound>, 'env' | 'api'> & { round: Exclude<WordsRound, { mode: 'connect' }> };

/** Milliseconds: the friend speaks first when somebody asks for help. */
const AFTER_FRIEND = 800;

/** One picture and words to choose from, or one word and pictures to choose from. */
export function Choosing({ round: { mode, targetId, choiceIds }, env, api }: ChoosingProps) {
  const { t } = useLocale();
  const room = useRef<HTMLDivElement>(null);
  const size = useRoom(room);
  const question = useRef<HTMLDivElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const [isHeard, setHeard] = useState(false);
  const target = env.resource(targetId);
  const nameOf = (id: string) => t(env.resource(id)?.name);
  const name = nameOf(targetId);
  /** With two to choose from a glow would be the answer, so the first hint is to listen. */
  const isToHear = choiceIds.length === 2 && env.hint === 1 && !env.reveal;
  const choices = useChoices({ env: isToHear ? { ...env, hint: 0 } : env, api, ids: choiceIds, answerId: targetId, resourceId: targetId, onRight: () => api.announce(t(S.together, { name })) });
  const { isSolved } = choices;

  useEnding(isSolved, isHeard, env, api);

  // Help can be heard, too.
  const { later } = useLater(env.held);
  const sayTarget = useEffectEvent(() => {
    if (target && !isSolved && !env.reveal) void api.sayResource(target);
  });
  useEffect(() => {
    if (env.hint > 0) return later(sayTarget, AFTER_FRIEND);
  }, [env.hint, later]);

  const choose = (id: string, tile: HTMLElement) => {
    if (isSolved || env.paused || env.reveal) return;
    choices.choose(id, tile);
    if (id === targetId) return;
    // Hearing what was chosen tells more than "try again".
    const other = env.resource(id);
    if (other) void api.sayResource(other);
    api.announce(t(S.lookAgain, { name: nameOf(id) }));
  };

  const asksForWord = mode === 'picture-to-word';
  const choice = (id: string) => {
    const props = { state: choices.stateOf(id), onPress: (tile: HTMLElement) => choose(id, tile) };
    return (
      <div key={id} ref={id === targetId ? answer : undefined}>
        {asksForWord ? <Word text={nameOf(id)} {...props} /> : <PictureTile resource={env.resource(id)} className="mw-disc" {...props} />}
      </div>
    );
  };
  const asked = (
    <div ref={question}>
      {/* Hearing a word that should be read would give the answer away, so that is a hint. */}
      <Listen resource={target} env={env} api={api} on={asksForWord || env.hint > 0} isLit={isToHear && !isSolved}>
        {asksForWord ? <Zero resource={target} /> : <Word text={name} />}
      </Listen>
    </div>
  );
  const plan = planChoosing(size, env.scale, asksForWord ? choiceIds.map(nameOf) : [name], asksForWord, choiceIds.length);

  const showsAnswer = isSolved || env.reveal;
  return (
    <div className="mw-stage" data-over={showsAnswer || undefined}>
      <div ref={room} className="mw-asking">
        <StageLayout env={env} direction={plan.direction} question={{ ...plan.question, children: asked }} tray={{ ...plan.tray, children: choiceIds.map(choice) }} />
      </div>
      {showsAnswer && <Together resource={target} picture={asksForWord ? question : answer} word={asksForWord ? answer : question} env={env} api={api} onHeard={() => setHeard(true)} />}
    </div>
  );
}
