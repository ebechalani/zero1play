import { useMemo, useRef, type ReactNode } from 'react';
import { Drawing, roomSvg } from '@zero1/art';
import { LANG_INFO, type Lang, type Reward } from '@zero1/core';
import { useStageSize } from '@zero1/engine-sdk';
import { LocaleProvider, useLocale } from '@zero1/i18n';
import { PresentPicture } from '@zero1/studio/editor/PresentField.tsx';
import { Plate, RoundButton, ToyButton } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { Stage } from '../themes/Stage.tsx';
import { ownText } from '../translations/texts.ts';
import { isOnMap } from '../worlds/games.ts';
import { howToEarn, WORDS } from './app-words.ts';
import { S } from './strings.ts';
import { useGoals } from './useGoals.ts';

/** The part of a screen on which the app shows it: on a computer, and on a phone when there is no more room than that. */
const SCREENS = {
  wide: { way: { width: 720, height: 132 }, won: { width: 720, height: 640 } },
  narrow: { way: { width: 390, height: 144 }, won: { width: 390, height: 720 } },
};

/** The reward as children meet it: first on its way to them, and then in their hands. */
export function Preview({ reward, lang }: { reward: Reward; lang: Lang }) {
  const { t } = useLocale();
  const place = useRef<HTMLDivElement>(null);
  const { width } = useStageSize(place);
  const isNarrow = width < 460;
  const { way, won } = SCREENS[isNarrow ? 'narrow' : 'wide'];
  return (
    <div className="stage-place" ref={place}>
      <div className="reward-stages">
        <figure>
          <figcaption>{t(S.awaited)}</figcaption>
          <Stage screen={way}>
            <InApp lang={lang} isNarrow={isNarrow}>
              <OnItsWay reward={reward} />
            </InApp>
          </Stage>
        </figure>
        <figure>
          <figcaption>{t(S.won)}</figcaption>
          <Stage screen={won}>
            <InApp lang={lang} isNarrow={isNarrow}>
              <Won reward={reward} />
            </InApp>
          </Stage>
        </figure>
      </div>
    </div>
  );
}

/** The language of the child, with vowel marks and with every text that was reworded. */
function InApp({ lang, isNarrow, children }: { lang: Lang; isNarrow: boolean; children: ReactNode }) {
  const reworded = useItems('translation');
  const overrides = useMemo(() => new Map(reworded.map((item) => [item.id, ownText(item)])), [reworded]);
  return (
    <LocaleProvider lang={lang} tashkeel overrides={overrides}>
      <div className="reward-screen" lang={lang} dir={LANG_INFO[lang].dir} data-narrow={isNarrow || undefined}>
        {children}
      </div>
    </LocaleProvider>
  );
}

/** Lies in the drawer of the room and has been asked how it gets here. The child is a part of the way there. */
function OnItsWay({ reward }: { reward: Reward }) {
  const locale = useLocale();
  const { t, n } = locale;
  const { content } = useGoals();
  const need = 'count' in reward.rule ? reward.rule.count : 1;
  const have = Math.floor(need * 0.4);
  const places = {
    worlds: content.worlds.filter(isOnMap).map(({ data }) => data),
    stories: content.missions.filter(({ status }) => status === 'published').map(({ data }) => data),
  };
  return (
    <div className="reward-drawer">
      <div className="reward-asked">
        <span className="awaited" data-print={reward.type === 'wallpaper' || reward.type === 'badge' || reward.image ? true : undefined}>
          <PresentPicture reward={reward} />
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" pathLength="100" />
            {have > 0 && <circle cx="50" cy="50" r="46" pathLength="100" strokeDasharray={`${(have / need) * 100} 100`} />}
          </svg>
        </span>
        <div className="how-to">
          <p className="how-to-name">
            {t(reward.name)}
            {need > 1 && <span className="how-far">{t(WORDS.howFar, { have: n(have), need: n(need) })}</span>}
          </p>
          <p>{howToEarn(reward.rule, need - have, locale, places)}</p>
        </div>
        <ToyButton color="yellow" iconEnd="forward" className="how-to-go">
          {t(WORDS.letsGo)}
        </ToyButton>
      </div>
    </div>
  );
}

/** The dialog of the app, see apps/play/src/parts/RewardDialog.tsx. */
function Won({ reward }: { reward: Reward }) {
  const { t } = useLocale();
  return (
    <div className="reward-won">
      <Drawing svg={roomSvg('sky')} />
      <div className="z1-kid-dialog" data-size="md">
        <Plate color="yellow" size="lg" className="z1-kid-title">
          {t(WORDS.title)}
        </Plate>
        <div className="z1-kid-body">
          <div className="reward">
            <span className="reward-picture">
              <PresentPicture reward={reward} />
            </span>
            <p className="reward-name">{t(reward.name)}</p>
            <p>{t(reward.description)}</p>
          </div>
          <div className="z1-kid-actions">
            <ToyButton size="lg" color="leaf" icon="check">
              {t(WORDS.hooray)}
            </ToyButton>
          </div>
        </div>
        <RoundButton icon="close" label="" color="coral" className="z1-kid-close" />
      </div>
    </div>
  );
}
