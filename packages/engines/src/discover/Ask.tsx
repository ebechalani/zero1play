// One question about what was seen: something to see or to hear, and a few answers.
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useAudio } from '@zero1/audio';
import { Icon } from '@zero1/art';
import { FitPieces, FitText, heard, Picture, Tile, useChoices, useEnding, WordTile, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { nameIn } from './asks.ts';
import { MAP, onMap } from './earth.ts';
import { secondOf, type AskRound, type DiscoverConfig } from './logic.ts';
import { HOMES } from './orchestra.ts';
import { Lands } from './Places.tsx';
import { CALLS, type InstrumentId } from './pools.ts';
import { placeOf, sentenceOf } from './questions.ts';
import { S } from './strings.ts';
import { valueOf, wordOf } from './tales.ts';
import { useTelling } from './telling.ts';
import { Thing } from './Thing.tsx';

export function Ask({ config, round, env, api }: StageProps<DiscoverConfig, AskRound>) {
  const { topic, type, answer, choices: ids, written, foreign } = round;
  const { t, spoken } = useLocale();
  const audio = useAudio();
  const telling = useTelling(env, api);
  const [isRight, setRight] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const isAsked = useRef(false);
  const second = secondOf(config, env.lang);
  const thing = env.resource(answer);

  const sayName = (id: string) => {
    const resource = env.resource(id);
    if (foreign && second) return audio.say(nameIn(resource, second), second);
    return resource ? api.sayResource(resource) : api.say(spoken(wordOf(topic, id, env.resource)));
  };
  const choices = useChoices({
    env,
    api,
    ids,
    answerId: answer,
    question: type,
    resourceId: thing && answer,
    onRight: () => {
      setRight(true);
      telling.stop();
      void heard(sayName(answer), env.speed).then(() => setHeard(true));
    },
  });
  useEnding(isRight, isHeard, env, api);

  const ask = () => {
    const isForeignName = type === 'name' && foreign;
    void telling.tell(
      () => api.say(isForeignName ? '' : spoken(sentenceOf(round, env, spoken, second))),
      ...(isForeignName ? [() => sayName(answer)] : []),
      ...(type === 'hear' ? [telling.tune(answer)] : []),
      ...(type === 'sound' && thing ? [() => api.playSound(thing)] : []),
    );
  };
  const begin = useEffectEvent(() => {
    if (isAsked.current) return;
    isAsked.current = true;
    ask();
  });
  useEffect(() => {
    if (!env.paused && !env.reveal) begin();
  }, [env.paused, env.reveal]);
  const showAnswer = useEffectEvent(() => void sayName(answer));
  useEffect(() => {
    if (env.reveal) showAnswer();
  }, [env.reveal]);

  const wordFor = (id: string) => (foreign && second ? nameIn(env.resource(id), second) : t(wordOf(topic, id, env.resource)));
  const choose = (id: string, tile: HTMLElement) => {
    if (env.paused || choices.isSolved) return;
    choices.choose(id, tile);
    // A wrong answer says who it is, and that is worth knowing too.
    if (id !== answer) void telling.tell(() => sayName(id));
  };
  const clue = clueOf(round, { env, isHelped: env.hint > 0 || audio.settings.muted, text: t });
  const wordLang = foreign && second ? { lang: second, dir: second === 'ar' ? 'rtl' : 'ltr' } : {};

  return (
    <div className="di-stage di-asking" data-topic={topic} data-big={type === 'read' || undefined}>
      <div className="di-question">
        <RoundButton icon="sound" color="yellow" size="lg" sound={null} label={t(S.listen)} className="di-listen" data-telling={telling.isTelling || undefined} onClick={() => !env.paused && !env.reveal && !isRight && ask()} />
        {clue && <span className="di-clue">{clue}</span>}
        <p className="di-sentence">{sentenceOf(round, env, t, second)}</p>
      </div>
      <div className="di-answers" style={{ '--z1-speed': env.speed } as CSSProperties} {...wordLang}>
        <FitPieces count={ids.length} aspect={written ? 2.5 : 1} gap={14} max={(written ? 330 : 250) * env.scale}>
          {ids.map((id) =>
            written ? (
              <WordTile key={id} text={wordFor(id)} state={choices.stateOf(id)} onPress={(tile) => choose(id, tile)} />
            ) : (
              <Tile key={id} state={choices.stateOf(id)} onPress={(tile) => choose(id, tile)} label={wordFor(id)} paint={topic === 'planets' ? '#4A4FA8' : 'white'} className="di-answer">
                <Thing topic={topic} id={id} resource={env.resource} />
                {(env.showWords || choices.isSolved || env.reveal) && id === (env.showWords ? id : answer) && <FitText className="di-tile-name">{wordFor(id)}</FitText>}
              </Tile>
            ),
          )}
        </FitPieces>
      </div>
    </div>
  );
}

/** Something to look at, for everybody who cannot read the question. */
function clueOf({ type, topic, answer, about }: AskRound, { env, isHelped, text }: { env: StageProps['env']; isHelped: boolean; text: ReturnType<typeof useLocale>['t'] }): ReactNode {
  switch (type) {
    case 'read':
      return <Thing topic={topic} id={answer} resource={env.resource} />;
    case 'call':
      return <span className="di-balloon">{text(CALLS[answer])}</span>;
    case 'sound':
      return <Icon name="waveform" />;
    case 'fact': {
      const value = valueOf(about!, env);
      const icon = value?.iconId ? env.resource(value.iconId) : undefined;
      if (icon) return <Picture resource={icon} alt="" />;
      return value?.color ? <span className="di-dab" style={{ background: value.color }} /> : null;
    }
    case 'after':
      return (
        <span className="di-after" dir="ltr">
          <Thing topic={topic} id={about!} resource={env.resource} />
          <Icon name="arrow-right" />
          <b>?</b>
        </span>
      );
    case 'place':
      return <Where id={answer as InstrumentId} />;
    case 'hear':
      // Whoever cannot hear it gets the place instead.
      return isHelped ? (
        <>
          <Where id={answer as InstrumentId} />
          <small>{placeOf(answer, text)}</small>
        </>
      ) : (
        <span data-beat>
          <Icon name="music" />
        </span>
      );
    default:
      return null;
  }
}

/** A small map with one place on it. */
function Where({ id }: { id: InstrumentId }) {
  const [x, y] = onMap(HOMES[id]);
  return (
    <svg className="di-small-map" viewBox={`0 0 ${MAP.width} ${MAP.height}`} aria-hidden="true">
      <Lands x={0} y={0} {...MAP} room={MAP} />
      <circle cx={x} cy={y} r="62" fill="#fff" opacity="0.55" />
      <circle cx={x} cy={y} r="34" fill="#F2553D" stroke="#fff" strokeWidth="12" />
    </svg>
  );
}
