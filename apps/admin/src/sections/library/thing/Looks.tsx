import { useState } from 'react';
import { Icon } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { Picture, PictureTile, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, Panel, Segmented } from '@zero1/ui';
import { sizeProblem } from '../media.ts';
import { SizeHint } from '../SizeHint.tsx';
import type { Rgb } from './pixels.ts';
import { EmptyPicture, Slot } from './Slot.tsx';
import { S } from './strings.ts';
import { usePicture, type Change } from './usePicture.ts';
import { usePictureFacts } from './usePictureFacts.ts';

type Ground = 'light' | 'dark' | 'coloured';
const GROUNDS: Record<'light' | 'dark', Rgb> = { light: [255, 255, 255], dark: [30, 42, 90] };
/** Less of the outline than this, and children have to search for it. */
const ENOUGH = 0.35;

/** The picture the way games show it: on every ground, as a card, as a shadow and small. */
export function Looks({ data, onChange }: { data: Resource; onChange: Change }) {
  const { t } = useLocale();
  const library = useLibrary();
  const { replace, putSmaller } = usePicture(data, onChange);
  const [ground, setGround] = useState<Ground>('light');
  const { image, kind } = data;
  const facts = usePictureFacts(image);
  const problem = image && sizeProblem(image, kind);
  const other = image && library.resources().find((one) => one.id !== data.id && one.image?.hash === image.hash);

  if (!image) {
    return (
      <Panel title={t(S.looks)}>
        <EmptyPicture icon="image" onFile={replace} />
      </Panel>
    );
  }
  const hints = facts
    ? [
        facts.isEmpty && S.isEmpty,
        !facts.isEmpty && facts.isOpaque && S.hasGround,
        !facts.isOpaque && facts.seenOn(GROUNDS.light) < ENOUGH && S.paleOnLight,
        !facts.isOpaque && facts.seenOn(GROUNDS.dark) < ENOUGH && S.darkOnDark,
      ].filter((hint) => hint !== false)
    : [];
  return (
    <Panel
      title={t(S.looks)}
      actions={
        <Segmented<Ground>
          label={t(S.ground)}
          hideLabel
          value={ground}
          onChange={setGround}
          options={(['light', 'dark', 'coloured'] as const).map((value) => ({ value, label: t(S[value]) }))}
        />
      }
    >
      <div className="library-looks" data-ground={ground}>
        <Slot family="image" label={t(S.replacePicture)} onFile={replace} className="library-looks-large">
          <Picture resource={data} />
          <span className="library-looks-replace">
            <Icon name="upload" />
            {t(S.replacePicture)}
          </span>
        </Slot>
        <figure>
          <PictureTile resource={data} still />
          <figcaption>{t(S.tile)}</figcaption>
        </figure>
        <figure>
          <Picture resource={data} silhouette />
          <figcaption>{t(S.shadow)}</figcaption>
        </figure>
        <figure data-small>
          <Picture resource={data} still alt="" />
          <figcaption>{t(S.small)}</figcaption>
        </figure>
      </div>
      <div className="library-looks-notes">
        {hints.map((hint) => (
          <p key={hint.id} className="library-hint" data-warning>
            <Icon name="warning" />
            <span>{t(hint)}</span>
          </p>
        ))}
        {problem && <SizeHint file={image} kind={kind} problem={problem} onSmaller={putSmaller} />}
        {other && (
          <p className="library-hint" data-warning>
            <Icon name="duplicate" />
            <span>{t(S.sameFile, { name: t(other.name) || other.id })}</span>
          </p>
        )}
        <p className="library-hint">
          <Icon name="info" />
          <span>{t(S.ownCopies)}</span>
          <Button size="sm" variant="quiet" icon="trash" onClick={() => onChange({ image: null })}>
            {t(S.removePicture)}
          </Button>
        </p>
      </div>
    </Panel>
  );
}
