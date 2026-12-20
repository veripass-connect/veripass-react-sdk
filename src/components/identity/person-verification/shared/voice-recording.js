/**
 * A recording of the voice as the inference service reads it: one channel at 16 kHz, 16-bit PCM
 * little-endian inside a RIFF/WAVE file. Pure functions: the browser part lives in
 * `voice-recorder.js`, and these run the same in Node for the tests.
 */

export const VOICE_SAMPLE_RATE = 16000;
export const VOICE_MIME = 'audio/wav';
export const WAV_HEADER_BYTES = 44;

const BYTES_PER_SAMPLE = 2;
const ZERO_CROSSINGS = 20;
const ROLLOFF = 0.9;
const TABLE_STEPS = 512;

/** Several pieces of samples, one after the other. */
export function joinSamples(pieces = []) {
  const total = pieces.reduce((sum, piece) => sum + (piece?.length || 0), 0);
  const joined = new Float32Array(total);
  let offset = 0;

  pieces.forEach((piece) => {
    if (!piece?.length) {
      return;
    }

    joined.set(piece, offset);
    offset += piece.length;
  });

  return joined;
}

/** The average of every channel, frame by frame. The shortest channel sets the length. */
export function downmixToMono(channels = []) {
  const present = channels.filter(Boolean);

  if (!present.length) {
    return new Float32Array(0);
  }

  const length = Math.min(...present.map((channel) => channel.length));
  const mono = new Float32Array(length);

  for (let index = 0; index < length; index += 1) {
    let sum = 0;

    for (let channel = 0; channel < present.length; channel += 1) {
      sum += present[channel][index];
    }

    mono[index] = sum / present.length;
  }

  return mono;
}

/** The number of samples a recording of `length` samples at `fromRate` has at `toRate`. */
export const resampledLengthOf = (length, fromRate, toRate) => Math.round((length * toRate) / fromRate);

/** A Blackman-windowed sinc, sampled `TABLE_STEPS` times per zero crossing, from 0 to `ZERO_CROSSINGS`. */
function kernelTable() {
  const size = ZERO_CROSSINGS * TABLE_STEPS + 2;
  const table = new Float32Array(size);

  for (let step = 0; step < size; step += 1) {
    const crossing = step / TABLE_STEPS;
    const edge = Math.min(1, crossing / ZERO_CROSSINGS);
    const sinc = crossing === 0 ? 1 : Math.sin(Math.PI * crossing) / (Math.PI * crossing);
    const window = 0.42 + 0.5 * Math.cos(Math.PI * edge) + 0.08 * Math.cos(2 * Math.PI * edge);

    table[step] = sinc * window;
  }

  return table;
}

/**
 * The same sound at another rate, through a windowed-sinc low-pass that cuts below the new
 * Nyquist frequency (no aliasing when the rate goes down) and band-limited interpolation.
 */
export function resampleTo(samples, fromRate, toRate) {
  const input = samples instanceof Float32Array ? samples : Float32Array.from(samples || []);

  if (!fromRate || !toRate || fromRate === toRate || !input.length) {
    return Float32Array.from(input);
  }

  const ratio = toRate / fromRate;
  const scale = Math.min(1, ratio) * ROLLOFF;
  const reach = ZERO_CROSSINGS / scale;
  const table = kernelTable();
  const length = resampledLengthOf(input.length, fromRate, toRate);
  const output = new Float32Array(length);
  const last = input.length - 1;
  const tableLimit = ZERO_CROSSINGS * TABLE_STEPS;

  for (let index = 0; index < length; index += 1) {
    const center = index / ratio;
    const first = Math.max(0, Math.ceil(center - reach));
    const end = Math.min(last, Math.floor(center + reach));
    let sum = 0;

    for (let near = first; near <= end; near += 1) {
      const position = Math.abs(center - near) * scale * TABLE_STEPS;

      if (position >= tableLimit) {
        continue;
      }

      const step = Math.floor(position);
      const fraction = position - step;

      sum += input[near] * (table[step] + (table[step + 1] - table[step]) * fraction);
    }

    output[index] = sum * scale;
  }

  return output;
}

const writeText = (view, offset, text) => {
  for (let index = 0; index < text.length; index += 1) {
    view.setUint8(offset + index, text.charCodeAt(index));
  }
};

/** Samples from -1 to 1 as a WAV file of one channel, 16-bit PCM little-endian. */
export function encodeWav(samples, sampleRate = VOICE_SAMPLE_RATE) {
  const count = samples?.length || 0;
  const dataBytes = count * BYTES_PER_SAMPLE;
  const bytes = new Uint8Array(WAV_HEADER_BYTES + dataBytes);
  const view = new DataView(bytes.buffer);

  writeText(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeText(view, 8, 'WAVE');
  writeText(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * BYTES_PER_SAMPLE, true);
  view.setUint16(32, BYTES_PER_SAMPLE, true);
  view.setUint16(34, 8 * BYTES_PER_SAMPLE, true);
  writeText(view, 36, 'data');
  view.setUint32(40, dataBytes, true);

  for (let index = 0; index < count; index += 1) {
    const sample = Math.max(-1, Math.min(1, Number(samples[index]) || 0));

    view.setInt16(WAV_HEADER_BYTES + index * BYTES_PER_SAMPLE, Math.round(sample < 0 ? sample * 32768 : sample * 32767), true);
  }

  return bytes;
}

/** The bytes a WAV of the voice weighs for so many seconds. */
export const voiceWavBytesOf = (seconds) => WAV_HEADER_BYTES + Math.round(seconds * VOICE_SAMPLE_RATE) * BYTES_PER_SAMPLE;

/** One channel heard at `sampleRate`, as the WAV the service reads. */
export const voiceWavOf = (mono, sampleRate) => encodeWav(resampleTo(mono, sampleRate, VOICE_SAMPLE_RATE), VOICE_SAMPLE_RATE);

/** Bytes as base64, in pieces small enough for `String.fromCharCode`. */
export function base64OfBytes(bytes) {
  let text = '';

  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }

  return btoa(text);
}
