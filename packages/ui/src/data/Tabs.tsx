import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { cx } from '../lib/cx.ts';
import { isRtl } from '../lib/dom.ts';

export interface Tab<Id extends string = string> {
  id: Id;
  label: string;
  icon?: IconName;
  /** A number or a short mark after the label. */
  badge?: ReactNode;
  disabled?: boolean;
}

export interface TabsProps<Id extends string> {
  tabs: readonly Tab<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  /** Name of the group for screen readers. */
  label: string;
  /** Content of the current tab. */
  children?: ReactNode;
  /** Buttons at the end of the row. */
  actions?: ReactNode;
  className?: string;
}

/** Tabs with their panel. Arrow keys, Home and End move between them. */
export function Tabs<Id extends string>({ tabs, value, onChange, label, children, actions, className }: TabsProps<Id>) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  // Where the row is too long it scrolls, and the current tab has to be seen.
  useEffect(() => {
    const row = list.current!;
    const outer = row.getBoundingClientRect();
    const inner = row.querySelector('[aria-selected="true"]')?.getBoundingClientRect();
    if (!inner) return;
    if (inner.left < outer.left) row.scrollLeft += inner.left - outer.left;
    else if (inner.right > outer.right) row.scrollLeft += inner.right - outer.right;
  }, [value]);
  return (
    <div className={cx('z1-tabs', className)}>
      <div className="z1-tabs-row">
        <div ref={list} role="tablist" aria-label={label} onKeyDown={moveBetweenTabs}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`${id}-${tab.id}`}
              aria-selected={tab.id === value}
              aria-controls={children === undefined ? undefined : `${id}-panel`}
              tabIndex={tab.id === value ? 0 : -1}
              disabled={tab.disabled}
              className="z1-tab"
              onClick={() => onChange(tab.id)}
            >
              {tab.icon && <Icon name={tab.icon} />}
              {tab.label}
              {tab.badge !== undefined && <span className="z1-tab-badge">{tab.badge}</span>}
            </button>
          ))}
        </div>
        {actions && <div>{actions}</div>}
      </div>
      {children !== undefined && (
        <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${value}`} tabIndex={0} className="z1-tab-panel">
          {children}
        </div>
      )}
    </div>
  );
}

/** Keyboard behaviour of a tab list. Left and right follow the reading direction. */
export function moveBetweenTabs(event: KeyboardEvent<HTMLElement>): void {
  const list = event.currentTarget;
  const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)')];
  const at = tabs.indexOf(document.activeElement as HTMLButtonElement);
  if (at === -1) return;
  const [previous, next] = isRtl(list) ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
  const target = { [previous]: at - 1, [next]: (at + 1) % tabs.length, Home: 0, End: -1 }[event.key];
  if (target === undefined) return;
  event.preventDefault();
  const tab = tabs.at(target)!;
  tab.focus();
  tab.click();
}
