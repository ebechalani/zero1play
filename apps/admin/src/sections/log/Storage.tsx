import { useCallback, type CSSProperties } from 'react';
import { Icon, Mascot } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Button, EmptyState, formatBytes, Panel, Skeleton } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { explain } from '../../app/errors.ts';
import { S } from '../../app/strings.ts';
import { sortFiles } from './files.ts';
import { L, LP } from './strings.ts';
import { useAnswer } from './useAnswer.ts';

export function Storage() {
  const { t, tn, lang } = useLocale();
  const { backend } = useWorkspace();
  const { value, error, isLoading, ask } = useAnswer(useCallback(() => backend.storage(), [backend]));
  if (!value) {
    return error ? (
      <EmptyState illustration={<Mascot who="one" expression="surprised" />} title={t(explain(error))} action={<Button icon="refresh" loading={isLoading} onClick={ask}>{t(S.tryAgain)}</Button>} />
    ) : (
      <Skeleton lines={5} />
    );
  }
  return (
    <Panel className="storage" footer={t(L.storageKept)}>
      <p className="storage-total">
        <strong>{formatBytes(value.bytes, lang)}</strong>
        <span>{tn(LP.files, value.files)}</span>
      </p>
      <p className="quiet">
        {t(L.storageText)} {t(backend.kind === 'demo' ? L.storageDemo : L.storageCloud)}
      </p>
      <ul>
        {sortFiles(value).map(({ label, icon, tone, files, bytes }) => (
          <li key={label.id} data-tone={tone}>
            <Icon name={icon} />
            <span className="storage-text">
              <strong>{t(label)}</strong>
              <small>{tn(LP.files, files)}</small>
            </span>
            <span className="storage-bar" aria-hidden>
              <span style={{ '--share': bytes / value.bytes } as CSSProperties} />
            </span>
            <b>{formatBytes(bytes, lang)}</b>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
