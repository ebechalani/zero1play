import { Fragment } from 'react';

export type LineParts = readonly (string | null | undefined)[];

/** "Picture · Eddy · Today, 14:05". Every part keeps its own direction: beside Arabic, a Latin name and a date would swap places. */
export function Line({ parts }: { parts: LineParts }) {
  return parts.filter(Boolean).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && '\u00A0· '}
      <bdi>{part}</bdi>
    </Fragment>
  ));
}
