// Sums as a voice reads them: "32 plus 16 makes 48".
import { useLocale } from '@zero1/i18n';
import { partsOf, WORTH, type Stone } from './roman.ts';
import { S } from './strings.ts';

/** The lamps that shine for a number, the biggest one first. */
export const litLamps = (value: number) => Array.from({ length: 8 }, (_, i) => 2 ** (7 - i)).filter((worth) => value & worth);

export function useSums() {
  const { spoken } = useLocale();
  const added = (parts: readonly number[]) => (parts.length > 1 ? parts.join(` ${spoken(S.plus)} `) : null);
  /** What lamps or stones make together. Null where a single one is the whole number. */
  const sumFor = (system: 'roman' | 'binary', value: number) => {
    if (system === 'binary') return added(litLamps(value));
    const parts = partsOf(value);
    const [small, big] = [...parts[0].text] as Stone[];
    // XL alone: 50 minus 10.
    return parts.length === 1 && big ? `${WORTH[big]} ${spoken(S.minus)} ${WORTH[small]}` : added(parts.map((part) => part.value));
  };
  return {
    /** A question, when there is something to calculate. */
    ask(system: 'roman' | 'binary', value: number) {
      const sum = sumFor(system, value);
      return sum && spoken(S.whatMakes, { sum });
    },
    tell(system: 'roman' | 'binary', value: number) {
      const sum = sumFor(system, value);
      return sum ? spoken(S.makes, { sum, n: value }) : String(value);
    },
  };
}
