import { useEffect, useEffectEvent } from 'react';
import { useLocale } from '@zero1/i18n';
import { Icon } from '@zero1/art';
import { KidDialog, RoundButton, ToyButton } from '@zero1/ui';
import { useGo } from '../../../app/navigation.ts';
import { paths } from '../../../app/paths.ts';
import { dateText } from '../../../parts/dates.ts';
import { K as ROOM } from '../room/strings.ts';
import type { useGuide } from '../useGuide.ts';
import { K } from './strings.ts';
import { Stamp } from './Stamp.tsx';
import type { Visa } from './useVisas.ts';

interface WorldDialogProps {
  /** The stamp that somebody touched. */
  visa: Visa;
  open: boolean;
  onClose(): void;
  guide: ReturnType<typeof useGuide>;
}

/** One stamp, large: how far the child is in this world, and the way there. */
export function WorldDialog({ visa, open, onClose, guide }: WorldDialogProps) {
  const { t, n, lang, spoken } = useLocale();
  const go = useGo();
  const { world, done, count, firstVisit, certificate } = visa;
  const counts = { done: n(done), count: n(count) };
  const lines = [firstVisit === null ? K.visitFirst : K.done, ...(certificate && !certificate.earnedAt && firstVisit !== null ? [certificate.way === 'challenge' ? K.byChallenge : K.byGames] : [])];
  const tell = () => void guide.say([spoken(world.name), ...lines.map((line) => spoken(line, counts))].join('. '));
  const start = useEffectEvent(tell);
  useEffect(() => {
    if (open) start();
  }, [open, world.id]);
  return (
    <KidDialog
      open={open}
      onClose={onClose}
      title={t(world.name)}
      character={<Stamp {...visa} className="stamp-large" />}
      actions={
        <>
          {certificate?.earnedAt && (
            <ToyButton color="purple" icon="certificate" onClick={(event) => void go(paths.certificate(world.id), { origin: event })}>
              {t(K.certificate)}
            </ToyButton>
          )}
          <ToyButton color="yellow" iconEnd="forward" data-autofocus onClick={(event) => void go(paths.world(world.id), { origin: event })}>
            {t(ROOM.letsGo)}
          </ToyButton>
        </>
      }
    >
      <div className="visa">
        <div>
          <p className="visa-line">{t(lines[0], counts)}</p>
          {firstVisit && <p className="visa-date">{t(K.since, { date: dateText(firstVisit, lang, { dateStyle: 'long' }) })}</p>}
          {lines[1] && (
            <p className="visa-goal">
              <Icon name="certificate" />
              {t(lines[1])}
            </p>
          )}
        </div>
        <RoundButton icon="sound" color="yellow" label={t(world.name)} sound={null} onClick={tell} />
      </div>
    </KidDialog>
  );
}
