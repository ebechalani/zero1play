import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mascot, type IconName } from '@zero1/art';
import { LANG_INFO, LANGS, type Lang } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Badge, Button, Panel, RadioCards, Slider, TextField, Toggle, type Tone } from '@zero1/ui';
import { Frame } from '@zero1/ui/demo/frame.tsx';
import {
  AudioProvider,
  createRecorder,
  MUSIC_TRACKS,
  RecorderError,
  SFX_NAMES,
  useAudio,
  useCanSpeak,
  useSpeaking,
  type AudioSettings,
  type MusicTrack,
  type RecorderErrorCode,
  type Recording,
  type SfxName,
  type SpokenBy,
} from '../index.ts';
import { arrangementFor } from '../music/arrangement.ts';
import { PROBLEMS, SAMPLES, T, TRACK_NAMES } from './texts.ts';

const EFFECT_ICONS: Record<SfxName, IconName> = {
  tap: 'tap', pick: 'drag', drop: 'import', flip: 'duplicate', correct: 'check', retry: 'restart', round: 'finish', win: 'trophy', star: 'star',
  whoosh: 'skip', step: 'step-forward', turn: 'turn-right', bump: 'warning', collect: 'gift', unlock: 'unlock', hint: 'hint', open: 'folder', close: 'close', count: 'plus',
};

/** Every effect and every piece of music, with the sliders of the settings. */
export function Sounds() {
  return (
    <AudioProvider>
      <Frame>
        <div className="mx-auto grid max-w-6xl items-start gap-6 lg:grid-cols-[20rem_1fr]">
          <Volumes />
          <div className="grid gap-6">
            <Effects />
            <Music />
          </div>
        </div>
      </Frame>
    </AudioProvider>
  );
}

function Volumes() {
  const { t, n } = useLocale();
  const audio = useAudio();
  const [settings, setSettings] = useState(audio.settings);
  const change = (next: Partial<AudioSettings>) => {
    audio.update(next);
    setSettings(audio.settings);
  };
  const percent = (value: number) => `${n(Math.round(value * 100))}%`;
  return (
    <Panel title={t(T.volume)} className="lg:sticky lg:top-6">
      <div className="grid gap-5">
        <Toggle row label={t(T.sound)} checked={!settings.muted} onChange={(on) => change({ muted: !on })} />
        {(['effects', 'music', 'voice'] as const).map((name) => (
          <Slider key={name} label={t(T[name])} min={0} max={1} step={0.05} value={settings[name]} format={percent} onChange={(value) => change({ [name]: value })} />
        ))}
        <Slider label={t(T.speed)} min={0.6} max={1.2} step={0.1} value={settings.voiceRate} format={percent} ends={[t(T.slow), t(T.fast)]} onChange={(voiceRate) => change({ voiceRate })} />
      </div>
    </Panel>
  );
}

function Effects() {
  const { t } = useLocale();
  const audio = useAudio();
  return (
    <Panel title={t(T.effects)} description={t(T.countHint)}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {SFX_NAMES.map((name) => (
          <Button key={name} icon={EFFECT_ICONS[name]} onClick={() => audio.sfx(name)}>
            <span lang="en" dir="ltr">
              {name}
            </span>
          </Button>
        ))}
      </div>
    </Panel>
  );
}

function Music() {
  const { t, n } = useLocale();
  const audio = useAudio();
  const [track, setTrack] = useState<MusicTrack | 'none'>('none');
  const play = (next: MusicTrack | 'none') => {
    setTrack(next);
    audio.music(next === 'none' ? null : next);
  };
  useEffect(() => () => audio.music(null), [audio]);
  return (
    <Panel title={t(T.music)}>
      <RadioCards<MusicTrack | 'none'>
        label={t(T.music)}
        hideLabel
        columns={3}
        value={track}
        onChange={play}
        options={[
          { value: 'none', label: t(T.silence), icon: 'sound-off' },
          ...MUSIC_TRACKS.map((name) => ({
            value: name,
            label: t(TRACK_NAMES[name]),
            icon: 'music' as const,
            description: t(T.tempo, { count: n(arrangementFor(name).tempo) }),
          })),
        ]}
      />
    </Panel>
  );
}

/** Reading aloud in three languages, and the recorder. */
export function Voices() {
  return (
    <AudioProvider>
      <Frame>
        <div className="mx-auto grid max-w-5xl gap-6">
          <Reader />
          <VoiceRecorder />
        </div>
      </Frame>
    </AudioProvider>
  );
}

function Reader() {
  const { t } = useLocale();
  const speaking = useSpeaking();
  return (
    <Panel title={t(T.readAloud)}>
      <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
        <Mascot who="zero" expression={speaking ? 'explaining' : 'idle'} talking={speaking} className="w-32 shrink-0 md:mt-4 md:w-44" />
        <div className="grid w-full min-w-0 gap-6">
          {LANGS.map((lang) => (
            <Line key={lang} lang={lang} />
          ))}
        </div>
      </div>
    </Panel>
  );
}

const OUTCOMES: Record<SpokenBy, Tone> = { device: 'leaf', recording: 'blue', none: 'coral' };

function Line({ lang }: { lang: Lang }) {
  const { t } = useLocale();
  const audio = useAudio();
  const canSpeak = useCanSpeak(lang);
  const [words, setWords] = useState(SAMPLES[lang]);
  const [state, setState] = useState<SpokenBy | 'speaking' | null>(null);
  const read = async () => {
    setState('speaking');
    setState(await audio.say(words, lang));
  };
  return (
    <div className="grid gap-3">
      <TextField label={LANG_INFO[lang].nativeName} lang={lang} dir={LANG_INFO[lang].dir} value={words} onChange={setWords} />
      <div className="flex flex-wrap items-center gap-3">
        {state === 'speaking' ? (
          <Button icon="stop" onClick={() => audio.stopVoice()}>
            {t(T.stop)}
          </Button>
        ) : (
          <Button icon="sound" onClick={() => void read()}>
            {t(T.read)}
          </Button>
        )}
        <Badge tone={canSpeak ? 'neutral' : 'orange'} icon={canSpeak ? 'voice' : 'sound-off'}>
          {t(canSpeak ? T.hasVoice : T.noVoice)}
        </Badge>
        {state && state !== 'speaking' && <Badge tone={OUTCOMES[state]}>{t(T[state])}</Badge>}
      </div>
    </div>
  );
}

function VoiceRecorder() {
  const { t, lang } = useLocale();
  const audio = useAudio();
  const [phase, setPhase] = useState<'idle' | 'recording' | 'done'>('idle');
  const [problem, setProblem] = useState<RecorderErrorCode | null>(null);
  const [recording, setRecording] = useState<Recording | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [time, setTime] = useState(0);

  const fail = useCallback((error: unknown) => {
    setPhase('idle');
    setProblem(error instanceof RecorderError ? error.code : 'unsupported');
  }, []);
  const finishing = useRef(() => {});
  const recorder = useMemo(() => createRecorder({ onEnded: () => finishing.current() }), []);
  const finish = useCallback(async () => {
    try {
      setRecording(await recorder.stop());
      setPhase('done');
    } catch (error) {
      fail(error);
    }
  }, [recorder, fail]);
  finishing.current = () => void finish();
  useEffect(() => () => recorder.cancel(), [recorder]);

  useEffect(() => {
    if (!recording) return;
    const address = URL.createObjectURL(new Blob([recording.bytes], { type: recording.mime }));
    setUrl(address);
    return () => URL.revokeObjectURL(address);
  }, [recording]);

  useEffect(() => {
    if (phase !== 'recording') return;
    const timer = setInterval(() => setTime(recorder.elapsedMs), 100);
    return () => clearInterval(timer);
  }, [phase, recorder]);

  const start = async () => {
    setProblem(null);
    setRecording(null);
    setTime(0);
    try {
      await recorder.start();
      setPhase('recording');
    } catch (error) {
      fail(error);
    }
  };
  const cancel = () => {
    recorder.cancel();
    setPhase('idle');
    setTime(0);
  };

  const shown = phase === 'done' && recording ? recording.durationMs : time;
  const digits = new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1, numberingSystem: 'latn' });
  return (
    <Panel title={t(T.recorder)} description={t(T.recorderHelp)}>
      <div className="grid gap-5">
        <div className="flex items-center gap-5 rounded-panel bg-mist px-5 py-4">
          <Meter label={t(T.level)} read={() => recorder.level} active={phase === 'recording'} blank={phase === 'idle'} />
          <output className="w-20 shrink-0 text-end font-display text-2xl tabular-nums">{t(T.seconds, { count: digits.format(shown / 1000) })}</output>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {phase === 'recording' ? (
            <>
              <Button variant="primary" icon="stop" onClick={() => void finish()}>
                {t(T.finish)}
              </Button>
              <Button variant="quiet" onClick={cancel}>
                {t(T.cancel)}
              </Button>
            </>
          ) : (
            <Button variant={phase === 'done' ? 'secondary' : 'primary'} icon="record" onClick={() => void start()}>
              {t(T.record)}
            </Button>
          )}
          {phase === 'done' && recording && url && (
            <>
              <Button variant="primary" icon="play" onClick={() => void audio.playUrl(url)}>
                {t(T.listen)}
              </Button>
              <span className="text-sm text-ink-3" dir="ltr">
                {recording.mime}, {Math.round(recording.bytes.length / 1024)} KB
              </span>
            </>
          )}
          {problem && (
            <Badge tone="coral" icon="error">
              {t(PROBLEMS[problem])}
            </Badge>
          )}
        </div>
      </div>
    </Panel>
  );
}

const ONES = 48;
/** The last seconds of a voice as a row of Ones, the newest at the end. It stands still when the recording is over. */
function Meter({ label, read, active, blank }: { label: string; read(): number; active: boolean; blank: boolean }) {
  const row = useRef<HTMLDivElement>(null);
  const reading = useRef(read);
  reading.current = read;

  useEffect(() => {
    if (!row.current || (!active && !blank)) return;
    const ones = [...row.current.children] as HTMLElement[];
    const history = ones.map(() => 0);
    const show = () => ones.forEach((one, i) => (one.style.height = `${100 * history[i]}%`));
    show();
    if (!active) return;
    let last = 0;
    let frame = requestAnimationFrame(function draw(now) {
      frame = requestAnimationFrame(draw);
      if (now - last < 60) return;
      last = now;
      history.push(reading.current());
      history.shift();
      show();
    });
    return () => cancelAnimationFrame(frame);
  }, [active, blank]);

  return (
    <div ref={row} role="img" aria-label={label} className="flex h-14 min-w-0 flex-1 items-center justify-between overflow-hidden">
      {Array.from({ length: ONES }, (_, i) => (
        <span key={i} className={`min-h-1.5 w-1.5 shrink-0 rounded-full max-sm:not-nth-[3n]:hidden ${active ? 'bg-coral' : blank ? 'bg-slate' : 'bg-blue'}`} />
      ))}
    </div>
  );
}
