import { useState } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { DragArea } from '../drag/DragArea.tsx';
import { DragPiece } from '../drag/DragPiece.tsx';
import { DropTarget } from '../drag/DropTarget.tsx';
import type { Drop } from '../drag/controller.ts';
import type { Paint } from '../pieces/paint.ts';
import { Tile } from '../pieces/Tile.tsx';
import { DemoFrame } from './frame.tsx';

const COMMANDS: Record<string, { icon: IconName; paint: Paint }> = {
  forward: { icon: 'arrow-up', paint: 'blue' },
  left: { icon: 'turn-left', paint: 'turquoise' },
  right: { icon: 'turn-right', paint: 'orange' },
};
interface Command {
  id: string;
  name: string;
}

const Command = ({ name, id = name, ...rest }: { name: string; id?: string; copy?: boolean; disabled?: boolean }) => (
  <DragPiece id={id} label={name} {...rest}>
    <Tile paint={COMMANDS[name].paint} size={84}>
      <Icon name={COMMANDS[name].icon} />
    </Tile>
  </DragPiece>
);

/** Commands that never run out, a program that takes them, and a loop inside of it. */
export function Program() {
  const [lines, setLines] = useState<{ program: Command[]; loop: Command[] }>({ program: [], loop: [] });
  const [picked, setPicked] = useState('');
  const drop = ({ pieceId, targetId }: Drop) => {
    const line = targetId as keyof typeof lines;
    const count = lines.program.length + lines.loop.length;
    setLines({ ...lines, [line]: [...lines[line], { id: `${pieceId}-${count + 1}`, name: pieceId }] });
  };
  const steps = (line: keyof typeof lines) => lines[line].map(({ id, name }) => <Command key={id} id={id} name={name} disabled />);
  const env = { tapMode: false, reducedMotion: document.documentElement.dataset.motion === 'reduced', speed: 1, paused: false, reveal: false };

  return (
    <DemoFrame className="h-screen bg-sky p-8">
      <DragArea env={env} api={{ sfx() {}, announce() {} }} onDrop={drop} onPick={setPicked} className="flex flex-col justify-between">
        <DropTarget id="program" label="Program" className="flex min-h-44 items-center gap-3 rounded-toy bg-white/70 p-6 data-[view=over]:bg-white">
          <DropTarget id="loop" label="Repeat" className="flex min-h-28 min-w-52 items-center gap-3 rounded-toy border-4 border-purple bg-purple-soft p-3 data-[view=over]:bg-white">
            {steps('loop')}
          </DropTarget>
          {steps('program')}
        </DropTarget>
        <div className="flex justify-center gap-6">
          {Object.keys(COMMANDS).map((name) => <Command key={name} name={name} copy />)}
        </div>
        <output data-picked={picked}>In hand: {picked || 'nothing yet'}</output>
      </DragArea>
    </DemoFrame>
  );
}
