import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Icon } from '@zero1/art';
import { newId, PICTURE_KINDS, zAttribute, type Attribute } from '@zero1/core';
import { BASKET_COLORS } from '@zero1/engines/sorting/logic.ts';
import { useLocale } from '@zero1/i18n';
import { cx, LocalizedField, Panel, Tabs } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { NotFound } from '../../app/failures.tsx';
import { ItemPage } from '../../parts/ItemPage.tsx';
import { PictureField } from '../../parts/PictureField.tsx';
import { S as K } from '../../parts/strings.ts';
import { useDraft, type Draft } from '../../parts/useDraft.ts';
import { useItemId } from '../../parts/useItemId.ts';
import { useFromTop } from '../library/shelf.ts';
import { ColorField } from '../themes/ColorField.tsx';
import { looksLike } from '../themes/colors.ts';
import { Basket, colorOf, type Answer } from './Basket.tsx';
import { changeOf } from './changes.ts';
import { countAnswers, missingAnswers, withAnswer } from './facts.ts';
import { GoesDialog } from './GoesDialog.tsx';
import { NamedRows } from './NamedRows.tsx';
import { QuickFill } from './QuickFill.tsx';
import { P, S } from './strings.ts';
import { useNeeds } from './useNeeds.ts';
import { useRehome } from './useRehome.ts';
import './categories.css';

export function Screen() {
  const address = useItemId('fact');
  return <FactPage key={address.id} {...address} />;
}

function FactPage({ id, isNew }: { id: string; isNew: boolean }) {
  const create = () => zAttribute.parse({ id, name: {}, question: {}, values: [] });
  const draft = useDraft('attribute', id, isNew ? create : undefined, { status: 'published' });
  return draft ? <FactEditor draft={draft} /> : <NotFound back="/categories?part=facts" />;
}

function FactEditor({ draft: whole }: { draft: Draft<'attribute'> }) {
  const { t, n } = useLocale();
  const { draft, isAsked } = useNeeds(whole, t(whole.data.name).trim() !== '');
  const { data, saved, change } = draft;
  const things = useItems('resource');
  // The list has a way straight to the second part. The address forgets it again as soon as the page is open.
  const wantsFill = useSearchParams()[0].has('fill');
  const [part, setPart] = useState<'define' | 'fill'>(wantsFill ? 'fill' : 'define');
  useEffect(() => {
    if (wantsFill) setPart('fill');
  }, [wantsFill]);
  const missing = useMemo(() => (saved ? missingAnswers(saved.data, things).length : 0), [saved, things]);
  const isFilling = part === 'fill' && saved !== undefined && saved.data.values.length > 0;
  const name = t(data.name);
  useFromTop();
  return (
    <ItemPage draft={draft} back="/categories?part=facts" title={name || t(S.addFact)} className={cx('fact-page', isFilling && 'fact-filling')}>
      <Tabs
        label={t(S.partsOfFact)}
        value={isFilling ? 'fill' : 'define'}
        onChange={setPart}
        tabs={[
          { id: 'define', label: t(S.define), icon: 'attribute' },
          { id: 'fill', label: t(S.fill), icon: 'magic', badge: missing > 0 ? n(missing) : undefined, disabled: !saved || saved.data.values.length === 0 },
        ]}
      >
        {isFilling ? (
          <Panel>
            <QuickFill fact={saved.data} />
          </Panel>
        ) : (
          <div className="fact-define">
            <Panel title={t(S.names)}>
              <LocalizedField label={t(K.name)} layout="stack" value={data.name} onChange={(value) => change({ name: value })} error={isAsked && !name && t(K.missing)} />
              <LocalizedField label={t(S.question)} help={t(S.questionHelp)} layout="stack" value={data.question} onChange={(question) => change({ question })} />
            </Panel>
            <Answers draft={draft} />
            {!saved && <p className="quiet">{t(S.saveFirst)}</p>}
          </div>
        )}
      </Tabs>
    </ItemPage>
  );
}

function Answers({ draft }: { draft: Draft<'attribute'> }) {
  const { t, tn } = useLocale();
  const { id, data, change } = draft;
  const things = useItems('resource');
  const { values } = data;
  const [leaving, setLeaving] = useState<Answer | null>(null);
  const counts = useMemo(() => countAnswers(data, things), [data, things]);
  const countOf = (value: Answer) => counts.get(value.id) ?? 0;
  const nameOf = ({ name }: Answer) => t(name) || t(S.noName);
  const setValues = (next: Attribute['values']) => change({ values: next });
  const set = (value: Answer, changes: Partial<Answer>) => setValues(values.map((one) => (one.id === value.id ? { ...one, ...changes } : one)));
  const drop = (value: Answer) => setValues(values.filter((one) => one.id !== value.id));

  const goes = useRehome(draft, {
    has: (fact, answer) => fact.values.some((value) => value.id === answer),
    changes: (homes) =>
      things
        .filter((thing) => homes.has(thing.data.attributes[id] ?? ''))
        .map((thing) => changeOf(thing, (now) => (homes.has(now.attributes[id] ?? '') ? withAnswer(now, id, homes.get(now.attributes[id])!) : now))),
    message: (count) => tn(P.changed, count),
  });
  const alike = useMemo(() => {
    const colors = values.map((value, i) => ({ value, color: colorOf(value, i) }));
    return colors.flatMap((a, i) => colors.slice(i + 1).filter((b) => looksLike(a.color, b.color)).map((b) => [a.value, b.value] as const))[0];
  }, [values]);

  return (
    <Panel title={t(S.answers)} description={t(S.answersText)}>
      <NamedRows
        items={values}
        onChange={setValues}
        look={(value, index) => <Basket answer={value} index={index} />}
        detail={(value) => <span className="entry-uses">{tn(P.things, countOf(value))}</span>}
        addLabel={t(S.addAnswer)}
        create={() => ({ id: newId('answer'), name: {}, color: freshColor(values) })}
        onRemove={(value) => (countOf(value) > 0 ? setLeaving(value) : drop(value))}
      >
        {(value, index) => (
          <>
            <ColorField label={t(K.color)} value={colorOf(value, index)} onChange={(color) => set(value, { color })} sample={nameOf(value)} />
            <PictureField label={t(S.basketPicture)} help={t(S.basketPictureHelp)} kinds={PICTURE_KINDS} value={value.iconId} onChange={(iconId) => set(value, { iconId })} />
          </>
        )}
      </NamedRows>
      {values.length < 2 && <Hint text={t(S.tooFew)} />}
      {alike && <Hint text={t(S.similar, { a: nameOf(alike[0]), b: nameOf(alike[1]) })} />}
      {leaving && (
        <GoesDialog
          title={t(S.removeOne, { name: nameOf(leaving) })}
          text={tn(P.answerUsed, countOf(leaving))}
          label={t(S.giveWay)}
          options={[{ value: '', label: t(S.noAnswer) }, ...values.filter((value) => value.id !== leaving.id).map((value) => ({ value: value.id, label: nameOf(value) }))]}
          confirmLabel={t(S.remove)}
          onClose={() => setLeaving(null)}
          onGo={(home) => {
            goes(leaving.id, home || null);
            drop(leaving);
            setLeaving(null);
          }}
        />
      )}
    </Panel>
  );
}

/** A colour of the baskets that no other answer has. */
const freshColor = (values: Attribute['values']) => BASKET_COLORS.find((color) => !values.some((value, i) => looksLike(colorOf(value, i), color))) ?? BASKET_COLORS[values.length % BASKET_COLORS.length];

const Hint = ({ text }: { text: string }) => (
  <p className="answer-hint">
    <Icon name="info" />
    {text}
  </p>
);
