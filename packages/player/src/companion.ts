// What the companion says, shows and feels. There is one voice for the whole game: the
// companion's lines are never cut off by the game, whose own words wait for their turn.
import type { Expression, FileRef, Lang, LocalizedText } from '@zero1/core';
import type { AudioEngine, SpokenBy } from '@zero1/audio';
import { createStore, type StoreApi } from 'zustand/vanilla';

export interface CompanionState {
  /** What the bubble says now. Null while there is nothing special, so the bubble shows the instruction. */
  line: LocalizedText | null;
  expression: Expression;
  /** Moves the mouth. */
  talking: boolean;
}

export interface Line {
  text: LocalizedText;
  expression?: Expression;
  /** A recorded voice, preferred over the voice of the device. */
  recording?: FileRef | null;
  /** How long the line stays at least. By default, as long as it takes to read it. */
  holdMs?: number;
  /** Asked when its turn comes after another line. Nobody has to hear what is done by then. */
  isLate?(): boolean;
}

export interface Companion extends StoreApi<CompanionState> {
  /**
   * Says a line, or several one after the other, and resolves when they are over. Newer ones take their place,
   * and then it resolves with false. The words of the game wait for the last of them.
   */
  tell(...lines: readonly Line[]): Promise<boolean>;
  /** Shows a feeling for a moment, without words. */
  react(expression: Expression, ms?: number): void;
  /**
   * Words of the game itself, such as "Where is the cow?". While the companion talks they wait,
   * but only the newest ones: a row of names that nobody thinks of any more would be confusing.
   */
  say(text: string, recording?: FileRef | null): Promise<SpokenBy>;
  /** A sound of the game itself, such as an animal. It waits like words. False when nothing could be heard. */
  play(sound: FileRef): Promise<boolean>;
  /** Such a sound can be heard now. */
  isPlaying(): boolean;
  /** How often the game itself has wanted to say or play something until now. */
  wishes(): number;
  /** A menu opens, and now only the menu talks. Everybody else waits until the function that this returns is called. */
  hold(): () => void;
  /** Stops talking and forgets the line, for example when a round ends early. */
  quiet(): void;
}

export interface CompanionOptions {
  audio: Pick<AudioEngine, 'say' | 'playUrl' | 'stopVoice'>;
  lang: Lang;
  /** The words for the voice, with all vowel marks. */
  spoken(text: LocalizedText): string;
  urlOf(file: FileRef): Promise<string>;
}

/** Time a grown-up needs to read a text to a child. */
export const readingTime = (text: string) => Math.min(7000, 1100 + text.length * 50);
const REST: Pick<CompanionState, 'line' | 'expression' | 'talking'> = { line: null, expression: 'idle', talking: false };
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createCompanion({ audio, lang, spoken, urlOf }: CompanionOptions): Companion {
  const store = createStore<CompanionState>(() => REST);
  /** The numbers of the newest line, and of the newest words of the game. Older ones have nothing to say any more. */
  let newest = 0;
  let wish = 0;
  /** Is over when the companion has stopped talking. */
  let telling: Promise<unknown> | null = null;
  /** Is over when the last menu has closed. */
  let menu: Promise<void> | null = null;
  let menus = 0;
  let closeMenu = () => {};
  let sounds = 0;
  let feeling: ReturnType<typeof setTimeout> | undefined;

  const find = (file: FileRef | null | undefined) => (file ? urlOf(file).catch(() => null) : Promise.resolve(null));

  /** Waits until the companion has finished, and then does it if nobody wants anything else by now. */
  async function inTurn<Heard>(file: FileRef | null | undefined, perform: (url: string | null) => Promise<Heard>, nothing: Heard): Promise<Heard> {
    const mine = ++wish;
    const url = await find(file);
    while (menu || telling) await (menu ?? telling);
    return mine === wish ? perform(url) : nothing;
  }

  return Object.assign(store, {
    async tell(...lines: readonly Line[]) {
      const mine = ++newest;
      const isNewest = () => mine === newest;
      clearTimeout(feeling);
      let enoughTime: Promise<void> | undefined;
      const speak = async () => {
        for (const { text, expression = 'explaining', recording, holdMs, isLate } of lines) {
          if (enoughTime) await enoughTime;
          if (!isNewest()) return;
          if (enoughTime && isLate?.()) continue;
          const words = spoken(text);
          store.setState({ line: text, expression, talking: false });
          enoughTime = wait(holdMs ?? readingTime(words));
          const url = await find(recording);
          while (menu) await menu;
          if (!isNewest()) return;
          store.setState({ talking: true });
          await audio.say(words, lang, { recording: url });
          if (!isNewest()) return;
          store.setState({ talking: false });
        }
      };
      await (telling = speak());
      if (!isNewest()) return false;
      telling = null;
      await enoughTime;
      if (!isNewest()) return false;
      store.setState(REST);
      return true;
    },
    react(expression: Expression, ms = 1600) {
      clearTimeout(feeling);
      store.setState({ expression });
      feeling = setTimeout(() => store.setState({ expression: store.getState().line ? 'explaining' : 'idle' }), ms);
    },
    say: (text: string, recording?: FileRef | null) => inTurn<SpokenBy>(recording, (url) => audio.say(text, lang, { recording: url }), 'none'),
    play: (sound: FileRef) =>
      inTurn(
        sound,
        async (url) => {
          if (url === null) return false;
          sounds++;
          return audio.playUrl(url).finally(() => sounds--);
        },
        false,
      ),
    isPlaying: () => sounds > 0,
    wishes: () => wish,
    hold() {
      let isOpen = true;
      if (menus++ === 0) menu = new Promise((resolve) => (closeMenu = resolve));
      return () => {
        if (!isOpen) return;
        isOpen = false;
        if (--menus > 0) return;
        menu = null;
        closeMenu();
      };
    },
    quiet() {
      newest++;
      wish++;
      telling = null;
      clearTimeout(feeling);
      audio.stopVoice();
      store.setState(REST);
    },
  });
}
