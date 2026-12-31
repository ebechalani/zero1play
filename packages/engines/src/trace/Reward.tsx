// What appears beside a finished sign: a picture whose name begins with the letter, or as many balls as the number says.
import type { CSSProperties } from 'react';
import type { Resource } from '@zero1/core';
import { Caption, Picture } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';

export function Reward({ picture, count }: { picture?: Resource; count?: number }) {
  const { t } = useLocale();
  if (picture) {
    return (
      <div className="tr-reward">
        <Picture resource={picture} className="tr-reward-picture" />
        <Caption size="lg">{t(picture.name)}</Caption>
      </div>
    );
  }
  if (!count) return null;
  return (
    <div className="tr-reward" aria-hidden="true">
      <div className="tr-balls" style={{ '--columns': count === 4 ? 2 : Math.min(3, count) } as CSSProperties}>
        {Array.from({ length: count }, (_, i) => <span key={i} style={{ '--i': i } as CSSProperties} />)}
      </div>
    </div>
  );
}
