import { useState, type ReactNode } from 'react';
import { Icon, type IconName } from '@zero1/art';
import type { LocalizedText } from '@zero1/core';
import { useLocale, type Phrase } from '@zero1/i18n';
import { Dialog, useToast } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { S } from './strings.ts';
import './activities.css';

interface BeginningsOptions {
  icon: IconName;
  title: Phrase;
  text: Phrase;
  /** Something empty: what it looks like, and its new address. */
  blank: { cover: ReactNode; path(): string };
  /** Ours, to be changed. `copy` saves the teacher's own one and answers with its address. */
  ours: { id: string; title: LocalizedText; cover: ReactNode; copy(): Promise<string> }[];
}

/**
 * `begin` opens something new. It asks first whether that should be an empty page, or one of
 * ours, which the teacher can then change. Put the `dialog` anywhere on the screen.
 */
export function useBeginnings({ icon, title, text, blank, ours }: BeginningsOptions): { begin(origin: Element): void; dialog: ReactNode } {
  const { t } = useLocale();
  const go = useGo();
  const toast = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const fromNothing = (origin: Element) => void go(blank.path(), { origin });
  const fromOurs = async (copy: () => Promise<string>, origin: Element) => {
    setIsBusy(true);
    try {
      await go(await copy(), { origin });
    } catch (error) {
      console.error('The copy could not be saved.', error);
      toast.error(t(S.failed));
      setIsBusy(false);
    }
  };
  const dialog = (
    <Dialog open={isOpen} onClose={() => setIsOpen(false)} size="lg" icon={icon} title={t(title)} description={t(text)}>
      <ul className="beginnings">
        <li>
          <button type="button" data-autofocus onClick={(event) => fromNothing(event.currentTarget)}>
            {blank.cover}
            <Icon name="plus" className="beginnings-sign" />
            <strong>{t(S.emptyPage)}</strong>
            <span>{t(S.emptyPageText)}</span>
          </button>
        </li>
        {ours.map((one) => (
          <li key={one.id}>
            <button type="button" disabled={isBusy} onClick={(event) => void fromOurs(one.copy, event.currentTarget)}>
              {one.cover}
              <Icon name="duplicate" className="beginnings-sign" />
              <strong>{t(one.title)}</strong>
              <span>{t(S.changeOurs)}</span>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
  return { begin: (origin) => (ours.length > 0 ? setIsOpen(true) : fromNothing(origin)), dialog };
}
