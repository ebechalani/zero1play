// Listens to everything the audio engine sends to the speakers, without a microphone.
import type { Samples } from '../src/synth/tone.ts';

/** Frames in every message. */
const BLOCK = 128;
// It counts by itself, because `currentFrame` misses a block now and then: the browser
// does not move it on while the page is busy connecting sounds.
const LISTENER = `registerProcessor('listener', class extends AudioWorkletProcessor {
  process([input]) {
    this.frame ??= currentFrame;
    this.port.postMessage([this.frame, input.map((channel) => channel.slice())]);
    this.frame += ${BLOCK};
    return true;
  }
})`;

/** An audio context whose loudspeaker is a wire that somebody has tapped. */
export class Wiretap extends AudioContext {
  static readonly all: Wiretap[] = [];
  /** Takes the place of the loudspeaker. Undefined only while the context is being built. */
  readonly #wire: GainNode | undefined;
  readonly #heard: [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>];
  /** Frames that have arrived so far. */
  #frames = 0;
  readonly ready: Promise<MessagePort>;

  constructor(options?: AudioContextOptions) {
    super(options);
    const wire = new GainNode(this);
    wire.connect(super.destination);
    this.#wire = wire;
    // Two minutes are enough for every check.
    this.#heard = [new Float32Array(120 * this.sampleRate), new Float32Array(120 * this.sampleRate)];
    this.ready = this.#listen(wire);
    Wiretap.all.push(this);
  }

  override get destination(): AudioDestinationNode {
    return (this.#wire ?? super.destination) as AudioDestinationNode;
  }

  async #listen(wire: GainNode): Promise<MessagePort> {
    await this.audioWorklet.addModule(URL.createObjectURL(new Blob([LISTENER], { type: 'text/javascript' })));
    const listener = new AudioWorkletNode(this, 'listener', { numberOfOutputs: 0 });
    listener.port.onmessage = ({ data: [frame, channels] }: MessageEvent<[number, Float32Array[]]>) => {
      this.#heard.forEach((side, i) => {
        const block = channels[i] ?? channels[0];
        if (block && frame + BLOCK <= side.length) side.set(block, frame);
      });
      this.#frames = frame + BLOCK;
    };
    wire.connect(listener);
    return listener.port;
  }

  /** What could be heard between two moments, in seconds of `currentTime`. */
  async between(from: number, to = this.currentTime): Promise<Samples[]> {
    const port = await this.ready;
    // The last blocks are still on their way from the audio thread, and a busy page gets them late.
    while (this.#frames < Math.round(to * this.sampleRate)) await new Promise((resolve) => port.addEventListener('message', resolve, { once: true }));
    return this.#heard.map((side) => side.slice(Math.round(from * this.sampleRate), Math.round(to * this.sampleRate)));
  }
}
