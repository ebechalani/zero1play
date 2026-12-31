import { useMemo, useState } from 'react';
import type { StoreName } from '@zero1/core';
import { defineStrings, useLocale } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { Button, Dialog } from '@zero1/ui';

const S = defineStrings('app.lost', {
  title: { en: 'Something on this device was damaged', fr: 'Des données de cet appareil étaient endommagées', ar: 'تضررت بعض البيانات على هذا الجهاز' },
  text: {
    en: 'The app removed what it could no longer read. Everything else is safe and works as before. This is what was lost:',
    fr: 'L’application a retiré ce qu’elle ne pouvait plus lire. Tout le reste est intact et fonctionne comme avant. Voici ce qui a été perdu :',
    ar: 'أزال التطبيق ما لم يعد قادرًا على قراءته. كل ما عدا ذلك سليم ويعمل كالسابق. إليك ما فُقد:',
  },
  tip: {
    en: 'Activities that you exported as .zero1 files can be imported again.',
    fr: 'Vous pouvez rouvrir les activités que vous aviez enregistrées dans un fichier .zero1.',
    ar: 'يمكن استيراد الأنشطة التي صدّرتها كملفات ‎.zero1 من جديد.',
  },
  profiles: { en: 'Players: {n}', fr: 'Joueurs : {n}', ar: 'اللاعبون: {n}' },
  attempts: { en: 'Finished games: {n}', fr: 'Parties terminées : {n}', ar: 'الألعاب المنتهية: {n}' },
  sessions: { en: 'Games to continue: {n}', fr: 'Parties à reprendre : {n}', ar: 'ألعاب للمتابعة: {n}' },
  activities: { en: 'Your own activities: {n}', fr: 'Vos activités : {n}', ar: 'أنشطتك: {n}' },
  sequences: { en: 'Your own lessons: {n}', fr: 'Vos leçons : {n}', ar: 'دروسك: {n}' },
  missions: { en: 'Your own stories: {n}', fr: 'Vos histoires : {n}', ar: 'قصصك: {n}' },
  revisions: { en: 'Older versions of activities: {n}', fr: 'Anciennes versions d’activités : {n}', ar: 'نسخ سابقة من الأنشطة: {n}' },
  pictures: { en: 'Pictures in the children’s albums: {n}', fr: 'Images des albums des enfants : {n}', ar: 'صور في ألبومات الأطفال: {n}' },
  packs: { en: 'Packs: {n}', fr: 'Packs : {n}', ar: 'الحزم: {n}' },
  previousPacks: { en: 'Older versions of packs: {n}', fr: 'Anciennes versions de packs : {n}', ar: 'نسخ سابقة من الحزم: {n}' },
  notes: { en: 'Your notes on pictures: {n}', fr: 'Vos notes sur des images : {n}', ar: 'ملاحظاتك على الصور: {n}' },
  collections: { en: 'Your picture collections: {n}', fr: 'Vos collections d’images : {n}', ar: 'مجموعات صورك: {n}' },
  ok: { en: 'I understand', fr: 'J’ai compris', ar: 'فهمت' },
});

/** Says honestly what the storage of this device could not keep. Shown once, after a repair. */
export function Lost() {
  const { lost } = useApp();
  const { t, n } = useLocale();
  const [open, setOpen] = useState(lost.length > 0);
  const counts = useMemo(() => {
    const byStore = new Map<StoreName, number>();
    for (const { store } of lost) byStore.set(store, (byStore.get(store) ?? 0) + 1);
    return [...byStore];
  }, [lost]);
  if (lost.length === 0) return null;
  return (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      size="sm"
      icon="warning"
      title={t(S.title)}
      description={t(S.text)}
      footer={
        <Button variant="primary" onClick={() => setOpen(false)}>
          {t(S.ok)}
        </Button>
      }
    >
      <ul className="grid gap-1 font-semibold">
        {counts.map(([store, count]) => (
          // Every store needs its words above, or this does not compile.
          <li key={store}>{t(S[store], { n: n(count) })}</li>
        ))}
      </ul>
      {counts.some(([store]) => store === 'activities') && <p className="mt-3 text-ink-2">{t(S.tip)}</p>}
    </Dialog>
  );
}
