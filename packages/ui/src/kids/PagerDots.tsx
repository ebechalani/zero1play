import { useLocale } from '@zero1/i18n';
import { cx } from '../lib/cx.ts';
import { useSoundFeedback } from '../lib/SoundFeedback.tsx';
import { K } from '../strings.ts';

export interface PagerDotsProps {
  /** Number of pages. */
  count: number;
  /** The current page, counting from 0. */
  index: number;
  onChange(index: number): void;
  className?: string;
}

/** The pages of a carousel: the current one is a One, the others are Zeros. */
export function PagerDots({ count, index, onChange, className }: PagerDotsProps) {
  const { t, n } = useLocale();
  const feedback = useSoundFeedback();
  return (
    <nav aria-label={t(K.pages)} className={cx('z1-pager', className)}>
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          aria-label={t(K.page, { n: n(i + 1), count: n(count) })}
          aria-current={i === index ? 'page' : undefined}
          onClick={() => {
            feedback?.('tap');
            onChange(i);
          }}
        />
      ))}
    </nav>
  );
}
