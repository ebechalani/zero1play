declare module 'wawoff2' {
  export function decompress(data: Uint8Array): Promise<Uint8Array>;
}

/** Only the parts the glyph drawings use. The package ships without types. */
declare module 'opentype.js' {
  export type PathCommand = { type: 'M' | 'L'; x: number; y: number } | { type: 'Q'; x1: number; y1: number; x: number; y: number } | { type: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number } | { type: 'Z' };
  export interface Path {
    commands: PathCommand[];
    toPathData(decimals?: number): string;
    getBoundingBox(): { x1: number; y1: number; x2: number; y2: number };
  }
  export interface Font {
    unitsPerEm: number;
    getPath(text: string, x: number, y: number, size: number, options?: Record<string, unknown>): Path;
  }
  export function parse(buffer: ArrayBufferLike): Font;
  const opentype: { parse: typeof parse };
  export default opentype;
}
