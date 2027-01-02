import { Icon, type IconName } from '@zero1/art';
import { useLibrary } from '@zero1/engine-sdk';
import { CORE_CHARACTER, Thing, type CoverProps, type EngineCover } from './parts.tsx';

interface Course {
  mode?: string;
  robotId?: string | null;
  goalId?: string | null;
  itemId?: string | null;
  levels?: Record<string, { repeat?: boolean; items?: number }>;
}

/** Orders that lead from the robot to the goal, on the tiles between them. */
const WAYS: Record<string, readonly [IconName, IconName]> = { read: ['arrow-right', 'arrow-down'], 'read-turns': ['step-forward', 'turn-right'] };

/** A bead on the wheel: a disc with an arrow that points forward. */
const Bead = ({ x, y, paint, turn }: { x: number; y: number; paint: string; turn?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="13" cy="1.6" fill="#1E2A5A" opacity="0.22" />
    <circle r="13" fill={paint} />
    <path d={turn ? 'M-5 6V1a5 5 0 0 1 5-5H4M0 -8L5 -4L0 0' : 'M0 7V-6M-5 -1.5L0 -7L5 -1.5'} fill="none" stroke="#FFF" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const Wheel = () => (
  <svg viewBox="0 0 100 104" style={{ width: '46cqw' }} aria-hidden="true">
    <circle cx="50" cy="54" r="48" fill="#47249E" />
    <circle cx="50" cy="50" r="48" fill="#8B5CF6" />
    <circle cx="50" cy="50" r="42" fill="#D9CBFF" />
    <circle cx="50" cy="50" r="17" fill="#FFF" stroke="#8B5CF6" strokeWidth="4" />
    <path d="M42 48a8 8 0 0 1 14.5-3.500M58 52a8 8 0 0 1-14.5 3.500M57 39v6h-6M43 61v-6h6" fill="none" stroke="#47249E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <Bead x={50} y={17} paint="#2563EB" />
    <Bead x={50} y={83} paint="#F97316" turn />
  </svg>
);

function Cover({ config, show }: CoverProps) {
  const library = useLibrary();
  const { mode, robotId, goalId, itemId, levels = {} } = config as Course;
  const robot = library.resource(robotId ?? CORE_CHARACTER);
  const goal = library.resource(goalId ?? '');
  const hero = robot ? show(robot) : <Icon name="robot" />;
  if (mode === 'loop') {
    return (
      <>
        <Thing>{hero}</Thing>
        <Wheel />
      </>
    );
  }
  const target = goal ? show(goal) : <Icon name="flag" />;
  const way = WAYS[mode ?? ''];
  if (way) {
    return (
      <span className="z1-cover-grid" dir="ltr">
        <i>{hero}</i>
        {way.map((icon) => (
          <i key={icon}>
            <Icon name={icon} />
          </i>
        ))}
        <i />
        <i />
        <i>{target}</i>
      </span>
    );
  }
  const command: IconName = mode === 'debug' ? 'bug' : Object.values(levels).some(({ repeat }) => repeat) ? 'repeat' : 'forward';
  // What the robot picks up lies on its way.
  const item = mode === 'program' && levels[2]?.items ? library.resource(itemId ?? '') : undefined;
  return (
    <span className="z1-cover-grid" dir="ltr">
      <i />
      <i>{show(item)}</i>
      <i>{target}</i>
      <i>{hero}</i>
      <i>
        <Icon name={command} />
      </i>
      <i />
    </span>
  );
}

export const cover: EngineCover = { icon: 'robot', Cover };
