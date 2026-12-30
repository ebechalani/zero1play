import { useMemo, useState } from 'react';
import type { Difficulty, DifficultyPresets, LocalizedText } from '@zero1/core';
import { LEVEL_NAMES, LEVELS, useLocale } from '@zero1/i18n';
import { engineIcon } from '@zero1/player';
import { S as STUDIO } from '@zero1/studio/editor/strings.ts';
import { Button, Panel, RadioCards, Segmented, SelectField } from '@zero1/ui';
import { useItems, useWorkspace } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import { gameName, S as A } from '../activities/strings.ts';
import { countOwn, settingsOf, variantsWith, withSetting, type Setting, type Settings } from './presets.ts';
import { SettingControl } from './SettingControl.tsx';
import { P, S } from './strings.ts';
import { TryGame } from './TryGame.tsx';
import type { LevelsDraft } from './useLevels.ts';

/** What easy, medium and hard mean in every game, side by side, with a game to try them. */
export function Levels({ presets, change }: Pick<LevelsDraft, 'presets' | 'change'>) {
  const { t, tn } = useLocale();
  const { engines } = useWorkspace();
  const games = useMemo(() => Object.values(engines).map((engine) => ({ engine, usual: settingsOf(engine, {}) })), [engines]);
  const [engineId, setEngineId] = useState(games[0].engine.id);
  const [level, setLevel] = useState<Difficulty>(1);
  const [about, setAbout] = useState<Setting | null>(null);
  const { engine, usual } = games.find((game) => game.engine.id === engineId)!;
  const now = useMemo(() => settingsOf(engine, presets), [engine, presets]);
  const counts = useMemo(() => new Map(games.map((game) => [game.engine.id, countOwn(game.engine, settingsOf(game.engine, presets), game.usual)])), [games, presets]);

  const set = (setting: Setting, value: unknown, at: Difficulty) => {
    const { levels = {} } = withSetting({ levels: presets[engineId] }, now, usual, setting, value, at);
    change(engineId, levels as DifficultyPresets[string]);
    // The game beside the table shows what was changed.
    setLevel(at);
    setAbout(setting);
  };
  const choice = {
    label: t(A.game),
    hideLabel: true,
    value: engineId,
    onChange: (id: typeof engineId) => {
      setEngineId(id);
      setAbout(null);
    },
  };
  const changed = (id: typeof engineId) => (counts.get(id) ? tn(P.changes, counts.get(id)!) : undefined);
  return (
    <div className="levels">
      {/* A phone has no room for eight cards. */}
      <div className="levels-wide">
        <RadioCards {...choice} columns={4} options={games.map(({ engine: { id } }) => ({ value: id, label: t(gameName(id)), icon: engineIcon(id), description: changed(id) }))} />
      </div>
      <div className="levels-narrow">
        <SelectField {...choice} icon={engineIcon(engineId)} options={games.map(({ engine: { id } }) => ({ value: id, label: [t(gameName(id)), changed(id)].filter(Boolean).join(' · ') }))} />
      </div>
      <div className="levels-desk">
        <Panel
          title={t(gameName(engineId))}
          actions={
            changed(engineId) && (
              <Button size="sm" icon="undo" onClick={() => change(engineId, {})}>
                {t(S.allUsual)}
              </Button>
            )
          }
        >
          <div className="level-table">
            <Segmented label={t(STUDIO.level)} hideLabel value={String(level)} onChange={(value) => setLevel(Number(value) as Difficulty)} options={LEVELS.map((one) => ({ value: String(one), label: t(LEVEL_NAMES[one]) }))} />
            {engine.settings
              .filter((setting) => setting.level)
              .map((setting) => (
                <LevelRow key={setting.id} setting={setting} only={variantsWith(engine, setting, usual)} now={now} usual={usual} shown={level} onChange={(value, at) => set(setting, value, at)} />
              ))}
            <OwnLevels engineId={engineId} />
          </div>
        </Panel>
        <Panel title={t(S.tryLevel, { level: t(LEVEL_NAMES[level]) })} className="levels-try">
          <TryGame engine={engine} settings={now} level={level} about={about} />
        </Panel>
      </div>
    </div>
  );
}

interface LevelRowProps {
  setting: Setting;
  /** The variants of the game that have this setting, when not all of them do. */
  only: LocalizedText[] | null;
  now: Settings;
  usual: Settings;
  /** The level that is played beside the table. A phone shows only this one. */
  shown: Difficulty;
  onChange(value: unknown, level: Difficulty): void;
}

/** One setting at the three levels. */
function LevelRow({ setting, only, now, usual, shown, onChange }: LevelRowProps) {
  const { t } = useLocale();
  const name = t(setting.label);
  return (
    <section aria-label={name}>
      <h3>{name}</h3>
      {setting.help && <p>{t(setting.help)}</p>}
      {only && <p>{t(S.onlyFor, { variants: only.map((label) => t(label)).join(' · ') })}</p>}
      <div>
        {LEVELS.map((level) => (
          <div key={level} data-shown={level === shown || undefined}>
            <SettingControl hiddenLabel={t(S.atLevel, { setting: name, level: t(LEVEL_NAMES[level]) })} setting={setting} level={level} now={now} usual={usual} onChange={(value) => onChange(value, level)} />
          </div>
        ))}
      </div>
    </section>
  );
}

/** What is set here does not reach the templates that say something else themselves. */
function OwnLevels({ engineId }: { engineId: string }) {
  const { t } = useLocale();
  const some = useItems('template').filter(({ data }) => data.engineId === engineId && Object.keys(data.preset.levels ?? {}).length > 0);
  if (some.length === 0) return null;
  return (
    <p className="level-own">
      {t(S.ownLevels)}
      {some.map(({ id, data }) => (
        <a key={id} href={`#${editorPath('template', id)}`}>
          {t(data.name) || id}
        </a>
      ))}
    </p>
  );
}
