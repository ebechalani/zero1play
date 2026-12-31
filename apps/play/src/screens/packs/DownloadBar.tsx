import { Icon } from '@zero1/art';
import type { DownloadJob } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { formatBytes, IconButton, ProgressBar } from '@zero1/ui';
import { K, S } from './strings.ts';

export const shareOf = (job: DownloadJob) => (job.totalBytes > 0 ? job.doneBytes / job.totalBytes : 0);

/** The running download, wherever it was started. It can wait, go on after a restart, or be stopped. */
export function DownloadBar({ job, names }: { job: DownloadJob; names: string[] }) {
  const { content } = useApp();
  const { t, listOf, lang } = useLocale();
  const list = names.length > 0 ? listOf(names) : t(S.aPack);
  const running = job.status === 'downloading';
  return (
    <section className="download-bar" aria-label={t(running ? S.downloading : S.waiting, { names: list })}>
      <Icon name={running ? 'download' : 'pause'} className="download-bar-icon" />
      <ProgressBar
        className="min-w-0 flex-1"
        label={t(running ? S.downloading : S.waiting, { names: list })}
        value={job.totalBytes > 0 ? shareOf(job) : null}
        detail={job.totalBytes > 0 ? t(S.bytesOf, { done: formatBytes(job.doneBytes, lang), total: formatBytes(job.totalBytes, lang) }) : undefined}
        tone="leaf"
      />
      {running ? (
        <IconButton icon="pause" label={t(K.pause)} onClick={() => void content.pause()} />
      ) : (
        <IconButton icon="play" variant="primary" label={t(K.goOn)} onClick={() => void content.resume().catch(() => {})} />
      )}
      <IconButton icon="close" label={t(K.cancel)} onClick={() => void content.cancel()} />
    </section>
  );
}
