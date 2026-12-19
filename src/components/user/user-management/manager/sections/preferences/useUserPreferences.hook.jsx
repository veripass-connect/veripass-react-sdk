import { useState } from 'react';

import { SAVE_OUTCOMES } from '../../../shared/people-flow';
import { NOTICE_SETTINGS } from '../../user-manager-flow';

/**
 * The preferences of an account: its language and the notices the person wants. Each choice is
 * saved the moment it is made.
 *
 * @param {Object} args
 * @param {Object} args.account What `useUserAccount` answers.
 */
export function useUserPreferences({ account }) {
  const [saving, setSaving] = useState(null);
  const [failure, setFailure] = useState('');
  const settings = account.account.settings || {};

  const save = async (key, changes) => {
    setSaving(key);
    setFailure('');

    const { outcome } = await account.save({ settings: changes });

    setSaving(null);
    setFailure(outcome === SAVE_OUTCOMES.done ? '' : outcome);
  };

  return {
    language: settings.language_preference || '',
    notices: NOTICE_SETTINGS.map((notice) => ({ ...notice, isOn: settings[notice.bag]?.[notice.field] === true })),
    saving,
    failure,
    chooseLanguage: (language) => save('language', { language_preference: language }),
    switchNotice: (notice, isOn) => save(notice.key, { [notice.bag]: { [notice.field]: isOn } }),
  };
}
