import type { CSSProperties } from 'react';
import { Drawing } from '../image.tsx';
import { logoSvg } from './logo.ts';

export interface LogoProps {
  /** Give it a height or a width, the other one follows. */
  className?: string;
  style?: CSSProperties;
  /** With a white edge, for dark, coloured and busy backgrounds. */
  sticker?: boolean;
}

let plain: string | undefined;
let edged: string | undefined;

/** The ZERO1 PLAY logo. */
export function Logo({ sticker = false, className, style }: LogoProps) {
  const svg = sticker ? (edged ??= logoSvg({ sticker: true })) : (plain ??= logoSvg());
  return <Drawing svg={svg} alt="Zero1 Play" className={className} style={style} />;
}
