import { useContext } from 'react';
import { Icon } from '@zero1/art';
import type { Lang } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { CaseFace, DeleteFace, FoldFace, LineFace, SpaceFace } from './faces.tsx';
import { FoldContext } from './fold.ts';
import { DIGITS, planKeyboard, type KeyboardOptions, type PadKey } from './layouts.ts';
import { PadBoard, type KeyFace, type PadProps } from './PadBoard.tsx';
import { P } from './strings.ts';

export interface KeyboardProps extends PadProps, Pick<KeyboardOptions, 'layout' | 'digits' | 'accents' | 'marks' | 'space' | 'shown'> {
  /** Whose letters. Without it the language around the keyboard. */
  lang?: Lang;
  /** What the letters look like, and how `onKey` gets them. Arabic has one kind only. */
  letterCase?: 'lower' | 'upper';
  /** A letter as it stands on the key, a digit always as 0 to 9, a space as " ". Return false when it does not fit: the key shakes its head. */
  onKey(sign: string): void | false;
  /** Each of these keys is there when the game does something with it. */
  onDelete?(): void;
  onEnter?(): void;
  onCase?(letterCase: 'lower' | 'upper'): void;
  /** What the enter key says: "I am ready", or "new line". */
  enter?: 'ok' | 'line';
}

/** A big keyboard to touch. Its keys are as large as the room allows, and lie where they do on a real one. */
export function Keyboard({ lang: own, layout, digits, accents, marks, space, shown, letterCase = 'lower', onKey, onDelete, onEnter, onCase, enter = 'ok', ...pad }: KeyboardProps) {
  const { t, n, lang: around } = useLocale();
  const onFold = useContext(FoldContext);
  const lang = own ?? around;
  const isUpper = letterCase === 'upper' && lang !== 'ar';
  const options: KeyboardOptions = {
    lang, layout, digits, accents, marks, space, shown,
    delete: Boolean(onDelete), enter: Boolean(onEnter), case: Boolean(onCase) && lang !== 'ar', fold: Boolean(onFold),
  };
  const written = (id: string) => (isUpper ? id.toLocaleUpperCase(lang) : id);

  const faceOf = ({ id, action }: PadKey): KeyFace => {
    switch (action) {
      case 'space': return { face: <SpaceFace />, paint: 'white', label: t(P.space) };
      case 'delete': return { face: <DeleteFace />, paint: 'coral', label: t(P.delete) };
      case 'enter': return enter === 'ok' ? { face: <Icon name="check" />, paint: 'leaf', label: t(P.ok) } : { face: <LineFace />, paint: 'leaf', label: t(P.enter) };
      case 'case': return { face: <CaseFace isUpper={isUpper} />, paint: 'pink', label: t(P.case), pressed: isUpper };
      case 'fold': return { face: <FoldFace />, paint: 'turquoise', label: t(P.fold) };
      default: return DIGITS.includes(id) ? { face: n(Number(id)), paint: 'orange' } : { face: written(id), paint: 'white' };
    }
  };
  const press = ({ id, action }: PadKey): boolean => {
    switch (action) {
      case 'space': return onKey(' ') !== false;
      case 'delete': onDelete?.(); return true;
      case 'enter': onEnter?.(); return true;
      case 'case': onCase?.(isUpper ? 'lower' : 'upper'); return true;
      case 'fold': onFold?.(); return true;
      default: return onKey(written(id)) !== false;
    }
  };
  return <PadBoard {...pad} label={t(P.keyboard)} plan={(room) => planKeyboard(options, room)} faceOf={faceOf} onPress={press} />;
}
