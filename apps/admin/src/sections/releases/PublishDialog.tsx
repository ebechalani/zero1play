import { useEffect, useState } from 'react';
import { useBlocker } from 'react-router';
import { Icon, Mascot } from '@zero1/art';
import { hasText, LANGS, type PublishedRelease, type ReleasePreview } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog, LinkButton } from '@zero1/ui';
import { usePortal } from '../../app/context.tsx';
import { explain } from '../../app/errors.ts';
import { S } from '../../app/strings.ts';
import { nextReleaseOf } from './useNextRelease.ts';
import { playUrl } from './playUrl.ts';
import { lookAgain, publishAgain, publishNext, type Outcome, type Step } from './publishing.ts';
import { ReleaseRing } from './ReleaseRing.tsx';
import { NewsPreview } from './ReleaseWords.tsx';
import { R, RP } from './strings.ts';
import type { Words } from './suggestions.ts';

/** Either what has changed, or an earlier release once more. */
type Task = { type: 'next'; preview: ReleasePreview; words: Words; count: number } | { type: 'again'; release: PublishedRelease; next: number };
type Phase = { at: 'asking' } | { at: 'running'; step: Step } | { at: 'over'; outcome: Outcome };

interface PublishDialogProps {
  /** Null while nobody knows what there is to publish. */
  task: Task | null;
  open: boolean;
  onClose(): void;
  onPublished(): void;
}

/** Asks, shows how it goes, and says how it ended. */
export function PublishDialog({ task, open, onClose, onPublished }: PublishDialogProps) {
  const { t, n } = useLocale();
  const { workspace, user } = usePortal();
  const [phase, setPhase] = useState<Phase>({ at: 'asking' });
  const isRunning = phase.at === 'running';
  // What was asked stays on the screen, although the page behind it moves on.
  const [asked, setAsked] = useState(task);
  if (phase.at === 'asking' && task && asked !== task) setAsked(task);

  useEffect(() => {
    if (open) setPhase({ at: 'asking' });
  }, [open]);
  useEffect(() => {
    if (!isRunning) return;
    const hold = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', hold);
    return () => window.removeEventListener('beforeunload', hold);
  }, [isRunning]);
  // Nor does the way back in the browser take the answer away.
  const blocker = useBlocker(isRunning);
  useEffect(() => {
    if (blocker.state === 'blocked') blocker.reset();
  }, [blocker]);

  if (!asked) return null;
  const tell = async (outcome: Outcome) => {
    if (outcome.type === 'published') onPublished();
    const refreshed = nextReleaseOf(workspace).refresh();
    // "The page shows it now" has to be true when somebody reads it.
    if (outcome.type === 'changed' || outcome.type === 'overtaken') await refreshed;
    setPhase({ at: 'over', outcome });
  };
  const start = async () => {
    const options = { who: user.name, onStep: (step: Step) => setPhase({ at: 'running', step }) };
    await tell(asked.type === 'next' ? await publishNext(workspace, asked.preview, asked.words, options) : await publishAgain(workspace, asked.release.release, options));
  };
  const number = asked.type === 'next' ? asked.preview.nextRelease : asked.next;
  const look = async () => {
    const outcome = await lookAgain(workspace, number, { who: user.name, onStep: () => {} }).catch(() => null);
    // Still no connection. The text already says so.
    if (outcome) await tell(outcome);
  };

  if (phase.at === 'over') return <Ending open={open} onClose={onClose} onRetry={() => void start()} onLook={look} outcome={phase.outcome} number={number} />;
  if (phase.at === 'running') {
    return (
      <Dialog open={open} onClose={onClose} dismissible={false} size="sm" title={t(R.stepPublishing)} description={t(R.stayHere)} className="publish-dialog">
        <Progress number={number} step={phase.step} />
      </Dialog>
    );
  }
  const isAgain = asked.type === 'again';
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size={isAgain ? 'md' : 'sm'}
      hideClose
      icon={isAgain ? 'undo' : 'publish'}
      title={isAgain ? t(R.goBackAsk, { number: n(asked.release.release) }) : t(R.ask, { number: n(number) })}
      description={isAgain ? undefined : t(R.askText)}
      footer={
        <>
          <Button onClick={onClose}>{t(R.notYet)}</Button>
          <Button variant="primary" icon={isAgain ? 'undo' : 'publish'} data-autofocus onClick={() => void start()}>
            {t(isAgain ? R.goBackNow : R.publishNow)}
          </Button>
        </>
      }
    >
      {isAgain ? <AboutGoingBack number={asked.release.release} next={number} /> : <AboutPublishing {...asked} />}
    </Dialog>
  );
}

function AboutPublishing({ preview, words, count }: Extract<Task, { type: 'next' }>) {
  const { t, tn, lang } = useLocale();
  const isUntitled = LANGS.every((one) => !hasText(words.title, one));
  return (
    <div className="publish-ask">
      <p>
        <b>{tn(RP.changes, count)}</b>
      </p>
      <NewsPreview title={words.title} lang={lang} />
      {isUntitled && <p className="quiet">{t(R.askUntitled)}</p>}
      {preview.problems.length > 0 && <p className="quiet">{t(R.askWarnings)}</p>}
    </div>
  );
}

function AboutGoingBack({ number, next }: { number: number; next: number }) {
  const { t, n } = useLocale();
  return (
    <div className="publish-ask">
      <p>{t(R.goBackApps, { number: n(number), next: n(next) })}</p>
      <p>
        {t(R.goBackHere)} <b>{t(R.goBackWarning)}</b>
      </p>
    </div>
  );
}

const STEPS = { checking: R.stepChecking, publishing: R.stepPublishing, arriving: R.stepArriving } as const satisfies Record<Step, unknown>;

function Progress({ number, step }: { number: number; step: Step }) {
  const { t } = useLocale();
  const names = Object.keys(STEPS) as Step[];
  const at = names.indexOf(step);
  return (
    <div className="publish-run">
      <span className="publish-orbit">
        <ReleaseRing state="next" number={number} />
        <i />
      </span>
      <ol role="status">
        {names.map((name, i) => (
          <li key={name} data-state={i < at ? 'done' : i === at ? 'now' : 'next'} aria-hidden={i !== at || undefined}>
            <span>{i < at && <Icon name="check" />}</span>
            {t(STEPS[name])}
          </li>
        ))}
      </ol>
    </div>
  );
}

interface EndingProps extends Pick<PublishDialogProps, 'open' | 'onClose'> {
  onRetry(): void;
  /** Asks once more how it ended. */
  onLook(): Promise<void>;
  outcome: Outcome;
  number: number;
}

function Ending({ open, onClose, onRetry, onLook, outcome: shown, number }: EndingProps) {
  const { t, n, listOf } = useLocale();
  const { workspace } = usePortal();
  const [isLooking, setIsLooking] = useState(false);
  const close = (label = t(R.done)) => (
    <Button variant="primary" data-autofocus onClick={onClose}>
      {label}
    </Button>
  );
  const dialog = { open, onClose, size: 'sm', hideClose: true } as const;

  if (shown.type === 'published') {
    const { release, isLive } = shown;
    const address = playUrl(workspace.backend);
    return (
      <Dialog
        {...dialog}
        title={t(R.isOut, { number: n(release.release) })}
        description={
          <>
            {release.restoredFrom !== null && <>{t(R.isBackOut, { number: n(release.restoredFrom) })} </>}
            {t(isLive ? R.isOutText : isLive === null ? R.isOutUnseen : R.isOutSoon)}
          </>
        }
        className="publish-dialog"
        footer={
          <>
            {address && isLive && (
              <LinkButton variant="secondary" icon="play" href={address} target="_blank" rel="noopener">
                {t(R.seeInApp)}
              </LinkButton>
            )}
            {close()}
          </>
        }
      >
        <div className="publish-out">
          <Mascot who="zero" expression="celebrating" />
          <ReleaseRing state="live" number={release.release} />
          <Mascot who="one" expression="celebrating" />
        </div>
      </Dialog>
    );
  }
  if (shown.type === 'unknown') {
    const look = async () => {
      setIsLooking(true);
      await onLook();
      setIsLooking(false);
    };
    return (
      <Dialog
        {...dialog}
        icon="offline"
        tone="yellow"
        title={t(R.unknown)}
        description={t(R.unknownText)}
        footer={
          <Button variant="primary" icon="refresh" loading={isLooking} data-autofocus onClick={() => void look()}>
            {t(R.lookAgain)}
          </Button>
        }
      />
    );
  }
  if (shown.type === 'failed') {
    return (
      <Dialog
        {...dialog}
        icon="error"
        tone="coral"
        title={t(R.failed)}
        description={shown.error === null ? t(R.notOut, { number: n(number) }) : <>{t(explain(shown.error))} {t(R.failedText)}</>}
        footer={
          <>
            <Button onClick={onClose}>{t(R.notYet)}</Button>
            <Button variant="primary" icon="refresh" data-autofocus onClick={onRetry}>
              {t(S.tryAgain)}
            </Button>
          </>
        }
      />
    );
  }
  const [title, text] =
    shown.type === 'overtaken'
      ? [t(R.wasFaster, { who: shown.release.publishedBy }), t(R.wasFasterText, { number: n(shown.release.release) })]
      : [t(R.hasChanged), shown.by.length > 0 ? t(R.hasChangedText, { names: listOf(shown.by) }) : t(R.hasChangedAnon)];
  return <Dialog {...dialog} icon="info" title={title} description={text} footer={close(t(R.showMe))} />;
}
