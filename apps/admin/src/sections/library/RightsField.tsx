import { zResource, type Resource } from '@zero1/core';
import { useT } from '@zero1/i18n';
import { RadioCards, TextField, Toggle } from '@zero1/ui';
import { S } from './strings.ts';

type Rights = Resource['rights'];
const OURS: Rights = zResource.shape.rights.parse(undefined);
const THEIRS: Rights = { owner: '', license: '', embeddable: false };

/** Whose work something is, and what may be done with it. */
export function RightsField({ value, onChange, columns = 2 }: { value: Rights | null; onChange(rights: Rights): void; columns?: 1 | 2 }) {
  const t = useT();
  const isOurs = value?.owner === OURS.owner;
  const isBlank = !value || (!value.owner && !value.license && !value.source && value.embeddable);
  return (
    <>
      <RadioCards
        label={t(S.whose)}
        columns={columns}
        value={isBlank ? null : isOurs ? 'ours' : 'theirs'}
        onChange={(who) => onChange(who === 'ours' ? OURS : THEIRS)}
        options={[
          { value: 'ours', label: t(S.ours), description: t(S.oursText) },
          { value: 'theirs', label: t(S.theirs), description: t(S.theirsText) },
        ]}
      />
      {!isBlank && !isOurs && (
        <>
          <TextField label={t(S.owner)} placeholder={t(S.ownerHint)} maxLength={200} value={value.owner} onChange={(owner) => onChange({ ...value, owner })} />
          <TextField label={t(S.license)} placeholder={t(S.licenseHint)} maxLength={200} value={value.license} onChange={(license) => onChange({ ...value, license })} />
        </>
      )}
      {!isBlank && (
        <>
          <TextField label={t(S.source)} optional placeholder={t(S.sourceHint)} maxLength={500} value={value.source ?? ''} onChange={(source) => onChange({ ...value, source: source || undefined })} />
          <Toggle row label={t(S.embeddable)} help={t(S.embeddableHelp)} checked={value.embeddable} onChange={(embeddable) => onChange({ ...value, embeddable })} />
        </>
      )}
    </>
  );
}
