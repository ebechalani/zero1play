import { Icon } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { Picture, useFileUrl } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, Panel } from '@zero1/ui';
import { S } from './strings.ts';
import { useFilePlace } from './useFilePlace.tsx';
import type { Change } from './usePicture.ts';

export function Film({ data: { video, name }, onChange }: { data: Resource; onChange: Change }) {
  const { t } = useLocale();
  const { url } = useFileUrl(video);
  const place = useFilePlace('video', t(S.addFilm), (file) => onChange({ video: file }));
  return (
    <Panel title={t(S.film)}>
      <div className="library-film" data-gap="file" {...place.drop}>
        {video && url ? <video controls preload="metadata" src={url} aria-label={t(name)} /> : <Icon name="video" />}
        <Button icon="upload" loading={place.isBusy} onClick={place.choose}>
          {t(video ? S.replace : S.addFilm)}
        </Button>
        {place.input}
      </div>
    </Panel>
  );
}

/** A picture that moves. The still one stays for everybody who does not like motion, and for paper. */
export function Animation({ data, onChange }: { data: Resource; onChange: Change }) {
  const { t } = useLocale();
  const place = useFilePlace('application', t(S.addAnimation), (file) => onChange({ animation: file }));
  return (
    <Panel title={t(S.animation)} description={t(S.animationText)}>
      <div className="library-animation" {...place.drop}>
        {data.animation && (
          <span>
            <Picture resource={data} />
          </span>
        )}
        <div className="page-actions">
          <Button icon="motion" loading={place.isBusy} onClick={place.choose}>
            {t(data.animation ? S.replace : S.addAnimation)}
          </Button>
          {data.animation && (
            <Button variant="quiet" icon="trash" onClick={() => onChange({ animation: undefined })}>
              {t(S.remove)}
            </Button>
          )}
        </div>
        {place.input}
      </div>
    </Panel>
  );
}
