// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSignal } from './signal.ts';
import { detectPlatform } from './index.ts';
import type { OpenedFile, Platform } from './types.ts';

const text = (value: string) => new Uint8Array(new TextEncoder().encode(value));
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => vi.stubGlobal('matchMedia', () => ({ matches: false })));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('a signal', () => {
  it('tells only about changes, and lets listeners leave while it does', () => {
    const signal = createSignal(1);
    const heard: string[] = [];
    const leave = signal.subscribe(() => {
      heard.push(`first ${signal.now()}`);
      leave();
    });
    signal.subscribe(() => heard.push(`second ${signal.now()}`));
    signal.set(1);
    expect(heard).toEqual([]);
    signal.set(2);
    signal.set(3);
    expect(heard).toEqual(['first 2', 'second 2', 'second 3']);
  });
});

/** What a service worker goes through, played by hand. */
class FakeWorker extends EventTarget {
  state = 'installing';
  messages: unknown[] = [];
  postMessage(message: unknown) {
    this.messages.push(message);
  }
  become(state: string) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}
class FakeRegistration extends EventTarget {
  active: FakeWorker | null = null;
  waiting: FakeWorker | null = null;
  installing: FakeWorker | null = null;
  update = vi.fn(async () => {});
}
function installServiceWorker(workers: Partial<Pick<FakeRegistration, 'active' | 'waiting' | 'installing'>>, isControlled: boolean) {
  const registration = Object.assign(new FakeRegistration(), workers);
  const container = Object.assign(new EventTarget(), { controller: isControlled ? {} : null, register: vi.fn(async () => registration) });
  Object.defineProperty(navigator, 'serviceWorker', { value: container, configurable: true });
  return { registration, container };
}

describe('the website', () => {
  it('works without a service worker, and says that it needs the internet to start', async () => {
    const platform = await detectPlatform({ serviceWorker: './sw.js' });
    expect([platform.kind, platform.installed, platform.offlineReady.now(), platform.appUpdate.now()]).toEqual(['web', false, false, null]);
    await platform.appUpdate.check();
  });

  it('keeps the offer of the browser to install it, which can be used once', async () => {
    const platform = await detectPlatform();
    const heard = vi.fn();
    platform.appInstall.subscribe(heard);
    const offer = (outcome: string) => Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: vi.fn(async () => {}), userChoice: Promise.resolve({ outcome }) });

    const first = offer('dismissed');
    dispatchEvent(first);
    // The browser must not put its own banner in front of a child.
    expect(first.defaultPrevented).toBe(true);
    expect(await platform.appInstall.now()!()).toBe(false);
    expect(first.prompt).toHaveBeenCalledOnce();
    expect(platform.appInstall.now()).toBeNull();

    dispatchEvent(offer('accepted'));
    expect(await platform.appInstall.now()!()).toBe(true);
    dispatchEvent(offer('accepted'));
    // Installed from the menu of the browser.
    dispatchEvent(new Event('appinstalled'));
    expect(platform.appInstall.now()).toBeNull();
    expect(heard).toHaveBeenCalledTimes(6);
  });

  it('knows whether it is open in another window as well', async () => {
    const held = [{ name: 'the lock of somebody else' }];
    const locks = {
      async request(name: string, _: LockOptions, stay: () => Promise<void>) {
        held.push({ name });
        await stay();
      },
      query: async () => ({ held }),
    };
    Object.defineProperty(navigator, 'locks', { value: locks, configurable: true });
    const { isShared } = await (await detectPlatform()).openStorage();
    expect(await isShared!()).toBe(false);
    await (await detectPlatform()).openStorage();
    expect(await isShared!()).toBe(true);

    // In a frame without an address of its own nobody can count the windows, and nobody else can use the storage.
    locks.request = () => Promise.reject(new DOMException('Not here', 'SecurityError'));
    expect(await (await (await detectPlatform()).openStorage()).isShared!()).toBe(false);
    Reflect.deleteProperty(navigator, 'locks');
    expect(await (await (await detectPlatform()).openStorage()).isShared!()).toBe(false);
  });

  it('works where service workers are forbidden', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = installServiceWorker({}, false);
    container.register.mockRejectedValue(new DOMException('Not here', 'SecurityError'));
    const platform = await detectPlatform({ serviceWorker: './sw.js' });
    await settle();
    expect(platform.offlineReady.now()).toBe(false);
    expect(warning).toHaveBeenCalledOnce();
  });

  it('can start offline once everything is stored, and calls that no update', async () => {
    const installing = new FakeWorker();
    installServiceWorker({ installing }, false);
    const platform = await detectPlatform({ serviceWorker: './sw.js' });
    await settle();
    installing.become('installed');
    expect(platform.offlineReady.now()).toBe(false);
    installing.become('activated');
    expect([platform.offlineReady.now(), platform.appUpdate.now()]).toEqual([true, null]);
  });

  it('offers a new version, and starts it only when somebody agrees', async () => {
    const { registration, container } = installServiceWorker({ active: new FakeWorker() }, true);
    const reload = vi.spyOn(location, 'reload').mockImplementation(() => {});
    const platform = await detectPlatform({ serviceWorker: './sw.js' });
    await settle();
    expect([platform.offlineReady.now(), platform.appUpdate.now()]).toEqual([true, null]);
    await platform.appUpdate.check();
    expect(registration.update).toHaveBeenCalledOnce();

    const next = new FakeWorker();
    registration.installing = next;
    registration.dispatchEvent(new Event('updatefound'));
    next.become('installed');
    expect(platform.appUpdate.now()).toMatchObject({ version: null });
    // Another window has agreed. This one may be in the middle of a game.
    container.dispatchEvent(new Event('controllerchange'));
    expect(reload).not.toHaveBeenCalled();
    await platform.appUpdate.now()!.install();
    expect(next.messages).toEqual([{ type: 'SKIP_WAITING' }]);
    expect(reload).not.toHaveBeenCalled();
    container.dispatchEvent(new Event('controllerchange'));
    expect(reload).toHaveBeenCalledOnce();
  });

  it('offers a version that has been waiting since the last visit', async () => {
    installServiceWorker({ active: new FakeWorker(), waiting: new FakeWorker() }, true);
    const platform = await detectPlatform({ serviceWorker: './sw.js' });
    await settle();
    expect(platform.appUpdate.now()).not.toBeNull();
  });

  it('saves a file as a download with its name', async () => {
    const platform = await detectPlatform();
    const stored = vi.spyOn(URL, 'createObjectURL');
    const clicked: { name: string; href: string }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push({ name: this.download, href: this.href });
    });
    expect(await platform.saveFile({ name: 'Farm.zero1', bytes: text('farm'), mime: 'application/zip' })).toBe('downloading');
    expect(clicked).toEqual([{ name: 'Farm.zero1', href: stored.mock.results[0].value }]);
    expect(await (stored.mock.calls[0][0] as Blob).text()).toBe('farm');
    expect(document.querySelector('a')).toBeNull();
  });
});

describe('files from outside', () => {
  /** Chooses files in the dialog that is open. */
  function choose(files: File[] | null) {
    const input = document.querySelector<HTMLInputElement>('input[type=file]')!;
    if (files) Object.defineProperty(input, 'files', { value: files });
    input.dispatchEvent(new Event(files ? 'change' : 'cancel'));
    return input;
  }

  it('can be chosen in a dialog', async () => {
    const platform = await detectPlatform();
    const picked = platform.pickFiles({ extensions: ['zero1', 'zero1pack'], multiple: true });
    const input = choose([new File(['a'], 'A.zero1'), new File(['b'], 'B.zero1pack')]);
    expect([input.multiple, input.accept, input.isConnected]).toEqual([true, '.zero1,.zero1pack', false]);
    expect(await picked).toEqual([{ name: 'A.zero1', bytes: text('a') }, { name: 'B.zero1pack', bytes: text('b') }]);
    const nothing = platform.pickFiles({ extensions: ['zero1'] });
    choose(null);
    expect(await nothing).toEqual([]);
  });

  it('are delivered when the system opens them, and a bad one breaks nothing', async () => {
    const complaint = vi.spyOn(console, 'error').mockImplementation(() => {});
    let launch: (params: { files: { getFile(): Promise<File> }[] }) => void = () => {};
    vi.stubGlobal('launchQueue', { setConsumer: (consumer: typeof launch) => (launch = consumer) });
    const platform = await detectPlatform();
    const opened: OpenedFile[][] = [];
    const stop = platform.onFilesOpened((files) => opened.push(files));
    const farm = { getFile: async () => new File(['farm'], 'Farm.zero1') };
    launch({ files: [] });
    launch({ files: [{ getFile: async () => Promise.reject(new Error('It was moved')) }] });
    await settle();
    expect(complaint).toHaveBeenCalledOnce();
    launch({ files: [farm] });
    await vi.waitFor(() => expect(opened).toEqual([[{ name: 'Farm.zero1', bytes: text('farm') }]]));
    stop();
    launch({ files: [farm] });
    await settle();
    expect(opened).toHaveLength(1);
  });
});

describe('the parts that every platform shares', () => {
  it('know about the internet and the size of the screen', async () => {
    const platform: Platform = await detectPlatform();
    const heard = vi.fn();
    const stops = [platform.online.subscribe(heard), platform.fullscreen.subscribe(heard)];
    dispatchEvent(new Event('offline'));
    dispatchEvent(new Event('online'));
    document.dispatchEvent(new Event('fullscreenchange'));
    expect(heard).toHaveBeenCalledTimes(3);
    for (const stop of stops) stop();
    dispatchEvent(new Event('online'));
    document.dispatchEvent(new Event('fullscreenchange'));
    expect(heard).toHaveBeenCalledTimes(3);
  });
});
