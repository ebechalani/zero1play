import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, RAMPS } from '@zero1/art';
import { nowIso, searchKey, stripTashkeel, zResource, type FileRef, type Resource, type ResourceKind } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, ColorSwatches, LinkButton, Panel, RadioCards, SWATCHES, TextField } from '@zero1/ui';
import { useItems, useWorkspace } from '../../../app/context.tsx';
import { useAttempt } from '../../../app/errors.ts';
import { Page } from '../../../parts/Page.tsx';
import { S as K } from '../../../parts/strings.ts';
import { coverOf, groupBy, NO_CATEGORY } from '../find.ts';
import { Look } from '../Tiles.tsx';
import { AddFilesButton } from '../upload/add.tsx';
import { NO_RIGHTS } from '../upload/uploads.ts';
import { useFromTop } from '../shelf.ts';
import { useFilePlaces } from '../windowFiles.ts';
import { drawGlyph, GLYPH_COLORS, type GlyphColor } from './glyph.ts';
import { S } from './strings.ts';

type What = 'letter' | 'number' | 'sound';
const MOST_LETTERS = 5;
const colorOf = (base: string) => GLYPH_COLORS.find((name) => RAMPS[name].base === base);
const COLORS = SWATCHES.filter(({ color }) => colorOf(color));

interface NewThingProps {
  id: string;
  onStart(resource: Resource): void;
}

/** Things that need no file: letters and numbers are drawn here, sounds are recorded. */
export function NewThing({ id, onStart }: NewThingProps) {
  const { t } = useLocale();
  const library = useLibrary();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const [what, setWhat] = useState<What>('letter');
  const [wanted, setWanted] = useState('');
  const [color, setColor] = useState<GlyphColor>('coral');
  const [canDraw, setCanDraw] = useState(true);
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const resources = library.resources();
  const things = useItems('resource');
  const { categories } = library.catalog;
  const covers = useMemo(() => {
    const cover = (kind: ResourceKind) => {
      const some = things.filter(({ data }) => data.kind === kind);
      return some.length > 0 ? <Look resource={coverOf(some, categories)} /> : <Icon name="font" />;
    };
    return { letter: cover('letter'), number: cover('number') };
  }, [things, categories]);
  useFilePlaces();
  useFromTop();
  const isDrawn = what !== 'sound';
  const example = what === 'letter' ? t(S.exampleLetter) : '25';
  const isReady = !isDrawn || (wanted !== '' && canDraw);
  const twin = isDrawn && wanted ? resources.find(({ kind, name, tags }) => kind === what && (Object.values(name).some((one) => one.normalize('NFC') === wanted.normalize('NFC')) || (what === 'number' && tags.includes(wanted)))) : undefined;

  useEffect(() => {
    if (isDrawn && canvas.current) void drawGlyph(wanted || example, color, canvas.current).then(setCanDraw);
  }, [isDrawn, wanted, example, color]);

  const make = async () => {
    if (what === 'sound') return onStart(sound(id));
    setBusy(true);
    const made = await attempt(async () => {
      if (!(await drawGlyph(wanted, color, canvas.current!))) return undefined;
      const blob = await new Promise<Blob | null>((resolve) => canvas.current!.toBlob(resolve, 'image/webp', 0.95));
      const { file } = await workspace.upload(new Uint8Array(await blob!.arrayBuffer()), `${what}-${wanted}`);
      return glyph(id, what, wanted, file, resources);
    });
    setBusy(false);
    if (made) onStart(made);
  };

  return (
    <Page title={t(S.newThing)} description={t(S.newThingText)} actions={<AddFilesButton variant="secondary" />} className="library-new">
      <RadioCards<What>
        label={t(S.newThing)}
        hideLabel
        columns={3}
        value={what}
        onChange={(next) => {
          setWhat(next);
          setWanted('');
        }}
        options={[
          { value: 'letter', label: t(S.letter), description: t(S.letterText), picture: covers.letter },
          { value: 'number', label: t(S.number), description: t(S.numberText), picture: covers.number },
          { value: 'sound', label: t(S.newSound), description: t(S.newSoundText), picture: <Icon name="waveform" /> },
        ]}
      />
      <Panel>
        <form
          className="library-draw"
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy && isReady) void make();
          }}
        >
          {isDrawn && (
            <>
              <div className="library-looks-large" data-empty={!wanted || undefined}>
                <canvas ref={canvas} role="img" aria-label={wanted} aria-hidden={!wanted} />
              </div>
              <div className="library-form">
                <TextField
                  key={what}
                  // On a tablet the keyboard would cover half of the page.
                  autoFocus={matchMedia('(pointer: fine)').matches}
                  size="lg"
                  label={t(what === 'letter' ? S.letters : S.digits)}
                  dir="auto"
                  autoComplete="off"
                  maxLength={MOST_LETTERS}
                  inputMode={what === 'number' ? 'numeric' : undefined}
                  value={wanted}
                  onChange={(next) => setWanted(next.replace(what === 'number' ? /\D/g : /[^\p{L}\p{M}]/gu, ''))}
                />
                <ColorSwatches label={t(S.colour)} value={RAMPS[color].base} onChange={(base) => setColor(colorOf(base)!)} swatches={COLORS} />
                {!canDraw && (
                  <p className="library-hint" data-warning role="status">
                    <Icon name="warning" />
                    <span>{t(S.notInFont)}</span>
                  </p>
                )}
                {twin && (
                  <p className="library-hint" data-warning>
                    <Icon name="info" />
                    <span>{t(S.isThere, { name: t(twin.name) })}</span>
                    <LinkButton href={`#/library/${encodeURIComponent(twin.id)}`}>{t(S.seeIt)}</LinkButton>
                  </p>
                )}
              </div>
            </>
          )}
          {!isDrawn && <p className="quiet">{t(S.newSoundText)}</p>}
          <span className="page-actions">
            <LinkButton variant="secondary" href="#/library">
              {t(K.back)}
            </LinkButton>
            <Button type="submit" variant="primary" iconEnd="forward" disabled={!isReady} loading={busy}>
              {t(S.makeIt)}
            </Button>
          </span>
        </form>
      </Panel>
    </Page>
  );
}

const start = (id: string) => ({ id, version: 1, createdAt: nowIso(), updatedAt: nowIso() });
const sound = (id: string): Resource => zResource.parse({ ...start(id), kind: 'sound', name: {}, category: NO_CATEGORY, rights: NO_RIGHTS });

/** It lies where the others of its kind lie, and has the words that all of them have. */
function glyph(id: string, kind: ResourceKind, text: string, image: FileRef, resources: readonly Resource[]): Resource {
  const others = resources.filter((one) => one.kind === kind);
  const like = [...groupBy(others, ({ category }) => category).values()].sort((a, b) => b.length - a.length)[0]?.[0];
  const words = like ? like.tags.filter((tag) => others.every(({ tags }) => tags.some((other) => searchKey(other) === searchKey(tag)))) : [];
  return zResource.parse({
    ...start(id), kind, image,
    name: { en: text, fr: text, ar: text },
    category: like?.category ?? NO_CATEGORY,
    subcategory: like?.subcategory,
    worlds: like?.worlds ?? [],
    tags: [...words, ...(stripTashkeel(text) === text ? [] : [stripTashkeel(text)])],
  });
}
