import { useT } from '@zero1/i18n';
import { cx } from '../lib/cx.ts';
import { S } from '../strings.ts';

export interface SpinnerProps {
  /** Any CSS length. By default as tall as the text around it. */
  size?: number | string;
  /** Read aloud. Leave it out when the text next to it already says that something is loading. */
  label?: string | true;
  className?: string;
}

/** A One running around a Zero. */
export function Spinner({ size = '1em', label, className }: SpinnerProps) {
  const t = useT();
  return (
    <span role={label ? 'status' : undefined} className={cx('z1-spinner', className)} style={{ fontSize: size }}>
      <svg viewBox="0 0 48 48" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" aria-hidden>
        <circle cx="24" cy="24" r="18.5" opacity="0.22" />
        <path d="M24 5.5a18.5 18.5 0 0 1 18.5 18.5" />
      </svg>
      {label && <span className="sr-only">{label === true ? t(S.loading) : label}</span>}
    </span>
  );
}
