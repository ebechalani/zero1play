import { useState } from 'react';
import { draw, Drawing } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import type { LocalizedText } from '@zero1/core';
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  IconButton,
  Menu,
  Panel,
  ProgressBar,
  SearchField,
  Skeleton,
  Tabs,
  type Column,
  formatBytes,
} from '../index.ts';
import { Frame } from './frame.tsx';

interface Row {
  id: string;
  name: LocalizedText;
  category: LocalizedText;
  uses: number;
  size: number;
  live: boolean;
  color: string;
}

const animals = { en: 'Animals', fr: 'Animaux', ar: 'حيوانات' };
const fruits = { en: 'Fruits', fr: 'Fruits', ar: 'فواكه' };
const vehicles = { en: 'Vehicles', fr: 'Véhicules', ar: 'مركبات' };
const ROWS: Row[] = [
  { id: 'cow', name: { en: 'Cow', fr: 'Vache', ar: 'بَقَرَة' }, category: animals, uses: 24, size: 14.2, live: true, color: 'orange' },
  { id: 'apple', name: { en: 'Apple', fr: 'Pomme', ar: 'تُفَّاحَة' }, category: fruits, uses: 131, size: 6.1, live: true, color: 'coral' },
  { id: 'rocket', name: { en: 'Rocket', fr: 'Fusée', ar: 'صَارُوخ' }, category: vehicles, uses: 9, size: 8.8, live: false, color: 'blue' },
  { id: 'duck', name: { en: 'Duck', fr: 'Canard', ar: 'بَطَّة' }, category: animals, uses: 57, size: 9.3, live: true, color: 'yellow' },
  { id: 'pear', name: { en: 'Pear', fr: 'Poire', ar: 'إِجَّاصَة' }, category: fruits, uses: 40, size: 5.4, live: true, color: 'leaf' },
  { id: 'bus', name: { en: 'School bus', fr: 'Autobus scolaire', ar: 'حَافِلَة' }, category: vehicles, uses: 3, size: 11.7, live: false, color: 'purple' },
];
const T = {
  library: { en: 'Library', fr: 'Bibliothèque', ar: 'المكتبة' },
  about: { en: 'Pictures that every game can use', fr: 'Des images pour tous les jeux', ar: 'صور يمكن لكل لعبة استخدامها' },
  pictures: { en: 'Pictures', fr: 'Images', ar: 'الصور' },
  sounds: { en: 'Sounds', fr: 'Sons', ar: 'الأصوات' },
  history: { en: 'History', fr: 'Historique', ar: 'السجل' },
  name: { en: 'Name', fr: 'Nom', ar: 'الاسم' },
  category: { en: 'Category', fr: 'Catégorie', ar: 'الفئة' },
  uses: { en: 'Used in', fr: 'Utilisée dans', ar: 'مستخدمة في' },
  size: { en: 'Size', fr: 'Taille', ar: 'الحجم' },
  state: { en: 'State', fr: 'État', ar: 'الحالة' },
  published: { en: 'Published', fr: 'Publiée', ar: 'منشورة' },
  draft: { en: 'Draft', fr: 'Brouillon', ar: 'مسودة' },
  add: { en: 'Add picture', fr: 'Ajouter une image', ar: 'إضافة صورة' },
  publish: { en: 'Publish', fr: 'Publier', ar: 'نشر' },
  remove: { en: 'Delete', fr: 'Supprimer', ar: 'حذف' },
  more: { en: 'More', fr: 'Plus', ar: 'المزيد' },
  addSound: { en: 'Add a sound', fr: 'Ajouter un son', ar: 'إضافة صوت' },
  noSounds: { en: 'No sounds yet', fr: 'Pas encore de sons', ar: 'لا توجد أصوات بعد' },
  noSoundsText: { en: 'Add a recording and children can hear what a cow says.', fr: 'Ajoutez un enregistrement et les enfants entendront la vache.', ar: 'أضف تسجيلًا ليسمع الأطفال صوت البقرة.' },
  download: { en: 'Downloading Space Pack', fr: 'Téléchargement du pack Espace', ar: 'جارٍ تنزيل حزمة الفضاء' },
  detail: { en: '12 of 40 files', fr: '12 fichiers sur 40', ar: '12 من 40 ملفًا' },
  checking: { en: 'Looking for updates', fr: 'Recherche de mises à jour', ar: 'البحث عن تحديثات' },
};
const NOTE = draw('ui-demo-note', (a) => {
  a.ball(200, 372, 84, 70, 'purple');
  a.pill(262, 96, 34, 290, 'purple', { gloss: false });
  a.solid('M262 96C330 120 392 132 402 214C372 178 330 176 296 176Z', 'purple');
});

export function Data() {
  return (
    <Frame>
      <DataSheet />
    </Frame>
  );
}

function DataSheet() {
  const { t, n, lang } = useLocale();
  const [tab, setTab] = useState<'pictures' | 'sounds' | 'history'>('pictures');
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [search, setSearch] = useState('');
  const columns: Column<Row>[] = [
    {
      id: 'name',
      header: t(T.name),
      sortBy: (row) => t(row.name),
      cell: (row) => (
        <span className="flex items-center gap-3 font-bold">
          <span className="size-9 shrink-0 rounded-full" style={{ background: `var(--color-${row.color}-soft)`, border: `3px solid var(--color-${row.color})` }} />
          {t(row.name)}
        </span>
      ),
    },
    { id: 'category', header: t(T.category), sortBy: (row) => t(row.category), cell: (row) => t(row.category), hideOn: 'narrow' },
    { id: 'uses', header: t(T.uses), align: 'end', sortBy: (row) => row.uses, cell: (row) => n(row.uses), hideOn: 'narrow' },
    { id: 'size', header: t(T.size), align: 'end', sortBy: (row) => row.size, cell: (row) => formatBytes(row.size * 1024, lang), hideOn: 'medium' },
    {
      id: 'state',
      header: t(T.state),
      width: '9rem',
      cell: (row) => (
        <Badge tone={row.live ? 'leaf' : 'yellow'} dot>
          {t(row.live ? T.published : T.draft)}
        </Badge>
      ),
    },
  ];
  return (
    <div className="mx-auto grid max-w-5xl gap-6">
      <Tabs
        label={t(T.library)}
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'pictures', label: t(T.pictures), icon: 'image', badge: n(ROWS.length) },
          { id: 'sounds', label: t(T.sounds), icon: 'sound' },
          { id: 'history', label: t(T.history), icon: 'history' },
        ]}
      >
        {tab === 'pictures' && (
          <Panel
            flush
            title={t(T.library)}
            description={t(T.about)}
            actions={
              <>
                <SearchField className="hidden! w-52! sm:flex!" value={search} onChange={setSearch} />
                <Button variant="primary" icon="plus">
                  {t(T.add)}
                </Button>
              </>
            }
          >
            <DataTable
              className="max-h-96"
              label={t(T.library)}
              columns={columns}
              rows={ROWS.filter((row) => t(row.name).toLowerCase().includes(search.toLowerCase()))}
              rowId={(row) => row.id}
              rowName={(row) => t(row.name)}
              defaultSort={{ column: 'name', descending: false }}
              selected={selected}
              onSelect={setSelected}
              onOpen={() => {}}
              selectionActions={
                <>
                  <Button size="sm" variant="quiet" icon="publish">
                    {t(T.publish)}
                  </Button>
                  <Button size="sm" variant="quiet" icon="trash">
                    {t(T.remove)}
                  </Button>
                </>
              }
              rowActions={() => (
                <Menu
                  label={t(T.more)}
                  align="end"
                  trigger={<IconButton size="sm" icon="more" label={t(T.more)} />}
                  entries={[{ label: t(T.remove), icon: 'trash', danger: true, onSelect: () => {} }]}
                />
              )}
            />
          </Panel>
        )}
        {tab === 'sounds' && (
          <Panel>
            <EmptyState
              illustration={<Drawing svg={NOTE} className="h-36" />}
              title={t(T.noSounds)}
              text={t(T.noSoundsText)}
              action={
                <Button variant="primary" icon="record">
                  {t(T.addSound)}
                </Button>
              }
            />
          </Panel>
        )}
        {tab === 'history' && (
          <Panel>
            <Skeleton lines={4} />
          </Panel>
        )}
      </Tabs>
      <Panel>
        <div className="grid gap-6 sm:grid-cols-2">
          <ProgressBar label={t(T.download)} value={0.3} detail={t(T.detail)} />
          <ProgressBar label={t(T.checking)} value={null} tone="turquoise" />
        </div>
      </Panel>
    </div>
  );
}

export function Loading() {
  return (
    <Frame>
      <Panel flush>
        <DataTable
          label="Loading"
          loading
          columns={[
            { id: 'a', header: 'Name', cell: () => null },
            { id: 'b', header: 'Category', cell: () => null },
            { id: 'c', header: 'State', cell: () => null },
          ]}
          rows={[]}
          rowId={() => ''}
          rowName={() => ''}
        />
      </Panel>
    </Frame>
  );
}
