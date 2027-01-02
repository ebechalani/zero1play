// The toy that everything is played on: a window into the scene, and buttons that are held.
import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useStageSize, type StageEnv } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import type { Control } from './flight.ts';
import { planConsole } from './layout.ts';
import type { Hands } from './useHeld.ts';
import { ControlIcon, type ControlSign } from './icons.tsx';
import './pilot.css';

const NO_ROOM = { width: 0, height: 0 };

/** The machine and its window, measured. */
export function useConsole(scale: number) {
  const root = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(root);
  const room = useStageSize(glass);
  // Before the machine knows how large it is, its buttons may leave no height for the window.
  return { root, glass, plan: planConsole(width, height, scale), room: room.height > 0 ? room : NO_ROOM };
}

interface ConsoleProps {
  parts: ReturnType<typeof useConsole>;
  env: StageEnv;
  look: 'land' | 'planets' | 'submarine';
  left?: ReactNode;
  right: ReactNode;
  /** What the window shows, for those who do not see it. */
  scene: Phrase;
  children: ReactNode;
  /** The true sentence at the end. */
  fact: Phrase | null;
}

const px = (value: number) => `${value}px`;

export function Console({ parts: { root, glass, plan, room }, env, look, left, right, scene, children, fact }: ConsoleProps) {
  const { t } = useLocale();
  const measures = { '--u': px(plan.unit), '--f': px(plan.frame) } as CSSProperties;
  return (
    // A machine is not mirrored. Only its words follow the language.
    <div ref={root} className="pi-stage" dir="ltr" data-look={look} data-side={plan.side} data-upright={room.height > room.width || undefined} data-tall={plan.isTall || undefined} data-roomy={plan.isRoomy || undefined} data-calm={env.reducedMotion || undefined} data-still={env.held || undefined} style={measures} onContextMenu={(event) => event.preventDefault()}>
      <div className="pi-window">
        <div ref={glass} className="pi-glass" role="img" aria-label={t(scene)}>
          {room.width > 0 && children}
        </div>
        {fact && (
          <p className="pi-fact" dir={env.dir}>
            <span>{t(fact)}</span>
          </p>
        )}
      </div>
      {left && <div className="pi-left">{left}</div>}
      <div className="pi-right">{right}</div>
    </div>
  );
}

interface HoldButtonProps {
  hands: Hands;
  control: Control;
  sign: ControlSign;
  label: Phrase;
  tone: 'yellow' | 'coral' | 'blue' | 'turquoise' | 'white';
  size?: 'big' | 'tall' | 'small';
  /** It glows until the first touch. */
  invites?: boolean;
}

/** The holes of a loudspeaker, where the machine has room for them. */
export const Grille = () => <i className="pi-grille" />;

/** Works for as long as it is held. */
export function HoldButton({ hands, control, sign, label, tone, size = 'small', invites }: HoldButtonProps) {
  const { t } = useLocale();
  return (
    <button type="button" className="pi-button" data-control={control} data-tone={tone} data-size={size} data-invites={invites || undefined} aria-label={t(label)} {...hands.bind(control)}>
      <span className="pi-cap">
        <ControlIcon sign={sign} />
      </span>
    </button>
  );
}

/** Around the ship: the way that the help would push now, or an open hand: let go. */
export const Arrows = () => (
  <>
    {(['up', 'down', 'left', 'right', 'rest'] as const).map((to) => (
      <span key={to} className="pi-arrow" data-to={to}>
        <svg viewBox="-12 -12 24 24" aria-hidden="true">
          {to === 'rest' ? (
            <>
              <path d="M-5.6 -5 V1 M-2 -8 V1 M1.8 -7.6 V1 M5.4 -4.8 V1 M-8 0.6 L-4.6 4.4 M0 2 V5" fill="none" stroke="#fff" strokeWidth="6.4" strokeLinecap="round" />
              <rect x="-9" y="-1" width="17.6" height="12" rx="6" fill="#fff" />
              <path d="M-5.6 -5 V1 M-2 -8 V1 M1.8 -7.6 V1 M5.4 -4.8 V1 M-8.4 0.6 L-4.6 4.4" fill="none" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
              <rect x="-7.1" y="-0.6" width="14" height="9.8" rx="4.6" fill="#FBBF24" />
            </>
          ) : (
            <path d="M0 -10.4 Q1.4 -10.4 2.4 -9.2 L9.4 -1.6 Q10.8 1.6 7.4 1.9 H4.1 V8 Q4.1 10.6 0 10.6 Q-4.1 10.6 -4.1 8 V1.9 H-7.4 Q-10.8 1.6 -9.4 -1.6 L-2.4 -9.2 Q-1.4 -10.4 0 -10.4 Z" transform={`rotate(${{ up: 0, right: 90, down: 180, left: 270 }[to]})`} fill="#FBBF24" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
          )}
        </svg>
      </span>
    ))}
  </>
);
