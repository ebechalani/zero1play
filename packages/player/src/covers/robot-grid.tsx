import { Icon, type IconName } from '@zero1/art';
import { useLibrary } from '@zero1/engine-sdk';
import { CORE_CHARACTER, type CoverProps, type EngineCover } from './parts.tsx';

interface Course {
  mode?: string;
  robotId?: string | null;
  goalId?: string | null;
  levels?: Record<string, { repeat?: boolean }>;
}

function Cover({ config, show }: CoverProps) {
  const library = useLibrary();
  const { mode, robotId, goalId, levels = {} } = config as Course;
  const command: IconName = mode === 'debug' ? 'bug' : Object.values(levels).some(({ repeat }) => repeat) ? 'repeat' : 'forward';
  const robot = library.resource(robotId ?? CORE_CHARACTER);
  const goal = library.resource(goalId ?? '');
  return (
    <span className="z1-cover-grid" dir="ltr">
      <i />
      <i />
      <i>{goal ? show(goal) : <Icon name="flag" />}</i>
      <i>{robot ? show(robot) : <Icon name="robot" />}</i>
      <i>
        <Icon name={command} />
      </i>
      <i />
    </span>
  );
}

export const cover: EngineCover = { icon: 'robot', Cover };
