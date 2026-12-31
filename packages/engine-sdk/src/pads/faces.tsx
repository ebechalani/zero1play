// Drawings on the keys that do something. They are part of the keyboard and look the same in every language.

export const DeleteFace = () => (
  <svg viewBox="0 0 48 48" aria-hidden>
    <path d="M16.6 9h21.8a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H16.6a6 6 0 0 1-4.6-2.2L3.4 26.5a4 4 0 0 1 0-5L12 11.2A6 6 0 0 1 16.6 9Z" fill="currentColor" />
    <path d="m22 18 12 12M34 18 22 30" stroke="#fff" strokeWidth="4.6" strokeLinecap="round" />
  </svg>
);

export const LineFace = () => (
  <svg viewBox="0 0 48 48" aria-hidden fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M40 10v11a7 7 0 0 1-7 7H9M18.5 17.5 8 28l10.5 10.5" />
  </svg>
);

export const SpaceFace = () => (
  <svg viewBox="0 0 48 48" aria-hidden fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 22v6a4 4 0 0 0 4 4h30a4 4 0 0 0 4-4v-6" />
  </svg>
);

export const FoldFace = () => (
  <svg viewBox="0 0 48 48" aria-hidden fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="6" width="38" height="21" rx="6" />
    <path d="M14 14h.1M24 14h.1M34 14h.1M17 20.5h14" strokeWidth="4.5" />
    <path d="m16 35.5 8 7 8-7" />
  </svg>
);

/** `Aa`: the letter that is in use now stands in front. */
export const CaseFace = ({ isUpper }: { isUpper: boolean }) => (
  <span className="z1-key-case" data-upper={isUpper || undefined}>
    <span>A</span>
    <span>a</span>
  </span>
);
