import { useParams } from 'react-router';
import { CORE_PACK_ID, LANG_INFO, newId, zPackItem, type PackItem } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Badge, ColorSwatches, formatBytes, LocalizedField, Panel } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { NotFound } from '../../app/failures.tsx';
import { AgeField, LanguagesField } from '../../parts/fields.tsx';
import { ItemPage } from '../../parts/ItemPage.tsx';
import { PictureField } from '../../parts/PictureField.tsx';
import { S as K } from '../../parts/strings.ts';
import { useDraft, type Draft } from '../../parts/useDraft.ts';
import { useItemId } from '../../parts/useItemId.ts';
import { usePackContent, type PackContent } from '../activities/inspector/index.ts';
import { S as A } from '../activities/strings.ts';
import { useAddDraft } from '../activities/Studio.tsx';
import { useFresh } from '../activities/useFresh.ts';
import { S as C } from '../categories/strings.ts';
import { useNeeds } from '../categories/useNeeds.ts';
import { COVER_KINDS } from '../lessons/cover.ts';
import { S as LESSONS } from '../lessons/strings.ts';
import { useFromTop } from '../library/shelf.ts';
import { Problems } from '../releases/Problems.tsx';
import { R } from '../releases/strings.ts';
import { P as W } from '../worlds/strings.ts';
import { Along } from './Along.tsx';
import { Contents } from './Contents.tsx';
import { CorePack } from './CorePack.tsx';
import { PackBox } from './PackBox.tsx';
import { PackSeason } from './PackSeason.tsx';
import { S } from './strings.ts';
import { useTroubles } from './useTroubles.ts';
import '../releases/releases.css';

const BACK = '/packs';

export function Screen() {
  const { id: address } = useParams();
  const { id, isNew } = useItemId('pack');
  return address === CORE_PACK_ID ? <CorePack /> : <PackPage key={id} id={id} isNew={isNew} />;
}

function PackPage({ id, isNew }: { id: string; isNew: boolean }) {
  const others = useItems('pack');
  // A new box stands at the end of the shelf.
  const create = () => zPackItem.parse({ id, name: {}, description: {}, order: 1 + Math.max(-1, ...others.map(({ data }) => data.order)) });
  const draft = useDraft('pack', id, isNew ? create : undefined, { inCore: false });
  return draft ? <Editor draft={draft} /> : <NotFound back={BACK} />;
}

const copyOf = (pack: PackItem): PackItem => ({ ...structuredClone(pack), id: newId('pack') });

function Editor({ draft }: { draft: Draft<'pack'> }) {
  const { t, lang } = useLocale();
  const addDraft = useAddDraft();
  const { data, saved, change, isDirty } = draft;
  const { content, isCurrent } = usePackContent(data);
  const troubles = useTroubles(draft, content);
  useFresh(draft);
  useFromTop();
  const name = t(data.name);
  const needs = useNeeds(draft, name !== '');
  return (
    <ItemPage
      draft={needs.draft}
      back={BACK}
      title={name || t(R.packNew)}
      // Nothing uses a pack, so there is nothing to tell about it.
      className={saved ? 'pack-page' : undefined}
      menu={[{ label: t(A.duplicate), icon: 'duplicate', onSelect: () => void addDraft('pack', copyOf(data), !isDirty) }]}
      aside={
        <>
          <Panel title={t(S.size)}>
            <dl className="pack-sizes" data-waiting={!isCurrent || undefined}>
              <dt>{t(S.sizeAll)}</dt>
              <dd>{content ? formatBytes(content.bytes, lang) : t(S.counting)}</dd>
              <dt>{t(S.toDownload)}</dt>
              <dd>{content ? formatBytes(content.newBytes, lang) : t(S.counting)}</dd>
            </dl>
            <p className="quiet">{t(S.sizeText)}</p>
          </Panel>
          <Panel title={t(LESSONS.look)}>
            <PictureField label={t(S.cover)} help={t(S.coverHelp)} kinds={COVER_KINDS} value={data.coverId} onChange={(coverId) => change({ coverId })} />
            <ColorSwatches label={t(K.color)} custom value={data.color} onChange={(color) => change({ color })} />
            <AgeField value={data.ageRange} onChange={(ageRange) => change({ ageRange })} />
            <LanguagesField value={data.languages} help={t(S.languagesHelp)} onChange={(languages) => change({ languages })} />
            <PackSeason value={data.season} onChange={(season) => change({ season })} />
          </Panel>
        </>
      }
    >
      <Preview pack={data} content={content} />
      <Problems troubles={troubles} level="error" />
      <Problems troubles={troubles} level="warning" />
      <Panel title={t(S.about)}>
        <LocalizedField
          label={t(K.name)}
          layout="stack"
          value={data.name}
          onChange={(next) => change({ name: next })}
          maxLength={60}
          placeholder={S.nameHint}
          error={needs.isAsked && !name && t(K.missing)}
        />
        <LocalizedField label={t(K.description)} multiline rows={2} value={data.description} onChange={(description) => change({ description })} maxLength={300} />
      </Panel>
      <Contents pack={data} onChange={change} />
      <Along pack={data} content={content} />
    </ItemPage>
  );
}

/** The page of the box in the app, small. */
function Preview({ pack, content }: { pack: PackItem; content: PackContent | undefined }) {
  const { t, tn, n, lang } = useLocale();
  const library = useLibrary();
  const [from, to] = pack.ageRange;
  const cover = (pack.coverId ? library.resource(pack.coverId)?.image : null) ?? content?.cover;
  return (
    <section className="pack-preview" aria-label={t(S.preview)}>
      <span className="pack-stand">
        <PackBox name={t(pack.name) || t(C.noName)} color={pack.color} cover={cover} />
      </span>
      <div>
        <h2>{t(pack.name) || t(C.noName)}</h2>
        <p>{t(pack.description)}</p>
        <div className="pack-badges">
          {content && <Badge icon="play">{tn(W.games, content.activityIds.length)}</Badge>}
          <Badge icon="profile">{t(LESSONS.ages, { from: n(from), to: n(to) })}</Badge>
          {pack.languages.map((id) => (
            <Badge key={id} icon="language">
              {LANG_INFO[id].nativeName}
            </Badge>
          ))}
          {content && <Badge icon="storage">{formatBytes(content.bytes, lang)}</Badge>}
          {pack.season && <Badge icon="calendar">{t(S.onlySeason)}</Badge>}
        </div>
      </div>
    </section>
  );
}
