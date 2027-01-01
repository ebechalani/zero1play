import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { StageLayout, useLater, usePress, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { CodesConfig, CodesRound } from './logic.ts';
import { TelegraphKey } from './machines.tsx';
import { nameOfLetter, written } from './names.ts';
import { LetterRow, Meaning, Panel, Table, TableButton } from './Panel.tsx';
import { wordAspect } from './ReadSigns.tsx';
import { Beats } from './signs.tsx';
import { S } from './strings.ts';
import { saidWord, signOf } from './tables.ts';
import { judge, learn, limitOf, NEW_HAND, type Beat, type Hand } from './timing.ts';
import { useHintFor, useKeys, useSaidEnding, useSaidHint, useSaidTask, useSolution } from './useRound.ts';
import { TONE } from './useSignal.ts';

type Props = Omit<StageProps<CodesConfig>, 'round'> & { round: Extract<CodesRound, { kind: 'write' }> };

/** How this hand presses. Every round is a new stage, so it is remembered outside of it. */
let hand: Hand = NEW_HAND;
/** The tone goes on for as long as the key is held: one breath after the other. */
const BREATH = 170;
const MOMENT = 800;

/** Sends a letter or a word with the telegraph, or with two buttons. */
export function WriteMorse({ round: { word, model, pictureId }, env, api }: Props) {
  const { t, listOf, lang, spoken } = useLocale();
  const letters = [...word];
  const isWord = letters.length > 1;
  const [at, setAt] = useState(0);
  const [sent, setSent] = useState(0);
  /** What was sent and does not fit here. It shakes its head and leaves. */
  const [miss, setMiss] = useState<{ beat: Beat; key: number } | null>(null);
  const [isTableOpen, setTableOpen] = useState(false);
  const isSolved = at === letters.length;
  const isOver = isSolved || env.reveal;
  const letter = letters[Math.min(at, letters.length - 1)];
  const sign = signOf('morse', lang, letter);
  const isComplete = sent === sign.length;
  const isLast = at >= letters.length - 1;
  const canSend = !isOver && !env.paused && !(isComplete && isLast);
  const picture = pictureId ? env.resource(pictureId) : undefined;
  const wordsFor = (beats: string) => listOf([...beats].map((beat) => t(beat === '-' ? S.long : S.short)));

  const { later } = useLater(env.held);
  const hint = useHintFor(at, env);
  const say = () => (picture ? api.sayResource(picture) : api.say(isWord ? saidWord(lang, word) : nameOfLetter(word, lang)));
  /** "S. short, short, short" */
  const explained = `${nameOfLetter(letter, lang)}. ${[...sign].map((beat) => spoken(beat === '-' ? S.long : S.short)).join(', ')}`;
  useSaidTask(say, env);
  useSaidHint(explained, env, api);
  useSaidEnding(isSolved, say, env, api);
  // A letter is sent beat by beat, a word letter by letter.
  const steps = useSolution(
    {
      steps: isWord ? letters.length - at : sign.length - sent,
      onStep: (step) => api.note(TONE, { instrument: 'flute', seconds: !isWord && sign[sent + step] === '-' ? 0.5 : 0.18, volume: 0.8 }),
      say: isWord ? say : () => api.say(explained),
      text: `${t(S.shown, { name: word })} ${isWord ? '' : explained}`,
    },
    env,
    api,
  );

  const goOn = useEffectEvent(() => {
    setAt(at + 1);
    if (at + 1 < letters.length) setSent(0);
  });
  useEffect(() => {
    if (!isComplete || isOver) return;
    return later(goOn, isLast ? 0 : MOMENT / env.speed);
  }, [isComplete, isOver, isLast, at, env.speed, later]);
  useEffect(() => {
    if (!miss) return;
    return later(() => setMiss(null), 900 / env.speed);
  }, [miss, env.speed, later]);

  const panel = useRef<HTMLDivElement>(null);
  /** What the next beat belongs to. Quick children begin a letter before the last one has left the strip. */
  const now = isComplete && !isLast ? { at: at + 1, sent: 0, sign: signOf('morse', lang, letters[at + 1]) } : { at, sent, sign };
  const send = (beat: Beat) => {
    if (!canSend) return;
    const { at, sent, sign } = now;
    // One beat too many was meant for the letter that is ready.
    if (isComplete && sign[0] !== beat) return;
    api.announce(wordsFor(beat));
    if (sign[sent] !== beat) {
      api.attempt({ question: String(at), correct: false, resourceId: pictureId });
      return setMiss({ beat, key: (miss?.key ?? 0) + 1 });
    }
    setMiss(null);
    setAt(at);
    setSent(sent + 1);
    if (sent + 1 < sign.length) return;
    api.attempt({ question: String(at), correct: true, resourceId: pictureId });
    api.sparkle(panel.current);
  };
  useKeys(canSend && !isTableOpen, ({ key }) => {
    if (key === '.' || key === '-') {
      api.note(TONE, { instrument: 'flute', seconds: key === '.' ? 0.18 : 0.5, volume: 0.8 });
      send(key);
    }
    return key === '.' || key === '-';
  });

  const done = isSolved || (isWord && env.reveal) ? sign.length : sent + steps;
  const isTold = model || hint > 0 || isOver;
  const onTape = isWord && env.reveal ? (steps > 0 ? signOf('morse', lang, letters[at + steps - 1]) : sign.slice(0, sent)) : isTold ? sign : sign.slice(0, sent);
  /** Where the signs can be seen anyway, the first hint shows the button. */
  const next = !isOver && !isComplete && (hint > 1 || (hint > 0 && model)) ? sign[sent] : undefined;
  const tape = (
    <span className="codes-tape" data-wide>
      <Beats sign={onTape} done={done} at={isTold && !isOver ? sent : undefined} />
      {miss && (
        <span key={miss.key} className="codes-miss">
          <Beats sign={miss.beat} />
        </span>
      )}
    </span>
  );

  return (
    <>
      <StageLayout
        env={env}
        className="codes-bare"
        question={{
          count: 1,
          aspect: isWord ? wordAspect(letters.length) : 1.8,
          max: isWord ? 560 : 480,
          children: (
            <Panel look={isWord ? 'word' : 'send'}>
              <div ref={panel} className={isWord ? 'codes-word-top' : 'codes-send-top'}>
                {isWord && <TableButton code="morse" isCalling={at === 0 && sent === 0 && !isOver} onPress={() => setTableOpen(true)} />}
                {isWord ? tape : <b className="codes-big-letter">{written(word, lang)}</b>}
                {isWord ? (
                  <Meaning word={word} pictureId={pictureId} isKnown env={env} />
                ) : (
                  !model && <TableButton code="morse" isCalling={sent === 0 && !isTold} onPress={() => setTableOpen(true)} />
                )}
              </div>
              {isWord ? <LetterRow code="morse" word={word} at={at + (isWord ? steps : 0)} given="letters" isShown={env.reveal} /> : tape}
            </Panel>
          ),
        }}
        tray={{
          count: 1,
          aspect: 1.5,
          max: 620,
          children: (
            <div className="codes-desk" dir="ltr">
              <Telegraph canPress={canSend} meant={(now.sign[now.sent] ?? '.') as Beat} isCalling={sent === 0 && at === 0 && canSend} isMissed={miss !== null} api={api} label={t(S.key)} onBeat={send} />
              <BeatButton beat="." label={t(S.short)} isHinted={next === '.'} isOff={!canSend} api={api} onPress={send} />
              <BeatButton beat="-" label={t(S.long)} isHinted={next === '-'} isOff={!canSend} api={api} onPress={send} />
            </div>
          ),
        }}
      />
      {isTableOpen && !env.reveal && <Table code="morse" at={hint > 0 ? letter : undefined} onClose={() => setTableOpen(false)} />}
    </>
  );
}

function BeatButton({ beat, label, isHinted, isOff, api, onPress }: { beat: Beat; label: string; isHinted: boolean; isOff: boolean; api: Props['api']; onPress(beat: Beat): void }) {
  const press = usePress<HTMLButtonElement>(() => {
    if (isOff) return;
    api.note(TONE, { instrument: 'flute', seconds: beat === '.' ? 0.18 : 0.5, volume: 0.8 });
    onPress(beat);
  });
  return (
    <button type="button" className="codes-beat-button" data-beat={beat === '-' ? 'long' : 'short'} data-hinted={isHinted || undefined} aria-label={label} aria-disabled={isOff || undefined} {...press}>
      <Beats sign={beat} />
      <span aria-hidden>{label}</span>
    </button>
  );
}

interface TelegraphProps {
  canPress: boolean;
  /** What the letter needs now. It counts when nobody can tell whether a press was short or long. */
  meant: Beat;
  isCalling: boolean;
  isMissed: boolean;
  api: Props['api'];
  label: string;
  onBeat(beat: Beat): void;
}

/** The big key. While it is held, a Zero grows into a One, so everybody sees when a sign becomes long. */
function Telegraph({ canPress, meant, isCalling, isMissed, api, label, onBeat }: TelegraphProps) {
  const [isDown, setDown] = useState(false);
  const since = useRef(0);
  /** The finger that holds the key. Another one beside it changes nothing. */
  const finger = useRef<number | null>(null);
  const tone = useRef<ReturnType<typeof setInterval>>(undefined);
  const sound = () => api.note(TONE, { instrument: 'flute', seconds: BREATH / 1000, volume: 0.8 });
  useEffect(() => () => clearInterval(tone.current), []);

  const press = (at: number) => {
    if (!canPress || isDown) return;
    since.current = at;
    setDown(true);
    sound();
    tone.current = setInterval(sound, BREATH);
  };
  const release = (at: number, counts = true) => {
    if (!isDown) return;
    clearInterval(tone.current);
    setDown(false);
    if (!counts || !canPress) return;
    const ms = at - since.current;
    const beat = judge(ms, hand, meant);
    hand = learn(hand, ms, meant);
    onBeat(beat);
  };
  // The round may end, or a menu open, while the key is held.
  const letGo = useEffectEvent(() => release(0, false));
  useEffect(() => {
    if (!canPress) letGo();
  }, [canPress]);

  const isKey = ({ key }: KeyboardEvent) => key === ' ' || key === 'Enter';
  return (
    <button
      type="button"
      className="codes-key"
      aria-label={label}
      aria-disabled={!canPress || undefined}
      data-down={isDown || undefined}
      data-calling={isCalling || undefined}
      data-missed={isMissed || undefined}
      style={{ '--limit': `${limitOf(hand)}ms` } as CSSProperties}
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        if (isDown) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        finger.current = event.pointerId;
        press(event.timeStamp);
      }}
      onPointerUp={(event) => event.pointerId === finger.current && release(event.timeStamp)}
      onPointerCancel={() => release(0, false)}
      onKeyDown={(event) => {
        if (!isKey(event)) return;
        event.preventDefault();
        if (!event.repeat) press(event.timeStamp);
      }}
      onKeyUp={(event) => isKey(event) && release(event.timeStamp)}
      onBlur={() => release(0, false)}
      onContextMenu={(event) => event.preventDefault()}
    >
      <TelegraphKey isDown={isDown} />
      <i className="codes-growing" aria-hidden />
    </button>
  );
}
