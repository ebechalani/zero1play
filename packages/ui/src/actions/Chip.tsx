import type { ReactNode } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { useT } from '@zero1/i18n';
import { cx } from '../lib/cx.ts';
import { S } from '../strings.ts';

export interface ChipProps {
  label: string;
  icon?: IconName;
  /** A small picture instead of an icon. */
  picture?: ReactNode;
  /** Colour dot, for categories. Any CSS colour. */
  color?: string;
  /** Together with `onSelect`: a filter that is on or off. */
  selected?: boolean;
  onSelect?(selected: boolean): void;
  /** Adds a remove button. */
  onRemove?(): void;
  disabled?: boolean;
  className?: string;
}

/** A tag. It can be a filter to switch on, or something chosen that can be removed. */
export function Chip({ label, icon, picture, color, selected = false, onSelect, onRemove, disabled, className }: ChipProps) {
  const t = useT();
  const content = (
    <>
      {selected && onSelect ? <Icon name="check" /> : (picture ?? (icon && <Icon name={icon} />))}
      {color && !(selected && onSelect) && <span className="z1-dot" style={{ background: color }} />}
      <span>{label}</span>
    </>
  );
  return (
    <span className={cx('z1-chip', className)} data-selected={selected || undefined} data-removable={onRemove ? '' : undefined}>
      {onSelect ? (
        <button type="button" className="z1-chip-main" aria-pressed={selected} disabled={disabled} onClick={() => onSelect(!selected)}>
          {content}
        </button>
      ) : (
        <span className="z1-chip-main">{content}</span>
      )}
      {onRemove && (
        <button type="button" className="z1-chip-remove" aria-label={t(S.remove, { name: label })} disabled={disabled} onClick={onRemove}>
          <Icon name="close" />
        </button>
      )}
    </span>
  );
}
