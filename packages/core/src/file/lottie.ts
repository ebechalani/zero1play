import { staysWithin, type Part } from './expansion.ts';

const MAX_LAYERS = 20_000;
const EMBEDDED_PICTURE = /^data:image\/(?:png|jpe?g|webp|gif);base64,/i;

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Is this parsed JSON a Lottie animation that only draws?
 *
 * Lottie files can carry expressions, which players run as JavaScript, and can
 * point at pictures and fonts on other servers. Those are refused.
 */
export function isSafeLottie(data: unknown): boolean {
  if (!isObject(data) || !Array.isArray(data.layers)) return false;
  if (![data.fr, data.ip, data.op, data.w, data.h].every(Number.isFinite)) return false;
  const assets = data.assets ?? [];
  if (!Array.isArray(assets) || !assets.every(isSelfContained)) return false;
  return !loadsFonts(data.fonts) && !hasExpressions(data) && isDrawable(data.layers, assets);
}

/** An asset is either a group of layers or an embedded picture. */
function isSelfContained(asset: unknown): boolean {
  if (!isObject(asset)) return false;
  if (asset.p === undefined) return Array.isArray(asset.layers);
  return typeof asset.p === 'string' && EMBEDDED_PICTURE.test(asset.p) && !asset.u;
}

function loadsFonts(fonts: unknown): boolean {
  if (!isObject(fonts) || !Array.isArray(fonts.list)) return Boolean(fonts);
  return fonts.list.some((font) => !isObject(font) || Boolean(font.fPath));
}

/**
 * An expression is stored as `x` next to the value it replaces. Elsewhere `x` is
 * a coordinate or an easing: a number, a list of numbers or an animated value.
 * A list that contains text would be joined and run as well, so it counts too.
 */
function hasExpressions(root: Json): boolean {
  const open: unknown[] = [root];
  while (open.length > 0) {
    const value = open.pop();
    if (Array.isArray(value)) {
      for (const item of value) if (typeof item === 'object') open.push(item);
    } else if (isObject(value)) {
      if (value.x && !isCoordinate(value.x)) return true;
      for (const item of Object.values(value)) if (typeof item === 'object') open.push(item);
    }
  }
  return false;
}

function isCoordinate(x: unknown): boolean {
  return Array.isArray(x) ? x.every(Number.isFinite) : Number.isFinite(x) || isObject(x);
}

/** Layers can show other groups of layers, over and over. */
function isDrawable(layers: unknown[], assets: Json[]): boolean {
  const references: string[] = [];
  const partOf = (list: unknown[]): Part => {
    const from = references.length;
    for (const layer of list) if (isObject(layer) && layer.refId !== undefined) references.push(JSON.stringify(layer.refId));
    return { size: list.length, from, to: references.length };
  };
  const parts = new Map<string, Part>();
  for (const { id, layers: group } of assets) if (Array.isArray(group)) parts.set(JSON.stringify(id), partOf(group));
  return staysWithin(MAX_LAYERS, partOf(layers), parts, references);
}
