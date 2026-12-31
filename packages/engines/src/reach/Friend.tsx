import type { ReactNode } from 'react';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { S } from './strings.ts';

/** Smooth stones of the friend, from back to front. */
const Stones = ({ isKing }: { isKing: boolean }) => (
  <>
    <defs>
      <radialGradient id="rc-friend" cx="0.32" cy="0.2" r="0.95">
        <stop offset="0" stopColor={isKing ? '#FFC2BA' : '#A6F0E5'} />
        <stop offset="0.48" stopColor={isKing ? '#FF7A76' : '#2CC7B6'} />
        <stop offset="1" stopColor={isKing ? '#C8375A' : '#0B7F84'} />
      </radialGradient>
      <radialGradient id="rc-friend-hole" cx="0.5" cy="0.75" r="0.75">
        <stop offset="0" stopColor={isKing ? '#A92B55' : '#0B6470'} />
        <stop offset="1" stopColor={isKing ? '#64163F' : '#073F52'} />
      </radialGradient>
      <linearGradient id="rc-friend-gold" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#FFF0B8" />
        <stop offset="0.5" stopColor="#FBBF24" />
        <stop offset="1" stopColor="#DC7413" />
      </linearGradient>
    </defs>
    <g fill={isKing ? '#A92B55' : '#0B6470'}>
      <path d="M36 190c0-14 12-22 27-22s27 8 27 20c0 10-8 12-26 12s-28 0-28-10Z" transform="translate(0 1)" />
      <path d="M164 190c0-14-12-22-27-22s-27 8-27 20c0 10 8 12 26 12s28 0 28-10Z" transform="translate(0 1)" />
    </g>
    <path d="M38 186c0-12 11-20 25-20s26 8 26 18-8 12-25 12-26-1-26-10ZM162 186c0-12-11-20-25-20s-26 8-26 18 8 12 25 12 26-1 26-10Z" fill="url(#rc-friend)" />
    {/* The body: a large pebble with an edge of deep colour below. */}
    <path d="M100 66c46 0 80 26 80 64s-34 60-80 60-80-22-80-60 34-64 80-64Z" fill={isKing ? '#A92B55' : '#0B6470'} />
    <path d="M100 63c46 0 80 25 80 62s-34 59-80 59-80-22-80-59 34-62 80-62Z" fill="url(#rc-friend)" />
    <ellipse cx="46" cy="93" rx="13" ry="6" transform="rotate(-38 46 93)" fill="#fff" opacity="0.6" />
  </>
);

const Crown = () => (
  <g>
    <path d="M66 25 61 2c-.6-2.6 2-4 4-2.4L80 11 97-4c1.7-1.7 4.3-1.7 6 0l17 15 15-11.4c2-1.6 4.6-.2 4 2.4l-5 23c-20 7-48 7-68 0Z" fill="url(#rc-friend-gold)" />
    <path d="M66 25c20 7 48 7 68 0l1.5-7c-21 7-50 7-71 0Z" fill="#DC7413" opacity="0.55" />
    <circle cx="100" cy="17" r="4.5" fill="#8453EE" />
    <circle cx="81" cy="15.5" r="3.2" fill="#2CC7B6" />
    <circle cx="119" cy="15.5" r="3.2" fill="#2CC7B6" />
  </g>
);
/** Moss and a small leaf. */
const Moss = () => (
  <g>
    <path d="M64 30c2-14 16-23 36-23s34 9 36 23c-5 6-11 1-15 5s-9 0-14 3-11-3-16-1-9 2-13-2-10 1-14-5Z" fill="#2E9E5B" />
    <path d="M64 27c2-13 16-21 36-21s34 8 36 21c-5 5-11 1-15 4s-9 0-14 3-11-3-16-1-9 1-13-2-10 1-14-4Z" fill="#7BD36B" />
    <path d="M100 8c-2-9 2-16 11-19 5 9 1 17-9 20Z" fill="#5CC45A" />
    <path d="M100 8c-6-7-14-8-20-4 3 7 11 10 20 6Z" fill="#8FDD7A" />
  </g>
);

interface FriendProps {
  goal: number;
  isKing: boolean;
  isHappy: boolean;
  /** Somebody taps the friend. */
  onPress(): void;
  /** The stone that fits, when it is there. */
  children: ReactNode;
}

/** A friendly giant of stone with a hole in the belly. Everybody sees what is missing there. */
export function Friend({ goal, isKing, isHappy, onPress, children }: FriendProps) {
  const { t, n } = useLocale();
  const press = usePress<HTMLButtonElement>(onPress);
  return (
    <div className="rc-friend" data-happy={isHappy || undefined}>
      <div className="rc-friend-toy">
        <svg viewBox="0 -14 200 216" aria-hidden>
          <Stones isKing={isKing} />
          <g className="rc-friend-head">
            <ellipse cx="100" cy="47" rx="47" ry="35" fill={isKing ? '#A92B55' : '#0B6470'} />
            <ellipse cx="100" cy="44" rx="47" ry="34" fill="url(#rc-friend)" />
            {isKing ? <Crown /> : <Moss />}
            <g className="rc-friend-face">
              {isHappy ? (
                <path d="M74 49c2-6 11-6 13 0M113 49c2-6 11-6 13 0" fill="none" stroke="#1E2A5A" strokeWidth="4.6" strokeLinecap="round" />
              ) : (
                <>
                  <ellipse cx="80" cy="47" rx="6.2" ry="7.6" fill="#1E2A5A" />
                  <ellipse cx="120" cy="47" rx="6.2" ry="7.6" fill="#1E2A5A" />
                  <circle cx="78" cy="44" r="2.3" fill="#fff" />
                  <circle cx="118" cy="44" r="2.3" fill="#fff" />
                </>
              )}
              <ellipse cx="68" cy="58" rx="6" ry="3.6" fill="#FF6B6B" opacity="0.45" />
              <ellipse cx="132" cy="58" rx="6" ry="3.6" fill="#FF6B6B" opacity="0.45" />
              {isHappy ? <path d="M88 55c3 12 21 12 24 0Z" fill="#7A1F4B" stroke="#7A1F4B" strokeWidth="2.5" strokeLinejoin="round" /> : <ellipse cx="100" cy="60" rx="4.5" ry="5" fill="#7A1F4B" />}
            </g>
          </g>
          <ellipse cx="100" cy="129" rx="49" ry="46" fill={isKing ? '#FFC2BA' : '#A6F0E5'} opacity="0.75" />
          <ellipse cx="100" cy="127" rx="48" ry="45" fill="url(#rc-friend-hole)" />
          <g className="rc-friend-hands">
            <path d="M4 128c0-13 9-21 19-21s17 8 17 19-7 22-18 22-18-8-18-20Z" fill="url(#rc-friend)" />
            <path d="M196 128c0-13-9-21-19-21s-17 8-17 19 7 22 18 22 18-8 18-20Z" fill="url(#rc-friend)" />
          </g>
        </svg>
        <button type="button" className="rc-friend-press" aria-label={t(isHappy ? S.happy : S.friend, { n: n(goal) })} {...press} />
        <div className="rc-friend-belly">
          <b aria-hidden>{n(goal)}</b>
          {children}
        </div>
      </div>
    </div>
  );
}
