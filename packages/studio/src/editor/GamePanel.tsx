import type { SettingSpec } from '@zero1/core';
import { LEVEL_NAMES, LEVELS, useLocale } from '@zero1/i18n';
import { Chip, Field, LinesField, NumberField, RadioCards, Segmented, SelectField, Toggle } from '@zero1/ui';
import { useEditor } from './context.ts';
import { Fold } from './Fold.tsx';
import { S } from './strings.ts';

/** What the game asks, and how hard it is. Every engine brings its own settings. */
export function GamePanel() {
  const { engine, config, activity, change, level, setLevel } = useEditor();
  const { t } = useLocale();
  const shown = engine.settings.filter((spec) => spec.visible?.(config) ?? true);
  const [shared, perLevel] = [shown.filter((spec) => !spec.level && !spec.advanced), shown.filter((spec) => spec.level)];
  const advanced = shown.filter((spec) => !spec.level && spec.advanced);
  const levels = LEVELS.map((one) => ({ value: String(one), label: t(LEVEL_NAMES[one]) }));
  const hasLevels = engine.levelled?.(config) ?? true;
  return (
    <>
      <Settings specs={shared} />
      {hasLevels && (
        <>
          {/* The levels of a few games are fixed. Then there is nothing to set. */}
          {perLevel.length > 0 && (
            <div className="ed-box">
              <Segmented label={t(S.perLevel)} help={t(S.perLevelText)} value={String(level)} onChange={(value) => setLevel(Number(value) as typeof level)} options={levels} />
              <Settings specs={perLevel.filter((spec) => !spec.advanced)} />
              {perLevel.some((spec) => spec.advanced) && (
                <Fold label={t(S.moreOptions)}>
                  <Settings specs={perLevel.filter((spec) => spec.advanced)} />
                </Fold>
              )}
            </div>
          )}
          <SelectField label={t(S.startLevel)} value={String(activity.difficulty)} onChange={(value) => change((now) => ({ ...now, difficulty: Number(value) as typeof level }))} options={levels} />
          {/* Where nothing can be wrong, every child keeps the level it has chosen. */}
          {engine.help?.(config) !== 'none' && <Toggle row label={t(S.adaptive)} help={t(S.adaptiveText)} checked={activity.adaptive} onChange={(adaptive) => change((now) => ({ ...now, adaptive }))} />}
        </>
      )}
      {advanced.length > 0 && (
        <Fold label={t(S.moreOptions)}>
          <Settings specs={advanced} />
        </Fold>
      )}
    </>
  );
}

/** Numbers stand next to each other, everything else gets a line of its own. */
function Settings({ specs }: { specs: SettingSpec<any>[] }) {
  if (specs.length === 0) return null;
  return (
    <div className="ed-settings">
      {specs.map((spec) => (
        <div key={spec.id} data-type={spec.type}>
          <Setting spec={spec} />
        </div>
      ))}
    </div>
  );
}

function Setting({ spec }: { spec: SettingSpec<any> }) {
  const { config, setConfig, level } = useEditor();
  const { t } = useLocale();
  const texts = { label: t(spec.label), help: spec.help && t(spec.help) };
  const kind = `setting:${spec.id}:${spec.level ? level : ''}`;
  switch (spec.type) {
    case 'toggle':
      return <Toggle row {...texts} checked={spec.get(config, level)} onChange={(value) => setConfig(spec.set(config, value, level))} />;
    case 'number':
      return <NumberField {...texts} min={spec.min} max={spec.max} step={spec.step} value={spec.get(config, level)} onChange={(value) => setConfig(spec.set(config, value, level), kind)} />;
    case 'choice': {
      const options = spec.options.map(({ value, label }) => ({ value, label: t(label) }));
      const set = (value: string) => setConfig(spec.set(config, value, level));
      // The choice that makes it another game deserves room. The others are details.
      if (spec.level || spec.advanced) return <SelectField {...texts} value={spec.get(config, level)} onChange={set} options={options} />;
      return <RadioCards {...texts} value={spec.get(config, level)} onChange={set} options={options} />;
    }
    case 'lines':
      return <LinesField {...texts} lines={spec.lines} letters={spec.letters} placeholder={t(spec.example)} value={spec.get(config, level)} onChange={(value) => setConfig(spec.set(config, value, level), kind)} />;
    case 'multi': {
      const chosen = spec.get(config, level);
      return (
        <Field group {...texts}>
          <div className="ed-chips">
            {spec.options.map(({ value, label }) => (
              <Chip
                key={value}
                label={t(label)}
                selected={chosen.includes(value)}
                onSelect={() => setConfig(spec.set(config, chosen.includes(value) ? chosen.filter((one) => one !== value) : [...chosen, value], level))}
              />
            ))}
          </div>
        </Field>
      );
    }
  }
}
