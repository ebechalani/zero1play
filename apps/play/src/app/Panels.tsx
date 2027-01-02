import { useRef, useState, type ReactNode } from 'react';
import { LANG_INFO, LANGS, type Lang, type Numerals } from '@zero1/core';
import { useCanSpeak } from '@zero1/audio';
import { canDrawVowelMarks, defineStrings, useLocale, useT, type Translatable } from '@zero1/i18n';
import { TEXT_SIZES, useApp, useSettings, type Settings } from '@zero1/runtime';
import { KidDialog, Segmented, Slider, Toggle, ToyButton } from '@zero1/ui';
import { usePanel, type PanelId } from './navigation.ts';
import './panels.css';

const P = defineStrings('panels', {
  language: { en: 'Language', fr: 'Langue', ar: 'اَللُّغَة' },
  playIn: { en: 'Play games in', fr: 'Langue des jeux', ar: 'لُغَةُ الْأَلْعَاب' },
  same: { en: 'The same language', fr: 'La même langue', ar: 'اَللُّغَةُ نَفْسُهَا' },
  numbers: { en: 'Numbers', fr: 'Chiffres', ar: 'اَلْأَرْقَام' },
  vowels: { en: 'Show vowel marks', fr: 'Afficher les voyelles', ar: 'إِظْهَارُ التَّشْكِيل' },
  noVoice: {
    en: 'This device has no voice for this language. The words are always written. Most devices can add a voice in their settings.',
    fr: 'Cet appareil n’a pas de voix dans cette langue. Les mots sont toujours écrits. Sur la plupart des appareils, on peut ajouter une voix dans les réglages.',
    ar: 'لَا يُوجَدُ صَوْتٌ لِهٰذِهِ اللُّغَةِ عَلَى هٰذَا الْجِهَاز. اَلْكَلِمَاتُ مَكْتُوبَةٌ دَائِمًا. يُمْكِنُ إِضَافَةُ صَوْتٍ مِنْ إِعْدَادَاتِ مُعْظَمِ الْأَجْهِزَة.',
  },
  sound: { en: 'Sound', fr: 'Son', ar: 'اَلصَّوْت' },
  soundOn: { en: 'Sound on', fr: 'Son activé', ar: 'اَلصَّوْتُ يَعْمَل' },
  effects: { en: 'Sounds', fr: 'Bruitages', ar: 'اَلْأَصْوَات' },
  music: { en: 'Music', fr: 'Musique', ar: 'اَلْمُوسِيقَى' },
  voice: { en: 'Voice', fr: 'Voix', ar: 'صَوْتُ الْقِرَاءَة' },
  voiceRate: { en: 'Speed of the voice', fr: 'Vitesse de la voix', ar: 'سُرْعَةُ الْقِرَاءَة' },
  hello: { en: 'Hello! I am Zero.', fr: 'Bonjour ! Je suis Zéro.', ar: 'مَرْحَبًا! أَنَا زِيرُو.' },
  access: { en: 'See, hear, move', fr: 'Voir, entendre, bouger', ar: 'اَلرُّؤْيَةُ وَالسَّمْعُ وَالْحَرَكَة' },
  textSize: { en: 'Text size', fr: 'Taille du texte', ar: 'حَجْمُ الْكِتَابَة' },
  contrast: { en: 'Stronger contrast', fr: 'Contraste renforcé', ar: 'تَبَايُنٌ أَقْوَى' },
  font: { en: 'Font for dyslexia', fr: 'Police pour la dyslexie', ar: 'خَطٌّ لِعُسْرِ الْقِرَاءَة' },
  fontHelp: { en: 'For English and French', fr: 'Pour l’anglais et le français', ar: 'لِلْإِنْكِلِيزِيَّةِ وَالْفَرَنْسِيَّة' },
  calm: { en: 'Less movement', fr: 'Moins de mouvements', ar: 'حَرَكَةٌ أَقَلّ' },
  taps: { en: 'Tap instead of drag', fr: 'Toucher au lieu de glisser', ar: 'اَللَّمْسُ بَدَلَ السَّحْب' },
  tapsHelp: {
    en: 'Tap a thing, then tap its place.',
    fr: 'Toucher un objet, puis sa place.',
    ar: 'نَلْمِسُ الشَّيْءَ، ثُمَّ نَلْمِسُ مَكَانَه.',
  },
  words: { en: 'Words under pictures', fr: 'Mots sous les images', ar: 'كَلِمَاتٌ تَحْتَ الصُّوَر' },
  speed: { en: 'Speed of the games', fr: 'Vitesse des jeux', ar: 'سُرْعَةُ الْأَلْعَاب' },
  slow: { en: 'Calm', fr: 'Calme', ar: 'هَادِئَة' },
  usual: { en: 'Usual', fr: 'Normale', ar: 'عَادِيَّة' },
  done: { en: 'Done', fr: 'Terminé', ar: 'تَمّ' },
});

/** Language, sound and accessibility: open over any screen and work at once. */
export function Panels() {
  const { panel, close } = usePanel();
  const t = useT();
  // The dialog keeps its content while it closes.
  const [shown, setShown] = useState<PanelId>('language');
  if (panel && panel !== shown) setShown(panel);
  const { title, content } = PANELS[shown];
  return (
    <KidDialog
      open={panel !== null}
      onClose={close}
      title={t(title)}
      size="lg"
      actions={
        <ToyButton color="leaf" size="lg" icon="check" onClick={close}>
          {t(P.done)}
        </ToyButton>
      }
    >
      <div className="panel">{content}</div>
    </KidDialog>
  );
}

const PANELS: Record<PanelId, { title: Translatable; content: ReactNode }> = {
  language: { title: P.language, content: <Language /> },
  sound: { title: P.sound, content: <Sound /> },
  accessibility: { title: P.access, content: <Accessibility /> },
};

const all = (settings: Settings) => settings;
const useUpdate = () => {
  const { settings } = useApp();
  return (patch: Partial<Settings>) => settings.update(patch);
};

/** Each language says its own name in its own letters, so nobody needs to read another one. */
const HELLO: Record<Lang, string> = { en: 'Hello', fr: 'Bonjour', ar: 'مرحبا' };

function Language() {
  const t = useT();
  const update = useUpdate();
  const { lang, playLang, numerals, tashkeel } = useSettings(all);
  const playing = playLang ?? lang;
  const canSpeak = useCanSpeak(playing);
  return (
    <>
      <div className="panel-languages" role="group" aria-label={t(P.language)}>
        {LANGS.map((id) => (
          <button key={id} type="button" lang={id} dir={LANG_INFO[id].dir} aria-pressed={id === lang} onClick={() => update({ lang: id })}>
            <span aria-hidden>{HELLO[id]}</span>
            {LANG_INFO[id].nativeName}
          </button>
        ))}
      </div>
      <Segmented
        long
        label={t(P.playIn)}
        value={playLang ?? 'same'}
        onChange={(value) => update({ playLang: value === 'same' ? null : value })}
        options={[{ value: 'same' as const, label: t(P.same) }, ...LANGS.map((id) => ({ value: id, label: LANG_INFO[id].nativeName }))]}
        help={canSpeak ? undefined : t(P.noVoice)}
      />
      {playing === 'ar' || lang === 'ar' ? (
        <>
          <Segmented<Numerals>
            label={t(P.numbers)}
            value={numerals}
            onChange={(value) => update({ numerals: value })}
            options={[
              { value: 'western', label: '1 2 3' },
              // The sign in front says that it is read from the right. Browsers do not agree on that for digits alone.
              { value: 'arabic', label: '\u200F١ ٢ ٣' },
            ]}
          />
          {canDrawVowelMarks() && <Toggle row label={t(P.vowels)} checked={tashkeel} onChange={(value) => update({ tashkeel: value })} />}
        </>
      ) : null}
    </>
  );
}

const percent = (value: number) => `${Math.round(value * 100)} %`;
const VOLUME = { min: 0, max: 1, step: 0.05, format: percent };

function Sound() {
  const { t, spoken } = useLocale();
  const { audio } = useApp();
  const update = useUpdate();
  const { muted, effects, music, voice, voiceRate, lang } = useSettings(all);
  const canSpeak = useCanSpeak(lang);
  const listen = () => void audio.say(spoken(P.hello), lang);
  // What the new volume sounds like says more than a number.
  const timer = useRef(0);
  const soon = (play: () => void) => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(play, 250);
  };
  const hear = () => soon(() => audio.sfx('correct'));
  return (
    <>
      <Toggle
        row
        label={t(P.soundOn)}
        checked={!muted}
        onChange={(on) => {
          update({ muted: !on });
          if (on) hear();
        }}
      />
      <div className="panel-sliders">
        <Slider
          label={t(P.effects)}
          value={effects}
          onChange={(value) => {
            update({ effects: value });
            hear();
          }}
          {...VOLUME}
          disabled={muted}
        />
        <Slider label={t(P.music)} value={music} onChange={(value) => update({ music: value })} {...VOLUME} disabled={muted} />
        <Slider
          label={t(P.voice)}
          value={voice}
          onChange={(value) => {
            update({ voice: value });
            soon(listen);
          }}
          {...VOLUME}
          disabled={muted}
        />
        {canSpeak && (
          <Slider
            label={t(P.voiceRate)}
            value={voiceRate}
            onChange={(value) => {
              update({ voiceRate: value });
              soon(listen);
            }}
            min={0.6}
            max={1.2}
            step={0.1}
            dots
            format={percent}
            disabled={muted}
          />
        )}
      </div>
      {canSpeak ? (
        <ToyButton color="turquoise" icon="sound" onClick={listen} disabled={muted}>
          {t(P.hello)}
        </ToyButton>
      ) : (
        <p className="panel-note">{t(P.noVoice)}</p>
      )}
    </>
  );
}

function Accessibility() {
  const t = useT();
  const update = useUpdate();
  const { textSize, highContrast, dyslexicFont, motion, tapMode, showWords, speed } = useSettings(all);
  return (
    <>
      <Segmented
        label={t(P.textSize)}
        value={String(textSize)}
        onChange={(value) => update({ textSize: Number(value) })}
        options={TEXT_SIZES.map((size, index) => ({ value: String(size), label: ['A', 'A+', 'A++', 'A+++'][index] }))}
      />
      <Toggle row label={t(P.contrast)} checked={highContrast} onChange={(value) => update({ highContrast: value })} />
      <Toggle row label={t(P.font)} help={t(P.fontHelp)} checked={dyslexicFont} onChange={(value) => update({ dyslexicFont: value })} />
      <Toggle row label={t(P.calm)} checked={motion === 'reduced'} onChange={(value) => update({ motion: value ? 'reduced' : 'system' })} />
      <Toggle row label={t(P.taps)} help={t(P.tapsHelp)} checked={tapMode} onChange={(value) => update({ tapMode: value })} />
      <Toggle row label={t(P.words)} checked={showWords} onChange={(value) => update({ showWords: value })} />
      <Slider
        label={t(P.speed)}
        value={speed}
        onChange={(value) => update({ speed: value })}
        min={0.5}
        max={1.25}
        step={0.25}
        dots
        format={(value) => (value === 1 ? t(P.usual) : percent(value))}
        ends={[t(P.slow), t(P.usual)]}
      />
    </>
  );
}
