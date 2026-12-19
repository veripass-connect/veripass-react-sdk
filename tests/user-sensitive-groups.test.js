import { test } from 'node:test';
import assert from 'node:assert/strict';

import { USER_MANAGER_COPY } from '../src/components/user/user-management/manager/user-manager.copy.js';
import {
  SENSITIVE_FIELDS,
  SENSITIVE_GROUPS,
  sensitiveChangesOf,
  sensitiveDraftOf,
} from '../src/components/user/user-management/manager/user-sensitive-groups.js';

/** The fields `information_sensitive` has in the service (`user-information-sensitive.model.js`), as they are named there. */
const SERVICE_FIELDS = [
  'country_birth',
  'marital_status',
  'children',
  'pets',
  'residence_housing_type',
  'ethnicity',
  'passport_number',
  'visas',
  'driver_license_number',
  'travel_history',
  'occupation',
  'occupation_industry',
  'education_level',
  'employment_status',
  'professional_memberships',
  'primary_language',
  'secondary_languages',
  'medical_history',
  'medical_issues',
  'genetic_information',
  'disability_status',
  'political_affiliation',
  'religion',
  'sexual_orientation',
  'voting_status',
  'criminal_records',
  'veteran_status',
  'veteran_country',
  'interests',
  'subscription_services',
  'social_clubs',
];

test('the 31 sensitive data are in eight groups, each exactly once', () => {
  assert.equal(SENSITIVE_GROUPS.length, 8);
  assert.equal(SENSITIVE_FIELDS.length, 31);
  assert.equal(new Set(SENSITIVE_FIELDS).size, 31);
  assert.deepEqual([...SENSITIVE_FIELDS].sort(), [...SERVICE_FIELDS].sort());
  assert.equal(new Set(SENSITIVE_GROUPS.map((group) => group.key)).size, 8);
});

test('the groups have the sizes the board draws', () => {
  assert.deepEqual(
    SENSITIVE_GROUPS.map((group) => [group.key, group.fields.length]),
    [
      ['origin', 6],
      ['documents', 4],
      ['work', 5],
      ['languages', 2],
      ['health', 4],
      ['beliefs', 4],
      ['records', 3],
      ['interests', 3],
    ],
  );
});

test('every group and every datum has its text and its example in both languages', () => {
  [USER_MANAGER_COPY.en, USER_MANAGER_COPY.es].forEach((copy) => {
    SENSITIVE_GROUPS.forEach((group) => assert.ok(copy.sensitive.groups[group.key], group.key));
    SENSITIVE_FIELDS.forEach((field) => {
      assert.ok(copy.sensitive.fields[field], field);
      assert.ok(copy.sensitive.placeholders[field], field);
      assert.notEqual(copy.sensitive.placeholders[field], copy.sensitive.fields[field], field);
    });
    assert.deepEqual(Object.keys(copy.sensitive.fields).sort(), [...SENSITIVE_FIELDS].sort());
    assert.deepEqual(Object.keys(copy.sensitive.groups).sort(), SENSITIVE_GROUPS.map((group) => group.key).sort());
  });
});

test('the fields of a group are edited as texts and only what changed is sent', () => {
  const health = SENSITIVE_GROUPS.find((group) => group.key === 'health');
  const stored = { disability_status: 'Ninguna', medical_issues: null, children: 2 };
  const draft = sensitiveDraftOf(health, stored);

  assert.deepEqual(draft, { medical_history: '', medical_issues: '', genetic_information: '', disability_status: 'Ninguna' });
  assert.deepEqual(sensitiveChangesOf(health, stored, draft), {});
  assert.deepEqual(sensitiveChangesOf(health, stored, { ...draft, medical_issues: ' Asma ', disability_status: '' }), {
    medical_issues: 'Asma',
    disability_status: '',
  });
  assert.deepEqual(sensitiveDraftOf(SENSITIVE_GROUPS[0], stored).children, '2');
});
