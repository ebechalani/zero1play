import { useState } from 'react';
import { useLocale } from '@zero1/i18n';
import { useProfiles } from '@zero1/runtime';
import { Button, Dialog, NumberField, Segmented, TextArea, TextField, Toggle } from '@zero1/ui';
import { GROUP_COLORS, groupOf, splitNames, type Group } from './group.ts';
import { S } from './strings.ts';

type Kind = 'everybody' | 'teams' | 'students';

export interface GroupDialogProps {
  open: boolean;
  onClose(): void;
  group: Group;
  onChange(group: Group): void;
}

/** Who plays: everybody together, a few teams, or students taking turns. */
export function GroupDialog({ open, onClose, group, onChange }: GroupDialogProps) {
  const { t, n } = useLocale();
  const profiles = useProfiles((state) => state.profiles);
  const players = profiles.filter((profile) => !profile.guest && profile.name);
  const [kind, setKind] = useState<Kind>(group.members.length === 0 ? 'everybody' : 'teams');
  const [count, setCount] = useState(2);
  const [teams, setTeams] = useState<string[]>([]);
  const [names, setNames] = useState('');
  const [autoTurn, setAutoTurn] = useState(group.autoTurn);
  const [scoring, setScoring] = useState(group.scoring);
  const teamName = (index: number) => teams[index]?.trim() || t(S.team, { n: n(index + 1) });

  const use = () => {
    const chosen = kind === 'teams' ? Array.from({ length: count }, (_, index) => teamName(index)) : kind === 'students' ? splitNames(names) : [];
    onChange({ members: groupOf(chosen), turn: 0, autoTurn, scoring });
    onClose();
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t(S.group)}
      description={t(S.groupText)}
      icon="teams"
      onSubmit={use}
      footer={
        <>
          <Button onClick={onClose}>{t(S.cancel)}</Button>
          <Button variant="primary" type="submit" disabled={kind === 'students' && splitNames(names).length === 0}>
            {t(S.use)}
          </Button>
        </>
      }
    >
      <div className="grid gap-5">
        <Segmented<Kind>
          label={t(S.who)}
          value={kind}
          onChange={setKind}
          options={[
            { value: 'everybody', label: t(S.everybody), icon: 'users' },
            { value: 'teams', label: t(S.teams), icon: 'teams' },
            { value: 'students', label: t(S.students), icon: 'profiles' },
          ]}
        />
        {kind === 'teams' && (
          <>
            <NumberField label={t(S.teamCount)} value={count} onChange={setCount} min={2} max={6} />
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: count }, (_, index) => (
                <TextField
                  key={index}
                  label={t(S.teamName, { n: n(index + 1) })}
                  hideLabel
                  placeholder={t(S.team, { n: n(index + 1) })}
                  value={teams[index] ?? ''}
                  onChange={(name) => setTeams((all) => Object.assign([...all], { [index]: name }))}
                  maxLength={24}
                  end={<span className="me-3 size-5 rounded-full" style={{ background: GROUP_COLORS[index % GROUP_COLORS.length] }} />}
                />
              ))}
            </div>
          </>
        )}
        {kind === 'students' && (
          <div className="grid gap-3">
            <TextArea label={t(S.names)} help={t(S.namesHelp)} value={names} onChange={setNames} rows={3} data-autofocus />
            {players.length > 0 && (
              <Button icon="profiles" className="justify-self-start" onClick={() => setNames(splitNames([names, ...players.map((player) => player.name)].join(',')).filter((name, at, all) => all.indexOf(name) === at).join(', '))}>
                {t(S.fromPlayers)}
              </Button>
            )}
          </div>
        )}
        {kind !== 'everybody' && (
          <div className="grid gap-1">
            <Toggle row label={t(S.autoTurn)} checked={autoTurn} onChange={setAutoTurn} />
            <Toggle row label={t(S.scoring)} help={t(S.scoringHelp)} checked={scoring} onChange={setScoring} />
          </div>
        )}
      </div>
    </Dialog>
  );
}
