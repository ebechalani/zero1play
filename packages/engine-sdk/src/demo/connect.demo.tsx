import { useState } from 'react';
import { useLocale } from '@zero1/i18n';
import { RopeBoard } from '../connect/RopeBoard.tsx';
import { text } from '../harness/demoContent.ts';
import { StageHarness } from '../harness/StageHarness.tsx';
import { PictureTile, WordTile } from '../pieces/tiles.tsx';
import type { StageProps, WorksheetProps } from '../types.ts';
import { JoinColumns, PictureBox } from '../worksheet/parts.tsx';
import { WorksheetPage } from '../worksheet/WorksheetPage.tsx';
import { wordsLogic, type PairsRound } from './games.ts';

const wordOf = (id: string) => `word-${id}`;
const linkOf = (id: string) => ({ from: id, to: wordOf(id) });

/** A complete game: every picture gets a rope to its word. */
function WordsStage({ round: { left, right }, env, api }: StageProps<unknown, PairsRound>) {
  const { t } = useLocale();
  const [tied, setTied] = useState<string[]>([]);
  const done = env.reveal ? left : tied;
  const waiting = left.find((id) => !done.includes(id));
  const nameOf = (id: string) => t(env.resource(id)?.name);
  const stateOf = (id: string) => (done.includes(id) ? 'correct' : env.hint > 0 && id === waiting ? 'hint' : 'idle');

  const connect = (picture: string, word: string, target: HTMLElement) => {
    const correct = word === wordOf(picture);
    api.attempt({ question: picture, correct, resourceId: picture });
    if (!correct) return false;
    api.sparkle(target);
    setTied([...tied, picture]);
    if (tied.length + 1 === left.length) api.complete();
  };

  return (
    <RopeBoard
      env={env}
      api={api}
      start={{ ends: left.map((id) => ({ id, label: nameOf(id), done: done.includes(id), children: <PictureTile resource={env.resource(id)} state={stateOf(id)} /> })) }}
      end={{ aspect: 2.4, ends: right.map((id) => ({ id: wordOf(id), label: nameOf(id), done: done.includes(id), children: <WordTile text={nameOf(id)} state={stateOf(id)} /> })) }}
      links={[...done.map(linkOf), ...(env.hint > 1 && waiting ? [{ ...linkOf(waiting), hint: true }] : [])]}
      onConnect={connect}
    />
  );
}

const JOIN = text('Join each picture with its word.', 'Relie chaque image à son mot.', 'نَصِلُ كُلَّ صُورَةٍ بِكَلِمَتِهَا.');

/** One page for each round. */
function WordsSheet({ rounds, env }: WorksheetProps<unknown, PairsRound>) {
  const { t } = useLocale();
  return rounds.map(({ left, right }, i) => (
    <WorksheetPage key={i} instruction={t(JOIN)} page={i + 1} pages={rounds.length}>
      <JoinColumns
        start={left.map((id) => ({ id, children: <PictureBox resource={env.resource(id)} size={34} /> }))}
        end={right.map((id) => ({ id: wordOf(id), children: t(env.resource(id)?.name) }))}
        links={left.map(linkOf)}
      />
    </WorksheetPage>
  ));
}

const THINGS = ['cow', 'sheep', 'horse', 'lion', 'elephant', 'zebra', 'apple', 'banana', 'strawberry', 'tree', 'star', 'fish', 'butterfly', 'watermelon', 'rainbow'];

export function Words() {
  return <StageHarness view={{ Stage: WordsStage, Worksheet: WordsSheet }} logic={wordsLogic} config={{ resourceIds: THINGS }} background="bg-classroom" />;
}
