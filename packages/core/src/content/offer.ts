import type { PackManifest, PackSummary, ReleaseManifest } from '../schema/index.ts';
import { tooOldFor, type AppVersions } from './compat.ts';
import type { IsMissing } from './device-files.ts';
import { sumBytes } from './files.ts';
import { isUpdate, type Content } from './installed.ts';
import type { ContentOffer, OfferedPack } from './types.ts';

export interface OfferInput {
  release: ReleaseManifest;
  packs: Content['packs'];
  versions: AppVersions;
  /** The manifest of an offered pack: undefined when it could not be fetched, null when this app cannot read it. */
  manifestOf(summary: PackSummary): PackManifest | null | undefined;
  isMissing: IsMissing;
  isTakenBack(summary: PackSummary): boolean;
  today: Date;
}

/** Compares a release with what is installed. */
export function describeOffer({ release, packs, versions, manifestOf, isMissing, isTakenBack, today }: OfferInput): ContentOffer {
  const { publishedAt, title, notes } = release;
  const offer: ContentOffer = { release: release.release, publishedAt, title, notes, updates: [], available: [], rolledBack: [] };
  for (const summary of release.packs) {
    const installed = packs.get(summary.id);
    const isSame = installed?.summary.manifest.hash === summary.manifest.hash;
    const manifest = isSame ? installed.manifest : manifestOf(summary);
    const missing = manifest?.files.filter(isMissing);
    // An installed pack that has lost files is offered again, which brings them back.
    if (isSame ? missing?.length === 0 : installed && !isUpdate(summary, release.release, installed)) continue;
    const reason = tooOldFor(summary.requires, versions) ?? (manifest === null ? 'app' : null);
    const pack: OfferedPack = {
      summary,
      downloadBytes: missing ? sumBytes(missing) : summary.bytes,
      compatible: !reason,
      ...(reason && { reason }),
    };
    if (isTakenBack(summary)) offer.rolledBack.push(pack);
    else if (installed) offer.updates.push(pack);
    else if (isInSeason(summary.season, today)) offer.available.push(pack);
  }
  return offer;
}

/** Seasons are given as month and day, and may go past the end of the year. What has none fits always. */
export function isInSeason(season: PackSummary['season'], date: Date): boolean {
  if (!season) return true;
  const today = [date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
  const { from, to } = season;
  return from <= to ? from <= today && today <= to : from <= today || today <= to;
}
