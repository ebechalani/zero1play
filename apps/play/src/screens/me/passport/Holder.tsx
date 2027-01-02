import { useRef, type CSSProperties, type MouseEvent } from 'react';
import { Avatar, Icon } from '@zero1/art';
import { starCount, type Profile } from '@zero1/core';
import { CharacterView } from '@zero1/engine-sdk';
import { langOf, useLocale } from '@zero1/i18n';
import { useApp, useProgress } from '@zero1/runtime';
import { useGo } from '../../../app/navigation.ts';
import { paths } from '../../../app/paths.ts';
import { useSpeak } from '../../../app/sound.ts';
import { perform } from '../room/reactions.ts';
import { K as ROOM } from '../room/strings.ts';
import { FACTS, K } from './strings.ts';

interface HolderProps {
  player: Profile;
  /** Who travels along. */
  companion: string;
  trophies: number;
}

/** The first page: who this passport belongs to, and what they have collected. */
export function Holder({ player, companion, trophies }: HolderProps) {
  const { audio } = useApp();
  const { t, tn, n, lang, spoken, spokenCount } = useLocale();
  const go = useGo();
  const speak = useSpeak();
  const stars = useProgress((state) => starCount(state.attempts));
  const games = useProgress((state) => new Set(state.attempts.filter((play) => play.completed).map((play) => play.activityId)).size);
  const digits = stars.toString(2);
  const letters = Math.max(...player.name.split(/\s+/).map((word) => [...word].length));
  const number = useRef<HTMLSpanElement>(null);

  const count = (event: MouseEvent<HTMLButtonElement>, words: string) => {
    audio.sfx('count');
    perform(event.currentTarget.querySelector('svg'), 'hop');
    void audio.say(words, lang);
  };
  const facts = [
    { icon: 'star', value: stars, words: FACTS.star },
    { icon: 'play', value: games, words: FACTS.play },
    { icon: 'trophy', value: trophies, words: FACTS.trophy },
    { icon: 'search', value: player.surprises.length, words: FACTS.search },
  ] as const;
  return (
    <section className="passport-page passport-holder" aria-label={player.name || t(ROOM.passport)}>
      <button type="button" className="passport-photo" aria-label={t(K.photo)} onClick={(event) => void go(paths.avatar, { origin: event })}>
        <Avatar {...player.avatar} className="passport-face" />
        <CharacterView id={companion} expression="happy" className="passport-friend" />
        <span className="passport-change">
          <Icon name="edit" />
        </span>
      </button>
      {player.name && (
        <h2 className="passport-name" lang={langOf(player.name)} style={{ '--letters': letters } as CSSProperties}>
          {player.name}
        </h2>
      )}
      <ul className="passport-facts">
        {facts.map(({ icon, value, words }) => (
          <li key={icon}>
            <button type="button" data-fact={icon} onClick={(event) => count(event, spokenCount(words, value))}>
              <Icon name={icon} />
              {/* The smallest page has room for the number alone. */}
              <b aria-hidden="true">{n(value)}</b>
              <span>{tn(words, value)}</span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="passport-number"
        style={{ '--digits': digits.length } as CSSProperties}
        aria-label={t(K.binary)}
        onClick={() => {
          audio.sfx('count');
          [...number.current!.children].forEach((digit, index) => setTimeout(() => perform(digit, 'hop'), 90 * index));
          void speak(K.binarySaid, { number: n(stars), digits: [...digits].map((digit) => spoken(digit === '1' ? K.one : K.zero)).join(' ') });
        }}
      >
        {/* A number is written from left to right in every language. */}
        <span ref={number} dir="ltr">
          {[...digits].map((digit, index) => (
            <i key={index} data-digit={digit} />
          ))}
        </span>
      </button>
    </section>
  );
}
