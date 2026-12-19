/**
 * The 31 data of the sensitive information of an account, in the eight groups the screen opens
 * one by one. Every field of the service belongs to exactly one group.
 */
export const SENSITIVE_GROUPS = Object.freeze([
  {
    key: 'origin',
    fields: ['country_birth', 'marital_status', 'children', 'pets', 'residence_housing_type', 'ethnicity'],
  },
  { key: 'documents', fields: ['passport_number', 'visas', 'driver_license_number', 'travel_history'] },
  {
    key: 'work',
    fields: ['occupation', 'occupation_industry', 'education_level', 'employment_status', 'professional_memberships'],
  },
  { key: 'languages', fields: ['primary_language', 'secondary_languages'] },
  { key: 'health', fields: ['medical_history', 'medical_issues', 'genetic_information', 'disability_status'] },
  { key: 'beliefs', fields: ['political_affiliation', 'religion', 'sexual_orientation', 'voting_status'] },
  { key: 'records', fields: ['criminal_records', 'veteran_status', 'veteran_country'] },
  { key: 'interests', fields: ['interests', 'subscription_services', 'social_clubs'] },
]);

export const SENSITIVE_FIELDS = Object.freeze(SENSITIVE_GROUPS.flatMap((group) => group.fields));

const textOf = (value) => {
  if (value === null || value === undefined) {
    return '';
  }

  return typeof value === 'string' ? value : String(value);
};

/** The values of a group as the fields that edit them take them: always a text. */
export const sensitiveDraftOf = (group, information = {}) =>
  Object.fromEntries(group.fields.map((field) => [field, textOf(information?.[field])]));

/** What changed in a group: only those fields are sent. */
export const sensitiveChangesOf = (group, information = {}, draft = {}) =>
  Object.fromEntries(
    group.fields
      .map((field) => [field, String(draft[field] ?? '').trim()])
      .filter(([field, value]) => value !== textOf(information?.[field]).trim()),
  );
