// A cake, a bar of chocolate, a window or a flower in equal parts. Children colour them, or look which ones have a colour.
import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type SVGProps } from 'react';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Look } from './amounts.ts';
import { CAKE, CHOCOLATE, FLOWER, PANES, partsOf, VIEW, type PartShape } from './shapes.ts';
import { S } from './strings.ts';

export interface WholeProps {
  look: Look;
  taste: 0 | 1 | 2;
  parts: number;
  /** Which parts have their colour. */
  isOn(part: number): boolean;
  /** What a screen reader calls the picture, or the group of its parts. */
  label: string;
  /** Without it nobody can touch the parts. */
  onPress?(part: number): void;
  /** A number that lies on a part, to count along. */
  mark?(part: number): string | undefined;
  /** A sign at the lower edge. */
  sign?: string;
  /** These parts beckon. */
  isCalling?(part: number): boolean;
}

export function Whole({ look, taste, parts, isOn, label, onPress, mark, sign, isCalling }: WholeProps) {
  const shapes = useMemo(() => partsOf(look, parts), [look, parts]);
  const [width, height] = VIEW[look];
  const svg = useRef<SVGSVGElement>(null);
  const [at, setAt] = useState(0);
  /** All parts together are one stop of the Tab key. The arrows go around. */
  const walk = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (at + step + parts) % parts;
    setAt(next);
    svg.current!.querySelectorAll<SVGGElement>('[role="checkbox"]')[next].focus();
  };
  return (
    <svg ref={svg} className="fx-whole" data-look={look} viewBox={`0 0 ${width} ${height}`} role={onPress ? 'group' : 'img'} aria-label={label} onKeyDown={onPress && walk}>
      <Behind look={look} taste={taste} shapes={shapes} isOn={isOn} />
      {shapes.map((shape, i) => (
        <Part key={i} index={i} parts={parts} isOn={isOn(i)} isCalling={isCalling?.(i) ?? false} onPress={onPress} hasFocus={i === at} onFocus={() => setAt(i)} shape={shape}>
          <Top look={look} taste={taste} shape={shape} isOn={isOn(i)} />
        </Part>
      ))}
      <Before look={look} />
      {shapes.map((shape, i) => {
        const text = mark?.(i);
        if (text === undefined) return null;
        const r = Math.max(9, Math.min(14, shape.room * 0.5));
        return (
          <g key={i} className="fx-mark" transform={`translate(${shape.x} ${shape.y})`}>
            <g>
              <circle r={r} />
              <text y={r * 0.42} fontSize={r * (text.length > 1 ? 1.05 : 1.3)}>{text}</text>
            </g>
          </g>
        );
      })}
      {sign && (
        <g className="fx-sign" transform={`translate(${width / 2} ${height - 6})`}>
          <rect x="-28" y="-16" width="56" height="32" rx="16" />
          <text y="9">{sign}</text>
        </g>
      )}
    </svg>
  );
}

interface PartProps extends Pick<WholeProps, 'parts' | 'onPress'> {
  index: number;
  shape: PartShape;
  isOn: boolean;
  isCalling: boolean;
  hasFocus: boolean;
  onFocus(): void;
  children: ReactNode;
}

function Part({ index, parts, shape, isOn, isCalling, hasFocus, onFocus, onPress, children }: PartProps) {
  const { t, n } = useLocale();
  const press = usePress<HTMLElement>(() => onPress?.(index)) as unknown as SVGProps<SVGGElement>;
  const touch: SVGProps<SVGGElement> = onPress
    ? {
        ...press,
        role: 'checkbox',
        'aria-checked': isOn,
        'aria-label': t(S.part, { n: n(index + 1), count: n(parts) }),
        tabIndex: hasFocus ? 0 : -1,
        onFocus,
        onKeyDown: (event) => {
          // The enter key says "ready", as everywhere in this game.
          if (event.key !== ' ') return;
          event.preventDefault();
          event.stopPropagation();
          if (!event.repeat) onPress(index);
        },
      }
    : {};
  return (
    <g className="fx-part" data-on={isOn || undefined} data-touch={onPress ? '' : undefined} {...touch}>
      {children}
      {isCalling && <path className="fx-call" d={shape.d} />}
      {onPress && <path className="fx-focus" d={shape.d} />}
    </g>
  );
}

type Look3 = Pick<WholeProps, 'look' | 'taste'>;

/** What lies below the parts: a plate, foil, the frame of the window, the stem. */
function Behind({ look, taste, shapes, isOn }: Look3 & { shapes: PartShape[]; isOn(part: number): boolean }) {
  if (look === 'cake') {
    const { depth } = CAKE;
    return (
      <>
        <ellipse cx="100" cy="106" rx="98" ry="92" fill="#8fa0d6" />
        <ellipse cx="100" cy="101" rx="98" ry="92" fill="url(#fx-plate)" />
        <ellipse cx="100" cy="102" rx="90" ry="84.500" fill="none" stroke="#fff" strokeWidth="2.500" opacity="0.8" />
        <path d="M22 62A92 86 0 0 1 58 24" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        <circle cx="100" cy="103" r="80" fill="#b5713a" />
        {shapes.map(({ d }, i) => (
          <g key={i} className="fx-round">
            <path d={d} transform={`translate(0 ${depth})`} fill="#c17a3a" stroke="#c17a3a" />
            <path d={d} transform={`translate(0 ${depth * 0.72})`} fill="#e7a659" stroke="#e7a659" />
            <path d={d} transform={`translate(0 ${depth * 0.36})`} fill={isOn(i) ? ICING[taste] : '#f3cf92'} stroke={isOn(i) ? ICING[taste] : '#f3cf92'} />
          </g>
        ))}
      </>
    );
  }
  if (look === 'chocolate') {
    const { x, y, width, height } = CHOCOLATE;
    return (
      <>
        <path d={FOIL} transform="translate(0 5)" fill="#a85f13" opacity="0.55" />
        <path d={FOIL} fill="url(#fx-foil)" />
        <path d="M8 30 26 8M8 52 44 8M192 118 170 150" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
        <rect x={x - 3} y={y - 3} width={width + 6} height={height + 12} rx="9" fill="#8a5a1a" opacity="0.32" />
      </>
    );
  }
  if (look === 'window') {
    const { x, y, width, height } = PANES;
    return (
      <>
        <rect x={x - 13} y={y - 13} width={width + 26} height={height + 27} rx="14" fill={FRAME[taste]} />
        <rect x={x - 13} y={y - 15} width={width + 26} height={height + 26} rx="14" fill={`url(#fx-wood${taste})`} />
        <rect x={x - 3} y={y - 3} width={width + 6} height={height + 6} rx="9" fill={FRAME[taste]} opacity="0.55" />
      </>
    );
  }
  const { x, y } = FLOWER;
  return (
    <>
      <path d={`M${x} ${y}C${x + 6} 150 ${x - 6} 180 ${x} 208`} fill="none" stroke="#2e9e5b" strokeWidth="11" strokeLinecap="round" />
      <path d={`M${x - 2.500} ${y}C${x + 3.500} 150 ${x - 8.500} 180 ${x - 2.500} 207`} fill="none" stroke="#7fd46a" strokeWidth="4" strokeLinecap="round" />
      <path d="M99 204C78 206 58 200 48 184 72 178 92 186 99 204Z" fill="#5cc45a" />
      <path d="M99 204C84 194 68 188 48 184" fill="none" stroke="#2e9e5b" strokeWidth="2.500" strokeLinecap="round" />
      <path d="M101 198C122 200 140 192 150 176 126 172 108 180 101 198Z" fill="#3fae55" />
    </>
  );
}
const FOIL = 'M5 7 13 3 21 7 29 3 37 7 45 3 53 7 61 3 69 7 77 3 85 7 93 3 101 7 109 3 117 7 125 3 133 7 141 3 149 7 157 3 165 7 173 3 181 7 189 3 196 7V145L189 150 181 146 173 150 165 146 157 150 149 146 141 150 133 146 125 150 117 146 109 150 101 146 93 150 85 146 77 150 69 146 61 150 53 146 45 150 37 146 29 150 21 146 13 150 5 146Z';
const ICING = ['#c93a7c', '#5224b4', '#0b7a72'];
const FRAME = ['#b0713a', '#8d9ed2', '#1f58ac'];

/** The part itself. Coloured ones also carry something, so that nobody has to tell colours apart. */
function Top({ look, taste, shape, isOn }: Look3 & { shape: PartShape; isOn: boolean }) {
  const { d, x, y, room, turn, box } = shape;
  const place = `translate(${x} ${y})`;
  if (look === 'cake') {
    return (
      <>
        <path d={d} fill="url(#fx-cream)" className="fx-round" stroke="#ffeecb" />
        {isOn && (
          <g className="fx-new">
            <path d={d} fill={`url(#fx-icing${taste})`} className="fx-round" stroke={['#ff9cc2', '#a581f8', '#4ccfbf'][taste]} />
            <g transform={`${place} scale(${room / 30})`}><Berry taste={taste} /></g>
          </g>
        )}
      </>
    );
  }
  if (look === 'flower') {
    return (
      <>
        <path d={d} transform="translate(0 3)" fill="#97a7dc" />
        <path d={d} fill="url(#fx-petal)" />
        {isOn && (
          <g className="fx-new">
            <path d={d} transform="translate(0 3)" fill={['#a92b55', '#47249e', '#b0441a'][taste]} />
            <path d={d} fill={`url(#fx-petal${taste})`} />
            <g transform={`${place} rotate(${turn}) scale(${room / 30})`}>
              <path d="M0 28V6M-7 24-9 8M7 24 9 8" stroke="#fff" strokeWidth="3.500" strokeLinecap="round" opacity="0.75" />
            </g>
          </g>
        )}
      </>
    );
  }
  const { x: left, y: top, width, height } = box!;
  if (look === 'chocolate') {
    const [face, edge, light, shade] = isOn ? ['url(#fx-dark)', '#3b1f10', '#b98055', '#4a2a17'] : ['url(#fx-white)', '#c49a5c', '#ffffff', '#e2c188'];
    const inset = Math.min(7, Math.min(width, height) * 0.16);
    return (
      <>
        <path d={d} transform="translate(0 4)" fill={edge} />
        <g className={isOn ? 'fx-new' : undefined} key={String(isOn)}>
          <path d={d} fill={face} />
          <path d={`M${left + inset} ${top + height - inset}V${top + inset}H${left + width - inset}`} fill="none" stroke={light} strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
          <path d={`M${left + inset} ${top + height - inset}H${left + width - inset}V${top + inset}`} fill="none" stroke={shade} strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
          {isOn && <path d={HEART} transform={`${place} scale(${(room * 0.8) / 30})`} fill="#ffc98f" />}
        </g>
      </>
    );
  }
  const night = Math.min(width, height);
  return (
    <>
      <path d={d} fill="url(#fx-night)" />
      <circle cx={left + width * 0.72} cy={top + height * 0.28} r={night * 0.05} fill="#fff" opacity="0.8" />
      <circle cx={left + width * 0.3} cy={top + height * 0.66} r={night * 0.035} fill="#fff" opacity="0.6" />
      {isOn && (
        <g className="fx-new">
          <path d={d} fill="url(#fx-lamp)" />
          <path d={curtain(box!, 1)} fill={CURTAIN[taste]} />
          <path d={curtain(box!, -1)} fill={CURTAIN[taste]} />
        </g>
      )}
    </>
  );
}
const CURTAIN = ['#ff6b6b', '#8b5cf6', '#ff8a3d'];
const HEART = 'M0 13C-20-1-14-15-6-13-3-12-1-10 0-7 1-10 3-12 6-13 14-15 20-1 0 13Z';
/** One half of a curtain: it hangs at the side and is held in the middle. */
function curtain({ x, y, width, height }: NonNullable<PartShape['box']>, way: 1 | -1) {
  const side = way === 1 ? x + 2 : x + width - 2;
  const w = way * width * 0.3;
  return `M${side} ${y + 2}h${w}C${side + w} ${y + height * 0.42} ${side + w * 0.5} ${y + height * 0.6} ${side + w * 0.18} ${y + height * 0.66}L${side + w * 0.55} ${y + height - 2}H${side}Z`;
}

function Berry({ taste }: { taste: number }) {
  const [light, deep] = [['#ff7d86', '#d3203f'], ['#8fb0ff', '#2b4bc4'], ['#ffd76a', '#f08c1a']][taste];
  return (
    <>
      <circle r="13.500" cy="2" fill="#fff" />
      <path d="M-13-1a5 5 0 0 1 6-8 6 6 0 0 1 14 0 5 5 0 0 1 6 8Z" fill="#fff" />
      <circle r="9.500" cy="0.500" fill={deep} />
      <circle r="8" cx="-0.800" cy="-0.800" fill={light} />
      <ellipse cx="-3.600" cy="-4" rx="2.600" ry="1.500" transform="rotate(-32 -3.600 -4)" fill="#fff" opacity="0.9" />
    </>
  );
}

/** What lies on top of the parts, and is never in the way of a finger. */
function Before({ look }: { look: Look }) {
  if (look === 'flower') {
    const { x, y, heart } = FLOWER;
    return (
      <g className="fx-over">
        <circle cx={x} cy={y + 3} r={heart} fill="#c9620f" />
        <circle cx={x} cy={y} r={heart} fill="url(#fx-heart)" />
        <ellipse cx={x - 7.500} cy={y - 1} rx="2.700" ry="3.500" fill="#1e2a5a" />
        <ellipse cx={x + 7.500} cy={y - 1} rx="2.700" ry="3.500" fill="#1e2a5a" />
        <circle cx={x - 8.300} cy={y - 2.400} r="1" fill="#fff" />
        <circle cx={x + 6.700} cy={y - 2.400} r="1" fill="#fff" />
        <path d={`M${x - 5} ${y + 6}Q${x} ${y + 11} ${x + 5} ${y + 6}`} fill="none" stroke="#1e2a5a" strokeWidth="2.200" strokeLinecap="round" />
        <ellipse cx={x - 9} cy={y - 13} rx="5" ry="2.400" transform={`rotate(-32 ${x - 9} ${y - 13})`} fill="#fff" opacity="0.75" />
      </g>
    );
  }
  if (look === 'window') {
    const stripes = Array.from({ length: 8 }, (_, i) => 12 + i * 22);
    return (
      <g className="fx-over">
        <path d="M22 6H178L190 30H10Z" fill="#d83f5a" />
        {stripes.map((x, i) => (
          <path key={x} d={`M${22 + i * 19.500} 5h19.500L${x + 22} 26v5a11 9 0 0 1-22 0v-5Z`} fill={i % 2 === 0 ? '#ff7272' : '#fffaf0'} />
        ))}
        <path d="M24 9H176" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" opacity="0.6" />
        <rect x="6" y="179" width="188" height="16" rx="8" fill="#8d5426" />
        <rect x="6" y="176" width="188" height="15" rx="7.500" fill="url(#fx-wood0)" />
        <path d="M14 180.500H120" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" opacity="0.6" />
      </g>
    );
  }
  if (look === 'cake') return <path className="fx-over" d="M38 66A72 70 0 0 1 78 27" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.5" />;
  return null;
}
