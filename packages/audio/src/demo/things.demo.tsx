import { useState } from 'react';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Badge, Button, Panel } from '@zero1/ui';
import { Frame } from '@zero1/ui/demo/frame.tsx';
import { AudioProvider, useAudio } from '../index.ts';
import { T } from './texts.ts';

/** Made by `packages/content/scripts/build-sounds.ts`. */
const THINGS = [
  'drum', 'guitar', 'piano', 'trumpet', 'desk-bell', 'bicycle', 'jingle-bell', 'clock', 'phone', 'car', 'train', 'helicopter', 'airplane', 'ambulance', 'tractor',
  'bee', 'owl', 'frog', 'chick', 'rain', 'camera', 'keyboard', 'robot',
];
const CHOICES = 6;

/** The sounds of things, to be listened to one by one, and a game that finds out which ones people mix up. */
export function Things() {
  return (
    <AudioProvider>
      <Frame>
        <div className="mx-auto grid max-w-5xl gap-6">
          <Quiz />
          <Collection />
        </div>
      </Frame>
    </AudioProvider>
  );
}

function Picture({ id, look = 'idle', named = false, onPress }: { id: string; look?: 'idle' | 'on' | 'wrong'; named?: boolean; onPress(): void }) {
  const border = { idle: 'border-line hover:border-slate', on: 'border-blue bg-mist', wrong: 'border-line opacity-40' }[look];
  return (
    <button type="button" onClick={onPress} aria-label={id} className={`grid justify-items-center gap-1 rounded-panel border-2 bg-white p-3 transition-colors ${border}`}>
      <img src={`/art/objects/${id}.svg`} alt="" className="aspect-square w-full max-w-24" />
      {named && (
        <span className="text-sm text-ink-2" lang="en" dir="ltr">
          {id}
        </span>
      )}
    </button>
  );
}

function Collection() {
  const { t } = useLocale();
  const audio = useAudio();
  const [playing, setPlaying] = useState<string | null>(null);
  const play = async (id: string) => {
    setPlaying(id);
    await audio.playUrl(`/sounds/${id}.wav`);
    setPlaying((now) => (now === id ? null : now));
  };
  return (
    <Panel title={t(T.things)} description={t(T.thingsHelp)}>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
        {THINGS.map((id) => (
          <Picture key={id} id={id} named look={playing === id ? 'on' : 'idle'} onPress={() => void play(id)} />
        ))}
      </div>
    </Panel>
  );
}

const shuffled = <Item,>(items: readonly Item[]): Item[] => items.map((item) => [Math.random(), item] as const).sort(([a], [b]) => a - b).map(([, item]) => item);

function Quiz() {
  const { t, n } = useLocale();
  const audio = useAudio();
  const [round, setRound] = useState<{ target: string; choices: string[] } | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const [right, setRight] = useState(0);
  const [mixedUp, setMixedUp] = useState<string[]>([]);

  const next = () => {
    const choices = shuffled(THINGS.filter((id) => id !== round?.target)).slice(0, CHOICES);
    const target = choices[0];
    setRound({ target, choices: shuffled(choices) });
    setWrong([]);
    void audio.playUrl(`/sounds/${target}.wav`);
  };
  const choose = (id: string) => {
    if (!round || wrong.includes(id)) return;
    if (id === round.target) {
      if (wrong.length === 0) setRight(right + 1);
      next();
    } else {
      audio.sfx('retry');
      setWrong([...wrong, id]);
      setMixedUp([...new Set([...mixedUp, `${round.target} / ${id}`])]);
    }
  };

  return (
    <Panel title={t(T.quiz)} description={t(T.quizHelp)}>
      {round ? (
        <div className="grid gap-5">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {round.choices.map((id) => (
              <Picture key={id} id={id} look={wrong.includes(id) ? 'wrong' : 'idle'} onPress={() => choose(id)} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" icon="sound" onClick={() => void audio.playUrl(`/sounds/${round.target}.wav`)}>
              {t(T.again)}
            </Button>
            <Badge tone="leaf" icon="check">
              {t(T.right, { count: n(right) })}
            </Badge>
          </div>
        </div>
      ) : (
        <Button variant="primary" icon="play" onClick={next}>
          {t(T.start)}
        </Button>
      )}
      {mixedUp.length > 0 && (
        <p className="mt-5 flex flex-wrap items-center gap-2 text-ink-2">
          <Icon name="warning" />
          {t(T.mixedUp)}
          {mixedUp.map((pair) => (
            <Badge key={pair} tone="orange">
              <span lang="en" dir="ltr">
                {pair}
              </span>
            </Badge>
          ))}
        </p>
      )}
    </Panel>
  );
}
