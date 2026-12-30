import { useRef, useState, type ReactNode } from 'react';
import type { Difficulty, EngineLogic } from '@zero1/core';
import { LEVEL_NAMES, LEVELS, useLocale } from '@zero1/i18n';
import { engineIcon } from '@zero1/player';
import { Fold } from '@zero1/studio/editor/Fold.tsx';
import { S as STUDIO } from '@zero1/studio/editor/strings.ts';
import { Segmented, SelectField } from '@zero1/ui';
import { useItems, useWorkspace } from '../../app/context.tsx';
import type { Draft } from '../../parts/useDraft.ts';
import { gameName, S as A } from '../activities/strings.ts';
import { isOwn, withSetting, type Preset, type Setting, type Settings } from './presets.ts';
import { SettingControl } from './SettingControl.tsx';
import { S } from './strings.ts';

/** Which game it is. Once games are made with a template, it stays the same. */
export function GameField({ draft: { data, change } }: { draft: Draft<'template'> }) {
  const { t } = useLocale();
  const { engines } = useWorkspace();
  const templates = useItems('template');
  const isUsed = useItems('activity').some(({ data: game }) => game.templateId === data.id);
  // Looking at another game and coming back loses nothing.
  const kept = useRef<Record<string, Preset>>({});
  const choose = (engineId: string) => {
    kept.current[data.engineId] = data.preset;
    const alike = templates.find(({ data: other }) => other.engineId === engineId);
    change({ engineId, preset: kept.current[engineId] ?? {}, group: alike?.data.group ?? data.group });
  };
  return (
    <SelectField label={t(A.game)} icon={engineIcon(data.engineId)} value={data.engineId} onChange={choose} disabled={isUsed} help={isUsed && t(S.gameStays)} options={Object.values(engines).map(({ id }) => ({ value: id, label: t(gameName(id)) }))} />
  );
}

interface PresetFieldsProps {
  draft: Draft<'template'>;
  engine: EngineLogic;
  now: Settings;
  usual: Settings;
  level: Difficulty;
  onLevel(level: Difficulty): void;
}

/** How the game is set: first what all levels share, then one level after the other. */
export function PresetFields({ draft, engine, now, usual, level, onLevel }: PresetFieldsProps) {
  const { t } = useLocale();
  const all = engine.settings as Setting[];
  const shown = all.filter((setting) => setting.visible?.(now) ?? true);
  const perLevel = shown.filter((setting) => setting.level);
  const more = perLevel.filter((setting) => setting.advanced);
  const own = LEVELS.filter((one) => all.some((setting) => setting.level && isOwn(setting, now, usual, one)));
  const field = (setting: Setting) => (
    <SettingControl key={setting.id} setting={setting} level={level} now={now} usual={usual} onChange={(value) => draft.change((data) => ({ ...data, preset: withSetting(data.preset, now, usual, setting, value, level) }))} />
  );
  return (
    <>
      <div className="settings">{shown.filter((setting) => !setting.level).map(field)}</div>
      <div className="settings-level">
        <Segmented
          label={t(STUDIO.perLevel)}
          help={own.length > 0 ? t(S.levelOwn, { levels: own.map((one) => t(LEVEL_NAMES[one])).join(' · ') }) : t(S.levelUsual)}
          value={String(level)}
          onChange={(value) => onLevel(Number(value) as Difficulty)}
          options={LEVELS.map((one) => ({ value: String(one), label: t(LEVEL_NAMES[one]) }))}
        />
        <div className="settings">{perLevel.filter((setting) => !setting.advanced).map(field)}</div>
        {more.length > 0 && (
          <MoreOptions isOwn={more.some((setting) => LEVELS.some((one) => isOwn(setting, now, usual, one)))}>
            <div className="settings">{more.map(field)}</div>
          </MoreOptions>
        )}
      </div>
    </>
  );
}

/** Closed, unless something in it was not as usual when the page was opened. */
function MoreOptions({ isOwn: startsOpen, children }: { isOwn: boolean; children: ReactNode }) {
  const { t } = useLocale();
  const [open] = useState(startsOpen);
  return (
    <Fold label={t(STUDIO.moreOptions)} open={open}>
      {children}
    </Fold>
  );
}
