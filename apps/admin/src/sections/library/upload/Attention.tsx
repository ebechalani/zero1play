import { Icon } from '@zero1/art';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, IconButton, LinkButton, Panel } from '@zero1/ui';
import { useWorkspace } from '../../../app/context.tsx';
import { S } from '../strings.ts';
import { Look } from '../Tiles.tsx';
import { useFirst } from '../useFirst.tsx';
import { uploadsOf, type Upload } from './uploads.ts';

/** Files that did not become a new thing: something went wrong, or the library has them already. */
export function Attention({ uploads }: { uploads: readonly Upload[] }) {
  const { t } = useLocale();
  const queue = uploadsOf(useWorkspace());
  const again = uploads.filter(({ canRetry }) => canRetry).length;
  const { shown, button } = useFirst(uploads);
  if (uploads.length === 0) return null;
  return (
    <Panel
      title={t(S.attention)}
      className="library-attention"
      actions={
        again > 1 && (
          <Button size="sm" icon="refresh" onClick={() => queue.retry()}>
            {t(S.tryAllAgain)}
          </Button>
        )
      }
    >
      <ul>
        {shown.map((upload) => (
          <li key={upload.key}>
            {upload.state === 'failed' ? <Failed upload={upload} onRetry={() => queue.retry(upload.key)} /> : <Known upload={upload} />}
            <IconButton size="sm" icon="close" label={t(S.leaveOutOne, { name: upload.name })} onClick={() => queue.forget([upload.key])} />
          </li>
        ))}
      </ul>
      {button}
    </Panel>
  );
}

function Failed({ upload, onRetry }: { upload: Upload; onRetry(): void }) {
  const { t } = useLocale();
  return (
    <>
      <span className="library-attention-look" data-problem>
        <Icon name="warning" />
      </span>
      <div>
        <strong>
          <bdi>{upload.name}</bdi>
        </strong>
        <span>{t(upload.problem)}</span>
      </div>
      {upload.canRetry && (
        <Button size="sm" icon="refresh" onClick={onRetry}>
          {t(S.tryAgain)}
        </Button>
      )}
    </>
  );
}

function Known({ upload }: { upload: Upload }) {
  const { t } = useLocale();
  const thing = useLibrary().resource(upload.thingId!);
  const name = t(thing?.name) || upload.thingId!;
  return (
    <>
      <span className="library-attention-look">{thing && <Look resource={thing} />}</span>
      <div>
        <strong>{t(S.knownAs, { name })}</strong>
        <span>
          <bdi>{upload.name}</bdi>. {t(S.knownText)}
        </span>
      </div>
      <LinkButton size="sm" variant="secondary" href={`#/library/${encodeURIComponent(upload.thingId!)}`}>
        {t(S.open)}
      </LinkButton>
    </>
  );
}
