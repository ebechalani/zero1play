import { useMemo, useState, type CSSProperties } from 'react';
import type { Expression, FileRef, Resource } from '@zero1/core';
import { Drawing, Img, mascotSvg, svgUrl } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { FitText } from '../shared/FitText.tsx';
import { useReducedMotion } from '../shared/motion.ts';
import { S } from '../strings.ts';
import { useFileUrl } from './context.tsx';
import './library.css';
import { LottiePicture } from './LottiePicture.tsx';
import { PLACEHOLDER } from './placeholder.ts';

export interface PictureProps {
  /** Undefined when the library no longer has it. A placeholder stands in. */
  resource: Resource | undefined;
  /** For characters. Falls back to the ordinary picture. */
  expression?: Expression;
  /** Only the shape, in ink: for shadow games. */
  silhouette?: boolean;
  /** The still picture, even when there is an animation. */
  still?: boolean;
  className?: string;
  style?: CSSProperties;
  /** For screen readers. The name of the resource when missing, an empty text for decoration. */
  alt?: string;
}

/** Shows any resource. The picture keeps its proportions, and its room is there before it is. */
export function Picture(props: PictureProps) {
  return <PictureBox key={props.resource?.id} {...props} />;
}

/** Addresses that were on the screen before. They come from memory and must not fade in again when a piece moves. */
const seen = new Set<string>();

const ratioOf = (file: FileRef | null | undefined) => (file?.width && file.height ? file.width / file.height : 1);

/** Zero and One are puppets. They have no file, so whoever asks for their picture gets a drawing. */
const PUPPET_RATIO = 512 / 640;

/** The picture as a mask for style sheets. They need its whole address, or they look for it beside themselves. */
const shapeOf = (url: string) => `url("${new URL(url, document.baseURI).href}")`;

function PictureBox({ resource, expression, silhouette = false, still = false, className, style, alt }: PictureProps) {
  const { t } = useLocale();
  const calm = useReducedMotion();
  const image = (expression && resource?.expressions?.[expression]) || resource?.image;
  const animation = still || silhouette || calm || expression ? null : resource?.animation;
  const puppet = image ? null : resource?.rig;
  const drawn = useMemo(() => puppet && svgUrl(mascotSvg(puppet, expression)), [puppet, expression]);
  const file = useFileUrl(image);
  const { url, missing } = drawn ? { url: drawn, missing: false } : file;
  const [loaded, setLoaded] = useState(false);
  const [broken, setBroken] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);

  const name = t(resource?.name);
  const text = alt ?? (silhouette ? t(S.shadow, { name }) : t(resource?.alt) || name);
  const lost = missing || (url !== undefined && url === broken);
  const ready = loaded || (url !== undefined && seen.has(url));
  return (
    <span
      className={cx('z1-picture', className)}
      style={{ '--ratio': puppet ? PUPPET_RATIO : ratioOf(image), ...(silhouette && url ? { '--shape': shapeOf(url) } : null), ...style } as CSSProperties}
      data-silhouette={silhouette || undefined}
      data-ready={ready || undefined}
    >
      {lost && (
        <span className="z1-picture-lost" role={text ? 'img' : undefined} aria-label={text || undefined}>
          <Drawing svg={PLACEHOLDER} />
          {/* Beside a picture without a text of its own, the name stands already. */}
          {name && text && <FitText aria-hidden>{name}</FitText>}
        </span>
      )}
      {url && !lost && (
        <Img
          src={url}
          alt={text}
          hidden={moving}
          decoding={ready ? 'sync' : 'async'}
          onLoad={() => {
            seen.add(url);
            setLoaded(true);
          }}
          onError={() => setBroken(url)}
        />
      )}
      {animation && !lost && <LottiePicture file={animation} label={moving ? text : ''} onPlaying={setMoving} />}
    </span>
  );
}
