import type { ComponentType } from 'react';
import type {
  Catalog,
  Difficulty,
  EngineId,
  Expression,
  KeptPicture,
  Lang,
  Library,
  LocalizedText,
  Numerals,
  Resource,
  ResourceKind,
  Theme,
} from '@zero1/core';
import type { NoteOptions, SfxName, SpokenBy } from '@zero1/audio';

export type { KeptPicture };

/** What a stage knows about the world around it. Read-only. */
export interface StageEnv {
  lang: Lang;
  dir: 'ltr' | 'rtl';
  numerals: Numerals;
  difficulty: Difficulty;
  catalog: Catalog;
  resource(id: string): Resource | undefined;
  theme: Theme | null;
  /** A character that can act in the game, such as a robot on a board. Never the one who talks beside it. */
  friend: string;
  /** Bigger pieces for whiteboards. 1 is normal, up to 1.6. */
  scale: number;
  /** Animation speed. 1 is normal, 0.5 is half as fast. Divide durations by it. */
  speed: number;
  reducedMotion: boolean;
  /** Place pieces with two taps instead of dragging. Dragging must keep working too. */
  tapMode: boolean;
  /** Show the word under pictures. */
  showWords: boolean;
  /** How many hints were asked for in this round. React when it goes up. */
  hint: number;
  /** Show the right answer and ignore input. The player moves on by itself afterwards. */
  reveal: boolean;
  /** Ignore input: a menu is open, the solution is shown or the round is over. */
  paused: boolean;
  /** A menu lies above the game. Everything stands still and is silent, also a shown solution, and goes on afterwards. */
  held: boolean;
  /** A teacher has said in other words what to do, and the same for every round. Nobody has heard what the sentence of the engine tells about this one. */
  ownWords: boolean;
}

export interface AttemptReport {
  /**
   * Which question this answers, unique within the round: an item id, a basket
   * item, a gap. The first report per question decides "right first time".
   */
  question: string;
  correct: boolean;
  /** The resource being learned, so the app can offer revision. */
  resourceId?: string;
  /** Only counts: no sound, and no remark of the friend. For games that report several questions at once, or say themselves how it went. */
  quiet?: boolean;
}

/** What a stage can do. The player supplies it. */
export interface StageApi {
  attempt(report: AttemptReport): void;
  /** Everything in this round is right. Only needed when there is still something to hear or to see before `complete()`: whoever leaves until then has solved it. */
  markSolved(): void;
  /** The round is solved. The player celebrates and shows the next one. */
  complete(): void;
  say(text: LocalizedText | string): Promise<SpokenBy>;
  /** A second question in the same round. The friend says it, and it stands in the bubble until the round is over, so that it can be heard and read again. */
  ask(question: LocalizedText): void;
  /** Speaks the name of a resource, from its recording when there is one. */
  sayResource(resource: Resource): Promise<SpokenBy>;
  /** Plays the resource's own sound. Resolves to false when it has none, or when nothing could be heard. */
  playSound(resource: Resource): Promise<boolean>;
  sfx(name: SfxName): void;
  /** Plays one note of an instrument: 60 is middle C, 72 the C above it. */
  note(pitch: number, options?: NoteOptions): void;
  /** A small burst of stars on top of an element. */
  sparkle(target: Element | null): void;
  /** Lets the companion react. */
  mascot(expression: Expression, ms?: number): void;
  /** Tells screen readers what just happened. */
  announce(text: string): void;
  /**
   * Puts something that the child has made into the album: call it before `complete()`, and only
   * when somebody has really painted. Where nobody plays for themselves, nothing is kept. Also takes
   * a picture that is still made into a file: when that fails, the player says that it is not in the album.
   */
  keep(picture: KeptPicture | Promise<KeptPicture>): void;
}

export interface StageProps<Config = any, Round = any> {
  config: Config;
  round: Round;
  roundIndex: number;
  roundCount: number;
  env: StageEnv;
  api: StageApi;
}

/** Printable version of the activity. Rendered in plain black and white friendly markup. */
export interface WorksheetProps<Config = any, Round = any> {
  config: Config;
  rounds: Round[];
  env: Pick<StageEnv, 'lang' | 'dir' | 'numerals' | 'difficulty' | 'catalog' | 'resource'>;
  /** Render the solution, for the teacher's copy. */
  answers: boolean;
}

export interface PickRequest {
  title: LocalizedText;
  kinds: ResourceKind[];
  min?: number;
  max: number;
  selected?: string[];
}

/** For engines whose content is more than lists of pictures, such as baskets or a robot map. */
export interface ContentEditorProps<Config = any> {
  config: Config;
  /** Changes of the same `kind` in a row become one step for "Undo", such as the letters of a name or one stroke on a map. */
  onChange(config: Config, kind?: string): void;
  library: Library;
  /** Language of the studio interface. */
  lang: Lang;
  /** Language whose texts are being edited. */
  contentLang: Lang;
  difficulty: Difficulty;
  /** Opens the visual resource picker. Resolves to null when cancelled. */
  pick(request: PickRequest): Promise<string[] | null>;
}

/** The visible half of an engine. */
export interface EngineView<Config = any, Round = any> {
  engineId: EngineId;
  Stage: ComponentType<StageProps<Config, Round>>;
  /** Missing when the engine's `printable` always answers no. */
  Worksheet?: ComponentType<WorksheetProps<Config, Round>>;
  ContentEditor?: ComponentType<ContentEditorProps<Config>>;
}
