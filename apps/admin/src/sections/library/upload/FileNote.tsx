import { Icon } from '@zero1/art';
import type { FileRef, Resource } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useWorkspace } from '../../../app/context.tsx';
import type { Thing } from '../find.ts';
import { sizeProblem } from '../media.ts';
import { changeThings, type Change } from '../save.ts';
import { SizeHint } from '../SizeHint.tsx';
import { S } from '../strings.ts';
import type { Upload } from './uploads.ts';

const problemOf = ({ image, kind }: Resource) => (image ? sizeProblem(image, kind) : null);
export const hasNote = (upload: Upload, data: Resource) => upload.removed.length > 0 || problemOf(data) !== null;

/** Puts the smaller picture in the place of the large one, unless somebody has changed the picture meanwhile. */
export const withSmaller = (large: FileRef, small: FileRef): Change => (one) =>
  one.data.image?.hash === large.hash ? { ...one, data: { ...one.data, image: small } } : one;

/** What is worth knowing about a new file: what was taken out of it, and whether its size makes sense. */
export function FileNote({ upload, thing }: { upload: Upload; thing: Thing }) {
  const { t } = useLocale();
  const workspace = useWorkspace();
  const { image, kind } = thing.data;
  const problem = problemOf(thing.data);
  return (
    <>
      {upload.removed.length > 0 && (
        <p className="library-hint">
          <Icon name="shield" />
          <span>
            {t(S.removedForSafety)} <bdi dir="ltr">{upload.removed.join(', ')}</bdi>
          </span>
        </p>
      )}
      {image && problem && <SizeHint file={image} kind={kind} problem={problem} onSmaller={(small) => changeThings(workspace, [thing.id], withSmaller(image, small))} />}
    </>
  );
}
