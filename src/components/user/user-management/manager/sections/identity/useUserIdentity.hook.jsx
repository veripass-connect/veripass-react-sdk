import { useCallback, useState } from 'react';

import { SAVE_OUTCOMES, documentEndOf } from '../../../shared/people-flow';
import { entriesOfList, listWithEntry, listWithoutEntry } from '../../user-manager-flow';

/**
 * The identity of an account: the document it was verified with and the lists of ways to reach
 * the person. One list is managed at a time, in its place; every entry added or removed is saved
 * at once.
 *
 * @param {Object} args
 * @param {Object} args.account What `useUserAccount` answers.
 */
export function useUserIdentity({ account }) {
  const [openList, setOpenList] = useState(null);
  const [typed, setTyped] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [failure, setFailure] = useState('');
  const profile = account.account.profile || {};
  const contact = account.account.contact || {};
  const nationalId = profile.primary_national_id || null;
  const documentEnd = documentEndOf(nationalId);

  const toggle = useCallback((list) => {
    setTyped('');
    setFailure('');
    setOpenList((current) => (current === list ? null : list));
  }, []);

  const saveList = async (list, entries) => {
    setIsSaving(true);
    setFailure('');

    const { outcome } = await account.save({ contact: { [list]: entries } });

    setIsSaving(false);

    if (outcome === SAVE_OUTCOMES.done) {
      setTyped('');
      return;
    }

    setFailure(outcome);
  };

  return {
    document: documentEnd
      ? {
          type: nationalId.type || '',
          country: nationalId.issuing_country?.country_name || '',
          countryCode: nationalId.issuing_country?.iso_code || '',
          end: documentEnd,
          isVerified: profile.is_verified === true,
        }
      : null,
    entriesOf: (list) => entriesOfList(contact[list]),
    openList,
    typed,
    isSaving,
    failure,
    toggle,
    type: setTyped,
    add: (list) => saveList(list, listWithEntry(contact[list], typed)),
    remove: (list, index) => saveList(list, listWithoutEntry(contact[list], index)),
  };
}
