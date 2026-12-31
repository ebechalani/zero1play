// The same family on paper: a box under every face for the family word, and words that help.
import { useMemo, useRef, type CSSProperties } from 'react';
import { createRng } from '@zero1/core';
import { Icon } from '@zero1/art';
import { FitText, useStageSize, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Face } from './Face.tsx';
import { kinOf } from './kin.ts';
import { beadsOf, growTree, ribbonsOf, seat } from './layout.ts';
import type { FamilyConfig, FamilyRound } from './logic.ts';
import { ME } from './plan.ts';
import { S } from './strings.ts';
import { sentences } from './talk.ts';
import './paper.css';

/** A box to write in, in the pixels of paper: 8 millimetres. */
const BOX = 31;
/** So many questions about others have room below a tree. */
const MOST_QUESTIONS = 4;

export function Worksheet({ rounds, answers }: WorksheetProps<FamilyConfig, FamilyRound>) {
  const { t } = useLocale();
  const families = [...new Set(rounds.map(({ family }) => family))].map((family) => rounds.filter((round) => round.family === family));
  return families.map((mine, i) => (
    <WorksheetPage key={i} instruction={t(S.fillIn)} page={i + 1} pages={families.length}>
      <OneFamily rounds={mine} answers={answers} />
    </WorksheetPage>
  ));
}

function OneFamily({ rounds, answers }: { rounds: FamilyRound[]; answers: boolean }) {
  const { t, lang } = useLocale();
  // The tree grows during a game. On paper everybody is there.
  const { people, family } = rounds.at(-1)!;
  const words = useMemo(() => sentences(t, people), [t, people]);
  const seats = useMemo(() => seat(people), [people]);
  const ref = useRef<HTMLDivElement>(null);
  const size = useStageSize(ref);
  const tree = useMemo(() => growTree(seats, size, BOX + 3), [seats, size]);

  const wordOf = (id: string) => {
    const kin = kinOf(people, ME, id);
    return kin && words.choice(ME, kin);
  };
  const known = people.filter(({ id, isUnseen }) => !isUnseen && wordOf(id));
  const help = createRng(family + people.length).shuffle([...new Set(known.map(({ id }) => wordOf(id)!))]);
  const others = [...new Map(rounds.filter(({ from }) => from !== ME).map((round) => [`${round.from} ${round.to}`, round])).values()].slice(0, MOST_QUESTIONS);
  return (
    <>
      <div ref={ref} className="fam-paper" dir="ltr">
        {size.width > 0 && (
          <div className="fam-paper-tree" style={{ '--face': `${tree.face}px`, '--label': `${tree.label}px` } as CSSProperties}>
            <svg className="fam-paper-ribbons" width="1" height="1" aria-hidden="true">
              <g stroke="#56639a" strokeWidth="8">{ribbonsOf(tree).map((d, i) => <path key={i} d={d} />)}</g>
              <g stroke="#fff" strokeWidth="5">{ribbonsOf(tree).map((d, i) => <path key={i} d={d} />)}</g>
              {beadsOf(tree).map(({ x, y }, i) => <circle key={i} cx={x} cy={y} r="8" fill="#fff" stroke="#56639a" strokeWidth="2" />)}
            </svg>
            {people.map((person) => {
              const { x, y } = tree.at.get(person.id)!;
              if (person.isUnseen) return <i key={person.id} className="fam-paper-knot" style={{ left: x, top: y }} />;
              const word = wordOf(person.id);
              return (
                <span key={person.id} className="fam-paper-person" data-me={person.id === ME || undefined} style={{ left: x, top: y - tree.face / 2, width: Math.min(tree.room, 190) }}>
                  <Face someone={person} back={person.side} />
                  {person.id === ME && <span className="fam-paper-star"><Icon name="star" /></span>}
                  <b lang={lang}>{words.nameOf(person.id)}</b>
                  {word && <span className="fam-paper-box" style={{ height: BOX }}>{answers && <FitText dir="auto">{word}</FitText>}</span>}
                </span>
              );
            })}
          </div>
        )}
      </div>
      {others.length > 0 && (
        <ul className="fam-paper-asks">
          {others.map((round) => (
            <li key={round.from + round.to}>
              <span>{words.question({ ...round, mode: 'name' })}</span>
              <span className="fam-paper-line">{answers && words.choice(round.from, round.kin)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="fam-paper-help">
        <b>{t(S.wordBox)}</b>
        <span>{help.map((word) => <i key={word}>{word}</i>)}</span>
      </div>
    </>
  );
}
