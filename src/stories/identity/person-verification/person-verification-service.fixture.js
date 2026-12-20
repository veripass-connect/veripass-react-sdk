/**
 * Stands in for the services and the devices of the person-verification screens: a verification
 * kept in memory that answers what the real services answer, and a camera and a microphone that
 * need no hardware, so a story reaches any state and its changes stay. Stories only.
 */
import { base64OfBytes, encodeWav } from '@components/identity/person-verification/shared/voice-recording';

import { securityServicesOf } from '../../security/account/security-service.fixture';

const MINUTE = 60 * 1000;

/** A link secret of the shape the service writes: 43 characters, base64url. It opens nothing real. */
export const LINK_TOKEN = 'k3J9dQ2mZx7Lw0Rb5Tn8Vc1Yh4Gf6Sa2Pe9Ui3Oq7Mn';
export const CONTINUE_URL = 'https://app.acme.co/verify/phone';
export const PHRASES = ['El río baja despacio en abril', 'Nueve barcos cruzan la bahía', 'La torre mira hacia el norte'];
export const PERSON = {
  first_name: 'Laura',
  last_name: 'Rojas Gómez',
  birth_date: '1990-04-12',
  document_type: 'cc',
  document_number: '1032456789',
};

/** A picture of one pixel: enough for a preview, and base64 the hooks accept as a sample. */
const PICTURE = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
/** A fifth of a second of a 220 Hz tone as the browser sends it: a 16 kHz mono 16-bit WAV. */
const RECORDING = base64OfBytes(
  encodeWav(Float32Array.from({ length: 3200 }, (unused, index) => 0.3 * Math.sin((2 * Math.PI * 220 * index) / 16000))),
);
const LEVELS = [0.2, 0.55, 0.8, 0.4, 0.65, 0.9, 0.3, 0.5];
const DARK = 20;
const BRIGHT = 180;
const FILE_LIMIT = 20 * 1024 * 1024;
const FOREVER = 24 * 60 * MINUTE;
const STREAM = Object.freeze({ getTracks: () => [] });

/** Whether a recording is a WAV, the only kind the inference service reads. Anything else answers 503 there. */
const isWav = (base64) => {
  const head = atob(String(base64 || '').slice(0, 16));

  return head.slice(0, 4) === 'RIFF' && head.slice(8, 12) === 'WAVE';
};

const dayAt = (year, month, day) => new Date(year, month - 1, day, 10, 0, 0).getTime();
const ok = (result) => ({ success: true, status: 200, result, transport: {} });
const refused = (status) => ({ success: false, status, result: null, transport: {} });
const proofNeeded = () => ({ success: false, status: 401, result: null, transport: { stepUp: { maxAgeSeconds: 300 } } });

const COUNTRY_PACKS = [
  {
    country_code: 'CO',
    minimum_age: 18,
    documents: [
      {
        type: 'cc',
        label: { en: 'Citizenship card', es: 'Cédula de ciudadanía' },
        format: '^\\d{6,10}$',
        placeholder: '1032456789',
        expires: false,
      },
      {
        type: 'ce',
        label: { en: 'Foreigner card', es: 'Cédula de extranjería' },
        format: '^\\d{6,7}$',
        placeholder: '456789',
        expires: true,
      },
      {
        type: 'passport',
        label: { en: 'Passport', es: 'Pasaporte' },
        format: '^[A-Z0-9]{6,9}$',
        placeholder: 'AT123456',
        expires: true,
      },
    ],
  },
  {
    country_code: 'US',
    minimum_age: 18,
    documents: [
      {
        type: 'drivers_license',
        label: { en: "Driver's license", es: 'Licencia de conducción' },
        format: '^[A-Z0-9]{5,13}$',
        placeholder: 'D1234567',
        expires: true,
      },
      {
        type: 'passport',
        label: { en: 'Passport', es: 'Pasaporte' },
        format: '^[A-Z0-9]{9}$',
        placeholder: '123456789',
        expires: true,
      },
    ],
  },
];

const STAGES = ['none', 'data', 'document', 'face', 'sent'];
const DATA_CHECKS = { invalidNumber: 'document_number_valid', taken: 'document_unique', underAge: 'of_age' };
const HANDOFF_SCRIPTS = {
  waits: [],
  opens: ['opened'],
  finishes: ['opened', 'finished'],
  expires: ['expired'],
};

/**
 * @param {Object} [scenario]
 * @param {string} [scenario.stage='none'] How far the person got: `none`, `data`, `document`, `face` or `sent`.
 * @param {string} [scenario.level] `unverified`, `basic` or `verified`. By default what the stage deserves.
 * @param {boolean} [scenario.isOffered=true] Whether documents are read and faces enrolled here.
 * @param {string[]} [scenario.enrolled] Templates the person holds besides those of the stage: `face`, `voice`.
 * @param {string} [scenario.data='ok'] What saving the data finds: `ok`, `invalidNumber`, `taken` or `underAge`.
 * @param {string} [scenario.document='read'] What reading a document answers: `read`, `mismatch`, `unread`, `expired`, `unavailable` or `engineDown`.
 * @param {string[]} [scenario.face] What each try of a face decides: `passed` or the reason it failed.
 * @param {string[]} [scenario.voice] The same for a voice.
 * @param {string} [scenario.challenge='ok'] What asking for a challenge answers: `ok`, `notOffered`, `limited` or `down`.
 * @param {string} [scenario.handoff='finishes'] What the phone does with the link: `waits`, `opens`, `finishes` or `expires`.
 * @param {string} [scenario.phone='valid'] What opening the link on the phone answers: `valid`, `gone` or `failed`.
 * @param {boolean} [scenario.isProofFresh=true] The person proved who they are a moment ago: no dialog is asked.
 * @param {string[]} [scenario.failing] Names of the calls that fail (`mine`, `packs`, `update`, `submit`, `handoff`, `remove`, `enrolled`, `requests`, `dismiss`).
 * @param {string[]} [scenario.asked] Names of the organizations that asked the person to verify their identity.
 * @param {string[]} [scenario.hanging] Names of the calls that never answer (`document`, `face`, `voice`), to keep a screen that waits.
 */
export function verificationServicesOf({
  stage = 'none',
  level = '',
  isOffered = true,
  enrolled = [],
  data = 'ok',
  document = 'read',
  face = ['passed'],
  voice = ['passed'],
  challenge = 'ok',
  handoff = 'finishes',
  phone = 'valid',
  isProofFresh = true,
  failing = [],
  hanging = [],
  delay = 60,
  asked = [],
  assurance = '',
} = {}) {
  const reached = STAGES.indexOf(stage);
  const security = securityServicesOf({ isProofFresh, delay });
  const store = {
    asked: [...asked],
    assurance,
    person: reached >= 1 ? PERSON : null,
    countryCode: 'CO',
    document: isOffered && reached >= 2 ? 'read' : '',
    hasFace: (isOffered && reached >= 3) || enrolled.includes('face'),
    hasVoice: enrolled.includes('voice'),
    isSent: reached >= 4,
    level: level || (reached >= 4 ? (isOffered ? 'verified' : 'basic') : 'unverified'),
    dataCheck: '',
    isProofFresh,
    faceTries: [...face],
    voiceTries: [...voice],
    sequence: 0,
    handoff: null,
  };
  const run = async (name, build) => {
    await new Promise((resolve) => setTimeout(resolve, hanging.includes(name) ? FOREVER : delay));

    return failing.includes(name) ? refused(500) : build();
  };
  const guarded = (name, build) => run(name, () => (store.isProofFresh ? build() : proofNeeded()));

  const missingOf = () =>
    [
      store.dataCheck,
      store.document ? '' : 'document_read',
      store.document === 'mismatch' ? 'document_number_matches' : '',
      store.document === 'expired' ? 'document_current' : '',
      store.hasFace ? '' : 'face_enrolled',
    ]
      .filter(Boolean)
      .map((code) => ({ code, ok: false }));

  const documentOf = () =>
    store.document && {
      type: store.person.document_type,
      country_code: store.countryCode,
      number_ending: store.document === 'mismatch' ? '6798' : store.person.document_number.slice(-4),
      expires_on: null,
      read_at: { timestamp: dayAt(2026, 12, 18) },
      matches: { number: store.document !== 'mismatch', names: true, birth_date: true },
    };

  const statusOf = () =>
    ok({
      level: { name: store.level },
      is_verified: store.level === 'verified',
      assurance_level: store.level === 'verified' ? store.assurance || 'substantial' : null,
      has_second_factor: store.assurance === 'high',
      case: store.person && {
        case_status: { name: store.isSent ? (store.level === 'verified' ? 'verified' : 'submitted') : 'draft' },
        country_code: store.countryCode,
        person: store.person,
        document: documentOf() || null,
        decided_at: store.isSent ? { timestamp: dayAt(2026, 12, 18) } : null,
      },
      missing: store.person ? missingOf() : [],
    });

  const challengeOf = (modality, count) => {
    const refusals = { notOffered: 409, limited: 429, down: 503 };

    if (refusals[challenge] || !isOffered) {
      return refused(refusals[challenge] || 409);
    }

    store.sequence += 1;

    return ok({
      id: `challenge-${store.sequence}`,
      modality: { name: modality },
      steps: modality === 'face' ? ['center', 'right', 'up', 'left', 'down'] : PHRASES.slice(0, count),
      expires_at: { timestamp: Date.now() + 2 * MINUTE },
    });
  };

  const decide = (tries, enrol) => {
    const decision = tries.length > 1 ? tries.shift() : tries[0];

    if (decision === 'down') {
      return refused(503);
    }

    if (decision === 'passed') {
      enrol();

      return ok({ passed: true, attempts_left: 0 });
    }

    return ok({ passed: false, reason: { name: decision }, attempts_left: tries.length > 1 || tries[0] !== decision ? 2 : 0 });
  };

  const followHandoff = () => {
    const link = store.handoff;

    if (!link) {
      return refused(410);
    }

    link.polls += 1;

    const step = HANDOFF_SCRIPTS[handoff][Math.min(link.polls, HANDOFF_SCRIPTS[handoff].length) - 1] || 'waiting';

    if (step === 'finished') {
      store.hasFace = true;
    }

    return ok({
      id: link.id,
      step: { name: 'face' },
      status: { name: step },
      opened_device: step === 'waiting' ? '' : 'iPhone',
      expires_at: { timestamp: link.expiresAt },
    });
  };

  return {
    ...security,
    sessionService: {
      ...security.sessionService,
      stepUp: async (payload) => {
        const answer = await security.sessionService.stepUp(payload);

        store.isProofFresh = store.isProofFresh || answer.success;

        return answer;
      },
    },
    verificationRequestService: {
      get: () =>
        run('requests', () =>
          ok({
            items:
              store.level === 'verified'
                ? []
                : store.asked.map((name, index) => ({
                    id: `idvreq-${index + 1}`,
                    asked_at: Date.now() - (index + 1) * 60 * 60 * 1000,
                    request_status: { name: 'pending' },
                    organization: { id: `org-${index + 1}`, display_name: name, logo_url: '' },
                  })),
          }),
        ),
      update: ({ id }) =>
        run('dismiss', () => {
          store.asked = store.asked.filter((name, index) => `idvreq-${index + 1}` !== id);

          return ok({ id, request_status: { name: 'dismissed' } });
        }),
    },
    personVerificationService: {
      get: ({ queryselector = 'mine' } = {}) => {
        if (queryselector === 'country-packs') {
          return run('packs', () => ok({ items: COUNTRY_PACKS }));
        }

        return queryselector === 'handoff' ? run('handoff', followHandoff) : run('mine', statusOf);
      },
      getHandoff: () => run('handoff', followHandoff),
      update: (payload) =>
        run('update', () => {
          const { country_code: countryCode, ...person } = payload;

          store.person = person;
          store.countryCode = String(countryCode || 'CO').toUpperCase();
          store.dataCheck = DATA_CHECKS[data] || '';

          return statusOf();
        }),
      readDocument: () =>
        run('document', () => {
          const refusals = { unread: 422, unavailable: 409, engineDown: 503 };

          if (refusals[document] || !isOffered) {
            return refused(refusals[document] || 409);
          }

          store.document = document;

          return statusOf();
        }),
      submit: () =>
        run('submit', () => {
          const isComplete = !missingOf().length;

          store.isSent = true;
          store.level = isComplete ? 'verified' : 'basic';

          return statusOf();
        }),
      createHandoff: () =>
        guarded('handoff', () => {
          store.sequence += 1;
          store.handoff = { id: `handoff-${store.sequence}`, polls: 0, expiresAt: Date.now() + 15 * MINUTE };

          return ok({
            id: store.handoff.id,
            step: { name: 'face' },
            status: { name: 'waiting' },
            expires_at: { timestamp: store.handoff.expiresAt },
            token: LINK_TOKEN,
            url: '',
          });
        }),
      cancelHandoff: () =>
        run('handoffCancel', () => {
          store.handoff = null;

          return ok({ cancelled: true });
        }),
      openHandoff: ({ token }) =>
        run('handoffOpen', () => {
          if (phone !== 'valid' || token !== LINK_TOKEN) {
            return refused(phone === 'failed' ? 503 : 410);
          }

          return ok({
            pass: 'pass-of-the-story',
            handoff: { step: { name: 'face' }, expires_at: { timestamp: Date.now() + 15 * MINUTE } },
            person: { display_name: 'Laura Rojas' },
            progress: { data: true, document: true, face: false },
          });
        }),
      startHandoffEnrolment: () => run('challenge', () => challengeOf('face')),
      completeHandoffFace: () =>
        run('face', () =>
          decide(store.faceTries, () => {
            store.hasFace = true;
          }),
        ),
    },
    biometricService: {
      get: () =>
        run('enrolled', () =>
          ok({
            is_offered: isOffered,
            items: [
              store.hasFace && {
                modality: { name: 'face' },
                enrolled_at: { timestamp: dayAt(2026, 12, 18) },
                matches_document: store.document ? true : null,
              },
              store.hasVoice && { modality: { name: 'voice' }, enrolled_at: { timestamp: dayAt(2026, 12, 18) } },
            ].filter(Boolean),
          }),
        ),
      startEnrolment: ({ modality }) => guarded('challenge', () => challengeOf(modality, 3)),
      startChallenge: ({ modality }) => run('challenge', () => challengeOf(modality, 1)),
      completeFace: () =>
        run('face', () =>
          decide(store.faceTries, () => {
            store.hasFace = true;
          }),
        ),
      completeVoice: ({ recordings = [] } = {}) =>
        run('voice', () =>
          recordings.length && recordings.every(isWav)
            ? decide(store.voiceTries, () => {
                store.hasVoice = true;
              })
            : refused(503),
        ),
      remove: ({ modality }) =>
        guarded('remove', () => {
          store.hasFace = modality === 'face' ? false : store.hasFace;
          store.hasVoice = modality === 'voice' ? false : store.hasVoice;
          store.level = modality === 'face' && store.level === 'verified' ? 'basic' : store.level;

          return ok({ removed: true });
        }),
    },
  };
}

/**
 * A camera, a microphone and a file reader that need no hardware.
 *
 * @param {Object} [devices]
 * @param {string} [devices.camera='ok'] `ok`, `none` (no camera) or `denied` (the browser blocked it).
 * @param {string} [devices.microphone='ok'] The same for the microphone, or `silent`: it opens but records nothing.
 * @param {boolean} [devices.isDark=false] Whether the camera sees too little light.
 */
export function storyMediaOf({ camera = 'ok', microphone = 'ok', isDark = false } = {}) {
  const opened = (device) =>
    Promise.resolve(
      device === 'ok'
        ? { ok: true, stream: STREAM, problem: '' }
        : { ok: false, stream: null, problem: device === 'denied' ? 'denied' : 'none' },
    );
  const luminance = isDark ? DARK : BRIGHT;

  return {
    openCamera: () => opened(camera),
    openMicrophone: () => opened(microphone === 'silent' ? 'ok' : microphone),
    attach: () => {},
    release: () => {},
    grabFrame: () => ({ base64: PICTURE, luminance }),
    brightnessOf: () => luminance,
    imageOfFile: async (file) => {
      if (file.size > FILE_LIMIT) {
        return { ok: false, problem: 'too_large' };
      }

      return file.type.startsWith('image/')
        ? { ok: true, base64: PICTURE, preview: `data:image/png;base64,${PICTURE}`, problem: '' }
        : { ok: false, problem: 'not_image' };
    },
    record: () => ({ stop: async () => (microphone === 'silent' ? '' : RECORDING) }),
    listen: (stream, onLevel) => {
      let heard = 0;
      const timer = setInterval(() => {
        onLevel(LEVELS[heard % LEVELS.length]);
        heard += 1;
      }, 80);

      return () => clearInterval(timer);
    },
  };
}
