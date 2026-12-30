import { useEffect, useRef, useState } from 'react';
import { Mascot } from '@zero1/art';
import { LANG_INFO, LANGS, type Lang, type Profile } from '@zero1/core';
import { LocaleProvider, useLocale, useT } from '@zero1/i18n';
import { useApp, useSettings } from '@zero1/runtime';
import { SpeechBubble, ToyButton, type ToyColor } from '@zero1/ui';
import { useSpeak } from '../../app/sound.ts';
import { CompanionPicker } from '../../parts/CompanionPicker.tsx';
import { K as PLAYERS } from '../players/strings.ts';
import { K } from './strings.ts';

const PAINT: Record<Lang, ToyColor> = { en: 'blue', fr: 'coral', ar: 'leaf' };

/** Time to see and hear the answer before the next question comes. */
const ANSWER = 1100;

/** The first start: which language, and who comes along. Nothing else is asked. */
export function Welcome({ player, onDone }: { player: Profile | null; onDone(): void }) {
  const [step, setStep] = useState<'language' | 'companion'>('language');
  return step === 'language' ? <ChooseLanguage onDone={() => setStep('companion')} /> : <ChooseCompanion player={player} onBack={() => setStep('language')} onDone={onDone} />;
}

const Hello = () => <strong>{useT()(K.hello)}</strong>;

function ChooseLanguage({ onDone }: { onDone(): void }) {
  const { audio, settings } = useApp();
  const { t } = useLocale();
  const lang = useSettings((all) => all.lang);
  const [chosen, setChosen] = useState<Lang | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const greet = (id: Lang) => void audio.say(K.hello[id], id);
  const choose = (id: Lang) => {
    clearTimeout(timer.current);
    audio.sfx('pick');
    settings.update({ lang: id });
    setChosen(id);
    greet(id);
    timer.current = window.setTimeout(onDone, ANSWER);
  };
  return (
    <>
      <div className="home-at welcome-friend welcome-zero">
        <Mascot who="zero" expression={chosen ? 'celebrating' : 'waving'} />
      </div>
      <div className="home-at welcome-friend welcome-one">
        <Mascot who="one" expression={chosen ? 'celebrating' : 'happy'} flip />
      </div>
      <div className="home-at welcome-languages" role="group" aria-label={t(K.language)}>
        {LANGS.map((id) => (
          <ToyButton
            key={id}
            color={PAINT[id]}
            sound={null}
            lang={id}
            dir={LANG_INFO[id].dir}
            className="welcome-language"
            data-usual={(!chosen && id === lang) || undefined}
            data-chosen={id === chosen || undefined}
            onClick={() => choose(id)}
          >
            <LocaleProvider lang={id}>
              <Hello />
            </LocaleProvider>
            {LANG_INFO[id].nativeName}
          </ToyButton>
        ))}
      </div>
    </>
  );
}

function ChooseCompanion({ player, onBack, onDone }: { player: Profile | null; onBack(): void; onDone(): void }) {
  const app = useApp();
  const { t } = useLocale();
  const speak = useSpeak();
  const [companion, setCompanion] = useState(player?.companion ?? 'zero');
  useEffect(() => void speak(PLAYERS.friend), [speak]);

  const finish = () => {
    app.audio.sfx('win');
    if (player) app.profiles.update(player.id, { companion }).catch((error: unknown) => console.error('The companion could not be saved.', error));
    onDone();
  };
  return (
    <section className="home-at welcome-companion">
      <SpeechBubble tail="none" className="welcome-ask">
        {t(PLAYERS.friend)}
      </SpeechBubble>
      <CompanionPicker value={companion} onChange={setCompanion} className="welcome-picker" />
      <div className="welcome-actions">
        <ToyButton color="white" icon="language" onClick={onBack}>
          {t(K.otherLanguage)}
        </ToyButton>
        <ToyButton color="coral" size="lg" icon="play" sound={null} onClick={finish}>
          {t(PLAYERS.done)}
        </ToyButton>
      </div>
    </section>
  );
}
