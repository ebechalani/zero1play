function parse(version: string): [number, number, number] {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(version);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : [0, 0, 0];
}

export function compareVersions(a: string, b: string): number {
  const left = parse(a);
  const right = parse(b);
  for (let i = 0; i < 3; i++) if (left[i] !== right[i]) return left[i] < right[i] ? -1 : 1;
  return 0;
}

/**
 * Can `available` run something made for `required`? Same major version, and not
 * older. Before 1.0 the minor version plays the role of the major one.
 */
export function isCompatible(available: string, required: string): boolean {
  const [aMajor, aMinor] = parse(available);
  const [rMajor, rMinor] = parse(required);
  if (aMajor !== rMajor) return false;
  if (aMajor === 0 && aMinor !== rMinor) return false;
  return compareVersions(available, required) >= 0;
}
