import { useRef, useState, type CSSProperties } from 'react';
import { StageLayout, UNKNOWN, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { CodesConfig, CodesRound } from './logic.ts';
import { Bulb } from './machines.tsx';
import { Panel } from './Panel.tsx';
import { S } from './strings.ts';
import { litLamps, useSums } from './sums.ts';
import { useHintFor, useKeys, useSaidEnding, useSaidHint, useSaidTask, useSolution } from './useRound.ts';

type Props = Omit<StageProps<CodesConfig>, 'round'> & { round: Extract<CodesRound, { kind: 'light' }> };

/** What the lamps are worth, the biggest one first. */
const worthsOf = (lamps: number) => Array.from({ length: lamps }, (_, i) => 2 ** (lamps - 1 - i));

/** Switches lamps on until all of them together are the number. */
export function LightLamps({ round: { value, lamps, beads, dots, counts }, roundIndex, env, api }: Props) {
  const { t, n, spoken } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const [lit, setLit] = useState(0);
  const isSolved = lit === value;
  const isOver = isSolved || env.reveal;
  const sums = useSums();
  /** The sound of so much light: the more, the higher. */
  const ring = (light: number) => api.note(55 + Math.round((light / (2 ** lamps - 1)) * 24), { instrument: 'kalimba' });
  const wrong = worthsOf(lamps).filter((worth) => (value ^ lit) & worth);
  const lightAfter = (steps: number) => wrong.slice(0, steps).reduce((light, worth) => light ^ worth, lit);
  const steps = useSolution(
    { steps: wrong.length, onStep: (step) => ring(lightAfter(step + 1)), say: () => api.say(sums.tell('binary', value)), text: t(S.shown, { name: litLamps(value).map(n).join(' + ') }) },
    env,
    api,
  );
  const shown = lightAfter(steps);

  useSaidTask(() => api.say(spoken(S.goal, { n: value })), env);
  useSaidEnding(isSolved, () => api.say(sums.tell('binary', value)), env, api);

  const turn = (worth: number, lamp: Element | null) => {
    if (isOver || env.paused) return;
    const next = lit ^ worth;
    setLit(next);
    // The last lamp has the sound for everything that is right.
    if (next !== value) ring(next);
    if (counts || next === value) api.announce(t(S.soFar, { n: n(next) }));
    // Trying is free. Only more light than wanted is a sign to think again.
    if (next > value && next > lit) api.attempt({ question: 'light', correct: false });
    if (next !== value) return;
    api.attempt({ question: 'light', correct: true });
    api.sparkle(lamp);
  };
  const worths = worthsOf(lamps);
  useKeys(!isOver && !env.paused, ({ key }) => {
    const worth = worths[Number(key) - 1];
    if (!worth) return false;
    turn(worth, stage.current?.querySelector(`[data-worth="${worth}"]`) ?? null);
    return true;
  });

  const isTooMuch = shown > value;
  /** The first hint shows one lamp: one to put out when there is too much light, otherwise the biggest that is missing. The second shows them all, until the next touch. */
  const hint = useHintFor(lit, env);
  const first = lit > value ? wrong.find((worth) => lit & worth) : wrong.find((worth) => value & worth);
  const wants = (worth: number) => !isOver && (hint > 1 ? wrong.includes(worth) : hint === 1 && worth === first);
  useSaidHint(lit > value ? spoken(S.tooBright) : null, env, api);
  // Two rows when one would be too narrow for a finger.
  const cols = lamps > 4 && width < Math.min(height * 1.2, 96 * lamps) ? Math.ceil(lamps / 2) : lamps;
  const parts = litLamps(shown).map(n);
  /** The sum with gaps, once somebody asked for a hint. Too much light is more important. */
  const isRiddle = env.hint > 0 && !isOver && !isTooMuch;
  return (
    <div ref={stage} className="codes-area" dir="ltr" data-solved={isSolved || undefined}>
      {width > 0 && (
        <StageLayout
          env={env}
          question={{
            count: 1,
            aspect: beads ? (value > 16 ? 1.7 : 2.1) : 2,
            max: 520,
            children: (
              <Panel look="goal">
                <span className="sr-only">{t(S.goal, { n: n(value) })}</span>
                <b className="codes-number" data-right={isOver || undefined} aria-hidden>
                  {n(value)}
                </b>
                {beads && <Beads goal={value} lit={shown} most={2 ** lamps - 1} />}
                {!dots && (counts || isRiddle || isTooMuch || isOver) && (
                  <span className="codes-sum" dir="ltr" data-over={isTooMuch || undefined} aria-hidden>
                    {isRiddle ? litLamps(value).map((worth) => (lit & worth ? n(worth) : t(UNKNOWN))).join(' + ') : `${parts.join(' + ') || n(0)}${parts.length > 1 ? ` = ${n(shown)}` : ''}`}
                  </span>
                )}
              </Panel>
            ),
          }}
          tray={{
            count: lamps,
            cols,
            aspect: 0.56,
            max: lamps > 3 ? 96 : 170,
            children: worths.map((worth) => (
              <Lamp key={worth} worth={worth} dots={dots} isOn={(shown & worth) > 0} isHinted={wants(worth)} isCalling={roundIndex === 0 && lit === 0 && lamps <= 3 && !isOver} isOff={isOver || env.paused} label={t(S.lamp, { n: n(worth) })} onPress={(lamp) => turn(worth, lamp)} />
            )),
          }}
        />
      )}
    </div>
  );
}

/** As many rings as wanted, ten in a row. Light fills them one by one, and what is too much stands outside. `most`: with all lamps on. */
function Beads({ goal, lit, most }: { goal: number; lit: number; most: number }) {
  const count = Math.max(goal, lit);
  return (
    <span className="codes-beads" dir="ltr" data-rows={Math.ceil(goal / 10)} style={{ '--cols': Math.min(10, most) } as CSSProperties} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} data-lit={i < lit || undefined} data-extra={i >= goal || undefined} />
      ))}
    </span>
  );
}

const Worth = ({ worth, dots }: { worth: number; dots: boolean }) => {
  const { n } = useLocale();
  if (!dots) return <b>{n(worth)}</b>;
  return (
    <span className="codes-dice" data-count={worth}>
      {Array.from({ length: worth }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
};

interface LampProps {
  worth: number;
  dots: boolean;
  isOn: boolean;
  isHinted: boolean;
  isCalling: boolean;
  isOff: boolean;
  label: string;
  onPress(lamp: HTMLButtonElement): void;
}

function Lamp({ worth, dots, isOn, isHinted, isCalling, isOff, label, onPress }: LampProps) {
  const press = usePress<HTMLButtonElement>(onPress);
  return (
    <button type="button" className="codes-lamp" data-worth={worth} data-hinted={isHinted || undefined} data-calling={isCalling || undefined} aria-label={label} aria-pressed={isOn} aria-disabled={isOff || undefined} {...press}>
      <Bulb isOn={isOn} className="codes-bulb" />
      <span className="codes-stand" aria-hidden>
        <Worth worth={worth} dots={dots} />
      </span>
    </button>
  );
}

/** Lamps that only shine, to be read. */
export const LampRow = ({ lamps, value }: { lamps: number; value: number }) => (
  <span className="codes-lamp-row" dir="ltr" style={{ '--lamps': lamps } as CSSProperties} aria-hidden>
    {worthsOf(lamps).map((worth) => (
      <span key={worth} className="codes-lamp">
        <Bulb isOn={(value & worth) > 0} className="codes-bulb" />
        <span className="codes-stand">
          <Worth worth={worth} dots={false} />
        </span>
      </span>
    ))}
  </span>
);
