import { useState, type ReactNode } from 'react';
import { pickText } from '@zero1/core';
import { Icon } from '@zero1/art';
import { DragArea } from '../drag/DragArea.tsx';
import { DragPiece } from '../drag/DragPiece.tsx';
import { FitPieces } from '../layout/PieceGrid.tsx';
import { Picture } from '../library/Picture.tsx';
import { Caption } from '../pieces/Caption.tsx';
import { DropZone } from '../pieces/DropZone.tsx';
import { Tile, type PieceState } from '../pieces/Tile.tsx';
import { NumberTile, PictureTile, WordTile } from '../pieces/tiles.tsx';
import { useChoices, type Choices } from '../pieces/useChoices.ts';
import { DemoFrame, demoLang, useResource } from './frame.tsx';

const STATES: PieceState[] = ['idle', 'selected', 'hint', 'correct', 'retry', 'matched', 'disabled'];

const word = (en: string, fr: string, ar: string) => pickText({ en, fr, ar }, demoLang);
const WORDS = { cow: word('Cow', 'Vache', 'بَقَرَةٌ'), rainbow: word('Rainbow', 'Arc-en-ciel', 'قَوْسُ قُزَحٍ'), zebra: word('Zebra', 'Zèbre', 'حِمَارٌ وَحْشِيٌّ') };
const LONG = word('Animals of the wide savanna', 'Les animaux de la grande savane', 'حَيَوَانَاتُ السَّافَانَا الْوَاسِعَةِ');

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <section className="mb-6">
    <h2 className="mb-3 text-sm text-ink-3">{label}</h2>
    <div className="flex flex-wrap items-center gap-5">{children}</div>
  </section>
);

const Cow = ({ state, size = 120, ...rest }: { state?: PieceState; size?: number; showName?: boolean; silhouette?: boolean }) => (
  <PictureTile resource={useResource('cow')} state={state} size={size} {...rest} onPress={() => {}} />
);

export function States() {
  return (
    <DemoFrame>
      <Row label={STATES.join(', ')}>{STATES.map((state) => <Cow key={state} state={state} />)}</Row>
      <Row label="with a name">{STATES.map((state) => <Cow key={state} state={state} showName />)}</Row>
      <Row label="words">{STATES.map((state) => <WordTile key={state} state={state} text={WORDS.zebra} size={{ width: 160, height: 72 }} onPress={() => {}} />)}</Row>
      <Row label="numbers">{STATES.map((state, i) => <NumberTile key={state} state={state} value={i + 7} size={88} onPress={() => {}} />)}</Row>
      <Row label="small, as on a phone">{STATES.map((state) => <Cow key={state} state={state} size={64} />)}</Row>
    </DemoFrame>
  );
}

const COLORS = ['blue', 'turquoise', 'yellow', 'coral', 'purple', 'leaf', 'orange', 'pink', 'white'] as const;

export function Colors() {
  const words = Object.values(WORDS);
  return (
    <DemoFrame>
      <Row label="numbers">{COLORS.map((paint, i) => <NumberTile key={paint} value={i * 7} paint={paint} size={110} onPress={() => {}} />)}</Row>
      <Row label="words">{COLORS.map((paint, i) => <WordTile key={paint} text={words[i % 3]} paint={paint} size={{ width: 190, height: 84 }} />)}</Row>
      <Row label="words that hardly fit">
        <WordTile text="Incomprehensibilities" size={{ width: 150, height: 70 }} />
        <WordTile text="un, deux, trois et encore plus de mots" size={{ width: 150, height: 90 }} />
        <WordTile text="A" size={90} />
        <WordTile text="ثَلَاثَةُ أَرَانِبَ صَغِيرَةٍ" size={{ width: 150, height: 90 }} />
      </Row>
      <Row label="symbols, and colours of the catalogue">
        <Tile paint="turquoise" size={90} label="Forward"><Icon name="arrow-up" /></Tile>
        <Tile paint="purple" size={90} label="Turn"><Icon name="restart" /></Tile>
        <Tile paint="#1f6f4a" size={90} label="Go"><Icon name="play" /></Tile>
        {(['#ff6b6b', '#fbbf24', '#1e3a8a', '#8b5cf6', '#e9e4d4'] as const).map((paint) => <NumberTile key={paint} value={8} paint={paint} size={90} />)}
      </Row>
      <Row label="captions">
        <Caption>{WORDS.rainbow}</Caption>
        <Caption size="lg">{WORDS.zebra}</Caption>
      </Row>
      <Row label="shadows"><Cow silhouette size={150} /><Cow silhouette size={150} state="selected" /></Row>
    </DemoFrame>
  );
}

/** The smallest possible game: find the sheep. `&hint=1` and `&hint=2` show what hints do. */
export function Choosing() {
  const [ids] = useState(['cow', 'sheep', 'horse', 'duck', 'lion', 'fish']);
  const env = { hint: Number(new URLSearchParams(location.search).get('hint')), reveal: false, paused: false, speed: 1 };
  const choices = useChoices({ env, api: { attempt() {}, complete() {}, sparkle() {} }, ids, answerId: 'sheep' });
  return (
    <DemoFrame>
      <div className="h-[80vh]">
        <FitPieces count={ids.length} gap={24} max={220}>
          {ids.map((id) => <Choice key={id} id={id} choices={choices} />)}
        </FitPieces>
      </div>
    </DemoFrame>
  );
}
const Choice = ({ id, choices }: { id: string; choices: Choices }) => (
  <PictureTile resource={useResource(id)} state={choices.stateOf(id)} onPress={(tile) => choices.choose(id, tile)} />
);

/** Baskets and slots in every situation. Tap the cow to see how they call for it. */
export const Places = () => (
  <DemoFrame>
    <Zones />
  </DemoFrame>
);

function Zones() {
  const [cow, lion] = [useResource('cow'), useResource('lion')];
  const env = { tapMode: true, reducedMotion: false, speed: 1, paused: false, reveal: false };
  return (
    <DragArea env={env} api={{ sfx() {}, announce() {} }} onDrop={() => false}>
      <Row label="take this one">
        <DragPiece id="cow" label={WORDS.cow}><PictureTile resource={cow} size={110} /></DragPiece>
      </Row>
      <Row label="baskets, also in colours of the catalogue">
        {(['leaf', 'orange', '#7a5cff', '#fbbf24'] as const).map((paint, i) => (
          <DropZone
            key={paint} kind="basket" id={paint} label={paint} paint={paint} size={{ width: 260, height: 220 }} hint={i === 3}
            title={i % 2 ? <><Picture resource={lion} alt="" />{WORDS.zebra}</> : i ? LONG : WORDS.cow}
          >
            <FitPieces count={3} max={100}>{i === 1 && <PictureTile resource={lion} />}</FitPieces>
          </DropZone>
        ))}
      </Row>
      <Row label="slots: empty, with a shadow, with a word, filled, with a hint, with a long name">
        <DropZone id="empty" label="1" size={150} />
        <DropZone id="shadow" label="2" size={150}><Picture resource={cow} silhouette /></DropZone>
        <DropZone id="word" label="3" title={WORDS.rainbow} size={{ width: 150, height: 190 }} />
        <DropZone id="full" label="4" title={WORDS.cow} size={{ width: 150, height: 190 }} filled accepts={false}><PictureTile resource={cow} state="correct" /></DropZone>
        <DropZone id="hint" label="5" title={WORDS.zebra} size={{ width: 150, height: 190 }} hint />
        <DropZone id="long" label="6" title={LONG} size={{ width: 150, height: 190 }} />
      </Row>
    </DragArea>
  );
}
