import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { heard, PictureTile, RopeBoard, useEnding, useLater, useShownSteps, type PieceState, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { WordsConfig, WordsRound } from './logic.ts';
import { shapeBesidePictures, useRoom } from './room.ts';
import { S } from './strings.ts';
import { ReadingLine, Word } from './things.tsx';

type ConnectingProps = Pick<StageProps<WordsConfig, WordsRound>, 'env' | 'api'> & { round: Extract<WordsRound, { mode: 'connect' }> };

/** What a word is called on the board, where everything needs its own id. No resource has a space in its id. */
const wordOf = (id: string) => `word ${id}`;
const linkOf = (id: string) => ({ from: id, to: wordOf(id) });

/** Milliseconds. The friend speaks first when somebody asks for help, and every pair of the solution has its time. */
const AFTER_FRIEND = 800;
const PAIR = 1300;

/** A hint is about one pair. When that is tied, everybody thinks again. */
function useHint(hint: number, tied: number): number {
  const [asked, setAsked] = useState({ hint, tied });
  if (asked.hint !== hint) setAsked({ hint, tied });
  return asked.tied === tied ? asked.hint : 0;
}

/** Pictures and words in two columns, to be tied together with ropes. */
export function Connecting({ round: { pictureIds, wordIds }, env, api }: ConnectingProps) {
  const { t } = useLocale();
  const room = useRef<HTMLDivElement>(null);
  const size = useRoom(room);
  const [tied, setTied] = useState<readonly string[]>([]);
  /** The pair whose word is being read. */
  const [reading, setReading] = useState<string | null>(null);
  /** The picture that somebody looked for last without finding its word. */
  const [missed, setMissed] = useState<string | null>(null);
  const inHand = useRef('');

  const rest = pictureIds.filter((id) => !tied.includes(id));
  const shown = useShownSteps(rest.length, PAIR, env);
  const done = [...tied, ...rest.slice(0, shown)];
  const nameOf = (id: string) => t(env.resource(id)?.name);
  const say = (id: string) => {
    const resource = env.resource(id);
    if (resource) void api.sayResource(resource);
  };
  useEnding(tied.length === pictureIds.length, reading === null, env, api);

  const connect = (pictureId: string, end: string, target: HTMLElement) => {
    const wordId = wordIds.find((id) => wordOf(id) === end)!;
    const correct = pictureId === wordId;
    // The question is what was taken: a picture that looks for its word, or a word that looks for its picture.
    const id = inHand.current === end ? wordId : pictureId;
    api.attempt({ question: id, correct, resourceId: id });
    if (!correct) {
      setMissed(id);
      // Hearing the word tells more than "try again".
      say(wordId);
      return false;
    }
    api.sparkle(target);
    setTied((before) => [...before, id]);
    setReading(id);
  };
  const read = useEffectEvent((id: string) => {
    const word = env.resource(id);
    return heard(word && api.sayResource(word), env.speed);
  });
  // A menu has a voice of its own. What it has cut off is read once more afterwards.
  useEffect(() => {
    if (reading === null || env.held) return;
    let isGone = false;
    void read(reading).then(() => !isGone && setReading(null));
    return () => {
      isGone = true;
    };
  }, [reading, env.held]);

  /** The pair of the solution that came last. */
  const shownLast = env.reveal && shown > 0 ? rest[shown - 1] : null;
  const show = useEffectEvent((id: string) => {
    say(id);
    api.announce(t(S.together, { name: nameOf(id) }));
  });
  useEffect(() => {
    if (shownLast !== null) show(shownLast);
  }, [shownLast]);

  const open = pictureIds.filter((id) => !done.includes(id));
  const waiting = missed !== null && open.includes(missed) ? missed : open[0];
  const hint = useHint(env.reveal ? 0 : env.hint, tied.length);
  const { later } = useLater(env.held);
  const sayWaiting = useEffectEvent(() => {
    if (hint > 0 && waiting) say(waiting);
  });
  useEffect(() => {
    if (env.hint > 0) return later(sayWaiting, AFTER_FRIEND);
  }, [env.hint, later]);
  /** With the first hint a second word glows, so there is still something to think about. */
  const decoy = open.length > 2 ? wordIds.find((id) => id !== waiting && open.includes(id)) : undefined;
  const stateOf = (id: string, isWord: boolean): PieceState => {
    if (done.includes(id)) return 'correct';
    const glows = id === waiting || (isWord && hint === 1 && id === decoy);
    return hint > 0 && glows ? 'hint' : 'idle';
  };

  return (
    <div ref={room} className="mw-stage">
      {size.width > 0 && (
        <RopeBoard
          env={env}
          api={api}
          onPick={(id) => {
            inHand.current = id;
            // A picture says what it is. A word that should be read stays silent, except for a hint.
            const wordId = wordIds.find((each) => wordOf(each) === id);
            if (wordId === undefined || hint > 0) say(wordId ?? id);
          }}
          start={{
            ends: pictureIds.map((id) => ({
              id,
              label: t(S.picture, { name: nameOf(id) }),
              done: done.includes(id),
              children: <PictureTile resource={env.resource(id)} state={stateOf(id, false)} className="mw-disc mw-disc-start" />,
            })),
          }}
          end={{
            aspect: shapeBesidePictures(size, env.scale, wordIds.map(nameOf)),
            ends: wordIds.map((id) => ({
              id: wordOf(id),
              label: t(S.word, { name: nameOf(id) }),
              done: done.includes(id),
              children: (
                <Word text={nameOf(id)} state={stateOf(id, true)}>
                  {((reading === id && !env.held) || shownLast === id) && <ReadingLine speed={env.speed} />}
                </Word>
              ),
            })),
          }}
          links={[...done.map(linkOf), ...(hint > 1 && waiting ? [{ ...linkOf(waiting), hint: true }] : [])]}
          onConnect={connect}
        />
      )}
    </div>
  );
}
