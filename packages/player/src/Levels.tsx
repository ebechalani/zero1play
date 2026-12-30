import { useEffect, type ReactNode } from 'react';
import type { IconName } from '@zero1/art';
import type { Difficulty } from '@zero1/core';
import { useAudio } from '@zero1/audio';
import { LEVELS, useLocale } from '@zero1/i18n';
import { KidDialog, RoundButton, Stars, type ToyColor } from '@zero1/ui';
import { LEVEL } from './texts.ts';

/** A level is shown by Ones that grow, so nobody has to read it. */
export const LEVEL_LOOK: Record<Difficulty, { icon: IconName; color: ToyColor }> = {
  1: { icon: 'level-1', color: 'leaf' },
  2: { icon: 'level-2', color: 'blue' },
  3: { icon: 'level-3', color: 'purple' },
};

/** Lets a child choose the level of a game. */
export interface LevelChoices {
  /** The most stars that were won at each level. */
  stars: Partial<Record<Difficulty, number>>;
  /** Another level than the one that is being played. The game starts again. */
  onChoose(level: Difficulty): void;
}

/** Shows the level of the game, and opens the choice. */
export function LevelButton({ level, onOpen }: { level: Difficulty; onOpen(): void }) {
  const { t } = useLocale();
  return <RoundButton {...LEVEL_LOOK[level]} label={t(LEVEL.button, { name: t(LEVEL.names[level]) })} sound="open" className="zp-level-button" onClick={onOpen} />;
}

interface LevelDialogProps extends LevelChoices {
  open: boolean;
  onClose(): void;
  level: Difficulty;
  character: ReactNode;
}

export function LevelDialog({ open, onClose, level, stars, onChoose, character }: LevelDialogProps) {
  const { t, spoken, lang } = useLocale();
  const audio = useAudio();
  useEffect(() => {
    if (open) void audio.say(spoken(LEVEL.title), lang);
  }, [open]);
  return (
    <KidDialog open={open} onClose={onClose} title={t(LEVEL.title)} character={character}>
      <ul className="zp-levels">
        {LEVELS.map((each) => (
          <li key={each}>
            <RoundButton
              {...LEVEL_LOOK[each]}
              size="xl"
              label={t(LEVEL.names[each])}
              pressed={each === level}
              data-autofocus={each === level || undefined}
              onClick={() => (each === level ? onClose() : onChoose(each))}
            />
            <span aria-hidden>{t(LEVEL.names[each])}</span>
            <Stars value={stars[each] ?? 0} size="sm" />
          </li>
        ))}
      </ul>
    </KidDialog>
  );
}
