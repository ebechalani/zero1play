// The whole app in a pretend browser, on a pretend computer with a pretend internet. Used by tests only.
import { cleanup, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { assert, vi } from 'vitest';
import { createWorld, type Computer } from '@zero1/runtime/test-kit.ts';
import type { FileToSave, OpenedFile, Settings, Zero1App } from '@zero1/runtime';
import { App } from './app/App.tsx';
import { lockTeacherTools } from './app/TeacherGate.tsx';

export * from '@zero1/runtime/test-kit.ts';

// The whole page as HTML would bury the message. What a person reads there says more.
configure({ getElementError: (message) => new Error(`${message?.split('\n')[0]}\nAt ${location.hash}: ${document.body.textContent.slice(0, 700)}`) });

// The pretend browser does not know which animations run on a page.
document.getAnimations ??= () => [];
// A browser says nothing when somebody stops an animation. The pretend one complains until somebody listens.
const { cancel } = Animation.prototype;
Animation.prototype.cancel = function () {
  this.finished.catch(() => {});
  cancel.call(this);
};

export interface OpenedApp {
  app: Zero1App;
  computer: Computer;
  /** Every file that somebody saved, in order. */
  saved: FileToSave[];
  /** Everything that was read aloud, and what a voice from the internet would have said. */
  heard: { text: string; byStranger: string }[];
  /** What somebody will choose the next time the app asks for files. */
  choose(files: OpenedFile[]): void;
  /** Files that arrive from outside, such as a double click. */
  arrive(files: OpenedFile[]): Promise<void>;
  go(path: string): void;
}

export interface OpenOptions {
  computer?: Computer;
  settings?: Partial<Settings>;
  /** Runs before the first screen is shown. */
  prepare?: (app: Zero1App) => Promise<unknown>;
}

/** Starts the app and opens a screen. Call it again with the same computer to start it once more. */
export async function openApp(path: string, { computer, settings, prepare }: OpenOptions = {}): Promise<OpenedApp> {
  cleanup();
  lockTeacherTools();
  const machine = computer ?? (await createWorld()).computer();
  const app = await machine.start();
  app.settings.update({ welcomed: true, lang: 'en', ...settings });
  const saved: FileToSave[] = [];
  let chosen: OpenedFile[] = [];
  let listener: ((files: OpenedFile[]) => void) | null = null;
  Object.assign(app.platform, {
    saveFile: async (file: FileToSave) => {
      saved.push(file);
      return 'saved';
    },
    pickFiles: async () => chosen,
    onFilesOpened: (receive: (files: OpenedFile[]) => void) => {
      listener = receive;
      return () => (listener = null);
    },
  });
  const heard: OpenedApp['heard'] = [];
  const { say } = app.audio;
  app.audio.say = (text, lang, options) => {
    const byStranger = options?.toStrangers ?? text;
    if (app.profiles.getState().profiles.some(({ name }) => name && byStranger.includes(name))) {
      throw new Error(`A voice from the internet would learn the name of a child: "${byStranger}"`);
    }
    heard.push({ text, byStranger });
    return say(text, lang, options);
  };
  await prepare?.(app);
  const go = (to: string) => {
    location.hash = `#${to}`;
    // Browsers say this as well when an address is typed. The pretend one does not.
    dispatchEvent(new PopStateEvent('popstate'));
  };
  go(path);
  render(<App app={app} />);
  const arrive = async (files: OpenedFile[]) => {
    await waitFor(() => assert(listener), PATIENT);
    listener!(files);
  };
  return { app, computer: machine, saved, heard, choose: (files) => (chosen = files), arrive, go };
}

/** Screens are loaded when they are first opened, which takes a while the first time. */
export const PATIENT = { timeout: 20_000 };
export const button = (name: string | RegExp, inside: HTMLElement = document.body) => within(inside).findByRole('button', { name }, PATIENT);
export const heading = (name: string | RegExp) => screen.findByRole('heading', { name }, PATIENT);
export const toast = (text: string | RegExp) => screen.findByText(text, undefined, PATIENT);

/** Games and paths are laid out only where there is room. */
export function giveRoom() {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1000);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
}
/** The cards of the game that is played. */
export const cards = () => [...document.querySelectorAll<HTMLButtonElement>('.mem-card')];
export const isOpen = (card: HTMLElement) => card.dataset.open !== undefined;
/** Turns the cards in pairs, without a single mistake. */
export async function findAllPairs() {
  await waitFor(() => assert(cards().length > 0 && !cards().some(isOpen)), PATIENT);
  for (const key of cards().map((card) => card.dataset.card!).sort()) {
    await waitFor(() => {
      const card = cards().find((one) => one.dataset.card === key)!;
      if (!isOpen(card)) fireEvent.click(card);
      assert(isOpen(card));
    }, PATIENT);
  }
}
