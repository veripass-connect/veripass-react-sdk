import { MEDIA_PROBLEMS, SAMPLE_LIMITS, fitsSample, luminanceOf, scaleToFit, stripDataUrl } from './verification-flow';

/**
 * The camera, the microphone and the files of the browser, behind the few calls the capture screens
 * make. A story or a test hands a stand-in with the same calls through the `media` prop: nothing
 * else in the family touches `navigator.mediaDevices`.
 */

const FRAME_SIDE = 640;
const DOCUMENT_SIDE = 1600;
const SAMPLE_WIDTH = 32;
const SAMPLE_HEIGHT = 24;
const JPEG_QUALITIES = [0.85, 0.7, 0.55, 0.4];
const VOICE_BITS_PER_SECOND = 32000;
const VOICE_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
const METER_MILLISECONDS = 80;
const DENIED = ['NotAllowedError', 'SecurityError', 'PermissionDeniedError'];
const MISSING = ['NotFoundError', 'DevicesNotFoundError', 'OverconstrainedError'];

const problemOf = (error) => {
  if (DENIED.includes(error?.name)) {
    return MEDIA_PROBLEMS.denied;
  }

  return MISSING.includes(error?.name) ? MEDIA_PROBLEMS.none : MEDIA_PROBLEMS.failed;
};

async function openDevice(constraints) {
  if (!globalThis.navigator?.mediaDevices?.getUserMedia) {
    return { ok: false, stream: null, problem: MEDIA_PROBLEMS.none };
  }

  try {
    return { ok: true, stream: await navigator.mediaDevices.getUserMedia(constraints), problem: '' };
  } catch (error) {
    return { ok: false, stream: null, problem: problemOf(error) };
  }
}

function drawOf(source, { width, height, maxSide }) {
  const size = scaleToFit({ width, height, maxSide });

  if (!size.width || !size.height) {
    return null;
  }

  const canvas = document.createElement('canvas');

  canvas.width = size.width;
  canvas.height = size.height;
  canvas.getContext('2d').drawImage(source, 0, 0, size.width, size.height);

  return canvas;
}

/** The lightest JPEG of a drawing that the service takes, or '' when none fits. */
const jpegWithin = (canvas, maxBytes) =>
  JPEG_QUALITIES.map((quality) => stripDataUrl(canvas.toDataURL('image/jpeg', quality))).find((base64) =>
    fitsSample(base64, maxBytes),
  ) || '';

function pictureOf(file) {
  return new Promise((resolve) => {
    const address = URL.createObjectURL(file);
    const picture = new Image();
    const settle = (value) => {
      URL.revokeObjectURL(address);
      resolve(value);
    };

    picture.onload = () => settle(picture);
    picture.onerror = () => settle(null);
    picture.src = address;
  });
}

const base64OfBlob = (blob) =>
  new Promise((resolve) => {
    const reader = new FileReader();

    reader.onloadend = () => resolve(typeof reader.result === 'string' ? stripDataUrl(reader.result) : '');
    reader.readAsDataURL(blob);
  });

export const browserMedia = Object.freeze({
  /** `{ ok, stream, problem }`: the camera that faces the person (`user`) or the one behind the device (`environment`). */
  openCamera: ({ facing = 'user' } = {}) =>
    openDevice({ audio: false, video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } } }),

  /** `{ ok, stream, problem }`. A browser that cannot record answers as if it had no microphone. */
  openMicrophone: () =>
    typeof globalThis.MediaRecorder === 'undefined'
      ? Promise.resolve({ ok: false, stream: null, problem: MEDIA_PROBLEMS.none })
      : openDevice({ audio: { echoCancellation: true, noiseSuppression: true }, video: false }),

  /** Shows a camera in a `<video>`. */
  attach(video, stream) {
    if (!video || !stream) {
      return;
    }

    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    video.play().catch(() => {});
  },

  release(stream) {
    stream?.getTracks?.().forEach((track) => track.stop());
  },

  /** What a `<video>` shows now, as a JPEG the service takes: `{ base64, luminance }`, or null while there is no image. */
  grabFrame(video, { maxSide = FRAME_SIDE, maxBytes = SAMPLE_LIMITS.frameBytes } = {}) {
    if (!video?.videoWidth) {
      return null;
    }

    const canvas = drawOf(video, { width: video.videoWidth, height: video.videoHeight, maxSide });
    const base64 = canvas ? jpegWithin(canvas, maxBytes) : '';

    return base64 ? { base64, luminance: browserMedia.brightnessOf(video) } : null;
  },

  /** How bright the image of a `<video>` is, from 0 to 255, or null while there is none. */
  brightnessOf(video) {
    if (!video?.videoWidth) {
      return null;
    }

    const canvas = document.createElement('canvas');

    canvas.width = SAMPLE_WIDTH;
    canvas.height = SAMPLE_HEIGHT;

    const context = canvas.getContext('2d', { willReadFrequently: true });

    context.drawImage(video, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);

    return luminanceOf(context.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT).data);
  },

  /**
   * A chosen file as a JPEG no heavier than the service takes: `{ ok, base64, preview, problem }`.
   * It is made smaller here, before anything is sent.
   */
  async imageOfFile(file, { maxSide = DOCUMENT_SIDE, maxBytes = SAMPLE_LIMITS.documentBytes } = {}) {
    if (!file || file.size > SAMPLE_LIMITS.fileBytes) {
      return { ok: false, problem: MEDIA_PROBLEMS.tooLarge };
    }

    const picture = String(file.type || '').startsWith('image/') ? await pictureOf(file) : null;

    if (!picture) {
      return { ok: false, problem: MEDIA_PROBLEMS.notImage };
    }

    const canvas = drawOf(picture, { width: picture.naturalWidth, height: picture.naturalHeight, maxSide });
    const base64 = canvas ? jpegWithin(canvas, maxBytes) : '';

    return base64
      ? { ok: true, base64, preview: `data:image/jpeg;base64,${base64}`, problem: '' }
      : { ok: false, problem: MEDIA_PROBLEMS.tooLarge };
  },

  /** Records a microphone. `stop()` answers the recording as base64, '' when nothing was recorded. */
  record(stream) {
    const type = VOICE_TYPES.find((candidate) => MediaRecorder.isTypeSupported?.(candidate));
    const recorder = new MediaRecorder(stream, {
      audioBitsPerSecond: VOICE_BITS_PER_SECOND,
      ...(type ? { mimeType: type } : {}),
    });
    const pieces = [];

    recorder.ondataavailable = (event) => pieces.push(event.data);
    recorder.start();

    return {
      stop: () =>
        new Promise((resolve) => {
          recorder.onstop = () => resolve(base64OfBlob(new Blob(pieces, { type: recorder.mimeType })));
          recorder.stop();
        }),
    };
  },

  /** Calls `onLevel` with how loud a microphone is, from 0 to 1, until the answered function is called. */
  listen(stream, onLevel) {
    const AudioContextOf = globalThis.AudioContext || globalThis.webkitAudioContext;

    if (!AudioContextOf || !stream) {
      return () => {};
    }

    const context = new AudioContextOf();
    const analyser = context.createAnalyser();
    const samples = new Uint8Array(analyser.fftSize);

    context.createMediaStreamSource(stream).connect(analyser);

    const timer = setInterval(() => {
      analyser.getByteTimeDomainData(samples);

      const energy = samples.reduce((total, sample) => total + ((sample - 128) / 128) ** 2, 0) / samples.length;

      onLevel(Math.min(1, Math.sqrt(energy) * 4));
    }, METER_MILLISECONDS);

    return () => {
      clearInterval(timer);
      context.close().catch(() => {});
    };
  },
});
