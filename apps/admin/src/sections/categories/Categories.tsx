import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useT } from '@zero1/i18n';
import { Button, LinkButton, Tabs } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { S as APP } from '../../app/strings.ts';
import { Page } from '../../parts/Page.tsx';
import { CategoryList } from './CategoryList.tsx';
import { FactList } from './FactList.tsx';
import { SkillList } from './SkillList.tsx';
import { TagList } from './TagList.tsx';
import { S } from './strings.ts';
import { useSpot } from './spot.ts';
import './categories.css';

const PARTS = ['categories', 'facts', 'tags', 'skills'] as const;
type Part = (typeof PARTS)[number];
const ICONS = { categories: 'category', facts: 'attribute', tags: 'tag', skills: 'score' } as const;
const TEXTS = { categories: S.categoriesText, facts: S.factsText, tags: S.tagsText, skills: S.skillsText };

export function Screen() {
  const t = useT();
  const [params, setParams] = useSearchParams();
  const part = PARTS.find((one) => one === params.get('part')) ?? 'categories';
  const counts = { categories: useItems('category').length, facts: useItems('attribute').length, tags: useItems('tag').length, skills: useItems('skill').length };
  const [isAdding, setIsAdding] = useState(false);
  useSpot(`categories-${part}`);
  const add = {
    categories: (
      <LinkButton variant="primary" icon="plus" href="#/categories/category/new">
        {t(S.addCategory)}
      </LinkButton>
    ),
    facts: (
      <LinkButton variant="primary" icon="plus" href="#/categories/fact/new">
        {t(S.addFact)}
      </LinkButton>
    ),
    tags: (
      <Button variant="primary" icon="plus" onClick={() => setIsAdding(true)}>
        {t(S.addTag)}
      </Button>
    ),
    skills: (
      <Button variant="primary" icon="plus" onClick={() => setIsAdding(true)}>
        {t(S.addSkill)}
      </Button>
    ),
  };
  const adding = { isAdding, onAdded: () => setIsAdding(false) };
  return (
    <Page title={t(APP.categories)} description={t(TEXTS[part])} actions={add[part]}>
      <Tabs
        label={t(S.parts)}
        value={part}
        onChange={(next: Part) => setParams(next === 'categories' ? {} : { part: next }, { replace: true })}
        tabs={PARTS.map((id) => ({ id, label: t(S[id]), icon: ICONS[id], badge: counts[id] }))}
      >
        {part === 'categories' && <CategoryList />}
        {part === 'facts' && <FactList />}
        {part === 'tags' && <TagList {...adding} />}
        {part === 'skills' && <SkillList {...adding} />}
      </Tabs>
    </Page>
  );
}
