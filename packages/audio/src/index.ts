export * from './types.ts';
export { createAudioEngine, type AudioEngineOptions } from './engine.ts';
export { createSilentEngine } from './silent.ts';
export { DEFAULT_AUDIO_SETTINGS } from './settings.ts';
export { countRate } from './counting.ts';
export { MUSIC_TRACKS, type MusicTrack } from './music/arrangement.ts';
export { createRecorder, RecorderError, type Recorder, type RecorderErrorCode, type RecorderOptions, type Recording } from './recorder.ts';
export type { DeviceVoice, SpeechPlatform, Utterance, UtteranceEvents } from './voice/platform.ts';
export { AudioProvider, useAudio, useCanSpeak, useSpeaking } from './react.tsx';
