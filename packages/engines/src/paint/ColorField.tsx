import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { ColorPicture } from './ColorPicture.tsx';
import { fieldsOf, type Paint } from './fields.ts';
import { Finger } from './Guides.tsx';
import { INKS } from './inks.ts';
import type { ColorId } from './palette.ts';
import type { Picture } from './pictures/index.ts';
import { findAnchors, isArrow, nextField, type Anchor } from './walk.ts';

/** Paint on its way from the finger to the edge of a field. */
interface Splash {
  key: number;
  index: number;
  x: number;
  y: number;
  color: ColorId;
  before?: Paint;
}
/** Drops fly to all sides, not all equally far. */
const DROPS = Array.from({ length: 8 }, (_, i) => ({ angle: i * 45 + (i % 3) * 9, far: [46, 62, 38][i % 3], r: [6, 4, 7.5][i % 3] }));
/** A finger that lands just beside a field smaller than this means the field. Square pixels of the screen. */
const SMALL = 38 ** 2;
const NEARBY = 13;

const fieldAt = (x: number, y: number): number | null => {
  const field = document.elementFromPoint(x, y)?.closest('[data-field]');
  return field ? Number(field.getAttribute('data-field')) : null;
};

export interface ColorFieldProps {
  picture: Picture;
  label: string;
  paints: ReadonlyMap<number, Paint>;
  color: ColorId;
  isOff: boolean;
  isCalm: boolean;
  /** Shows a finger that touches a field. */
  invites: boolean;
  labelOf(index: number): string;
  onFill(index: number): void;
}

/** The picture on the table. All its fields are buttons. */
export function ColorField({ picture, label, paints, color, isOff, isCalm, invites, labelOf, onFill }: ColorFieldProps) {
  const holder = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(0);
  const [splashes, setSplashes] = useState<Splash[]>([]);
  const count = useRef(0);
  const [tip, setTip] = useState<Anchor | null>(null);
  const anchors = useRef<Map<number, Anchor>>(null);
  const svg = () => holder.current!.querySelector('svg')!;
  const placeOf = (index: number) => (anchors.current ??= findAnchors(svg(), fieldAt)).get(index);

  /** What counts is the part that can be seen: most of a leg can lie under a shell. */
  const isSmall = (index: number) => {
    const { width, height } = svg().getBoundingClientRect();
    return (placeOf(index)?.seen ?? 0) * width * height < SMALL;
  };
  /** Small fields are helped a little: what lies next to them is large enough anyway. */
  const meantField = (x: number, y: number): number | null => {
    const exact = fieldAt(x, y);
    if (exact !== null && isSmall(exact)) return exact;
    for (let angle = 0; angle < 360; angle += 45) {
      const near = fieldAt(x + Math.cos((angle * Math.PI) / 180) * NEARBY, y + Math.sin((angle * Math.PI) / 180) * NEARBY);
      if (near !== null && near !== exact && isSmall(near)) return near;
    }
    return exact;
  };

  const fill = (index: number, x: number, y: number) => {
    if (isOff) return;
    if (!isCalm) setSplashes([...splashes, { key: (count.current += 1), index, x, y, color, before: paints.get(index) }]);
    setFocused(index);
    onFill(index);
  };
  const onPointerDown = (event: PointerEvent) => {
    if (isOff || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const index = meantField(event.clientX, event.clientY);
    if (index === null) return;
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg().getScreenCTM()!.inverse());
    fill(index, at.x, at.y);
  };
  const fillAtAnchor = (index: number) => {
    const at = placeOf(index);
    fill(index, at?.x ?? picture.width / 2, at?.y ?? picture.height / 2);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) fillAtAnchor(focused);
    } else if (isArrow(event.key)) {
      event.preventDefault();
      placeOf(focused);
      const next = nextField(anchors.current!, focused, event.key);
      setFocused(next);
      holder.current!.querySelector<SVGGElement>(`[data-field="${next}"]`)?.focus();
    }
  };
  // Screen readers press a button without a pointer.
  const onClick = (event: MouseEvent) => {
    if (event.detail === 0) fillAtAnchor(focused);
  };

  /** The finger points at a large field near the middle. */
  const findTip = useEffectEvent(() => {
    placeOf(0);
    const [cx, cy] = [picture.width / 2, picture.height / 2];
    const best = [...anchors.current!.values()].sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - a.seen * 1500 - (Math.hypot(b.x - cx, b.y - cy) - b.seen * 1500))[0];
    setTip(best ?? null);
  });
  useEffect(() => {
    if (!invites) return;
    // After the sheet has found its size.
    const timer = setTimeout(findTip, 120);
    return () => clearTimeout(timer);
  }, [invites]);

  const fields = fieldsOf(picture);
  const shown = new Map(paints);
  for (const { index, before } of splashes.toReversed()) {
    if (before) shown.set(index, before);
    else shown.delete(index);
  }
  const wrap = (index: number, look: ReactNode) => (
      <g role="button" data-field={index} tabIndex={index === focused && !isOff ? 0 : -1} aria-label={labelOf(index)} aria-disabled={isOff || undefined} onFocus={() => setFocused(index)}>
        {look}
        {splashes.filter((one) => one.index === index).map(({ key, x, y, color: ink }) => (
          <g key={key} clipPath={`url(#pt-flood-${index})`}>
            <circle
              className="pt-flood" cx={x} cy={y} r={400} fill={INKS[ink].base} style={{ transformOrigin: `${x}px ${y}px` }}
              onAnimationEnd={() => setSplashes((all) => all.filter((one) => one.key !== key))}
            />
          </g>
        ))}
      </g>
  );
  return (
    <div ref={holder} className="pt-picture" onPointerDown={onPointerDown} onKeyDown={onKeyDown} onClick={onClick}>
      <ColorPicture picture={picture} paints={shown} wrap={wrap} label={label}>
        <defs>
          {[...new Set(splashes.map(({ index }) => index))].map((index) => (
            <clipPath key={index} id={`pt-flood-${index}`}>
              <path d={fields[index].d} />
            </clipPath>
          ))}
        </defs>
        <g className="pt-field-ring">
          <path d={fields[focused].d} strokeWidth={15} stroke="var(--focus-inside)" />
          <path d={fields[focused].d} strokeWidth={8} stroke="var(--focus)" />
        </g>
        {splashes.map(({ key, x, y, color: ink }) => (
          <g key={key} className="pt-drops" fill={INKS[ink].base} stroke="var(--field-line)" strokeWidth={2.5}>
            {DROPS.map(({ angle, far, r }) => (
              <circle key={angle} cx={x} cy={y} r={r} style={{ '--dx': `${Math.cos((angle * Math.PI) / 180) * far}px`, '--dy': `${Math.sin((angle * Math.PI) / 180) * far}px`, transformOrigin: `${x}px ${y}px` } as CSSProperties} />
            ))}
          </g>
        ))}
      </ColorPicture>
      {invites && tip && (
        <span className="pt-tip" style={{ insetInlineStart: 0, transform: `translate(${((tip.x + 6) / (picture.width + 12)) * 100}%, ${((tip.y + 6) / (picture.height + 12)) * 100}%)` }} aria-hidden>
          <span className="pt-tap"><Finger color={color} /></span>
        </span>
      )}
    </div>
  );
}
