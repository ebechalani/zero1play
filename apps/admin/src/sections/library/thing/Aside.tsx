import { Icon } from '@zero1/art';
import type { Difficulty, Resource, Status } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { LEVEL_NAMES, LEVELS, useLocale } from '@zero1/i18n';
import { Chip, Field, Panel, Segmented } from '@zero1/ui';
import { AgeField } from '../../../parts/fields.tsx';
import { gapsOf, isNeeded, type Gap } from '../find.ts';
import { RightsField } from '../RightsField.tsx';
import { GAP_NAMES, S as L } from '../strings.ts';
import { S } from './strings.ts';
import type { Change } from './usePicture.ts';

interface AsideProps {
  data: Resource;
  status: Status;
  onChange: Change;
}

/** What is not there yet, for whom it is, and whose it is. */
export function Aside({ data, status, onChange }: AsideProps) {
  const { t } = useLocale();
  const { catalog } = useLibrary();
  const gaps = gapsOf(data, new Set(catalog.categories.map(({ id }) => id)));
  const needed = gaps.filter(isNeeded);
  return (
    <>
      <Panel title={t(L.missing)} className="library-missing">
        {needed.length > 0 ? (
          <Gaps gaps={needed} />
        ) : (
          <p className="library-complete">
            <Icon name="check" />
            {t(S.complete)}
          </p>
        )}
        {needed.length > 0 && status === 'published' && (
          <p className="library-hint" data-warning>
            <Icon name="warning" />
            <span>{t(S.goesOutLikeThis)}</span>
          </p>
        )}
        {needed.length < gaps.length && (
          <>
            <h3>{t(S.niceToHave)}</h3>
            <Gaps gaps={gaps.filter((gap) => !isNeeded(gap))} />
          </>
        )}
      </Panel>
      <Panel title={t(S.forWhom)}>
        <AgeField value={data.ageRange} onChange={(ageRange) => onChange({ ageRange })} />
        <Segmented
          label={t(L.difficulty)}
          value={`${data.difficulty}` as `${Difficulty}`}
          onChange={(level) => onChange({ difficulty: Number(level) as Difficulty })}
          options={LEVELS.map((level) => ({ value: `${level}` as const, label: t(LEVEL_NAMES[level]) }))}
        />
        <Field label={t(L.worlds)} help={t(L.worldsHelp)} group>
          <div className="library-chips">
            {catalog.worlds.map(({ id, name }) => (
              <Chip key={id} label={t(name)} selected={data.worlds.includes(id)} onSelect={(on) => onChange({ worlds: on ? [...data.worlds, id] : data.worlds.filter((other) => other !== id) })} />
            ))}
          </div>
        </Field>
      </Panel>
      <Panel title={t(L.rights)}>
        <div className="library-form" data-gap="rights">
          <RightsField columns={1} value={data.rights} onChange={(rights) => onChange({ rights })} />
        </div>
      </Panel>
    </>
  );
}

function Gaps({ gaps }: { gaps: readonly Gap[] }) {
  const { t } = useLocale();
  return (
    <ul>
      {gaps.map((gap) => (
        <li key={gap} data-needed={isNeeded(gap) || undefined}>
          <button type="button" onClick={() => goTo(gap)}>
            {t(GAP_NAMES[gap])}
            <Icon name="forward" />
          </button>
        </li>
      ))}
    </ul>
  );
}

const FIELDS = 'input:enabled:not([hidden]), select:enabled, textarea:enabled, button:enabled';

/** Leads to the field that fills the gap. */
function goTo(gap: Gap) {
  const place = document.querySelector<HTMLElement>(`[data-gap="${gap}"]`);
  const field = place?.matches(FIELDS) ? place : place?.querySelector<HTMLElement>(FIELDS);
  const isCalm = document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  (place ?? field)?.scrollIntoView({ block: 'center', behavior: isCalm ? 'auto' : 'smooth' });
  field?.focus({ preventScroll: true });
}
