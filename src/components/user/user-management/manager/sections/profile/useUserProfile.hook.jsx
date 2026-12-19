import { PROFILE_CARDS, profileChangesOf, profileDraftOf } from '../../user-manager-flow';
import { useCardEditor } from '../../useCardEditor.hook';

/**
 * The profile of an account: its name and how to reach it, each a card edited in its place.
 *
 * @param {Object} args
 * @param {Object} args.account What `useUserAccount` answers.
 */
export function useUserProfile({ account }) {
  const editor = useCardEditor();
  const profile = account.account.profile || {};
  const changesOf = (card) => (editor.key === card ? profileChangesOf(PROFILE_CARDS[card], profile, editor.draft) : {});

  return {
    editor,
    profile,
    edit: (card) => editor.start(card, profileDraftOf(PROFILE_CARDS[card], profile)),
    hasChanges: (card) => Object.keys(changesOf(card)).length > 0,
    save: (card) => editor.submit(() => account.save({ profile: changesOf(card) })),
  };
}
