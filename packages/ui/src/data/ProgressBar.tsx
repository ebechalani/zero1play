import type { CSSProperties } from 'react';
import { useLocale } from '@zero1/i18n';
import { cx } from '../lib/cx.ts';

export interface ProgressBarProps {
  /** What is going on. Shown above the bar unless `hideLabel` is set. */
  label: string;
  /** 0 to 1, or null when nobody knows how long it takes. */
  value: number | null;
  /** Shown at the end of the label row instead of the percentage. */
  detail?: string;
  hideLabel?: boolean;
  tone?: 'blue' | 'turquoise' | 'leaf' | 'coral';
  className?: string;
}

export function ProgressBar({ label, value, detail, hideLabel = false, tone = 'blue', className }: ProgressBarProps) {
  const { n } = useLocale();
  const share = value === null ? null : Math.min(1, Math.max(0, value));
  const percent = share === null ? undefined : Math.round(share * 100);
  return (
    <div className={cx('z1-progress', className)} data-tone={tone}>
      {!hideLabel && (
        <div className="z1-progress-text" aria-hidden>
          <span>{label}</span>
          <span>{detail ?? (percent !== undefined && `${n(percent)}%`)}</span>
        </div>
      )}
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={detail} className="z1-progress-track">
        <span className="z1-progress-fill" data-busy={share === null || undefined} style={{ '--value': share ?? 0.35 } as CSSProperties} />
      </div>
    </div>
  );
}
