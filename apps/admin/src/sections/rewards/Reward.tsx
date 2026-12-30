import { useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router';
import { Icon } from '@zero1/art';
import { LANG_INFO, LANGS, zReward } from '@zero1/core';
import { unvowelledWords, useLocale } from '@zero1/i18n';
import { LocalizedField, Panel, Segmented, Toggle } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { NotFound } from '../../app/failures.tsx';
import { ItemPage } from '../../parts/ItemPage.tsx';
import { S as K } from '../../parts/strings.ts';
import { useDraft, type Draft } from '../../parts/useDraft.ts';
import { useItemId } from '../../parts/useItemId.ts';
import { useNeeds } from '../categories/useNeeds.ts';
import { useFromTop } from '../library/shelf.ts';
import { DeleteReward } from './DeleteReward.tsx';
import { changeType } from './drawings.ts';
import { LookField } from './LookField.tsx';
import { Preview } from './Preview.tsx';
import { RuleField } from './RuleField.tsx';
import { newRule } from './rules.ts';
import { S } from './strings.ts';
import './rewards.css';

export function Screen() {
  const address = useItemId('reward');
  return <RewardPage key={address.id} {...address} />;
}

function useRewards() {
  const items = useItems('reward');
  return useMemo(() => items.map(({ data }) => data), [items]);
}

function RewardPage({ id, isNew }: { id: string; isNew: boolean }) {
  const all = useRewards();
  const create = () =>
    zReward.parse({ id, name: {}, description: {}, ...changeType({ type: 'badge', art: null, image: null }, 'badge', all), rule: newRule('stars', ''), order: 1 + Math.max(-1, ...all.map(({ order }) => order)) });
  const draft = useDraft('reward', id, isNew ? create : undefined);
  return draft ? <RewardEditor draft={draft} /> : <NotFound back="/rewards" />;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function RewardEditor({ draft: whole }: { draft: Draft<'reward'> }) {
  const { t, lang: portalLang } = useLocale();
  const { draft, isAsked } = useNeeds(whole, t(whole.data.name).trim() !== '');
  const navigate = useNavigate();
  const all = useRewards();
  const [lang, setLang] = useState(portalLang);
  const [isDeleting, setIsDeleting] = useState(false);
  const { data, saved, status, change } = draft;
  const name = t(data.name);
  const bare = unvowelledWords(`${data.name.ar ?? ''} ${data.description.ar ?? ''}`);
  const isOldDescription = saved && !same(saved.data.rule, data.rule) && same(saved.data.description, data.description);
  useFromTop();
  const leave = () => {
    flushSync(draft.reset);
    void navigate('/rewards');
  };
  return (
    <ItemPage
      draft={draft}
      back="/rewards"
      title={name || t(S.add)}
      className="stage-page reward-page"
      // A draft has never been with a child.
      onDelete={saved && saved.status !== 'draft' ? () => setIsDeleting(true) : undefined}
      aside={
        <Panel title={t(S.winning)}>
          <div className="reward-on">
            <Toggle row label={t(S.on)} checked={data.enabled} onChange={(enabled) => change({ enabled })} />
            <p className="quiet">{t(!data.enabled ? S.offText : status === 'published' ? S.onText : S.onStatus)}</p>
            {saved?.status === 'published' && status !== 'published' && (
              <p className="reward-note" data-serious>
                <Icon name="warning" />
                {t(S.takenAway)}
              </p>
            )}
          </div>
        </Panel>
      }
    >
      <Panel
        title={t(S.inApp)}
        className="stage-panel"
        actions={<Segmented hideLabel size="sm" label={t(S.previewIn)} value={lang} onChange={setLang} options={LANGS.map((one) => ({ value: one, label: LANG_INFO[one].nativeName }))} />}
      >
        <Preview reward={data} lang={lang} />
        <div className="stage-side">
          <LookField reward={data} all={all} onChange={change} />
        </div>
      </Panel>
      <div className="stage-fields">
        <Panel title={t(S.rule)}>
          <RuleField reward={data} onChange={(rule) => change({ rule })} />
        </Panel>
        <Panel title={t(S.words)} description={t(S.wordsText)}>
          <LocalizedField label={t(K.name)} layout="stack" value={data.name} onChange={(value) => change({ name: value })} error={isAsked && !name && t(K.missing)} />
          <LocalizedField label={t(K.description)} layout="stack" multiline rows={2} value={data.description} onChange={(description) => change({ description })} help={isOldDescription && <strong>{t(S.stillFits)}</strong>} />
          {bare.length > 0 && (
            <p className="reward-note">
              <Icon name="info" />
              {t(S.vowels, { words: bare.join(' · ') })}
            </p>
          )}
        </Panel>
      </div>
      {saved && <DeleteReward open={isDeleting} item={saved} onClose={() => setIsDeleting(false)} onDone={leave} />}
    </ItemPage>
  );
}
