import type { CSSProperties } from 'react';
import { Drawing, type DrawingProps } from '../image.tsx';
import { certificateSvg, type CertificateVariant } from './index.ts';

export interface CertificateFrameProps extends Omit<DrawingProps, 'svg' | 'alt' | 'title'> {
  variant: CertificateVariant;
}

/** The empty frame of a certificate, to lay behind the text. It says nothing by itself, so screen readers skip it. */
export function CertificateFrame({ variant, style, ...rest }: CertificateFrameProps) {
  // Fine enough for a printer.
  return <Drawing svg={certificateSvg(variant)} style={{ '--z1-detail': 3, ...style } as CSSProperties} {...rest} />;
}
