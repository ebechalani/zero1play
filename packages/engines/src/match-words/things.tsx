// The two things of this game: a picture lives in a Zero, and a word is a One.
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Resource } from '@zero1/core';
import { FitText, Picture, Tile, useLetters, type StageApi, type StageEnv, type TileProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { S } from './strings.ts';

/** Forbids a break where it stands. */
const JOINER = '\u2060';

interface WordProps extends Pick<TileProps, 'state' | 'onPress'> {
  text: string;
  /** Lies on the capsule, below the letters. */
  children?: ReactNode;
}

/**
 * A word that can be held in the hand: big letters on a capsule. It is one thing, so it
 * is never broken at a hyphen. It is a `WordTile` with room for something below the letters.
 */
export const Word = ({ text, children, ...tile }: WordProps) => (
  <Tile paint="yellow" className="z1-tile-word mw-word" {...tile}>
    {children}
    <FitText>{text.replaceAll('-', `-${JOINER}`)}</FitText>
  </Tile>
);

/** A picture in a thick ring, like the body of the mascot Zero. */
export const Zero = ({ resource, alt }: { resource: Resource | undefined; alt?: string }) => (
  <span className="mw-zero">
    <span className="mw-zero-ring" />
    <Picture resource={resource} alt={alt} />
  </span>
);

interface ListenProps {
  resource: Resource | undefined;
  env: Pick<StageEnv, 'paused' | 'reveal'>;
  api: Pick<StageApi, 'sayResource'>;
  /** The loudspeaker is there. Without it only the thing is. */
  on: boolean;
  /** A hint: listening helps. */
  isLit?: boolean;
  /** The thing itself. Whoever taps it means the loudspeaker as well. */
  children: ReactNode;
}

/** A thing with a loudspeaker at its corner that says its name. */
export function Listen({ resource, env, api, on, isLit = false, children }: ListenProps) {
  const { t } = useLocale();
  const [speaking, setSpeaking] = useState(false);
  const newest = useRef(0);
  const speak = async () => {
    if (!on || !resource || env.paused || env.reveal) return;
    const mine = ++newest.current;
    setSpeaking(true);
    await api.sayResource(resource);
    // A second tap starts the word again, and the first one ends early.
    if (mine === newest.current) setSpeaking(false);
  };
  return (
    <div className="mw-listen" data-on={on || undefined} onClick={speak}>
      {children}
      {on && (
        <span className="mw-speaker" data-speaking={speaking || undefined} data-lit={isLit || undefined}>
          <RoundButton icon="sound" label={t(S.listen, { name: t(resource?.name) })} color="turquoise" sound={null} />
        </span>
      )}
    </div>
  );
}

interface Line {
  x: number;
  y: number;
  width: number;
  /** Size of the letters. */
  letters: number;
}

/**
 * A little ball rolls below the word from its first letter to its last one and leaves a
 * line, like the finger of somebody who reads along. Belongs into a `Word`.
 */
export function ReadingLine({ speed }: { speed: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const fonts = useLetters();
  useLayoutEffect(() => {
    const layer = ref.current!;
    const measure = () => setLines(linesOf(layer));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(layer);
    return () => observer.disconnect();
  }, [fonts]);
  const total = lines.reduce((sum, { width }) => sum + width, 0);
  let before = 0;
  return (
    <span ref={ref} className="mw-reading" aria-hidden>
      {lines.map(({ x, y, width, letters }, i) => {
        const start = before / total;
        before += width;
        const style = { left: x, top: y, width, fontSize: letters, '--way': `${width}px`, '--start': start, '--share': width / total, '--z1-speed': speed };
        return (
          <span key={i} className="mw-line" style={style as CSSProperties}>
            <i />
            <b />
          </span>
        );
      })}
    </span>
  );
}

/** Where the lines of the word on the same capsule are. */
function linesOf(layer: HTMLElement): Line[] {
  const word = layer.parentElement!.querySelector('.z1-fit-text > *')!;
  const range = document.createRange();
  range.selectNodeContents(word);
  const box = layer.getBoundingClientRect();
  const zoom = box.width / layer.offsetWidth || 1;
  const letters = parseFloat(getComputedStyle(word).fontSize);
  const rects = [...range.getClientRects()].filter(({ width }) => width > 0);
  return rects.map(({ left, bottom, width }) => ({ x: (left - box.left) / zoom, y: (bottom - box.top) / zoom, width: width / zoom, letters }));
}
