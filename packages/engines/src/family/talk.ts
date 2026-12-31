// What is said: the question and its words, the way to somebody, and the sentence at the end.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { StageApi } from '@zero1/engine-sdk';
import type { Locale } from '@zero1/i18n';
import type { Person } from './families.ts';
import { find, kinOf, wayTo, type Kin } from './kin.ts';
import { ME, type FamilyRound } from './plan.ts';
import { NAME, S } from './strings.ts';
import { WORDS } from './words.ts';

/** Inside a sentence the first alif is written without its vowel: "أَيْنَ ابْنُ عَمِّي؟", "سَامِي هُوَ ابْنُ عَمِّي." */
const inside = (words: string) => words.replace(/^ا\u0650/, 'ا');

/** All sentences about a family. `t` writes them, `spoken` reads them aloud. */
export function sentences(say: Locale['t'], people: readonly Person[]) {
  const nameOf = (id: string) => (id === ME ? say(S.me) : say(NAME[find(people, id).name]));
  /** My aunt, or the aunt of somebody. */
  const wordFor = (from: string, kin: Kin) => (from === ME ? say(WORDS.my[kin]) : say(WORDS.of[kin], { name: say(NAME[find(people, from).name]) }));
  /** Her aunt, his aunt. */
  const theirs = (from: string, kin: Kin) => say(WORDS[find(people, from).sex === 'f' ? 'her' : 'his'][kin]);
  const by = <T>(id: string, woman: T, man: T) => (find(people, id).sex === 'f' ? woman : man);

  return {
    nameOf,
    wordFor,
    /** The words to choose from: "my aunt", or "her aunt" when it is about somebody else. */
    choice: (from: string, kin: Kin) => (from === ME ? say(WORDS.my[kin]) : theirs(from, kin)),
    question({ mode, from, to, kin }: FamilyRound) {
      if (mode === 'find') return say(by(to, S.whereF, S.whereM), { who: inside(wordFor(from, kin)) });
      if (from === ME) return say(by(to, S.whoF, S.whoM), { name: nameOf(to) });
      return say(by(to, S.whatF, S.whatM), { name: nameOf(to), other: nameOf(from) });
    },
    /** "Nour is my aunt." Whoever has no word is only called by name. */
    fact(from: string, to: string) {
      const kin = kinOf(people, from, to);
      if (!kin) return to === ME ? say(S.thisIsMe) : nameOf(to);
      if (to === ME) return say(S.iAm, { who: inside(wordFor(from, kin)) });
      return say(by(to, S.isF, S.isM), { name: nameOf(to), who: inside(wordFor(from, kin)) });
    },
    /** The way step by step: "my mother", "her sister". With one step only, the way back, because the word itself is the answer. */
    way(from: string, to: string): { ids: string[]; words: string[] } {
      const ids = wayTo(people, from, to);
      if (ids.length > 1) return { ids, words: ids.map((id, i) => (i === 0 ? wordFor(from, kinOf(people, from, id)!) : theirs(ids[i - 1]!, kinOf(people, ids[i - 1]!, id)!))) };
      const back = kinOf(people, to, from);
      if (from !== ME) return { ids, words: back ? [say(by(from, S.isF, S.isM), { name: nameOf(from), who: inside(theirs(to, back)) })] : [] };
      if (back === 'daughter' || back === 'son') return { ids, words: [say(by(to, S.herChild, S.hisChild))] };
      return { ids, words: [say(back === 'granddaughter' || back === 'grandson' ? by(to, S.herGrandchild, S.hisGrandchild) : S.sameHome)] };
    },
    /** What screen readers say about somebody in the tree. */
    about(id: string) {
      const [one, other] = find(people, id).parents.filter((parent) => !find(people, parent).isUnseen);
      if (!one) return nameOf(id);
      return say(S.about, { name: nameOf(id), who: other ? say(S.childOf, { one: nameOf(one), other: nameOf(other) }) : say(S.onlyChildOf, { one: nameOf(one) }) });
    },
  };
}

/** Milliseconds: before the reading begins, and between two texts. */
const BEGINNING = 600;
const BREATH = 160;

/** Reads the question and its words by itself, one after the other. A touch is heard first: then the reading stops. */
export function useReader(parts: readonly string[], isOpen: boolean, speed: number, api: Pick<StageApi, 'say'>) {
  const [at, setAt] = useState<number | null>(null);
  const newest = useRef(0);
  const stop = () => {
    newest.current++;
    setAt(null);
  };
  const read = async () => {
    const mine = ++newest.current;
    for (let i = 0; i < parts.length; i++) {
      setAt(i);
      const by = await api.say(parts[i]!);
      // No voice for this language, or no sound: the words are there to be read.
      if (mine !== newest.current || by === 'none') break;
      await new Promise((resolve) => setTimeout(resolve, BREATH / speed));
      if (mine !== newest.current) return;
    }
    if (mine === newest.current) setAt(null);
  };
  const begin = useEffectEvent(() => void read());
  const end = useEffectEvent(stop);
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(begin, BEGINNING / speed);
    return () => {
      clearTimeout(timer);
      end();
    };
  }, [isOpen, speed]);
  return { at, read: () => void read(), stop };
}
