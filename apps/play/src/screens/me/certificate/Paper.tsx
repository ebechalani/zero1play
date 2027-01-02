import type { CSSProperties, Ref } from 'react';
import { CertificateFrame, Drawing, mascotSvg } from '@zero1/art';
import type { CertificateWay, World } from '@zero1/core';
import { langOf, useLocale } from '@zero1/i18n';
import { WorldPicture } from '@zero1/player';
import { dateText } from '../../../parts/dates.ts';
import { frameFor } from './frame.ts';
import { K as PASSPORT } from '../passport/strings.ts';
import { K } from './strings.ts';

interface PaperProps {
  world: World;
  /** Empty for a guest: then there is a line to write on. */
  name: string;
  way: CertificateWay;
  earnedAt: string;
  ref: Ref<HTMLDivElement>;
}

/** The size of a name, in parts of the paper. A long one gets smaller letters. */
const sizeOf = (name: string) => Math.min(94, 1200 / [...name].length);

/** The certificate itself, in A4. Sizes are parts of its width, so it is the same on a phone and on paper. */
export function Paper({ world, name, way, earnedAt, ref }: PaperProps) {
  const { t, lang } = useLocale();
  return (
    <div className="certificate paper" ref={ref} role="group" aria-label={t(PASSPORT.certificate)}>
      <CertificateFrame variant={frameFor(world.palette.primary)} className="certificate-frame" />
      <h2 data-line className="certificate-title">
        {t(K.title)}
      </h2>
      <p data-line className="certificate-to">
        {t(K.to)}
      </p>
      {name ? (
        <p data-line className="certificate-name" lang={langOf(name)} style={{ '--size': sizeOf(name) } as CSSProperties}>
          {name}
        </p>
      ) : (
        // Dots and not a border, so that the line is also in the picture.
        <p data-line className="certificate-blank" aria-hidden>
          {'.'.repeat(40)}
        </p>
      )}
      <p data-line className="certificate-for">
        {t(way === 'challenge' ? K.challenge : K.games)}
      </p>
      <p data-line className="certificate-world">
        {t(world.name)}
      </p>
      <WorldPicture world={world} still className="certificate-island" />
      <Drawing svg={mascotSvg('zero', 'celebrating')} className="certificate-zero" />
      <Drawing svg={mascotSvg('one', 'happy')} className="certificate-one" />
      <p data-line className="certificate-date">
        {t(K.signed, { date: dateText(earnedAt, lang, { dateStyle: 'long' }) })}
      </p>
    </div>
  );
}
