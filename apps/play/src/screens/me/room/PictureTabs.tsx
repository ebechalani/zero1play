import type { KeyboardEvent, ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { useLocale, type Translatable } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { useSpeak } from '../../../app/sound.ts';
import './picture-tabs.css';

export interface PictureTab<T extends string> {
  id: T;
  name: Translatable;
  picture: ReactNode;
  /** A star: something behind it is new. */
  hasNews?: boolean;
}

export interface PictureTabsProps<T extends string> {
  /** What all of them belong to, for screen readers. */
  label: string;
  tabs: PictureTab<T>[];
  value: T;
  onChange(tab: NoInfer<T>): void;
  /** Id of the element that shows what is behind the open tab. */
  panel: string;
}

export const tabId = (panel: string, tab: string) => `${panel}-${tab}`;

/** Tabs that one understands without reading: a picture, and a name that is spoken. Arrow keys lead from one to the next. */
export function PictureTabs<T extends string>({ label, tabs, value, onChange, panel }: PictureTabsProps<T>) {
  const { t, dir } = useLocale();
  const { audio } = useApp();
  const speak = useSpeak();
  const open = ({ id, name }: PictureTab<T>) => {
    if (id === value) return;
    audio.sfx('flip');
    void speak(name);
    onChange(id);
  };
  const press = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = tabs[(tabs.findIndex(({ id }) => id === value) + step * (dir === 'rtl' ? -1 : 1) + tabs.length) % tabs.length];
    open(next);
    document.getElementById(tabId(panel, next.id))?.focus();
  };
  return (
    <div className="picture-tabs" role="tablist" aria-label={label} onKeyDown={press}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          id={tabId(panel, tab.id)}
          type="button"
          role="tab"
          className="picture-tab"
          aria-selected={tab.id === value}
          aria-controls={panel}
          tabIndex={tab.id === value ? 0 : -1}
          onClick={() => open(tab)}
        >
          {tab.picture}
          <span className="picture-tab-name">{t(tab.name)}</span>
          {tab.hasNews && <Icon name="star" className="picture-tab-news" />}
        </button>
      ))}
    </div>
  );
}
