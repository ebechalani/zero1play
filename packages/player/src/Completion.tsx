import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Difficulty, LocalizedText } from '@zero1/core';
import { useAudio } from '@zero1/audio';
import { CharacterView } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Plate, RoundButton, Stars, ToyButton } from '@zero1/ui';
import { useCelebration } from './effects/Effects.tsx';
import { GiftBox } from './GiftBox.tsx';
import { LEVEL_LOOK } from './Levels.tsx';
import { DONE, LEVEL } from './texts.ts';

/** The character who has explained the game. Whoever was there celebrates, too. */
export const HostContext = createContext('zero');

export interface EarnedReward {
  id: string;
  name: LocalizedText;
  /** How it was earned. */
  description: LocalizedText;
  picture: ReactNode;
}

export interface CompletionProps {
  /** Null when the activity does not count stars. */
  stars: number | null;
  /** Who celebrates. At the end of a game it is the character who has explained it. */
  character?: string;
  rewards: EarnedReward[];
  /** The activity that comes next, if there is one. */
  next?: { title: LocalizedText; picture?: ReactNode; onPlay(): void } | null;
  /** Shows the certificate that was won with this game. Nothing is more important then. */
  onCertificate?(): void;
  onAgain?(): void;
  /** The same game one level higher, for a child who has done well. */
  higher?: { level: Difficulty; onPlay(): void } | null;
  onBack(): void;
  /** Words for the way back, for example "Back to the path". */
  back: string;
  /** Starts with the presents, where the celebration has been elsewhere. */
  presentsOnly?: boolean;
}

type Step = 'stars' | 'present' | 'open';

/** The end of a game: stars, then presents, then what to do next. */
export function Completion({ stars, character: chosen, rewards, next, onCertificate, onAgain, higher, onBack, back, presentsOnly = false }: CompletionProps) {
  const { t, spoken, lang } = useLocale();
  const audio = useAudio();
  const effects = useCelebration();
  const host = useContext(HostContext);
  const character = chosen ?? host;
  const [step, setStep] = useState<Step>(presentsOnly ? 'present' : 'stars');
  const [index, setIndex] = useState(0);
  const title = DONE.titles[(stars ?? 0) as 0 | 1 | 2 | 3];
  const reward = rewards[index];
  const isLast = index >= rewards.length - 1;
  const actions = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (presentsOnly) return;
    audio.sfx('win');
    effects.celebrate();
    void audio.say(spoken(title), lang);
    return () => audio.stopVoice();
    // Once, when the game is over.
  }, []);
  // Whoever uses a keyboard can press Enter to go on.
  useEffect(() => actions.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }), [step, index]);

  const open = () => {
    setStep('open');
    audio.sfx('unlock');
    effects.sparkle(document.querySelector('.zp-gift'), 28);
    void audio.say(`${spoken(reward.name)}. ${spoken(reward.description)}`, lang);
  };
  const again = (
    <>
      {higher && <RoundButton {...LEVEL_LOOK[higher.level]} size="lg" label={t(LEVEL.higher, { name: t(LEVEL.names[higher.level]) })} onClick={higher.onPlay} />}
      {onAgain && <RoundButton icon="restart" size="lg" color="turquoise" label={t(DONE.again)} onClick={onAgain} />}
    </>
  );
  const goOn = (
    <>
      {onCertificate ? (
        <>
          <ToyButton size="xl" color="purple" icon="certificate" onClick={onCertificate}>
            {t(DONE.certificate)}
          </ToyButton>
          {next && <RoundButton icon="play" size="lg" color="leaf" label={t(DONE.nextGame)} onClick={next.onPlay} />}
          {again}
          <RoundButton icon="worlds" size="lg" color="white" label={back} onClick={onBack} />
        </>
      ) : next ? (
        <>
          <ToyButton size="xl" color="leaf" icon="play" onClick={next.onPlay}>
            {t(DONE.nextGame)}
          </ToyButton>
          {again}
          <RoundButton icon="worlds" size="lg" color="white" label={back} onClick={onBack} />
        </>
      ) : (
        <>
          <ToyButton size="xl" color="leaf" icon="worlds" onClick={onBack}>
            {back}
          </ToyButton>
          {again}
        </>
      )}
    </>
  );

  return (
    <div className="zp-done" data-step={step}>
      <CharacterView id={character} expression={step === 'present' ? 'surprised' : 'celebrating'} className="zp-done-friend" />
      <div className="zp-done-board">
        {step === 'stars' ? (
          <>
            {stars !== null && (
              <Stars value={stars} size="lg" reveal onLand={(star) => audio.sfx('star', { rate: 1 + (star - 1) * 0.16 })} />
            )}
            <Plate level={1} size="xl" color="yellow" className="zp-done-title">
              {t(title)}
            </Plate>
          </>
        ) : (
          <>
            <Plate level={1} size="lg" color="yellow" className="zp-done-title">
              {t(step === 'open' ? reward.name : index > 0 ? DONE.onePresentMore : DONE.present)}
            </Plate>
            <div className="zp-reveal" key={index}>
              {step === 'open' && <span className="zp-rays" aria-hidden />}
              <GiftBox open={step === 'open'} />
              {step === 'open' && <div className="zp-prize">{reward.picture}</div>}
            </div>
            <p className="zp-done-text" aria-live="polite">
              {step === 'open' ? t(reward.description) : '\u00A0'}
            </p>
          </>
        )}
        <div ref={actions} className="zp-done-actions">
          {step === 'stars' && rewards.length > 0 ? (
            <ToyButton size="xl" color="purple" iconEnd="forward" onClick={() => setStep('present')}>
              {t(DONE.present)}
            </ToyButton>
          ) : step === 'present' ? (
            <ToyButton size="xl" color="purple" icon="gift" sound={null} onClick={open}>
              {t(DONE.openPresent)}
            </ToyButton>
          ) : step === 'open' && !isLast ? (
            <ToyButton
              size="xl"
              color="purple"
              iconEnd="forward"
              onClick={() => {
                setIndex(index + 1);
                setStep('present');
              }}
            >
              {t(DONE.onePresentMore)}
            </ToyButton>
          ) : (
            goOn
          )}
        </div>
      </div>
    </div>
  );
}
