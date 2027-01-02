// A story that is in the right order is shown as a little film, with one sentence for every picture.
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Drawing, Icon } from '@zero1/art';
import { FitText, useLater, usePress, useStageSize, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Card } from './deal.ts';
import type { PictureRound } from './Pictures.tsx';
import { sceneOf } from './scenes/index.ts';
import { S } from './strings.ts';
import { lineOf, useYears } from './tell.ts';

/** Milliseconds. The last card lands and everybody sees the whole row before the curtain opens. */
const BEFORE = 900;
/** So long the last sentence of the child may still be heard before it. */
const LAST_WORDS = 5000;
/** So long a picture stays at least, and so long a voice may take. */
const SHORTEST = 1500;
const LONGEST = 14_000;
/** Without a voice the sentence has to be read: so long for each letter. */
const READ = 62;

interface FilmProps {
  round: PictureRound;
  cards: readonly Card[];
  env: StageEnv;
  api: StageApi;
  /** What a voice is still saying when the last card lies. */
  saying: RefObject<Promise<unknown> | null>;
  onEnd(): void;
}

export function Film(props: FilmProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { speed, held } = props.env;
  const { wait } = useLater(held);
  const open = useEffectEvent(async () => {
    await Promise.race([Promise.all([props.saying.current, wait(BEFORE / speed)]), wait(LAST_WORDS)]);
    // The voice may end behind a menu. The curtain waits for the child.
    await wait(0);
    setIsOpen(true);
  });
  useEffect(() => void open(), []);
  return isOpen && <Cinema {...props} />;
}

function Cinema({ round, cards, env, api, onEnd }: FilmProps) {
  const { t, n } = useLocale();
  const years = useYears(round.id);
  const room = useRef<HTMLDivElement>(null);
  const size = useStageSize(room);
  const [at, setAt] = useState(0);
  const line = t(lineOf(round.id, cards[at].value));
  const { paused, speed } = env;

  const onward = useEffectEvent(() => (at === cards.length - 1 ? onEnd() : setAt(at + 1)));
  const tell = useEffectEvent(() => api.say(lineOf(round.id, cards[at].value)));
  useEffect(() => {
    if (paused) return;
    let isGone = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const wait = (ms: number) => new Promise<void>((done) => timers.push(setTimeout(done, ms / speed)));
    const told = tell().then((by) => (by === 'none' ? wait(line.length * READ) : wait(350)));
    void Promise.race([Promise.all([told, wait(SHORTEST)]), wait(LONGEST)]).then(() => !isGone && onward());
    return () => {
      isGone = true;
      timers.forEach(clearTimeout);
    };
  }, [at, paused, speed, line]);

  const press = usePress<HTMLButtonElement>(() => !paused && onward());
  // The text below the screen has two or three lines.
  const letters = Math.round(Math.max(18, Math.min(34, size.width * 0.03, size.height * 0.05)));
  const isWide = size.height < 420 && size.width > size.height * 1.5;
  const below = isWide ? 0 : Math.round(letters * 4.4) + 24;
  const width = Math.floor(Math.min(isWide ? size.width * 0.52 : size.width - 48, ((size.height - below - 40) * 4) / 3, 760));
  return (
    <div ref={room} className="order-film" data-wide={isWide || undefined} data-calm={env.reducedMotion || undefined} role="group" aria-label={t(S.film)}>
      {size.width > 0 && (
        <>
          <i className="order-curtain" />
          <i className="order-curtain" />
          <div className="order-screen" style={{ width, height: (width * 3) / 4 }}>
            {cards.map(({ value }, i) => (
              <Drawing key={value} svg={sceneOf(round.id, value)} data-shown={i === at || undefined} data-past={i < at || undefined} draggable={false} />
            ))}
            {round.mode === 'history' && <b key={at}>{years[cards[at].value]}</b>}
          </div>
          <div className="order-subtitle" style={{ '--letters': `${letters}px`, height: isWide ? size.height - 48 : below, width: isWide ? size.width - width - 110 : undefined } as CSSProperties}>
            <ol role="list" aria-hidden>
              {cards.map(({ id }, i) => (
                <li key={id} data-now={i === at || undefined} data-past={i < at || undefined}>
                  {n(i + 1)}
                </li>
              ))}
            </ol>
            <FitText>{line}</FitText>
            <button type="button" className="order-onward" aria-label={t(S.onward)} {...press}>
              <Icon name="next" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
