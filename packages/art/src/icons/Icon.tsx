import type { CSSProperties } from 'react';
import { drawing, ICON_NAMES, type IconName } from './drawings.ts';

export { ICON_NAMES, type IconName };

/**
 * Icons that point along the reading direction, or that show text or a question
 * mark. They turn around in Arabic. Play buttons, clocks and robot commands do not.
 */
const MIRRORED: ReadonlySet<IconName> = new Set<IconName>([
  'back', 'forward', 'next', 'previous', 'undo', 'redo', 'list', 'sort', 'export', 'import', 'logout',
  'help', 'guest', 'file', 'certificate', 'worksheet', 'lesson', 'template', 'turns', 'branch', 'level-1', 'level-2', 'level-3',
]);
/** `--dir` is that of the nearest part with a direction of its own, such as the left-to-right field of a robot in an Arabic page. */
const MIRROR = 'origin-center scale-x-[var(--dir,1)]';

/** The second tone: `--icon-2` where somebody set it, otherwise a soft version of the text colour. */
const SOFT: CSSProperties = { fill: 'var(--icon-2, color-mix(in srgb, currentColor 38%, transparent))' };

export interface IconProps {
  name: IconName;
  /** Pixels, or any CSS length. By default the icon is as tall as the text around it. */
  size?: number | string;
  className?: string;
  /** What the icon means. Leave it out when a label says so already: the icon is then hidden from screen readers. */
  title?: string;
}

/**
 * One icon of the Zero1 set, in the colour of the surrounding text.
 *
 *     <Icon name="trophy" size={32} className="text-yellow-deep" />
 *     <span className="text-white [--icon-2:var(--color-yellow)]"><Icon name="worlds" /></span>
 */
export function Icon({ name, size = '1em', className = '', title }: IconProps) {
  const { main, soft } = drawing(name);
  const paths = (
    <>
      {soft && <path d={soft} style={SOFT} />}
      <path d={main} />
    </>
  );
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="currentColor"
      className={`shrink-0 ${className}`}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {MIRRORED.has(name) ? <g className={MIRROR}>{paths}</g> : paths}
    </svg>
  );
}
