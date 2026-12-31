// The pads by themselves, in every shape:
//   demo=engine-sdk/pads/pads&name=Letters&lang=ar     size of the window = size of the pad
//   demo=engine-sdk/pads/pads&name=Writing             beside or below a game, with everything a keyboard can have
import { useState } from 'react';
import type { Lang } from '@zero1/core';
import { LocaleProvider, useLocale } from '@zero1/i18n';
import { Keyboard } from './Keyboard.tsx';
import { NumberPad } from './NumberPad.tsx';
import { PadStage } from './PadStage.tsx';
import { useKeys } from './useKeys.ts';

const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
const lang = (query.get('lang') ?? 'en') as Lang;

const page = (Demo: () => React.ReactNode) => () => (
  <LocaleProvider lang={lang} numerals={query.get('numerals') === 'arabic' ? 'arabic' : 'western'}>
    <div className={`relative h-dvh w-dvw p-2 ${query.has('dark') ? 'bg-blue-shade' : 'bg-sky'}`}>
      <div className="relative h-full w-full">
        <Demo />
      </div>
    </div>
  </LocaleProvider>
);

/** Only the vowels fit, so the others shake their heads. */
export const Letters = page(() => <Keyboard letterCase="upper" glow={lang === 'ar' ? 'م' : 'm'} onKey={(sign) => ('AEIOUYا'.includes(sign) ? undefined : false)} />);
export const Alphabet = page(() => <Keyboard layout="abc" accents={false} glow={lang === 'ar' ? 'ب' : 'b'} enabled={lang === 'ar' ? ['ا', 'ب', 'ت'] : ['a', 'b', 'c']} onKey={() => {}} onDelete={() => {}} />);
export const Few = page(() => <Keyboard shown={lang === 'ar' ? ['ق', 'ط', 'ة'] : ['c', 'a', 't']} onKey={() => {}} />);

/** Writes with the keys on the screen and with the real ones. */
export const Writing = page(function Writing() {
  const { n } = useLocale();
  const [text, setText] = useState('');
  const [letterCase, setLetterCase] = useState<'lower' | 'upper'>('lower');
  const write = (sign: string) => setText((before) => before + (/\d/.test(sign) ? n(Number(sign)) : sign));
  const erase = () => setText((before) => before.slice(0, -1));
  const line = () => write('\n');
  useKeys({ lang, onSign: write, onDelete: erase, onEnter: line });
  return (
    <PadStage kind="keyboard" pad={<Keyboard digits marks space enter="line" letterCase={letterCase} onCase={setLetterCase} onKey={write} onDelete={erase} onEnter={line} />}>
      <output className="block h-full w-full rounded-3xl bg-white p-4 text-3xl whitespace-pre-wrap">{text}</output>
    </PadStage>
  );
});

/** A sum with a comma and a minus. Five is always welcome, seven never. */
export const Numbers = page(function Numbers() {
  const { n } = useLocale();
  const [digits, setDigits] = useState('');
  const type = (sign: string) => (sign === '7' ? false : setDigits((before) => before + sign));
  const erase = () => setDigits((before) => before.slice(0, -1));
  useKeys({ lang, signs: 'digits', onSign: type, onDelete: erase, onEnter: () => setDigits('') });
  const extras = query.has('extras');
  return (
    <PadStage kind="numbers" pad={<NumberPad glow="5" comma={extras} minus={extras} onKey={type} onDelete={erase} onEnter={() => setDigits('')} />}>
      <output className="grid h-full w-full place-items-center rounded-3xl bg-white text-6xl" dir="ltr">
        {digits.replace(/\d/g, (digit) => n(Number(digit)))}
      </output>
    </PadStage>
  );
});
export const Row = page(() => <NumberPad shown={['1', '2', '3', '4', '5', '6']} onKey={() => {}} />);
