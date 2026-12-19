import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ASSISTANT_VIEWS,
  DATA_ERRORS,
  DATE_ORDERS,
  DOCUMENT_OUTCOMES,
  DOCUMENT_SIDES,
  FACE_POSITIONS,
  HANDOFF_STATES,
  PART_STATES,
  RESULT_KINDS,
  SAMPLE_LIMITS,
  SAMPLE_OUTCOMES,
  SIGNATURE_PROBLEMS,
  START_OUTCOMES,
  REQUEST_DISMISSED,
  VERIFICATION_EVENTS,
  VERIFICATION_LEVELS,
  ageOn,
  base64BytesOf,
  clockOf,
  compactNumber,
  dataProblemsOf,
  dateOrderOf,
  describeFormat,
  displayLinkOf,
  documentSidesOf,
  entryViewOf,
  eventOf,
  firstPendingPartOf,
  fitsSample,
  fromIsoDate,
  handoffLinkOf,
  isHalfway,
  isHandoffOver,
  isSamePerson,
  isTooDark,
  levelOfEntity,
  luminanceOf,
  minutesUntil,
  mismatchLinesOf,
  nextViewOf,
  numberEndingOf,
  partsOf,
  readBiometrics,
  readChallenge,
  readCountryPacks,
  readDocumentAnswer,
  readHandoff,
  readOpenedHandoff,
  readSampleAnswer,
  readStartAnswer,
  readRequests,
  readStatus,
  ASSURANCE_LEVELS,
  resultKindOf,
  ringMarksOf,
  scaleToFit,
  secondsUntil,
  signatureProblemOf,
  stripDataUrl,
  strokePointOf,
  strokesPathOf,
  toIsoDate,
  tokenOfFragment,
  validateData,
  valuesOfStatus,
  waveBarsOf,
  withUnavailable,
} from '../src/components/identity/person-verification/shared/verification-flow.js';

const TOKEN = 'k3J9dQ2mZx7Lw0Rb5Tn8Vc1Yh4Gf6Sa2Pe9Ui3Oq7Mn';
const NOW = Date.UTC(2026, 11, 18, 15, 0, 0);

const answerOf = (result, extra = {}) => ({ success: true, status: 200, result, ...extra });
const failureOf = (status) => ({ success: false, status, result: null });

const caseOf = (extra = {}) => ({
  case_status: { name: 'draft' },
  country_code: 'CO',
  person: {
    first_name: 'Laura',
    last_name: 'Rojas',
    birth_date: '1990-04-12',
    document_type: 'cc',
    document_number: '1032456789',
  },
  document: null,
  decided_at: null,
  ...extra,
});

const readDocument = {
  type: 'cc',
  country_code: 'CO',
  number_ending: '6789',
  expires_on: null,
  read_at: { timestamp: NOW },
  matches: { number: true, names: true, birth_date: true },
};

const missingOf = (...codes) => codes.map((code) => ({ code, ok: false }));

const statusOf = ({ level = 'unverified', verificationCase = caseOf(), missing = [] } = {}) =>
  readStatus(answerOf({ level: { name: level }, is_verified: level === 'verified', case: verificationCase, missing }));

const offered = { ok: true, isOffered: true, face: null, voice: null };
const notOffered = { ok: true, isOffered: false, face: null, voice: null };
const withFace = { ok: true, isOffered: true, face: { enrolledAt: NOW, matchesDocument: true }, voice: null };

const COUNTRIES = readCountryPacks(
  answerOf({
    items: [
      {
        country_code: 'CO',
        minimum_age: 18,
        documents: [
          {
            type: 'cc',
            label: { en: 'Citizenship card', es: 'Cédula de ciudadanía' },
            format: '^\\d{6,10}$',
            placeholder: '1032456789',
          },
          { type: 'passport', label: { en: 'Passport', es: 'Pasaporte' }, format: '^[A-Z0-9]{6,9}$', expires: true },
        ],
      },
      { country_code: 'US', minimum_age: 18, documents: [{ type: 'drivers_license', label: { en: "Driver's license" } }] },
      { country_code: '', documents: [] },
    ],
  }),
  'es',
).countries;

/* The case */

test('a document number is compared without spaces, dots or dashes, and only its ending is shown', () => {
  assert.equal(compactNumber(' 1.032-456 789 '), '1032456789');
  assert.equal(compactNumber('ab 12'), 'AB12');
  assert.equal(compactNumber(null), '');
  assert.equal(numberEndingOf('1.032.456.789'), '6789');
});

test('reads the verification of a person who never started', () => {
  const status = readStatus(answerOf({ level: { name: 'unverified' }, is_verified: false, case: null, missing: [] }));

  assert.equal(status.ok, true);
  assert.equal(status.hasCase, false);
  assert.equal(status.level, VERIFICATION_LEVELS.unverified);
  assert.equal(status.document, null);
  assert.deepEqual(status.missing, []);
});

test('reads a case with its person, its document and only the checks that failed', () => {
  const status = statusOf({
    level: 'basic',
    verificationCase: caseOf({ document: readDocument, decided_at: { timestamp: NOW } }),
    missing: [{ code: 'face_enrolled', ok: false }, { code: 'document_read', ok: true }, { ok: false }],
  });

  assert.equal(status.level, VERIFICATION_LEVELS.basic);
  assert.equal(status.caseStatus, 'draft');
  assert.equal(status.person.countryCode, 'co');
  assert.equal(status.person.documentNumber, '1032456789');
  assert.deepEqual(status.document.matches, { number: true, names: true, birthDate: true });
  assert.equal(status.document.numberEnding, '6789');
  assert.deepEqual(status.missing, ['face_enrolled']);
  assert.equal(status.decidedAt, NOW);
});

test('an answer that failed, or an unknown level, never reads as verified', () => {
  assert.deepEqual(readStatus(failureOf(500)), { ok: false });
  assert.deepEqual(readStatus(null), { ok: false });
  assert.equal(readStatus(answerOf({ level: { name: 'gold' }, case: null })).level, VERIFICATION_LEVELS.unverified);
  assert.equal(readStatus(answerOf({ level: 'verified', case: null })).isVerified, false);
});

test('reads the level of trust only when it is one of the three', () => {
  const verified = readStatus(
    answerOf({ level: { name: 'verified' }, is_verified: true, case: null, assurance_level: 'high', has_second_factor: true }),
  );
  const unknown = readStatus(answerOf({ level: { name: 'verified' }, is_verified: true, case: null, assurance_level: 'gold' }));
  const before = readStatus(answerOf({ level: { name: 'basic' }, is_verified: false, case: null }));

  assert.equal(verified.assuranceLevel, ASSURANCE_LEVELS.high);
  assert.equal(verified.hasSecondFactor, true);
  assert.equal(unknown.assuranceLevel, '');
  assert.equal(before.assuranceLevel, '');
  assert.equal(before.hasSecondFactor, false);
});

test('a document that was never read is no document', () => {
  const status = statusOf({ verificationCase: caseOf({ document: { type: 'cc', read_at: null } }) });

  assert.equal(status.document, null);
});

test('reads what a person enrolled and whether faces and voices are offered', () => {
  const read = readBiometrics(
    answerOf({
      is_offered: true,
      items: [
        { modality: { name: 'face' }, enrolled_at: { timestamp: NOW }, matches_document: false },
        { modality: 'voice', created: NOW },
      ],
    }),
  );

  assert.equal(read.isOffered, true);
  assert.deepEqual(read.face, { enrolledAt: NOW, matchesDocument: false });
  assert.deepEqual(read.voice, { enrolledAt: NOW, matchesDocument: null });
  assert.deepEqual(readBiometrics(answerOf({ is_offered: false, items: [] })), {
    ok: true,
    isOffered: false,
    face: null,
    voice: null,
  });
  assert.deepEqual(readBiometrics(failureOf(503)), { ok: false, isOffered: false, face: null, voice: null });
});

/* The parts and the screens */

test('nothing is done before a case exists', () => {
  const status = readStatus(answerOf({ level: { name: 'unverified' }, case: null, missing: [] }));
  const parts = partsOf({ status, biometrics: offered });

  assert.deepEqual(parts, { data: PART_STATES.todo, document: PART_STATES.todo, face: PART_STATES.todo });
  assert.equal(firstPendingPartOf(parts), 'data');
  assert.equal(isHalfway({ status, parts }), false);
  assert.equal(entryViewOf({ status, parts }), ASSISTANT_VIEWS.intro);
});

test('with the data declared the document follows, and the verification is halfway', () => {
  const status = statusOf({ missing: missingOf('document_read', 'face_enrolled') });
  const parts = partsOf({ status, biometrics: offered });

  assert.deepEqual(parts, { data: PART_STATES.done, document: PART_STATES.todo, face: PART_STATES.todo });
  assert.equal(isHalfway({ status, parts }), true);
  assert.equal(nextViewOf({ status, parts }), ASSISTANT_VIEWS.document);
  assert.equal(entryViewOf({ status, parts }), ASSISTANT_VIEWS.document);
});

test('data the service found wrong sends the person back to their data', () => {
  const status = statusOf({ missing: missingOf('document_number_valid', 'document_read') });
  const parts = partsOf({ status, biometrics: offered });

  assert.equal(parts.data, PART_STATES.todo);
  assert.equal(entryViewOf({ status, parts }), ASSISTANT_VIEWS.data);
});

test('a document that does not match what was typed is not done', () => {
  const document = { ...readDocument, matches: { number: false, names: true, birth_date: true } };
  const status = statusOf({
    verificationCase: caseOf({ document }),
    missing: missingOf('document_number_matches', 'face_enrolled'),
  });

  assert.equal(partsOf({ status, biometrics: offered }).document, PART_STATES.todo);
  assert.deepEqual(
    mismatchLinesOf(status).map((line) => [line.field, line.isMatch]),
    [
      ['number', false],
      ['names', true],
      ['birthDate', true],
    ],
  );
  assert.equal(mismatchLinesOf(status)[0].typedEnding, '6789');
});

test('somebody who left only the face undone is told so before being taken to it', () => {
  const status = statusOf({
    level: 'basic',
    verificationCase: caseOf({ document: readDocument }),
    missing: missingOf('face_enrolled'),
  });
  const parts = partsOf({ status, biometrics: offered });

  assert.deepEqual(parts, { data: PART_STATES.done, document: PART_STATES.done, face: PART_STATES.todo });
  assert.equal(entryViewOf({ status, parts }), ASSISTANT_VIEWS.result);
  assert.equal(resultKindOf({ status, parts }), RESULT_KINDS.pending);
  assert.equal(nextViewOf({ status, parts }), ASSISTANT_VIEWS.face);
});

test('a face that does not match the document is not done', () => {
  const status = statusOf({ verificationCase: caseOf({ document: readDocument }), missing: missingOf('face_matches_document') });
  const biometrics = { ...withFace, face: { enrolledAt: NOW, matchesDocument: false } };

  assert.equal(partsOf({ status, biometrics }).face, PART_STATES.todo);
});

test('with everything done the case is sent, because a level only rises when it is', () => {
  const status = statusOf({ verificationCase: caseOf({ document: readDocument }) });
  const parts = partsOf({ status, biometrics: withFace });

  assert.deepEqual(parts, { data: PART_STATES.done, document: PART_STATES.done, face: PART_STATES.done });
  assert.equal(nextViewOf({ status, parts }), ASSISTANT_VIEWS.send);
});

test('where documents and faces are not offered the person ends identified, never verified', () => {
  const draft = statusOf({ missing: missingOf('document_read', 'face_enrolled') });
  const draftParts = partsOf({ status: draft, biometrics: notOffered });

  assert.deepEqual(draftParts, { data: PART_STATES.done, document: PART_STATES.unavailable, face: PART_STATES.unavailable });
  assert.equal(nextViewOf({ status: draft, parts: draftParts }), ASSISTANT_VIEWS.send);

  const sent = statusOf({ level: 'basic', missing: missingOf('document_read', 'face_enrolled') });
  const sentParts = partsOf({ status: sent, biometrics: notOffered });

  assert.equal(nextViewOf({ status: sent, parts: sentParts }), ASSISTANT_VIEWS.result);
  assert.equal(entryViewOf({ status: sent, parts: sentParts }), ASSISTANT_VIEWS.result);
  assert.equal(resultKindOf({ status: sent, parts: sentParts }), RESULT_KINDS.identified);
});

test('a verified person has everything done and opens on the result', () => {
  const status = statusOf({ level: 'verified', verificationCase: caseOf({ document: readDocument }) });
  const parts = partsOf({ status });

  assert.deepEqual(parts, { data: PART_STATES.done, document: PART_STATES.done, face: PART_STATES.done });
  assert.equal(isHalfway({ status, parts }), false);
  assert.equal(entryViewOf({ status, parts }), ASSISTANT_VIEWS.result);
  assert.equal(resultKindOf({ status, parts }), RESULT_KINDS.verified);
});

test('a part the environment turned out not to offer stops being asked for', () => {
  const parts = { data: PART_STATES.done, document: PART_STATES.todo, face: PART_STATES.todo };

  assert.deepEqual(withUnavailable(parts, ['face']), { data: 'done', document: 'todo', face: 'unavailable' });
  assert.deepEqual(withUnavailable(parts, ['data']), parts);
  assert.deepEqual(withUnavailable(parts), parts);
});

test('the level of a record wins over its old boolean', () => {
  assert.equal(levelOfEntity({ verification_level: { name: 'basic' }, is_verified: true }), VERIFICATION_LEVELS.basic);
  assert.equal(levelOfEntity({ profile: { verification_level: 'verified' } }), VERIFICATION_LEVELS.verified);
  assert.equal(levelOfEntity({ is_verified: true }), VERIFICATION_LEVELS.verified);
  assert.equal(levelOfEntity({ profile: { is_verified: true } }), VERIFICATION_LEVELS.verified);
  assert.equal(levelOfEntity({ is_verified: 'yes' }), VERIFICATION_LEVELS.unverified);
  assert.equal(levelOfEntity(null), VERIFICATION_LEVELS.unverified);
});

test('only the record of the session is the same person', () => {
  const user = { identity: 'usr-1', payload: { id: 'usr-1b' } };

  assert.equal(isSamePerson(null, user), true);
  assert.equal(isSamePerson({ id: 'usr-1' }, user), true);
  assert.equal(isSamePerson({ identity: 'usr-1b' }, user), true);
  assert.equal(isSamePerson({ id: 'org-9' }, user), false);
  assert.equal(isSamePerson({ is_verified: false }, user), false);
  assert.equal(isSamePerson({ id: 'usr-1' }, null), false);
});

/* Dates and the form */

test('a date is typed in the order of the language and travels as ISO', () => {
  assert.equal(dateOrderOf('es-CO'), DATE_ORDERS.dayFirst);
  assert.equal(dateOrderOf('en'), DATE_ORDERS.monthFirst);
  assert.equal(toIsoDate('12/04/1990', DATE_ORDERS.dayFirst), '1990-04-12');
  assert.equal(toIsoDate('4-12-1990', DATE_ORDERS.monthFirst), '1990-04-12');
  assert.equal(toIsoDate('31/02/1990', DATE_ORDERS.dayFirst), '');
  assert.equal(toIsoDate('soon', DATE_ORDERS.dayFirst), '');
  assert.equal(fromIsoDate('1990-04-12', DATE_ORDERS.dayFirst), '12/04/1990');
  assert.equal(fromIsoDate('1990-04-12', DATE_ORDERS.monthFirst), '04/12/1990');
  assert.equal(fromIsoDate('', DATE_ORDERS.dayFirst), '');
});

test('an age counts whole years up to today', () => {
  assert.equal(ageOn('2008-12-18', NOW), 18);
  assert.equal(ageOn('2008-12-19', NOW), 17);
});

test('reads the countries and their documents as options, in the language asked', () => {
  assert.equal(COUNTRIES.length, 2);
  assert.equal(COUNTRIES[0].value, 'co');
  assert.equal(COUNTRIES[0].minimumAge, 18);
  assert.deepEqual(COUNTRIES[0].documents[0], {
    value: 'cc',
    label: 'Cédula de ciudadanía',
    format: '^\\d{6,10}$',
    example: '1032456789',
    expires: true,
  });
  assert.equal(COUNTRIES[1].documents[0].label, "Driver's license");
  assert.deepEqual(readCountryPacks(failureOf(500)), { ok: false, countries: [] });
});

test('a number format is described for a sentence', () => {
  assert.deepEqual(describeFormat('^\\d{6,10}$'), { kind: 'digits', min: 6, max: 10 });
  assert.deepEqual(describeFormat('^[A-Z0-9]{9}$'), { kind: 'mixed', min: 9, max: 9 });
  assert.deepEqual(describeFormat('^(?:\\d{3})$'), { kind: 'other', min: 0, max: 0 });
  assert.deepEqual(describeFormat(), { kind: 'other', min: 0, max: 0 });
});

const VALUES = {
  countryCode: 'co',
  documentType: 'cc',
  documentNumber: '1.032.456.789',
  birthDate: '12/04/1990',
  firstName: ' Laura ',
  lastName: 'Rojas',
};

test('data that is complete travels as the service takes it', () => {
  const { errors, payload } = validateData({ values: VALUES, countries: COUNTRIES, order: DATE_ORDERS.dayFirst, now: NOW });

  assert.deepEqual(errors, {});
  assert.deepEqual(payload, {
    country_code: 'co',
    first_name: 'Laura',
    last_name: 'Rojas',
    birth_date: '1990-04-12',
    document_type: 'cc',
    document_number: '1032456789',
  });
});

test('every field says what is wrong with it before anything is sent', () => {
  const check = (values) =>
    validateData({ values: { ...VALUES, ...values }, countries: COUNTRIES, order: DATE_ORDERS.dayFirst, now: NOW }).errors;

  assert.deepEqual(validateData({ values: {}, countries: COUNTRIES, now: NOW }).errors, {
    countryCode: DATA_ERRORS.required,
    documentType: DATA_ERRORS.required,
    documentNumber: DATA_ERRORS.required,
    birthDate: DATA_ERRORS.required,
    firstName: DATA_ERRORS.required,
    lastName: DATA_ERRORS.required,
  });
  assert.deepEqual(check({ documentNumber: '123' }), { documentNumber: DATA_ERRORS.numberInvalid });
  assert.deepEqual(check({ birthDate: '31/02/1990' }), { birthDate: DATA_ERRORS.dateInvalid });
  assert.deepEqual(check({ birthDate: '01/01/2030' }), { birthDate: DATA_ERRORS.dateInvalid });
  assert.deepEqual(check({ birthDate: '19/12/2008' }), { birthDate: DATA_ERRORS.underAge });
  assert.deepEqual(check({ documentType: 'drivers_license' }), { documentType: DATA_ERRORS.required });
});

test('what the service found wrong lands on its field, and a document already taken on none', () => {
  assert.deepEqual(dataProblemsOf({ missing: ['document_number_valid', 'of_age', 'document_read'], values: VALUES }), {
    errors: { documentNumber: DATA_ERRORS.numberInvalid, birthDate: DATA_ERRORS.underAge },
    isTaken: false,
  });
  assert.deepEqual(dataProblemsOf({ missing: ['names_present'], values: { firstName: 'Laura', lastName: '' } }).errors, {
    lastName: DATA_ERRORS.required,
  });
  assert.deepEqual(dataProblemsOf({ missing: ['document_unique'], values: VALUES }), { errors: {}, isTaken: true });
  assert.deepEqual(dataProblemsOf(), { errors: {}, isTaken: false });
});

test('the form starts from what is stored', () => {
  const status = statusOf();

  assert.deepEqual(valuesOfStatus(status, DATE_ORDERS.dayFirst), {
    countryCode: 'co',
    documentType: 'cc',
    documentNumber: '1032456789',
    birthDate: '12/04/1990',
    firstName: 'Laura',
    lastName: 'Rojas',
  });
  assert.equal(valuesOfStatus(null).countryCode, '');
});

/* The document */

test('a passport has one side and every other document two', () => {
  assert.deepEqual(documentSidesOf('passport'), [DOCUMENT_SIDES.front]);
  assert.deepEqual(documentSidesOf('cc'), [DOCUMENT_SIDES.front, DOCUMENT_SIDES.back]);
});

test('reads what happened to a document that was sent', () => {
  const read = answerOf({
    level: { name: 'unverified' },
    case: caseOf({ document: readDocument }),
    missing: missingOf('face_enrolled'),
  });
  const outcomeOf = (...codes) =>
    readDocumentAnswer(
      answerOf({ level: { name: 'unverified' }, case: caseOf({ document: readDocument }), missing: missingOf(...codes) }),
    ).outcome;

  assert.equal(readDocumentAnswer(read).outcome, DOCUMENT_OUTCOMES.read);
  assert.equal(readDocumentAnswer(read).status.document.numberEnding, '6789');
  assert.equal(outcomeOf('document_names_match'), DOCUMENT_OUTCOMES.mismatch);
  assert.equal(outcomeOf('document_current', 'document_names_match'), DOCUMENT_OUTCOMES.expired);
  assert.equal(outcomeOf('document_not_altered'), DOCUMENT_OUTCOMES.altered);
  assert.equal(outcomeOf('document_of_declared_kind'), DOCUMENT_OUTCOMES.wrongKind);
  assert.equal(outcomeOf('document_read'), DOCUMENT_OUTCOMES.unread);
  assert.equal(readDocumentAnswer(failureOf(409)).outcome, DOCUMENT_OUTCOMES.unavailable);
  assert.equal(readDocumentAnswer(failureOf(413)).outcome, DOCUMENT_OUTCOMES.tooLarge);
  assert.equal(readDocumentAnswer(failureOf(422)).outcome, DOCUMENT_OUTCOMES.unread);
  assert.equal(readDocumentAnswer(failureOf(429)).outcome, DOCUMENT_OUTCOMES.limited);
  assert.equal(readDocumentAnswer(failureOf(503)).outcome, DOCUMENT_OUTCOMES.engineDown);
  assert.equal(readDocumentAnswer(failureOf(500)).outcome, DOCUMENT_OUTCOMES.failed);
  assert.equal(readDocumentAnswer({ success: true, result: null }).outcome, DOCUMENT_OUTCOMES.failed);
});

/* Size limits */

test('the limits are those of the service: 1.5 MB a picture, 300 KB a frame, 600 KB a recording', () => {
  assert.equal(SAMPLE_LIMITS.documentBytes, 1572864);
  assert.equal(SAMPLE_LIMITS.frameBytes, 307200);
  assert.equal(SAMPLE_LIMITS.recordingBytes, 614400);
});

test('only the base64 of a data address travels, and its bytes are counted without its padding', () => {
  assert.equal(stripDataUrl('data:image/jpeg;base64,QUJD'), 'QUJD');
  assert.equal(stripDataUrl('QUJD'), 'QUJD');
  assert.equal(base64BytesOf('QUJD'), 3);
  assert.equal(base64BytesOf('QUI='), 2);
  assert.equal(base64BytesOf('QQ=='), 1);
  assert.equal(base64BytesOf('data:image/png;base64,QUJD'), 3);
  assert.equal(base64BytesOf(''), 0);
});

test('a sample fits when the service would take it, counted as the service counts it', () => {
  const atLimit = 'A'.repeat(Math.ceil((SAMPLE_LIMITS.frameBytes * 4) / 3));

  assert.equal(fitsSample(atLimit, SAMPLE_LIMITS.frameBytes), true);
  assert.equal(fitsSample(`${atLimit}A`, SAMPLE_LIMITS.frameBytes), false);
  assert.equal(fitsSample(`data:image/jpeg;base64,${atLimit}`, SAMPLE_LIMITS.frameBytes), true);
  assert.equal(fitsSample('A'.repeat(Math.ceil((SAMPLE_LIMITS.documentBytes * 4) / 3) + 1), SAMPLE_LIMITS.documentBytes), false);
  assert.equal(fitsSample('A'.repeat(Math.ceil((SAMPLE_LIMITS.recordingBytes * 4) / 3)), SAMPLE_LIMITS.recordingBytes), true);
  assert.equal(fitsSample('', SAMPLE_LIMITS.frameBytes), false);
  assert.equal(fitsSample('not base64!', SAMPLE_LIMITS.frameBytes), false);
});

test('a picture is made smaller to fit and never larger', () => {
  assert.deepEqual(scaleToFit({ width: 4000, height: 3000, maxSide: 1600 }), { width: 1600, height: 1200 });
  assert.deepEqual(scaleToFit({ width: 600, height: 1200, maxSide: 800 }), { width: 400, height: 800 });
  assert.deepEqual(scaleToFit({ width: 640, height: 480, maxSide: 1600 }), { width: 640, height: 480 });
  assert.deepEqual(scaleToFit({ width: 0, height: 0, maxSide: 1600 }), { width: 0, height: 0 });
});

test('a frame is too dark by its own pixels', () => {
  const frameOf = (value) =>
    new Uint8ClampedArray(Array.from({ length: 16 }, (unused, index) => (index % 4 === 3 ? 255 : value)));

  assert.equal(Math.round(luminanceOf(frameOf(200))), 200);
  assert.equal(luminanceOf(new Uint8ClampedArray(0)), 0);
  assert.equal(isTooDark(luminanceOf(frameOf(20))), true);
  assert.equal(isTooDark(luminanceOf(frameOf(120))), false);
});

/* Challenges */

test('reads a challenge with its steps in the order they are asked', () => {
  const challenge = readChallenge(
    answerOf({
      id: 'chl-1',
      modality: { name: 'face' },
      steps: [{ name: 'center' }, 'left', { name: 'up' }],
      expires_at: { timestamp: NOW },
    }),
  );

  assert.deepEqual(challenge, { ok: true, id: 'chl-1', modality: 'face', steps: ['center', 'left', 'up'], expiresAt: NOW });
  assert.deepEqual(readChallenge(answerOf({ id: 'chl-1', steps: [] })), { ok: false });
  assert.deepEqual(readChallenge(failureOf(500)), { ok: false });
});

test('reads what happened when a challenge was asked for', () => {
  assert.equal(readStartAnswer(answerOf({ id: 'chl-1', steps: ['center'] })).outcome, START_OUTCOMES.started);
  assert.equal(readStartAnswer({ isCancelled: true }).outcome, START_OUTCOMES.cancelled);
  assert.equal(readStartAnswer(failureOf(409)).outcome, START_OUTCOMES.notOffered);
  assert.equal(readStartAnswer(failureOf(429)).outcome, START_OUTCOMES.limited);
  assert.equal(readStartAnswer(failureOf(503)).outcome, START_OUTCOMES.unavailable);
  assert.equal(readStartAnswer(failureOf(410)).outcome, START_OUTCOMES.gone);
  assert.equal(readStartAnswer(failureOf(500)).outcome, START_OUTCOMES.error);
});

test('reads what the service decided of the samples', () => {
  assert.deepEqual(readSampleAnswer(answerOf({ passed: true })), {
    outcome: SAMPLE_OUTCOMES.passed,
    reason: '',
    attemptsLeft: 0,
  });
  assert.deepEqual(readSampleAnswer(answerOf({ passed: false, reason: { name: 'not_live' }, attempts_left: 2 })), {
    outcome: SAMPLE_OUTCOMES.failed,
    reason: 'not_live',
    attemptsLeft: 2,
  });
  assert.deepEqual(readSampleAnswer(answerOf({ passed: false, reason: 'no_match', attempts_left: 0 })), {
    outcome: SAMPLE_OUTCOMES.spent,
    reason: 'no_match',
    attemptsLeft: 0,
  });
  assert.equal(readSampleAnswer(failureOf(503)).outcome, SAMPLE_OUTCOMES.unavailable);
  assert.equal(readSampleAnswer(failureOf(410)).outcome, SAMPLE_OUTCOMES.gone);
  assert.equal(readSampleAnswer(failureOf(429)).outcome, SAMPLE_OUTCOMES.limited);
  assert.equal(readSampleAnswer(failureOf(500)).outcome, SAMPLE_OUTCOMES.error);
});

test('time left is counted up and shown as a clock', () => {
  assert.equal(secondsUntil(NOW + 91500, NOW), 92);
  assert.equal(secondsUntil(NOW - 1000, NOW), 0);
  assert.equal(secondsUntil(null, NOW), 0);
  assert.equal(clockOf(92), '1:32');
  assert.equal(clockOf(5), '0:05');
  assert.equal(clockOf(-3), '0:00');
  assert.equal(minutesUntil(NOW + 14 * 60000 + 1000, NOW), 15);
  assert.equal(minutesUntil(NOW - 1, NOW), 0);
});

test('the ring has sixty marks and fills the side that is asked', () => {
  const idle = ringMarksOf();
  const sideOf = (marks, side) => marks.filter((mark) => mark.side === side);

  assert.equal(idle.length, 60);
  assert.equal(
    idle.some((mark) => mark.isFilled || mark.isAsked),
    false,
  );
  assert.deepEqual(
    ['up', 'right', 'down', 'left'].map((side) => sideOf(idle, side).length),
    [15, 15, 15, 15],
  );

  const turning = ringMarksOf({ done: ['left'], now: FACE_POSITIONS.right, progress: 0.4 });

  assert.equal(
    sideOf(turning, 'left').every((mark) => mark.isFilled),
    true,
  );
  assert.equal(sideOf(turning, 'right').filter((mark) => mark.isFilled).length, 6);
  assert.equal(sideOf(turning, 'right').filter((mark) => mark.isAsked).length, 9);
  assert.equal(
    sideOf(turning, 'up').some((mark) => mark.isFilled || mark.isAsked),
    false,
  );
});

test('looking straight runs around the whole ring without filling a side, and the end fills it all', () => {
  const straight = ringMarksOf({ now: FACE_POSITIONS.center, progress: 0.5 });

  assert.equal(straight.filter((mark) => mark.isAsked).length, 30);
  assert.equal(
    straight.some((mark) => mark.isFilled),
    false,
  );
  assert.equal(
    ringMarksOf({ isComplete: true }).every((mark) => mark.isFilled),
    true,
  );
  assert.equal(ringMarksOf({ now: 'up', progress: 7 }).filter((mark) => mark.isFilled).length, 15);
});

test('a wave shows the last levels heard, each between 0 and 1', () => {
  assert.deepEqual(waveBarsOf([0.2, 2, -1], 4), [0.2, 1, 0, null]);
  assert.deepEqual(waveBarsOf([0.1, 0.2, 0.3], 2), [0.2, 0.3]);
  assert.equal(waveBarsOf().length, 44);
});

/* The link for a second device */

test('the secret of a link is read from the fragment and from nothing that is not one', () => {
  assert.equal(tokenOfFragment(`#${TOKEN}`), TOKEN);
  assert.equal(tokenOfFragment(TOKEN), TOKEN);
  assert.equal(tokenOfFragment('#short'), '');
  assert.equal(tokenOfFragment(`#${TOKEN}&next=/admin`), '');
  assert.equal(tokenOfFragment('#<script>alert(1)</script>'), '');
  assert.equal(tokenOfFragment(''), '');
  assert.equal(tokenOfFragment(null), '');
});

test('the address the service answers wins', () => {
  const url = `https://id.acme.co/verify/phone#${TOKEN}`;

  assert.equal(handoffLinkOf({ url, continueUrl: 'https://other.acme.co/continue', token: TOKEN }), url);
});

test('without it the link is the page of the host with the secret in the fragment', () => {
  assert.equal(
    handoffLinkOf({ continueUrl: 'https://app.acme.co/verify/phone', token: TOKEN }),
    `https://app.acme.co/verify/phone#${TOKEN}`,
  );
  assert.equal(
    handoffLinkOf({ continueUrl: '/verify/phone', token: TOKEN, origin: 'https://app.acme.co/' }),
    `https://app.acme.co/verify/phone#${TOKEN}`,
  );
  assert.equal(
    handoffLinkOf({ continueUrl: 'https://app.acme.co/verify/phone#old', token: TOKEN }),
    `https://app.acme.co/verify/phone#${TOKEN}`,
  );
});

test('the secret never lands in the query string', () => {
  const links = [
    handoffLinkOf({ continueUrl: 'https://app.acme.co/verify/phone?org=acme', token: TOKEN }),
    handoffLinkOf({ continueUrl: '/verify/phone?lang=es', token: TOKEN, origin: 'https://app.acme.co' }),
    handoffLinkOf({ continueUrl: 'https://app.acme.co/', token: TOKEN }),
  ];

  links.forEach((link) => {
    const address = new URL(link);

    assert.equal(address.search.includes(TOKEN), false);
    assert.equal(address.pathname.includes(TOKEN), false);
    assert.equal(address.hash, `#${TOKEN}`);
  });
  assert.equal(new URL(links[0]).search, '?org=acme');
});

test('there is no link without a page to open, a web address or a real secret', () => {
  assert.equal(handoffLinkOf({ token: TOKEN }), '');
  assert.equal(handoffLinkOf({ continueUrl: '   ', token: TOKEN }), '');
  assert.equal(handoffLinkOf({ continueUrl: '/verify/phone', token: TOKEN }), '');
  assert.equal(handoffLinkOf({ continueUrl: '//evil.example/x', token: TOKEN, origin: 'https://app.acme.co' }), '');
  assert.equal(handoffLinkOf({ continueUrl: 'javascript:alert(1)', token: TOKEN }), '');
  assert.equal(handoffLinkOf({ continueUrl: 'https://app.acme.co/verify/phone', token: 'short' }), '');
  assert.equal(handoffLinkOf({ continueUrl: 'https://app.acme.co/verify/phone', token: `${TOKEN}?x=1` }), '');
  assert.equal(handoffLinkOf({ url: 'javascript:alert(1)' }), '');
  assert.equal(handoffLinkOf(), '');
});

test('a link is shown without its scheme', () => {
  assert.equal(displayLinkOf('https://app.acme.co/verify/phone'), 'app.acme.co/verify/phone');
  assert.equal(displayLinkOf(null), '');
});

test('reads a link as the first device follows it', () => {
  const created = readHandoff(
    answerOf({
      id: 'hof-1',
      step: { name: 'face' },
      status: { name: 'waiting' },
      expires_at: { timestamp: NOW },
      token: TOKEN,
      url: '',
    }),
  );

  assert.deepEqual(created, {
    ok: true,
    id: 'hof-1',
    step: 'face',
    state: HANDOFF_STATES.waiting,
    openedDevice: '',
    expiresAt: NOW,
    token: TOKEN,
    url: '',
  });

  const opened = readHandoff(answerOf({ id: 'hof-1', step: 'face', status: 'opened', opened_device: 'iPhone' }));

  assert.equal(opened.state, HANDOFF_STATES.opened);
  assert.equal(opened.openedDevice, 'iPhone');
  assert.equal(opened.token, '');
  assert.equal(readHandoff(answerOf({ id: 'hof-1', status: 'strange' })).state, HANDOFF_STATES.waiting);
  assert.deepEqual(readHandoff(failureOf(410)), { ok: false, isGone: true, status: 410 });
  assert.deepEqual(readHandoff(failureOf(500)), { ok: false, isGone: false, status: 500 });
  assert.equal(isHandoffOver(HANDOFF_STATES.expired), true);
  assert.equal(isHandoffOver(HANDOFF_STATES.cancelled), true);
  assert.equal(isHandoffOver(HANDOFF_STATES.finished), false);
});

test('reads what the phone learns when it opens a link', () => {
  const opened = readOpenedHandoff(
    answerOf({
      pass: 'pass-1',
      handoff: { step: { name: 'face' }, expires_at: { timestamp: NOW } },
      person: { display_name: 'Laura Rojas' },
      progress: { data: true, document: true, face: false },
    }),
  );

  assert.deepEqual(opened, {
    ok: true,
    pass: 'pass-1',
    step: 'face',
    expiresAt: NOW,
    personName: 'Laura Rojas',
    parts: { data: PART_STATES.done, document: PART_STATES.done, face: PART_STATES.todo },
  });
  assert.deepEqual(readOpenedHandoff(failureOf(410)), { ok: false, isGone: true });
  assert.deepEqual(readOpenedHandoff(failureOf(503)), { ok: false, isGone: false });
  assert.deepEqual(readOpenedHandoff(failureOf(404)), { ok: false, isGone: true });
  assert.deepEqual(readOpenedHandoff(failureOf(429)), { ok: false, isGone: false });
  assert.deepEqual(readOpenedHandoff(failureOf(400)), { ok: false, isGone: false });
  assert.deepEqual(readOpenedHandoff(answerOf({ pass: '' })), { ok: false, isGone: false });
});

/* The signature */

const strokeOf = (points, { from = 0, step = 40 } = {}) =>
  Array.from({ length: points }, (unused, index) => [0.1 + (index * 0.6) / points, 0.5, from + index * step]);

test('a point of a stroke is kept inside the box, in whole milliseconds since the first touch', () => {
  const box = { width: 512, height: 170 };

  assert.deepEqual(strokePointOf({ x: 256, y: 85, time: 1250.6, box, startedAt: 1000 }), [0.5, 0.5, 251]);
  assert.deepEqual(strokePointOf({ x: -20, y: 400, time: 900, box, startedAt: 1000 }), [0, 1, 0]);
  assert.deepEqual(strokePointOf({ x: 10, y: 10, time: 1000, box: { width: 0, height: 0 }, startedAt: 1000 }), [0, 0, 0]);
});

test('a drawing is a signature only when the service would take it', () => {
  assert.equal(signatureProblemOf([]), SIGNATURE_PROBLEMS.empty);
  assert.equal(signatureProblemOf([strokeOf(5)]), SIGNATURE_PROBLEMS.short);
  assert.equal(signatureProblemOf([strokeOf(20, { step: 5 })]), SIGNATURE_PROBLEMS.short);
  assert.equal(
    signatureProblemOf([Array.from({ length: 20 }, (unused, index) => [0.5, 0.5, index * 40])]),
    SIGNATURE_PROBLEMS.short,
  );
  assert.equal(signatureProblemOf([strokeOf(20)]), '');
  assert.equal(signatureProblemOf([strokeOf(20, { step: 7000 })]), SIGNATURE_PROBLEMS.long);
  assert.equal(
    signatureProblemOf(Array.from({ length: 61 }, (unused, index) => strokeOf(2, { from: index * 100 }))),
    SIGNATURE_PROBLEMS.long,
  );
  assert.equal(signatureProblemOf([strokeOf(4001, { step: 1 })]), SIGNATURE_PROBLEMS.long);
});

test('the strokes are drawn as the path of their box', () => {
  assert.equal(
    strokesPathOf(
      [
        [
          [0, 0, 0],
          [0.5, 1, 10],
        ],
        [],
        [[1, 0.5, 20]],
      ],
      { width: 512, height: 170 },
    ),
    'M0.0 0.0L256.0 170.0M512.0 85.0',
  );
  assert.equal(strokesPathOf(), '');
});

/* Events */

test('an event has the shape the hosts of the SDK already read', () => {
  assert.deepEqual(eventOf(VERIFICATION_EVENTS.submitted, { level: 'verified' }), {
    action: 'person-verification::submitted',
    namespace: 'veripass',
    payload: { level: 'verified' },
    error: null,
  });
  assert.equal(new Set(Object.values(VERIFICATION_EVENTS)).size, Object.keys(VERIFICATION_EVENTS).length);
});

test('what organizations asked of the person is read, and an answer that cannot be read asks nothing', () => {
  assert.deepEqual(readRequests({ success: false, status: 500 }), []);
  assert.deepEqual(readRequests({ success: true, result: {} }), []);
  assert.deepEqual(
    readRequests({
      success: true,
      result: {
        items: [
          { id: 'idvreq-1', asked_at: 1797690000000, organization: { id: 'org-1', display_name: 'Acme S.A.S.', logo_url: '' } },
          { id: '', organization: { id: 'org-2' } },
          null,
          { id: 'idvreq-3' },
        ],
      },
    }),
    [
      { id: 'idvreq-1', askedAt: 1797690000000, organization: { id: 'org-1', name: 'Acme S.A.S.', logoUrl: '' } },
      { id: 'idvreq-3', askedAt: 0, organization: { id: '', name: '', logoUrl: '' } },
    ],
  );
  assert.equal(REQUEST_DISMISSED, 'dismissed');
  assert.equal(VERIFICATION_EVENTS.requestDismissed, 'person-verification::request-dismissed');
});
