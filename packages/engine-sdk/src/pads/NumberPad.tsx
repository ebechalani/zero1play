import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { DeleteFace } from './faces.tsx';
import { planNumberPad, type NumberPadOptions, type PadKey } from './layouts.ts';
import { PadBoard, type KeyFace, type PadProps } from './PadBoard.tsx';
import { P } from './strings.ts';

export interface NumberPadProps extends PadProps, Pick<NumberPadOptions, 'shown' | 'comma' | 'minus'> {
  /** "0" to "9", "," for the decimal sign and "-", whatever the keys look like. Return false when it does not fit: the key shakes its head. */
  onKey(sign: string): void | false;
  /** Each of these keys is there when the game does something with it. */
  onDelete?(): void;
  onEnter?(): void;
}

/** Digits to touch, in the numerals of the reader. A block, two rows or one row, whichever gives the largest keys. */
export function NumberPad({ shown, comma, minus, onKey, onDelete, onEnter, ...pad }: NumberPadProps) {
  const { t, n, lang, numerals } = useLocale();
  const options: NumberPadOptions = { shown, comma, minus, delete: Boolean(onDelete), enter: Boolean(onEnter) };
  const decimal = lang === 'en' ? '.' : lang === 'ar' && numerals === 'arabic' ? '٫' : ',';

  const faceOf = ({ id, action }: PadKey): KeyFace => {
    if (action === 'delete') return { face: <DeleteFace />, paint: 'coral', label: t(P.delete) };
    if (action === 'enter') return { face: <Icon name="check" />, paint: 'leaf', label: t(P.ok) };
    if (id === ',') return { face: decimal, paint: 'orange', label: t(P.comma) };
    if (id === '-') return { face: '−', paint: 'orange', label: t(P.minus) };
    return { face: n(Number(id)), paint: 'white' };
  };
  const press = ({ id, action }: PadKey): boolean => {
    if (action === 'delete') onDelete?.();
    else if (action === 'enter') onEnter?.();
    else return onKey(id) !== false;
    return true;
  };
  return <PadBoard paint="purple" {...pad} label={t(P.numbers)} plan={(room) => planNumberPad(options, room)} faceOf={faceOf} onPress={press} />;
}
