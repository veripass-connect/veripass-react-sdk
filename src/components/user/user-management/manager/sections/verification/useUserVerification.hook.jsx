import { VERIFICATION_LEVELS, documentEndOf } from '../../../shared/people-flow';

export const STEP_STATES = Object.freeze({ ready: 'ready', pending: 'pending' });

const REQUIRED_DATA = ['first_name', 'last_name', 'primary_email_address'];

/**
 * How far an account was checked, told from its profile alone: the level the service gives and
 * the three steps a verification goes through. It reads nothing else and changes nothing.
 *
 * @param {Object} args
 * @param {Object} args.account What `useUserAccount` answers.
 */
export function useUserVerification({ account }) {
  const profile = account.account.profile || {};
  const isVerified = account.level === VERIFICATION_LEVELS.verified;
  const hasDocument = Boolean(documentEndOf(profile.primary_national_id));
  const hasData = REQUIRED_DATA.every((field) => String(profile[field] || '').trim());
  const stateOf = (isReady) => (isReady ? STEP_STATES.ready : STEP_STATES.pending);

  return {
    level: account.level,
    steps: [
      { key: 'data', state: stateOf(hasData), detail: hasData ? 'dataComplete' : 'dataIncomplete' },
      {
        key: 'document',
        state: stateOf(isVerified),
        detail: isVerified ? 'documentChecked' : hasDocument ? 'documentRecorded' : 'documentMissing',
      },
      { key: 'face', state: stateOf(isVerified), detail: isVerified ? 'faceChecked' : 'facePending' },
    ],
  };
}
