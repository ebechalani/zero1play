import { useState } from 'react';
import { useT } from '@zero1/i18n';
import { Button, Dialog, IconButton, Menu, Panel, Popover, SelectField, TextField, Toggle, Tooltip, useConfirm, useToast } from '../index.ts';
import { Frame } from './frame.tsx';

const T = {
  title: { en: 'Things on top', fr: 'Au premier plan', ar: 'النوافذ العائمة' },
  menu: { en: 'Actions', fr: 'Actions', ar: 'إجراءات' },
  edit: { en: 'Edit', fr: 'Modifier', ar: 'تعديل' },
  copy: { en: 'Duplicate', fr: 'Dupliquer', ar: 'تكرار' },
  export: { en: 'Export', fr: 'Exporter', ar: 'تصدير' },
  exportHint: { en: 'As a .zero1 file', fr: 'En fichier .zero1', ar: 'كملف ‎.zero1' },
  favourite: { en: 'Favourite', fr: 'Favori', ar: 'المفضلة' },
  remove: { en: 'Delete', fr: 'Supprimer', ar: 'حذف' },
  view: { en: 'View', fr: 'Affichage', ar: 'العرض' },
  options: { en: 'Options', fr: 'Options', ar: 'خيارات' },
  words: { en: 'Show words', fr: 'Afficher les mots', ar: 'إظهار الكلمات' },
  motion: { en: 'Less motion', fr: 'Moins d’animations', ar: 'حركة أقل' },
  tip: { en: 'Opens the activity in full screen', fr: 'Ouvre l’activité en plein écran', ar: 'يفتح النشاط بملء الشاشة' },
  present: { en: 'Present', fr: 'Présenter', ar: 'عرض' },
  dialog: { en: 'New collection', fr: 'Nouvelle collection', ar: 'مجموعة جديدة' },
  dialogText: { en: 'A collection keeps the pictures you use most in one place.', fr: 'Une collection garde vos images préférées au même endroit.', ar: 'تجمع المجموعة الصور التي تستخدمها كثيرًا في مكان واحد.' },
  name: { en: 'Name', fr: 'Nom', ar: 'الاسم' },
  create: { en: 'Create', fr: 'Créer', ar: 'إنشاء' },
  cancel: { en: 'Cancel', fr: 'Annuler', ar: 'إلغاء' },
  long: { en: 'Long dialog', fr: 'Longue fenêtre', ar: 'نافذة طويلة' },
  question: { en: 'Delete “Farm friends”?', fr: 'Supprimer « Les amis de la ferme » ?', ar: 'هل تريد حذف «أصدقاء المزرعة»؟' },
  warning: { en: 'The activity and its earlier versions disappear from this device. This cannot be undone.', fr: 'L’activité et ses anciennes versions disparaîtront de cet appareil. C’est définitif.', ar: 'سيختفي النشاط وإصداراته السابقة من هذا الجهاز. لا يمكن التراجع عن ذلك.' },
  deleted: { en: 'Activity deleted', fr: 'Activité supprimée', ar: 'تم حذف النشاط' },
  undo: { en: 'Undo', fr: 'Annuler', ar: 'تراجع' },
  saved: { en: 'Saved on this device', fr: 'Enregistré sur cet appareil', ar: 'تم الحفظ على هذا الجهاز' },
  offline: { en: 'You are offline', fr: 'Vous êtes hors ligne', ar: 'أنت غير متصل بالإنترنت' },
  offlineText: { en: 'Everything keeps working. New adventures arrive when you are back online.', fr: 'Tout continue de marcher. Les nouveautés arriveront à la reconnexion.', ar: 'كل شيء يعمل كالمعتاد. ستصل المغامرات الجديدة عند عودة الاتصال.' },
  failed: { en: 'This file could not be opened', fr: 'Ce fichier n’a pas pu être ouvert', ar: 'تعذر فتح هذا الملف' },
};

export function Overlays() {
  return (
    <Frame>
      <OverlaySheet />
    </Frame>
  );
}

function OverlaySheet() {
  const t = useT();
  const confirm = useConfirm();
  const toast = useToast();
  const [open, setOpen] = useState<'form' | 'long' | null>(null);
  const [name, setName] = useState('');
  const [words, setWords] = useState(true);
  const [calm, setCalm] = useState(false);
  const [size, setSize] = useState('a');

  const remove = async () => {
    if (await confirm({ title: t(T.question), message: t(T.warning), confirmLabel: t(T.remove), danger: true })) {
      toast.success(t(T.deleted), { action: { label: t(T.undo), onAction: () => toast.info(t(T.saved)) } });
    }
  };
  return (
    <div className="mx-auto max-w-4xl">
      <Panel title={t(T.title)}>
        <div className="flex flex-wrap items-center gap-3">
          <Menu
            label={t(T.menu)}
            trigger={
              <Button id="menu" iconEnd="chevron-down">
                {t(T.menu)}
              </Button>
            }
            entries={[
              { label: t(T.edit), icon: 'edit', keys: 'E', onSelect: () => setOpen('form') },
              { label: t(T.copy), icon: 'duplicate', keys: 'Ctrl+D', onSelect: () => toast.success(t(T.saved)) },
              { label: t(T.export), icon: 'export', hint: t(T.exportHint), onSelect: () => toast.success(t(T.saved)) },
              { label: t(T.export), icon: 'print', disabled: true, onSelect: () => {} },
              'line',
              { label: t(T.remove), icon: 'trash', danger: true, onSelect: remove },
            ]}
          />
          <Menu
            label={t(T.view)}
            trigger={<IconButton id="view" icon="more" label={t(T.view)} />}
            align="end"
            entries={[
              { heading: t(T.view) },
              { label: t(T.words), checked: words, onSelect: () => setWords(!words) },
              { label: t(T.motion), checked: calm, onSelect: () => setCalm(!calm) },
            ]}
          />
          <Popover
            label={t(T.options)}
            trigger={
              <Button id="popover" icon="sliders">
                {t(T.options)}
              </Button>
            }
          >
            <div className="w-64">
              <Toggle row label={t(T.words)} checked={words} onChange={setWords} />
              <Toggle row label={t(T.motion)} checked={calm} onChange={setCalm} />
            </div>
          </Popover>
          <Tooltip label={t(T.tip)} keys="F">
            <Button id="tip" icon="fullscreen">
              {t(T.present)}
            </Button>
          </Tooltip>
          <Button id="dialog" onClick={() => setOpen('form')}>
            {t(T.dialog)}
          </Button>
          <Button id="long" onClick={() => setOpen('long')}>
            {t(T.long)}
          </Button>
          <Button id="confirm" variant="danger" icon="trash" onClick={remove}>
            {t(T.remove)}
          </Button>
          <Button
            id="toast"
            onClick={() => {
              toast.success(t(T.saved));
              toast.info(t(T.offline), { message: t(T.offlineText) });
              toast.error(t(T.failed), { action: { label: t(T.undo), onAction: () => {} } });
            }}
          >
            {t(T.saved)}
          </Button>
        </div>
      </Panel>
      <Dialog
        open={open === 'form'}
        onClose={() => setOpen(null)}
        title={t(T.dialog)}
        description={t(T.dialogText)}
        onSubmit={() => {
          setOpen(null);
          toast.success(t(T.saved));
        }}
        footer={
          <>
            <Button onClick={() => setOpen(null)}>{t(T.cancel)}</Button>
            <Button type="submit" variant="primary">
              {t(T.create)}
            </Button>
          </>
        }
      >
        <div className="grid gap-5">
          <TextField label={t(T.name)} value={name} onChange={setName} />
          <SelectField
            label={t(T.view)}
            value={size}
            onChange={setSize}
            options={[
              { value: 'a', label: t(T.words) },
              { value: 'b', label: t(T.motion) },
            ]}
          />
        </div>
      </Dialog>
      <Dialog
        open={open === 'long'}
        onClose={() => setOpen(null)}
        size="lg"
        icon="info"
        title={t(T.long)}
        footer={
          <Button variant="primary" onClick={() => setOpen(null)}>
            {t(T.create)}
          </Button>
        }
      >
        <div className="grid gap-4">
          {Array.from({ length: 12 }, (_, i) => (
            <p key={i}>
              {t(T.offlineText)} {t(T.warning)} {t(T.dialogText)}
            </p>
          ))}
        </div>
      </Dialog>
    </div>
  );
}
