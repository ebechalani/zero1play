import type { CSSProperties } from 'react';
import type { Catalog, SkillMastery } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { STATES } from './strings.ts';

/** What a child can do already, or is learning: every skill with how secure it is. */
export function Skills({ skills, catalog, empty }: { skills: SkillMastery[]; catalog: Pick<Catalog, 'skills' | 'worlds'>; empty: string }) {
  const { t } = useLocale();
  // A skill that an administrator has taken away has no name any more.
  const known = skills.flatMap((entry) => {
    const skill = catalog.skills.find(({ id }) => id === entry.skillId);
    return skill && entry.state !== 'new' ? [{ ...entry, state: entry.state, skill, world: catalog.worlds.find(({ id }) => id === skill.worldId) }] : [];
  });
  if (known.length === 0) return <p className="report-quiet">{empty}</p>;
  return (
    <ul className="report-skills">
      {known.map(({ skill, world, state, value }) => (
        <li key={skill.id}>
          <strong>{t(skill.name)}</strong>
          <span className="report-state">{t(STATES[state])}</span>
          <span className="report-meter" aria-hidden style={{ '--share': value } as CSSProperties} />
          {world && <span className="report-from">{t(world.name)}</span>}
        </li>
      ))}
    </ul>
  );
}
