import { useLocale } from '@zero1/i18n';
import { digitsOf } from './times.ts';

/** Digits of the reader, one by one, because 05 is no number. */
export function useDigits() {
  const { n } = useLocale();
  return (digits: string) => [...digits].map((digit) => n(Number(digit))).join('');
}

/** 3:30, never mirrored. The hour has the colour of the short hand, the minutes that of the long one. */
export function Digits({ time, isDay }: { time: number; isDay: boolean }) {
  const write = useDigits();
  const [hours, minutes] = digitsOf(time, isDay);
  return (
    <bdi dir="ltr" className="ck-digits">
      <b data-hand="hour">{write(hours)}</b>
      <i>:</i>
      <b data-hand="minute">{write(minutes)}</b>
    </bdi>
  );
}
