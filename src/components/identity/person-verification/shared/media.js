import { MEDIA_PROBLEMS, SAMPLE_LIMITS, fitsSample, luminanceOf, scaleToFit, stripDataUrl } from './verification-flow';
import {
  adoptMicrophone,
  canRecordVoice,
  closeAudioContext,
  forgetMicrophone,
  listenToVoice,
  openAudioContext,
  recordVoice,
} from './voice-recorder';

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

export const browserMedia = Object.freeze({
  /** `{ ok, stream, problem }`: the camera that faces the person (`user`) or the one behind the device (`environment`). */
  openCamera: ({ facing = 'user' } = {}) =>
    openDevice({ audio: false, video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } } }),

  /**
   * `{ ok, stream, problem }`. A browser without Web Audio answers as if it had no microphone. The
   * audio context is made before the permission is asked, still inside the tap: Safari only lets a
   * context run when it starts in a gesture.
   */
  async openMicrophone() {
    if (!canRecordVoice()) {
      return { ok: false, stream: null, problem: MEDIA_PROBLEMS.none };
    }

    const context = openAudioContext();
    const opened = await openDevice({ audio: { echoCancellation: true, noiseSuppression: true }, video: false });

    if (!opened.ok) {
      closeAudioContext(context);
      return opened;
    }

    adoptMicrophone(opened.stream, context);

    return opened;
  },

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

  /** Stops the tracks of a camera or a microphone and closes the audio context of a microphone. */
  release(stream) {
    forgetMicrophone(stream);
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

  /**
   * Records a microphone. `stop()` answers the recording as base64, '' when nothing was recorded:
   * a WAV of one channel at 16 kHz, 16-bit PCM (`audio/wav`), what the inference service reads.
   */
  record: (stream) => recordVoice(stream),

  /**
   * Calls `onLevel` with how loud a microphone is, from 0 to 1, until the answered function is called.
   * It hangs from the same audio graph as `record`.
   */
  listen: (stream, onLevel) => listenToVoice(stream, onLevel),
});
