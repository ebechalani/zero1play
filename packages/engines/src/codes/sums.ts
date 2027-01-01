// Sums as a voice reads them: "32 plus 16 makes 48".
import { useLocale } from '@zero1/i18n';
import { partsOf } from './roman.ts';
import { S } from './strings.ts';

/** The lamps that shine for a number, the biggest one first. */
export const litLamps = (value: number) => Array.from({ length: 8 }, (_, i) => 2 ** (7 - i)).filter((worth) => value & worth);

export function useSums() {
  const { t } = useLocale();
  const added = (parts: readonly number[]) => parts.join(` ${t(S.plus)} `);
  /** What lamps or stones are worth. */
  const partsFor = (system: 'roman' | 'binary', value: number) => (system === 'binary' ? litLamps(value) : partsOf(value).map((part) => part.value));
  return {
    /** A question, when there is something to add up. */
    ask(system: 'roman' | 'binary', value: number) {
      const parts = partsFor(system, value);
      return parts.length > 1 ? t(S.whatMakes, { sum: added(parts) }) : null;
    },
    tell(system: 'roman' | 'binary', value: number) {
      const parts = partsFor(system, value);
      return parts.length > 1 ? t(S.makes, { sum: added(parts), n: value }) : String(value);
    },
  };
}
