import { useMemo } from 'react';

import { countriesOf } from '../../../shared/people-countries';
import { addressChangesOf, addressDraftOf, personalChangesOf, personalDraftOf } from '../../user-manager-flow';
import { useCardEditor } from '../../useCardEditor.hook';

export const INFORMATION_CARDS = Object.freeze({ personal: 'personal', address: 'address' });

/**
 * The information of an account: the personal data and the address, each a card edited in its place.
 *
 * @param {Object} args
 * @param {Object} args.account What `useUserAccount` answers.
 * @param {string} args.locale
 */
export function useUserInformation({ account, locale }) {
  const editor = useCardEditor();
  const information = account.account.information || {};
  const residence = information.residence || {};
  const countries = useMemo(() => countriesOf(locale), [locale]);
  const drafts = {
    [INFORMATION_CARDS.personal]: () => personalDraftOf(information),
    [INFORMATION_CARDS.address]: () => addressDraftOf(residence),
  };
  const changes = {
    [INFORMATION_CARDS.personal]: (draft) => personalChangesOf(information, draft),
    [INFORMATION_CARDS.address]: (draft) => ({ residence: addressChangesOf(residence, draft) }),
  };
  const changesOf = (card) => (editor.key === card ? changes[card](editor.draft) : {});
  const hasChanges = (card) => {
    const found = changesOf(card);

    return Object.keys(found.residence || found).length > 0;
  };

  return {
    editor,
    information,
    residence,
    countries,
    personal: personalDraftOf(information),
    address: addressDraftOf(residence),
    edit: (card) => editor.start(card, drafts[card]()),
    hasChanges,
    save: (card) => editor.submit(() => account.save({ information: changesOf(card) })),
  };
}
