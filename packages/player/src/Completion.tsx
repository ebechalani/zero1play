import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Difficulty, KeptPicture, LocalizedText } from '@zero1/core';
import { useAudio } from '@zero1/audio';
import { CharacterView } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Plate, RoundButton, Stars, ToyButton } from '@zero1/ui';
import { useCelebration } from './effects/Effects.tsx';
import { GiftBox } from './GiftBox.tsx';
import { KeptPictures } from './KeptPictures.tsx';
import { LEVEL_LOOK } from './Levels.tsx';
import { DONE, LEVEL } from './texts.ts';

/** The character who has explained the game. Whoever was there celebrates, too. */
export const HostContext = createContext('zero');
/** What the child has made in this game. All of it is in the album already. */
export const KeptContext = createContext<readonly KeptPicture[]>([]);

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
  /** Told about every present that was unwrapped. */
  onOpen?(rewardId: string): void;
  /** Starts with the presents, where the celebration has been elsewhere. */
  presentsOnly?: boolean;
}

/** A present hops in and opens by itself. When everybody has seen what was in it, the child can go on. */
type Step = 'stars' | 'present' | 'open' | 'seen';
const LASTS = { present: 450, open: 600 };

/** The end of a game: stars, then presents, then what to do next. */
export function Completion({ stars, character: chosen, rewards, next, onCertificate, onAgain, higher, onBack, back, onOpen, presentsOnly = false }: CompletionProps) {
  const { t, spoken, lang } = useLocale();
  const audio = useAudio();
  const effects = useCelebration();
  const host = useContext(HostContext);
  const character = chosen ?? host;
  const kept = useContext(KeptContext);
  const [step, setStep] = useState<Step>(presentsOnly ? 'present' : 'stars');
  const [index, setIndex] = useState(0);
  const title = DONE.titles[(stars ?? 0) as 0 | 1 | 2 | 3];
  const reward = rewards[index];
  const isLast = index >= rewards.length - 1;
  const actions = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!presentsOnly) {
      audio.sfx('win');
      effects.celebrate();
      const album = kept.length === 0 ? '' : ` ${spoken(kept.length > 1 ? DONE.pictures : DONE.picture)}`;
      void audio.say(`${spoken(title)}${album}`, lang);
    }
    return () => audio.stopVoice();
    // Once, when the game is over.
  }, []);
  useEffect(() => {
    if (step !== 'present' && step !== 'open') return;
    if (step === 'open') {
      audio.sfx('unlock');
      effects.sparkle(document.querySelector('.zp-gift'), 28);
      void audio.say(`${spoken(reward.name)}. ${spoken(reward.description)}`, lang);
      onOpen?.(reward.id);
    }
    const timer = setTimeout(() => setStep(step === 'present' ? 'open' : 'seen'), LASTS[step]);
    return () => clearTimeout(timer);
  }, [step, index]);
  // Whoever uses a keyboard can press Enter to go on.
  useEffect(() => actions.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }), [step, index]);

  const unwrap = (which: number) => {
    setIndex(which);
    setStep('present');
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
        </>
      ) : next ? (
        <>
          <ToyButton size="xl" color="leaf" icon="play" onClick={next.onPlay}>
            {t(DONE.nextGame)}
          </ToyButton>
          {again}
        </>
      ) : (
        <>
          <ToyButton size="xl" color="leaf" icon="back" onClick={onBack}>
            {back}
          </ToyButton>
          {again}
        </>
      )}
    </>
  );

  return (
    <div className="zp-done" data-step={step} data-kept={(step === 'stars' && kept.length > 0) || undefined}>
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
            {kept.length > 0 && <KeptPictures pictures={kept} />}
          </>
        ) : (
          <>
            <Plate level={1} size="lg" color="yellow" className="zp-done-title">
              {t(reward.name)}
            </Plate>
            <div className="zp-reveal" key={index}>
              {step !== 'present' && <span className="zp-rays" aria-hidden />}
              <GiftBox open={step !== 'present'} />
              {step !== 'present' && <div className="zp-prize">{reward.picture}</div>}
            </div>
            <p className="zp-done-text" aria-live="polite">
              <span>{t(reward.description)}</span>
            </p>
          </>
        )}
        {/* A second touch in the same place comes too early to mean the button that is there now. */}
        <div ref={actions} className="zp-done-actions" inert={step === 'present' || step === 'open'}>
          {step === 'stars' && rewards.length > 0 ? (
            <ToyButton size="xl" color="purple" icon="gift" onClick={() => unwrap(0)}>
              {t(DONE.present)}
            </ToyButton>
          ) : step !== 'stars' && !isLast ? (
            <ToyButton size="xl" color="purple" icon="gift" onClick={() => unwrap(index + 1)}>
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
