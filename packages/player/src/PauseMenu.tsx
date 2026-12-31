import type { ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { KidDialog, RoundButton, ToyButton } from '@zero1/ui';
import { K } from './texts.ts';

interface PauseMenuProps {
  open: boolean;
  character: ReactNode;
  /** The game can be continued later. */
  willWait: boolean;
  muted: boolean;
  onMuted(muted: boolean): void;
  onClose(): void;
  onLeave(): void;
  onRestart(): void;
}

/** The question before leaving a game that has begun. */
export function PauseMenu({ open, character, willWait, muted, onMuted, onClose, onLeave, onRestart }: PauseMenuProps) {
  const { t } = useLocale();
  const closing = (action: () => void) => () => {
    onClose();
    action();
  };
  return (
    <KidDialog
      open={open}
      onClose={onClose}
      title={t(K.leaveTitle)}
      character={character}
      actions={
        <>
          <ToyButton color="white" icon="back" onClick={closing(onLeave)}>
            {t(K.stop)}
          </ToyButton>
          <ToyButton color="leaf" icon="play" data-autofocus onClick={onClose}>
            {t(K.keepPlaying)}
          </ToyButton>
        </>
      }
    >
      {willWait && <p>{t(K.leaveText)}</p>}
      <div className="zp-menu">
        <RoundButton icon="restart" label={t(K.restart)} color="turquoise" onClick={closing(onRestart)} />
        {/* Not yellow: a yellow one reads something aloud everywhere else. */}
        <RoundButton icon={muted ? 'sound-off' : 'sound'} label={t(muted ? K.soundOn : K.soundOff)} color="white" onClick={() => onMuted(!muted)} />
      </div>
    </KidDialog>
  );
}
