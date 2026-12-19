import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

import {
  PERSON_VERIFICATION_COPY,
  documentNameOf,
  personVerificationCopyOf,
} from '../src/components/identity/person-verification/shared/verification.copy.js';
import {
  CHECK_PARTS,
  FACE_POSITIONS,
  SIGNATURE_PROBLEMS,
  VERIFICATION_PARTS,
} from '../src/components/identity/person-verification/shared/verification-flow.js';
import {
  SECURITY_BIOMETRICS_COPY,
  securityBiometricsCopyOf,
} from '../src/components/security/account/biometrics/security-biometrics.copy.js';

const FAMILY = fileURLToPath(new URL('../src/components/identity/person-verification', import.meta.url));
const SEPARATOR = '·';
const FACE_REASONS = [
  'frames',
  'faces',
  'quality',
  'pose',
  'different_faces',
  'not_live',
  'not_the_document',
  'no_match',
  'engine_changed',
];
const VOICE_REASONS = ['recordings', 'quality', 'phrase', 'different_voices', 'replayed', 'synthetic'];

const entriesOf = (value, prefix = '') =>
  Object.entries(value).flatMap(([key, child]) =>
    child && typeof child === 'object' ? entriesOf(child, `${prefix}${key}.`) : [[`${prefix}${key}`, child]],
  );
const keysOf = (value) =>
  entriesOf(value)
    .map(([key]) => key)
    .sort();
const placeholdersOf = (text) => (String(text).match(/\{\w+\}/g) || []).sort();
const filesOf = (folder) =>
  readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);

    return statSync(path).isDirectory() ? filesOf(path) : [path];
  });

const BOTH = [
  ['person verification', PERSON_VERIFICATION_COPY],
  ['face and voice of the account security', SECURITY_BIOMETRICS_COPY],
];

BOTH.forEach(([name, copy]) => {
  test(`${name}: Spanish covers every English key and nothing more`, () => {
    assert.deepEqual(keysOf(copy.es), keysOf(copy.en));
  });

  test(`${name}: every sentence is written, in both languages`, () => {
    const empty = ['en', 'es'].flatMap((locale) =>
      entriesOf(copy[locale])
        .filter(([, text]) => typeof text !== 'string' || !text.trim())
        .map(([key]) => `${locale}.${key}`),
    );

    assert.deepEqual(empty, []);
  });

  test(`${name}: a sentence fills the same values in both languages`, () => {
    const spanish = Object.fromEntries(entriesOf(copy.es));
    const uneven = entriesOf(copy.en)
      .filter(([key, text]) => placeholdersOf(text).join() !== placeholdersOf(spanish[key]).join())
      .map(([key]) => key);

    assert.deepEqual(uneven, []);
  });

  test(`${name}: no sentence uses the middle dot as a separator`, () => {
    const dotted = ['en', 'es'].flatMap((locale) =>
      entriesOf(copy[locale])
        .filter(([, text]) => String(text).includes(SEPARATOR))
        .map(([key]) => `${locale}.${key}`),
    );

    assert.deepEqual(dotted, []);
  });
});

test('a locale resolves to its language and an unknown one to English', () => {
  assert.equal(personVerificationCopyOf({ locale: 'es' }).intro.title, PERSON_VERIFICATION_COPY.es.intro.title);
  assert.equal(personVerificationCopyOf({ locale: 'es-CO' }).intro.title, PERSON_VERIFICATION_COPY.es.intro.title);
  assert.equal(personVerificationCopyOf({ locale: 'fr' }).intro.title, PERSON_VERIFICATION_COPY.en.intro.title);
  assert.equal(personVerificationCopyOf().intro.title, PERSON_VERIFICATION_COPY.en.intro.title);
  assert.equal(securityBiometricsCopyOf({ locale: 'es-MX' }).group, SECURITY_BIOMETRICS_COPY.es.group);
  assert.equal(securityBiometricsCopyOf().group, SECURITY_BIOMETRICS_COPY.en.group);
});

test('a host changes one sentence and keeps the rest', () => {
  const copy = personVerificationCopyOf({ locale: 'es', copy: { intro: { title: 'Verifica tu cuenta' } } });

  assert.equal(copy.intro.title, 'Verifica tu cuenta');
  assert.equal(copy.intro.lead, PERSON_VERIFICATION_COPY.es.intro.lead);
  assert.equal(PERSON_VERIFICATION_COPY.es.intro.title, 'Verifica tu identidad');
  assert.equal(securityBiometricsCopyOf({ locale: 'es', copy: { group: 'Biometría' } }).group, 'Biometría');
});

test('a document is named in its language, and one without a name is still a document', () => {
  const spanish = personVerificationCopyOf({ locale: 'es' });

  assert.equal(documentNameOf(spanish, 'cc'), 'cédula');
  assert.equal(documentNameOf(spanish, 'passport'), 'pasaporte');
  assert.equal(documentNameOf(spanish, 'unknown_kind'), 'documento');
  assert.equal(documentNameOf(personVerificationCopyOf(), ''), PERSON_VERIFICATION_COPY.en.documents.fallback);
});

['en', 'es'].forEach((locale) => {
  const copy = PERSON_VERIFICATION_COPY[locale];

  test(`${locale}: every state the service can answer has its sentence`, () => {
    const missing = [
      ...Object.values(FACE_POSITIONS)
        .filter((position) => !copy.face.asks[position])
        .map((position) => `face.asks.${position}`),
      ...FACE_REASONS.filter((reason) => !copy.face.reasons[reason]).map((reason) => `face.reasons.${reason}`),
      ...VOICE_REASONS.filter((reason) => !copy.voice.reasons[reason]).map((reason) => `voice.reasons.${reason}`),
      ...Object.values(SIGNATURE_PROBLEMS)
        .filter((problem) => !copy.signature[problem])
        .map((problem) => `signature.${problem}`),
      ...Object.values(VERIFICATION_PARTS)
        .filter((part) => !copy.parts[part]?.title)
        .map((part) => `parts.${part}.title`),
      ...['iPhone', 'iPad', 'Android']
        .filter((device) => !copy.handoff.devices[device])
        .map((device) => `handoff.devices.${device}`),
      ...['fallback']
        .filter((reason) => !copy.face.reasons[reason] || !copy.voice.reasons[reason])
        .map((reason) => `reasons.${reason}`),
    ];

    assert.deepEqual(missing, []);
  });
});

test('every check of the engine belongs to a part of the assistant', () => {
  assert.equal(
    Object.values(CHECK_PARTS).every((part) => Object.values(VERIFICATION_PARTS).includes(part)),
    true,
  );
});

test('every sentence a screen asks for by name exists', () => {
  const leaves = keysOf(PERSON_VERIFICATION_COPY.en);
  const groups = leaves.filter((key) => key.split('.').length > 2).map((key) => key.split('.').slice(0, 2).join('.'));
  const known = new Set([...leaves, ...groups]);
  const sections = Object.keys(PERSON_VERIFICATION_COPY.en);
  const asked = filesOf(FAMILY)
    .filter((path) => path.endsWith('.jsx'))
    .flatMap((path) => {
      const source = readFileSync(path, 'utf8');
      const direct = [...source.matchAll(/\bcopy\.(\w+)\.(\w+)(?![\w.[(])/g)].map((match) => `${match[1]}.${match[2]}`);
      const aliased = [...source.matchAll(/\bconst texts = copy\.(\w+);/g)].flatMap((alias) =>
        [...source.matchAll(/\btexts\.(\w+)(?![\w.[(])/g)].map((match) => `${alias[1]}.${match[1]}`),
      );

      return [...direct, ...aliased].filter((key) => sections.includes(key.split('.')[0])).map((key) => ({ key, path }));
    });
  const unknown = asked.filter(({ key }) => !known.has(key)).map(({ key, path }) => `${key} (${path.slice(FAMILY.length + 1)})`);

  assert.notEqual(asked.length, 0);
  assert.deepEqual([...new Set(unknown)], []);
});
