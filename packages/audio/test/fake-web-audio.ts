// Just enough of Web Audio for tests without a browser. It makes no sound, but remembers
// which sounds were started. How things really sound is checked by tools/audio-check.mjs.

class FakeParam {
  value: number;
  constructor(value = 1) {
    this.value = value;
  }
  cancelScheduledValues() {}
  setTargetAtTime(value: number) {
    this.value = value;
  }
}

export class FakeNode {
  readonly gain: FakeParam;
  /** Everything that plays into this one. */
  readonly inputs: FakeNode[] = [];
  constructor(_context: unknown, options: { gain?: number } = {}) {
    this.gain = new FakeParam(options.gain);
  }
  connect<T>(target: T): T {
    if (target instanceof FakeNode) target.inputs.push(this);
    return target;
  }
  disconnect() {}
}

export class FakeConstantSource extends FakeNode {
  running = false;
  start() {
    this.running = true;
  }
}

class FakeBuffer {
  readonly length: number;
  readonly sampleRate: number;
  constructor({ length, sampleRate }: { length: number; sampleRate: number }) {
    this.length = length;
    this.sampleRate = sampleRate;
  }
  get duration() {
    return this.length / this.sampleRate;
  }
  copyToChannel() {}
}

export class FakeSource extends FakeNode {
  static started: FakeSource[] = [];
  readonly buffer: FakeBuffer;
  onended: (() => void) | null = null;
  startsAt = 0;
  stopsAt = Infinity;
  constructor(context: unknown, options: { buffer: FakeBuffer }) {
    super(context);
    this.buffer = options.buffer;
  }
  start(at = 0) {
    this.startsAt = at;
    FakeSource.started.push(this);
  }
  stop(at: number) {
    this.stopsAt = at;
  }
}

export class FakeAudioContext {
  static all: FakeAudioContext[] = [];
  /** What the browser says when somebody asks for sound without a touch. */
  static allowed = true;
  state: 'suspended' | 'running' = 'suspended';
  readonly destination = {};
  constructor() {
    FakeAudioContext.all.push(this);
  }
  get currentTime() {
    return performance.now() / 1000;
  }
  async resume() {
    if (!FakeAudioContext.allowed) throw new DOMException('Touch the page first', 'NotAllowedError');
    this.state = 'running';
  }
  async suspend() {
    this.state = 'suspended';
  }
}

/** Everything the engine takes from the browser, to be handed to `vi.stubGlobal`. */
export const FAKES = {
  AudioContext: FakeAudioContext,
  AudioBuffer: FakeBuffer,
  AudioBufferSourceNode: FakeSource,
  ConstantSourceNode: FakeConstantSource,
  GainNode: FakeNode,
  WaveShaperNode: FakeNode,
};
