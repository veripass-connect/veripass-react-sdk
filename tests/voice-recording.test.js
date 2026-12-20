import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  VOICE_MIME,
  VOICE_SAMPLE_RATE,
  WAV_HEADER_BYTES,
  base64OfBytes,
  downmixToMono,
  encodeWav,
  joinSamples,
  resampleTo,
  resampledLengthOf,
  voiceWavBytesOf,
  voiceWavOf,
} from '../src/components/identity/person-verification/shared/voice-recording.js';
import { SAMPLE_LIMITS, fitsSample } from '../src/components/identity/person-verification/shared/verification-flow.js';

const textAt = (bytes, offset, length) => String.fromCharCode(...bytes.subarray(offset, offset + length));
const viewOf = (bytes) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

const sine = ({ frequency, rate, seconds, amplitude = 0.5 }) =>
  Float32Array.from(
    { length: Math.round(rate * seconds) },
    (unused, index) => amplitude * Math.sin((2 * Math.PI * frequency * index) / rate),
  );

const rmsOf = (samples, from = 0, to = samples.length) => {
  let sum = 0;

  for (let index = from; index < to; index += 1) {
    sum += samples[index] ** 2;
  }

  return Math.sqrt(sum / Math.max(1, to - from));
};

/** The strength of one frequency in a signal (Goertzel), normalised so a full sine of amplitude A answers about A / 2. */
const powerAt = (samples, frequency, rate) => {
  const coefficient = 2 * Math.cos((2 * Math.PI * frequency) / rate);
  let previous = 0;
  let older = 0;

  for (const sample of samples) {
    const current = sample + coefficient * previous - older;

    older = previous;
    previous = current;
  }

  return Math.sqrt(previous ** 2 + older ** 2 - coefficient * previous * older) / samples.length;
};

/** The frequency of a sine, from the zero crossings that go up. */
const frequencyOf = (samples, rate) => {
  const rising = [];

  for (let index = 1; index < samples.length; index += 1) {
    if (samples[index - 1] < 0 && samples[index] >= 0) {
      rising.push(index - samples[index] / (samples[index] - samples[index - 1]));
    }
  }

  return ((rising.length - 1) * rate) / (rising[rising.length - 1] - rising[0]);
};

test('the voice is sent as WAV at 16 kHz', () => {
  assert.equal(VOICE_MIME, 'audio/wav');
  assert.equal(VOICE_SAMPLE_RATE, 16000);
  assert.equal(WAV_HEADER_BYTES, 44);
});

test('encodeWav writes a RIFF/WAVE header of one channel, 16-bit PCM little-endian', () => {
  const bytes = encodeWav(new Float32Array([0, 0.5, -0.5]), 16000);
  const view = viewOf(bytes);

  assert.equal(bytes.length, 44 + 3 * 2);
  assert.equal(textAt(bytes, 0, 4), 'RIFF');
  assert.equal(view.getUint32(4, true), bytes.length - 8);
  assert.equal(textAt(bytes, 8, 4), 'WAVE');
  assert.equal(textAt(bytes, 12, 4), 'fmt ');
  assert.equal(view.getUint32(16, true), 16);
  assert.equal(view.getUint16(20, true), 1, 'PCM');
  assert.equal(view.getUint16(22, true), 1, 'mono');
  assert.equal(view.getUint32(24, true), 16000, 'sample rate');
  assert.equal(view.getUint32(28, true), 32000, 'byte rate');
  assert.equal(view.getUint16(32, true), 2, 'block align');
  assert.equal(view.getUint16(34, true), 16, 'bits per sample');
  assert.equal(textAt(bytes, 36, 4), 'data');
  assert.equal(view.getUint32(40, true), 6);
  assert.deepEqual([...bytes.subarray(0, 4)], [0x52, 0x49, 0x46, 0x46]);
  assert.deepEqual([...bytes.subarray(40, 44)], [6, 0, 0, 0], 'the size of the data is little-endian');
});

test('encodeWav turns -1 to 1 into 16-bit values, clamped, little-endian', () => {
  const bytes = encodeWav(new Float32Array([0, 1, -1, 0.5, -0.5, 2, -2, Number.NaN]), 16000);
  const view = viewOf(bytes);
  const values = Array.from({ length: 8 }, (unused, index) => view.getInt16(44 + index * 2, true));

  assert.deepEqual(values, [0, 32767, -32768, 16384, -16384, 32767, -32768, 0]);
  assert.deepEqual([...bytes.subarray(46, 48)], [0xff, 0x7f], 'the low byte comes first');
});

test('encodeWav of nothing is a header that says there is no data', () => {
  const bytes = encodeWav(new Float32Array(0), 16000);

  assert.equal(bytes.length, 44);
  assert.equal(viewOf(bytes).getUint32(40, true), 0);
  assert.equal(viewOf(bytes).getUint32(4, true), 36);
});

test('downmixToMono averages the channels frame by frame', () => {
  assert.deepEqual([...downmixToMono([new Float32Array([1, 0.5, -1]), new Float32Array([0, 0.5, 1])])], [0.5, 0.5, 0]);
  assert.deepEqual([...downmixToMono([new Float32Array([0.25, -0.25])])], [0.25, -0.25]);
  assert.equal(downmixToMono([new Float32Array([1, 1, 1]), new Float32Array([1])]).length, 1, 'the shortest sets the length');
  assert.equal(downmixToMono([]).length, 0);
  assert.equal(downmixToMono().length, 0);
});

test('joinSamples puts the pieces one after the other', () => {
  assert.deepEqual([...joinSamples([new Float32Array([1, 2]), new Float32Array(0), null, new Float32Array([3])])], [1, 2, 3]);
  assert.equal(joinSamples().length, 0);
});

test('resampleTo answers the length of the new rate', () => {
  assert.equal(resampleTo(new Float32Array(48000), 48000, 16000).length, 16000);
  assert.equal(resampleTo(new Float32Array(44100), 44100, 16000).length, 16000);
  assert.equal(resampleTo(new Float32Array(22050), 44100, 16000).length, 8000);
  assert.equal(resampleTo(new Float32Array(1000), 48000, 16000).length, 333);
  assert.equal(resampleTo(new Float32Array(8000), 8000, 16000).length, 16000);
  assert.equal(resampledLengthOf(18 * 48000, 48000, 16000), 18 * 16000);
});

test('resampleTo leaves a recording already at 16 kHz as it is, in a copy', () => {
  const samples = new Float32Array([0.1, -0.2, 0.3]);
  const same = resampleTo(samples, 16000, 16000);

  assert.deepEqual([...same], [...samples]);
  assert.notEqual(same, samples);
  assert.equal(resampleTo(new Float32Array(0), 48000, 16000).length, 0);
});

for (const rate of [48000, 44100]) {
  test(`resampleTo keeps the frequency and the level of a 1 kHz sine from ${rate} Hz`, () => {
    const output = resampleTo(sine({ frequency: 1000, rate, seconds: 1 }), rate, 16000);
    const middle = output.subarray(800, output.length - 800);

    assert.ok(Math.abs(frequencyOf(middle, 16000) - 1000) < 0.5, `heard ${frequencyOf(middle, 16000)} Hz`);
    assert.ok(Math.abs(rmsOf(middle) - 0.5 / Math.SQRT2) < 0.01, `level ${rmsOf(middle)}`);
    assert.ok(powerAt(middle, 1000, 16000) > 0.24);
  });

  test(`resampleTo keeps a 3.4 kHz sine of speech from ${rate} Hz where it was`, () => {
    const output = resampleTo(sine({ frequency: 3400, rate, seconds: 1 }), rate, 16000);
    const middle = output.subarray(800, output.length - 800);

    assert.ok(Math.abs(frequencyOf(middle, 16000) - 3400) < 1);
    assert.ok(powerAt(middle, 3400, 16000) > 0.24);
  });

  test(`resampleTo removes what is above 8 kHz from ${rate} Hz instead of folding it into the voice`, () => {
    const output = resampleTo(sine({ frequency: 11000, rate, seconds: 1 }), rate, 16000);
    const middle = output.subarray(800, output.length - 800);
    const folded = 16000 - 11000;

    // Taking one sample in three would leave a sine of 5 kHz at full level.
    assert.ok(rmsOf(middle) < 0.005, `left ${rmsOf(middle)}`);
    assert.ok(powerAt(middle, folded, 16000) < 0.003);
  });
}

test('voiceWavOf makes a 16 kHz WAV out of what the microphone heard', () => {
  const bytes = voiceWavOf(sine({ frequency: 440, rate: 48000, seconds: 2 }), 48000);
  const view = viewOf(bytes);
  const samples = Float32Array.from(
    { length: (bytes.length - 44) / 2 },
    (unused, index) => view.getInt16(44 + index * 2, true) / 32768,
  );

  assert.equal(bytes.length, voiceWavBytesOf(2));
  assert.equal(view.getUint32(24, true), 16000);
  assert.ok(Math.abs(frequencyOf(samples.subarray(800, -800), 16000) - 440) < 0.5);
});

test('18 seconds of voice stay under the 600 KB the service takes', () => {
  const bytes = voiceWavOf(new Float32Array(18 * 48000), 48000);
  const base64 = base64OfBytes(bytes);

  assert.equal(bytes.length, 576044);
  assert.equal(voiceWavBytesOf(18), 576044);
  assert.equal(voiceWavBytesOf(12), 384044, 'the longest phrase the capture records');
  assert.ok(bytes.length <= SAMPLE_LIMITS.recordingBytes);
  assert.equal(fitsSample(base64, SAMPLE_LIMITS.recordingBytes), true);
  const decoded = Buffer.from(base64, 'base64');

  assert.equal(decoded.toString('ascii', 0, 4), 'RIFF');
  assert.equal(decoded.readUInt32LE(4), 576036);
  assert.equal(decoded.toString('ascii', 8, 12), 'WAVE');
  assert.equal(decoded.readUInt32LE(40), 576000);
  assert.equal(fitsSample(base64OfBytes(voiceWavOf(new Float32Array(20 * 48000), 48000)), SAMPLE_LIMITS.recordingBytes), false);
});

test('base64OfBytes encodes big buffers in pieces', () => {
  const bytes = Uint8Array.from({ length: 70000 }, (unused, index) => index % 256);

  assert.equal(base64OfBytes(bytes), Buffer.from(bytes).toString('base64'));
  assert.equal(base64OfBytes(new Uint8Array(0)), '');
});
