import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, type Translatable } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { useGo } from '../../../app/navigation.ts';
import { paths } from '../../../app/paths.ts';
import { K } from './strings.ts';
import { thingOf } from './things.ts';
import { useHowToEarn, type RewardState } from './useRewards.ts';
import type { Remark } from './Visitor.tsx';

interface RemarksOptions {
  rewards: RewardState[];
  /** There are presents that nobody has taken out of the drawer yet. */
  hasNews: boolean;
  isEmpty: boolean;
  isEvening: boolean;
  isGuest: boolean;
  onFurnish(): void;
  onKeep(origin: Element): void;
}

/** What the companion tells in the room: one remark after the other, the most important one first. */
export function useRemarks({ rewards, hasNews, isEmpty, isEvening, isGuest, onFurnish, onKeep }: RemarksOptions) {
  const { audio } = useApp();
  const { t, lang, spoken } = useLocale();
  const go = useGo();
  const howTo = useHowToEarn(paths.me);
  const [remark, setRemark] = useState<Remark | null>(null);
  const [talking, setTalking] = useState(false);
  const told = useRef(0);
  const turn = useRef(0);
  const isTalking = useRef(false);

  const hush = useCallback(() => {
    turn.current++;
    if (isTalking.current) audio.stopVoice();
    isTalking.current = false;
    setTalking(false);
    setRemark(null);
  }, [audio]);
  useEffect(() => hush, [hush]);

  const say = async (next: Remark) => {
    const own = ++turn.current;
    isTalking.current = true;
    setRemark(next);
    setTalking(true);
    await audio.say(next.spoken, lang);
    if (turn.current !== own) return;
    isTalking.current = false;
    setTalking(false);
  };

  const plain = (text: Translatable, expression: Remark['expression'], action?: Remark['action']): Remark => ({ text: t(text), spoken: spoken(text), expression, action });
  /** The way to the two presents that are nearest. */
  const goals = () =>
    rewards
      .filter(({ earned, reward }) => !earned && (thingOf(reward) || reward.type === 'wallpaper'))
      .sort((a, b) => b.have / b.need - a.have / a.need)
      .slice(0, 2)
      .map((state): Remark => {
        const { text, spoken: aloud, to } = howTo(state);
        const { name } = state.reward;
        return {
          text: t(K.next, { how: text, thing: t(name) }),
          spoken: spoken(K.next, { how: aloud, thing: spoken(name) }),
          expression: 'explaining',
          present: state,
          action: { label: t(K.letsGo), icon: 'play', run: (origin) => void go(to, { origin }) },
        };
      });
  const offer = () => plain(K.keepOffer, 'waving', { label: t(K.keep), icon: 'heart', run: onKeep });
  const all = (): Remark[] => {
    const [first, second] = goals();
    const touch = isEmpty ? [] : [plain(K.touch, 'hint')];
    const window = plain(isEvening ? K.morning : K.evening, 'hint');
    const ways = first ? [first, ...touch, ...(second ? [second] : []), window] : [...touch, window, plain(K.everything, 'celebrating')];
    const hello =
      hasNews ? plain(K.newThings, 'happy', { label: t(K.decorate), icon: 'gift', run: onFurnish })
      : isEmpty ? plain(K.cosy, 'waving')
      : plain(K.lovely, 'waving');
    return isGuest ? [hello, offer(), ...ways] : [hello, ...ways];
  };
  const next = () => {
    const list = all();
    void say(list[told.current++ % list.length]);
  };
  /** After somebody has furnished the room. */
  const praise = () => void say(isEmpty ? plain(K.cosy, 'waving') : isGuest ? offer() : plain(K.lovely, 'celebrating'));
  return { remark, talking, next, praise, again: () => remark && void say(remark), hush };
}
