// The table of a gate as pictures: what the switches are, and whether the lamp shines.
import type { CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { UNKNOWN } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Token } from './DoorDrawing.tsx';
import { Body } from './Drawings.tsx';
import { TABLE, type GatesPlan } from './machine.ts';
import { Dots } from './MachineView.tsx';
import { S } from './strings.ts';

export interface TableRow {
  /** Null: not found yet. */
  switches: readonly (boolean | null)[];
  isLit: boolean;
  /** `now`: as the switches are at this moment. `odd`: here the machine does something else. */
  look?: 'now' | 'odd' | 'found';
  /** A hint says: look here. */
  isClue?: boolean;
}

export function TableView({ rows, count, box, label }: { rows: readonly TableRow[]; count: number; box: GatesPlan['table']; label: string }) {
  const { t, n, listOf } = useLocale();
  const columns = `repeat(${count}, ${TABLE.token}fr) ${TABLE.arrow}fr ${TABLE.lamp}fr`;
  const say = (isOn: boolean | null) => t(isOn === null ? UNKNOWN : isOn ? S.on : S.off);
  return (
    <div className="ci-chart" role="list" aria-label={label} style={{ left: box.x, top: box.y, width: box.width, height: box.height, '--row': `${box.row}px`, '--pad': `${box.row * TABLE.pad}px` } as CSSProperties}>
      <div className="ci-chart-head" style={{ gridTemplateColumns: columns }} aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <svg key={i} viewBox="-14 -14 28 28">
            <Dots index={i} x={0} y={0} />
          </svg>
        ))}
        <span />
        <svg viewBox="0 0 100 100">
          <Body kind="lamp" rot={0} power={1} />
        </svg>
      </div>
      {rows.map(({ switches, isLit, look, isClue }, i) => (
        <div key={i} className="ci-row" role="listitem" data-look={look} data-clue={isClue || undefined} aria-label={t(S.row, { switches: listOf(switches.map((isOn, k) => `${n(k + 1)}: ${say(isOn)}`)), lamp: t(isLit ? S.lit : S.dark) })} style={{ gridTemplateColumns: columns }}>
          {switches.map((isOn, k) => (
            <svg key={k} viewBox="-11 -11 22 22" aria-hidden="true">
              {isOn === null ? <circle r="6.5" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.8" strokeDasharray="3.6 3.2" /> : <Token isOn={isOn} />}
            </svg>
          ))}
          <Icon name="arrow-right" className="ci-then" />
          <svg viewBox="0 0 100 100" aria-hidden="true">
            {isLit && <circle cx="50" cy="44" r="52" fill="#FFD85A" opacity="0.3" />}
            <g opacity={look !== 'found' && switches.includes(null) ? 0.45 : 1}>
              <Body kind="lamp" rot={0} power={isLit ? 1 : 0} />
            </g>
          </svg>
        </div>
      ))}
    </div>
  );
}
