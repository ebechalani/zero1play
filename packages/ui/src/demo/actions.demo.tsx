import { useState } from 'react';
import { useT } from '@zero1/i18n';
import { Badge, Button, Chip, IconButton, Kbd, LinkButton, Panel, Spinner, type ButtonVariant, type ControlSize, type Tone } from '../index.ts';
import { Frame } from './frame.tsx';

const VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'quiet', 'danger'];
const SIZES: ControlSize[] = ['sm', 'md', 'lg'];
const TONES: Tone[] = ['neutral', 'blue', 'turquoise', 'leaf', 'yellow', 'orange', 'coral', 'pink', 'purple'];
const T = {
  buttons: { en: 'Buttons', fr: 'Boutons', ar: 'الأزرار' },
  save: { en: 'Save changes', fr: 'Enregistrer', ar: 'حفظ التغييرات' },
  add: { en: 'Add activity', fr: 'Ajouter une activité', ar: 'إضافة نشاط' },
  preview: { en: 'Preview', fr: 'Aperçu', ar: 'معاينة' },
  remove: { en: 'Delete', fr: 'Supprimer', ar: 'حذف' },
  more: { en: 'More', fr: 'Plus', ar: 'المزيد' },
  undo: { en: 'Undo', fr: 'Annuler', ar: 'تراجع' },
  chips: { en: 'Filters and tags', fr: 'Filtres et étiquettes', ar: 'المرشحات والوسوم' },
  animals: { en: 'Animals', fr: 'Animaux', ar: 'حيوانات' },
  fruits: { en: 'Fruits', fr: 'Fruits', ar: 'فواكه' },
  vehicles: { en: 'Vehicles', fr: 'Véhicules', ar: 'مركبات' },
  badges: { en: 'States', fr: 'États', ar: 'الحالات' },
  published: { en: 'Published', fr: 'Publié', ar: 'منشور' },
  draft: { en: 'Draft', fr: 'Brouillon', ar: 'مسودة' },
  link: { en: 'Learn how packs work', fr: 'Comment marchent les packs', ar: 'تعرّف على كيفية عمل الحزم' },
};

export function Actions() {
  return (
    <Frame>
      <ActionSheet />
    </Frame>
  );
}

function ActionSheet() {
  const t = useT();
  const [grid, setGrid] = useState(true);
  const [chosen, setChosen] = useState(new Set(['animals']));
  const label = { primary: t(T.save), secondary: t(T.preview), quiet: t(T.more), danger: t(T.remove) };
  const toggle = (id: string) => (on: boolean) => {
    const next = new Set(chosen);
    if (on) next.add(id);
    else next.delete(id);
    setChosen(next);
  };
  return (
    <div className="mx-auto grid max-w-5xl gap-6">
      <Panel title={t(T.buttons)}>
        <div className="grid gap-5">
          {SIZES.map((size) => (
            <div key={size} className="flex flex-wrap items-center gap-3">
              {VARIANTS.map((variant) => (
                <Button key={variant} variant={variant} size={size}>
                  {label[variant]}
                </Button>
              ))}
              <Button variant="primary" size={size} icon="plus">
                {t(T.add)}
              </Button>
              <Button size={size} iconEnd="chevron-down">
                {t(T.more)}
              </Button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" loading>
              {t(T.save)}
            </Button>
            <Button loading>{t(T.preview)}</Button>
            <Button variant="primary" disabled>
              {t(T.save)}
            </Button>
            <Button disabled icon="eye">
              {t(T.preview)}
            </Button>
            <Button variant="quiet" disabled>
              {t(T.more)}
            </Button>
            <LinkButton href="#packs" iconEnd="forward">
              {t(T.link)}
            </LinkButton>
            <LinkButton href="#packs" variant="secondary" icon="packs">
              {t(T.link)}
            </LinkButton>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <IconButton icon="undo" label={t(T.undo)} keys="Ctrl+Z" />
            <IconButton icon="edit" label={t(T.save)} variant="secondary" />
            <IconButton icon="plus" label={t(T.add)} variant="primary" />
            <IconButton icon="trash" label={t(T.remove)} variant="danger" />
            <IconButton icon="more" label={t(T.more)} size="sm" />
            <IconButton icon="grid" label={t(T.preview)} pressed={grid} onClick={() => setGrid(true)} />
            <IconButton icon="list" label={t(T.preview)} pressed={!grid} onClick={() => setGrid(false)} />
            <IconButton icon="save" label={t(T.save)} loading />
            <IconButton icon="save" label={t(T.save)} disabled />
          </div>
        </div>
      </Panel>
      <Panel title={t(T.chips)}>
        <div className="flex flex-wrap items-center gap-2">
          <Chip label={t(T.animals)} selected={chosen.has('animals')} onSelect={toggle('animals')} color="var(--color-leaf)" />
          <Chip label={t(T.fruits)} selected={chosen.has('fruits')} onSelect={toggle('fruits')} color="var(--color-coral)" />
          <Chip label={t(T.vehicles)} selected={chosen.has('vehicles')} onSelect={toggle('vehicles')} color="var(--color-blue)" />
          <Chip label={t(T.vehicles)} icon="tag" onRemove={() => {}} />
          <Chip label={t(T.fruits)} onRemove={() => {}} />
          <Chip label={t(T.animals)} />
          <Chip label={t(T.animals)} disabled onSelect={() => {}} />
        </div>
      </Panel>
      <Panel title={t(T.badges)}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="leaf" dot>
            {t(T.published)}
          </Badge>
          <Badge tone="yellow" dot>
            {t(T.draft)}
          </Badge>
          {TONES.map((tone) => (
            <Badge key={tone} tone={tone} icon="star">
              {tone}
            </Badge>
          ))}
          <Kbd keys="Ctrl+Shift+Z" />
          <Spinner size="1.5rem" className="text-blue" />
        </div>
      </Panel>
    </div>
  );
}
