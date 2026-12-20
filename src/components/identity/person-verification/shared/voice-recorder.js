import { stripDataUrl } from './verification-flow';
import { VOICE_MIME, downmixToMono, joinSamples, voiceWavOf } from './voice-recording';

/**
 * The microphone through Web Audio: one `AudioContext` per open microphone, shared by the recorder
 * and by the meter of the wave, and closed when the microphone is released.
 *
 * The samples are taken by an `AudioWorklet` whose module is a Blob URL made here, so nothing is
 * fetched: a host with a Content-Security-Policy allows it with `blob:` in `script-src`. When the
 * worklet cannot load (that policy, or a browser without worklets) a `ScriptProcessorNode` takes
 * the same samples on the main thread. Either way the result is the same WAV.
 */

const PROCESSOR_NAME = 'veripass-voice-capture';
const WORKLET_CHUNK_FRAMES = 4096;
const SCRIPT_FRAMES = 4096;
const FLUSH_WAIT_MILLISECONDS = 600;
const METER_MILLISECONDS = 80;

const PROCESSOR_SOURCE = `
class VeripassVoiceCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.blocks = [];
    this.frames = 0;
    this.isRecording = true;
    this.port.onmessage = () => {
      this.flush();
      this.isRecording = false;
      this.port.postMessage({ isDone: true });
    };
  }

  flush() {
    if (!this.frames) {
      return;
    }

    const width = this.blocks[0].length;
    const channels = [];

    for (let channel = 0; channel < width; channel += 1) {
      const joined = new Float32Array(this.frames);
      let offset = 0;

      for (const block of this.blocks) {
        joined.set(block[channel], offset);
        offset += block[channel].length;
      }

      channels.push(joined);
    }

    this.blocks = [];
    this.frames = 0;
    this.port.postMessage({ channels }, channels.map((channel) => channel.buffer));
  }

  process(inputs) {
    if (!this.isRecording) {
      return false;
    }

    const input = inputs[0];

    if (!input || !input.length) {
      return true;
    }

    if (this.blocks.length && this.blocks[0].length !== input.length) {
      this.flush();
    }

    this.blocks.push(input.map((channel) => channel.slice(0)));
    this.frames += input[0].length;

    if (this.frames >= ${WORKLET_CHUNK_FRAMES}) {
      this.flush();
    }

    return true;
  }
}

registerProcessor('${PROCESSOR_NAME}', VeripassVoiceCapture);
`;

const graphs = new WeakMap();

const AudioContextClass = () => globalThis.AudioContext || globalThis.webkitAudioContext;

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const silently = (action) => {
  try {
    action();
  } catch (failure) {
    // A node already disconnected, or a context already closed: nothing is left to undo.
  }
};

/** Whether this browser can record a voice as WAV. */
export const canRecordVoice = () => Boolean(AudioContextClass());

/**
 * A context made and resumed now. Called inside the tap that opens the microphone, Safari lets it
 * run; elsewhere it runs anyway.
 */
export function openAudioContext() {
  const Context = AudioContextClass();

  if (!Context) {
    return null;
  }

  try {
    const context = new Context();

    context.resume?.().catch(() => {});

    return context;
  } catch (failure) {
    return null;
  }
}

export function closeAudioContext(context) {
  if (!context || context.state === 'closed') {
    return;
  }

  context.close?.().catch(() => {});
}

function loadWorklet(context) {
  const canLoad =
    context.audioWorklet && typeof globalThis.AudioWorkletNode !== 'undefined' && globalThis.URL?.createObjectURL;

  if (!canLoad) {
    return Promise.resolve(false);
  }

  const address = URL.createObjectURL(new Blob([PROCESSOR_SOURCE], { type: 'text/javascript' }));

  return context.audioWorklet
    .addModule(address)
    .then(
      () => true,
      () => false,
    )
    .finally(() => URL.revokeObjectURL(address));
}

/** Ties a microphone to a context, usually the one `openAudioContext` made in the tap. */
export function adoptMicrophone(stream, context = null) {
  const known = graphs.get(stream);

  if (known) {
    return known;
  }

  const own = context || openAudioContext();

  if (!own || !stream) {
    closeAudioContext(own);
    return null;
  }

  try {
    const source = own.createMediaStreamSource(stream);
    const sink = own.createGain();

    // The capture nodes reach the speakers through silence: some browsers only run nodes that do.
    sink.gain.value = 0;
    sink.connect(own.destination);

    const graph = { context: own, source, sink, worklet: loadWorklet(own) };

    graphs.set(stream, graph);

    return graph;
  } catch (failure) {
    closeAudioContext(own);
    return null;
  }
}

/** Closes the context of a microphone. The tracks are stopped by whoever opened them. */
export function forgetMicrophone(stream) {
  const graph = stream ? graphs.get(stream) : null;

  if (!graph) {
    return;
  }

  graphs.delete(stream);
  silently(() => graph.source.disconnect());
  silently(() => graph.sink.disconnect());
  closeAudioContext(graph.context);
}

function workletCapture({ context, source, sink }, onChannels) {
  const node = new AudioWorkletNode(context, PROCESSOR_NAME, { numberOfInputs: 1, numberOfOutputs: 1 });
  let settle = () => {};
  const done = new Promise((resolve) => {
    settle = resolve;
  });

  node.port.onmessage = ({ data }) => {
    if (data?.channels) {
      onChannels(data.channels);
    }

    if (data?.isDone) {
      settle();
    }
  };
  source.connect(node);
  node.connect(sink);

  return {
    stop: async () => {
      node.port.postMessage('stop');
      await Promise.race([done, wait(FLUSH_WAIT_MILLISECONDS)]);
      node.port.onmessage = null;
      silently(() => source.disconnect(node));
      silently(() => node.disconnect());
    },
  };
}

function scriptCapture({ context, source, sink }, onChannels) {
  const node = context.createScriptProcessor(SCRIPT_FRAMES, 2, 1);

  node.onaudioprocess = ({ inputBuffer }) =>
    onChannels(
      Array.from({ length: inputBuffer.numberOfChannels }, (unused, channel) => inputBuffer.getChannelData(channel).slice(0)),
    );
  source.connect(node);
  node.connect(sink);

  return {
    stop: async () => {
      node.onaudioprocess = null;
      silently(() => source.disconnect(node));
      silently(() => node.disconnect());
    },
  };
}

const NO_CAPTURE = Object.freeze({ stop: async () => {} });

async function startCapture(graph, onChannels) {
  const hasWorklet = await graph.worklet;

  if (graph.context.state === 'closed') {
    return NO_CAPTURE;
  }

  if (hasWorklet) {
    try {
      return workletCapture(graph, onChannels);
    } catch (failure) {
      // The module loaded but the node could not be made: the script processor takes over.
    }
  }

  try {
    return scriptCapture(graph, onChannels);
  } catch (failure) {
    return NO_CAPTURE;
  }
}

const base64OfBlob = (blob) =>
  new Promise((resolve) => {
    const reader = new FileReader();

    reader.onloadend = () => resolve(typeof reader.result === 'string' ? stripDataUrl(reader.result) : '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(blob);
  });

/** Records a microphone. `stop()` answers a 16 kHz mono WAV as base64, '' when nothing was heard. */
export function recordVoice(stream) {
  const graph = adoptMicrophone(stream);

  if (!graph) {
    return { stop: async () => '' };
  }

  const pieces = [];

  graph.context.resume?.().catch(() => {});

  const capture = startCapture(graph, (channels) => pieces.push(downmixToMono(channels)));

  return {
    stop: async () => {
      await (await capture).stop();

      const heard = joinSamples(pieces);

      if (!heard.length) {
        return '';
      }

      return base64OfBlob(new Blob([voiceWavOf(heard, graph.context.sampleRate)], { type: VOICE_MIME }));
    },
  };
}

/** Calls `onLevel` with how loud a microphone is, from 0 to 1, until the answered function is called. */
export function listenToVoice(stream, onLevel) {
  const graph = adoptMicrophone(stream);

  if (!graph) {
    return () => {};
  }

  const analyser = graph.context.createAnalyser();
  const samples = new Uint8Array(analyser.fftSize);

  graph.source.connect(analyser);

  const timer = setInterval(() => {
    analyser.getByteTimeDomainData(samples);

    const energy = samples.reduce((total, sample) => total + ((sample - 128) / 128) ** 2, 0) / samples.length;

    onLevel(Math.min(1, Math.sqrt(energy) * 4));
  }, METER_MILLISECONDS);

  return () => {
    clearInterval(timer);
    silently(() => graph.source.disconnect(analyser));
  };
}
