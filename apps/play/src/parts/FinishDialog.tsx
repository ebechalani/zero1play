import type { ReactNode } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { defineStrings, useLocale, type Phrase } from '@zero1/i18n';
import { Button, Dialog, Toggle } from '@zero1/ui';
import './finish-dialog.css';

const S = defineStrings('app.finish', {
  text: { en: 'It is saved on this device. You can change it whenever you like.', fr: 'C’est enregistré sur cet appareil. Vous pouvez tout modifier quand vous voulez.', ar: 'حُفظت على هذا الجهاز. يمكنك تعديلها متى شئت.' },
  goOnEditing: { en: 'Go on editing', fr: 'Continuer à modifier', ar: 'متابعة التعديل' },
  mine: { en: 'My activities', fr: 'Mes activités', ar: 'أنشطتي' },
  show: { en: 'Show it to children', fr: 'Montrer aux enfants', ar: 'أظهرها للأطفال' },
  showText: { en: 'They find it in My Classroom on the map.', fr: 'À retrouver dans « Ma classe », sur la carte.', ar: 'يجدونها في "صفّي" على الخريطة.' },
});

/** What a grown-up can do with something that is ready. */
export interface FinishWay {
  icon: IconName;
  label: Phrase;
  onSelect(origin: Element): void;
}

export interface FinishDialogProps {
  open: boolean;
  onClose(): void;
  title: Phrase;
  /** A picture of what was made. */
  cover: ReactNode;
  ways: readonly FinishWay[];
  isShown: boolean;
  /** Shows it to children, or hides it. */
  onShow(on: boolean): void;
  /** To the place where the grown-up finds it again. */
  onShelf(origin: Element): void;
}

/** A game or a story is done: what would the teacher like to do with it? */
export function FinishDialog({ open, onClose, title, cover, ways, isShown, onShow, onShelf }: FinishDialogProps) {
  const { t } = useLocale();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      icon="success"
      tone="leaf"
      title={t(title)}
      description={t(S.text)}
      footer={
        <>
          <Button onClick={onClose}>{t(S.goOnEditing)}</Button>
          <Button variant="primary" icon="activities" onClick={(event) => onShelf(event.currentTarget)}>
            {t(S.mine)}
          </Button>
        </>
      }
    >
      <div className="finish">
        {cover}
        <ul>
          {ways.map(({ icon, label, onSelect }) => (
            <li key={icon}>
              <button type="button" onClick={(event) => onSelect(event.currentTarget)}>
                <Icon name={icon} />
                {t(label)}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <Toggle row label={t(S.show)} help={t(S.showText)} checked={isShown} onChange={onShow} />
    </Dialog>
  );
}
