import type { CSSProperties } from 'react';
import { draw, Drawing, Icon } from '@zero1/art';
import { Caption, CharacterView, UNKNOWN, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Answer } from './halves.ts';
import { liftFor, type SkyRoom } from './skyRoom.ts';
import { S } from './strings.ts';
import type { GuessGame } from './useGuess.ts';

const SILK = 'M50 2C78 2 95 22 95 46C95 68 74 84 62 96H38C26 84 5 68 5 46C5 22 22 2 50 2Z';
/** The silk of the balloon, with a white field for the number. */
const BALLOON = draw('sg-balloon', (a) => {
  a.solid(SILK, 'coral', {
    shade: 0.07,
    inside: (b) => {
      b.flat('M50 2C36 14 28 30 28 48C28 68 38 86 44 96H56C62 86 72 68 72 48C72 30 64 14 50 2Z', '#FFD36B', 0.95);
      b.flat('M95 46C95 68 74 84 62 96H56C68 84 78 66 78 48C78 28 70 12 60 3C82 6 95 24 95 46Z', '#A92B55', 0.2);
    },
  });
  a.raw('<ellipse cx="51" cy="49.500" rx="37" ry="24" fill="#A34A08" fill-opacity=".3"/><ellipse cx="50" cy="47" rx="37" ry="24" fill="#FFFCF5"/>');
  a.shine(24, 21, 9, 4.500, -48, 0.8);
  a.line('M41 98L43 108M59 98L57 108', '#8E5A34', 1.6);
}, 100, 110);
const BASKET = draw('sg-basket', (a) => {
  a.pill(6, 22, 88, 62, 'wood', { r: 22, gloss: false, shade: 0.12 });
  a.line('M14 48H86M16 64H84', '#8E5A34', 3, 0.35);
  a.pill(0, 14, 100, 18, 'bark', { gloss: false });
}, 100, 88);
const CLOUD = draw('sg-cloud', (a) => {
  a.dot(50, 36, 46, 12, '#A9B7E2', 0.5).dot(30, 28, 19, 15, '#FFFFFF').dot(53, 20, 22, 19, '#FFFFFF').dot(73, 29, 18, 14, '#FFFFFF').dot(50, 34, 43, 11, '#FFFFFF');
}, 100, 50);

/** Hills far away, a sun, and the light around it. They are stretched, so they have no details. */
const HILLS = draw('sg-hills', (a) => {
  a.flat('M0 62Q60 20 128 50T262 40T400 58V100H0Z', '#BFE6C9').flat('M0 80Q90 44 190 72T400 66V100H0Z', '#97D68E').flat('M0 92Q120 70 230 88T400 82V100H0Z', '#7BC96B');
}, 400, 100).replace('<svg ', '<svg preserveAspectRatio="none" ');
const SUN = draw('sg-sun', (a) => {
  a.dot(50, 50, 48, 48, '#FFF6CF', 0.35).dot(50, 50, 38, 38, '#FFF1B0', 0.5);
  a.ball(50, 50, 28, 28, 'yellow', {});
}, 100, 100);

const SIGN: Record<Answer, 'arrow-up' | 'arrow-down' | 'star'> = { higher: 'arrow-up', lower: 'arrow-down', found: 'star' };

interface SkyProps {
  game: GuessGame;
  room: SkyRoom;
  /** Where the balloon is, from the left. */
  spot: number;
  /** What is being written. */
  typed?: string;
  /** The numbers themselves are touched, so the balloon has none until then. */
  isStones: boolean;
  env: StageEnv;
}

/** The balloon carries the number. It rises when the secret one is higher, and sinks when it is lower. */
export function Sky({ game, room, spot, typed, isStones, env }: SkyProps) {
  const { t, n } = useLocale();
  const { at, answer, tries, phase, refusal } = game;
  const { sky, balloon } = room;
  const lift = liftFor(room);
  const y = answer === 'higher' ? -lift : answer === 'lower' ? lift : answer === 'found' ? lift * 0.9 : 0;
  const half = balloon * 0.52;
  const x = Math.min(sky.width - half, Math.max(half, spot));
  const isWaiting = phase === 'choose' && !answer && (isStones || typed === '');
  const text = typed ? n(Number(typed)) : at === null || isWaiting ? t(UNKNOWN) : n(at);
  const shown = tries.slice(-Math.max(3, Math.floor((sky.width - 16) / (84 * room.zoom))));
  return (
    <div className="sg-sky" style={{ height: sky.height, '--w': `${balloon}px` } as CSSProperties}>
      <Drawing svg={SUN} className="sg-sun" style={{ width: balloon * 0.7 }} />
      <Drawing svg={HILLS} className="sg-hills" />
      <Drawing svg={CLOUD} className="sg-cloud" style={{ left: '8%', top: '42%', width: balloon * 0.8 }} />
      <Drawing svg={CLOUD} className="sg-cloud" style={{ right: '14%', top: '34%', width: balloon * 0.95 }} />
      <ol className="sg-tries" role="list" aria-label={t(S.notes)}>
        {shown.map(({ guess, answer }, i) => (
          <li key={tries.length - shown.length + i} data-answer={answer}>
            <span role="img" aria-label={t(S[answer], { n: n(guess) })}><b>{n(guess)}</b><Icon name={SIGN[answer]} /></span>
          </li>
        ))}
      </ol>
      <div className="sg-fly" style={{ transform: `translateX(${x}px)` }}>
        <div className="sg-lift" data-answer={answer ?? undefined} style={{ transform: `translateY(${sky.height / 2 + y}px)` }}>
          <div className="sg-balloon" data-new={(at === null && !typed) || undefined}>
            <Drawing svg={BALLOON} className="sg-silk" />
            <span className="sg-rider">
              <CharacterView id={env.friend} expression={answer === 'found' ? 'celebrating' : answer ? 'surprised' : 'idle'} still={env.reducedMotion} />
            </span>
            <Drawing svg={BASKET} className="sg-basket" />
            <span key={refusal} className="sg-number" data-refused={refusal > 0 || undefined} data-length={text.length}><b>{text}</b></span>
            {answer && <span className="sg-way" data-answer={answer} data-side={x > sky.width * 0.6 ? 'left' : 'right'}><Icon name={SIGN[answer]} /></span>}
          </div>
        </div>
      </div>
      {answer && at !== null && <Caption className="sg-words" size="lg"><bdi dir="auto">{t(S[answer], { n: n(at) })}</bdi></Caption>}
    </div>
  );
}
