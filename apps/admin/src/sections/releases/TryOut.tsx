import { useState } from 'react';
import { CORE_PACK_ID, type ReleasePreview } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, LinkButton, Panel, useToast } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { momentText } from '../../parts/dates.ts';
import { fingerprint } from './changes.ts';
import { nextReleaseOf, type Trial } from './useNextRelease.ts';
import { openLater, playUrl, previewUrl } from './playUrl.ts';
import { R } from './strings.ts';

/** Opens the app with the next release, for one person and without saving anything. */
export function TryOut({ preview, trial }: { preview: ReleasePreview; trial: Trial | null }) {
  const { t, lang } = useLocale();
  const workspace = useWorkspace();
  const { backend } = workspace;
  const attempt = useAttempt();
  const toast = useToast();
  const [isBusy, setIsBusy] = useState(false);
  const address = playUrl(backend);
  const isBlocked = preview.problems.some((problem) => problem.level === 'error');
  const state = fingerprint(preview);
  const current = trial && Date.parse(trial.expiresAt) > Date.now() ? trial : null;
  const isOld = current !== null && current.of !== state;
  const hasNewPacks = preview.packs.some((pack) => pack.id !== CORE_PACK_ID && ['new', 'updated'].includes(pack.change));

  const open = async (app: string) => {
    setIsBusy(true);
    await attempt(() =>
      openLater(t(R.tryPreparing), async () => {
        const made = await backend.createPreview();
        nextReleaseOf(workspace).setState({ trial: { ...made, of: state } });
        return previewUrl(app, made.channel);
      }),
    );
    setIsBusy(false);
  };
  const copy = async (link: string) => {
    const isCopied = await navigator.clipboard.writeText(link).then(() => true, () => false);
    if (isCopied) toast.success(t(R.tryCopied));
    else toast.error(t(R.tryCopyFailed), { message: link, duration: null });
  };

  if (!address) return <Panel title={t(R.tryTitle)}><p className="quiet">{t(R.tryNoAddress)}</p></Panel>;
  const link = current && previewUrl(address, current.channel);
  return (
    <Panel title={t(R.tryTitle)} className="try-out">
      <p>{t(R.tryText)}</p>
      <ul>
        <li>{t(R.tryStart)}</li>
        <li>{t(R.tryDrafts)}</li>
        {hasNewPacks && <li>{t(R.tryPacks)}</li>}
      </ul>
      {link && !isOld ? (
        <LinkButton variant="secondary" icon="play" href={link} target="_blank" rel="noopener">
          {t(R.tryAgain)}
        </LinkButton>
      ) : (
        <Button icon="play" loading={isBusy} disabled={isBlocked} onClick={() => void open(address)}>
          {t(isOld ? R.tryNewest : R.tryOpen)}
        </Button>
      )}
      {isBlocked && <p className="quiet">{t(R.tryBlocked)}</p>}
      {link && !isBlocked && (
        <div className="try-out-link">
          <p className="quiet">{t(isOld ? R.tryOld : R.tryReady, { when: momentText(current.expiresAt, lang) })}</p>
          {!isOld && (
            <Button size="sm" variant="quiet" icon="duplicate" onClick={() => void copy(link)}>
              {t(R.tryCopy)}
            </Button>
          )}
        </div>
      )}
    </Panel>
  );
}
