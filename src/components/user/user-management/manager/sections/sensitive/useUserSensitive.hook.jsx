import { useCallback, useRef, useState } from 'react';

import { SENSITIVE_GROUPS, sensitiveChangesOf, sensitiveDraftOf } from '../../user-sensitive-groups';
import { useCardEditor } from '../../useCardEditor.hook';

// What the service answers when it wants a proof. Reading the sensitive information does not ask
// for one yet, so the screen asks for it itself the first time a group is opened.
const PROOF_WANTED = Object.freeze({ success: false, status: 401, transport: { stepUp: true } });
const PROVED = Object.freeze({ success: true });

/**
 * The sensitive information of the person's own account: eight groups that stay hidden until the
 * person confirms who they are. What is opened lives in this hook, so leaving the section hides
 * everything again and the next visit asks again.
 *
 * @param {Object} args
 * @param {Object} args.account What `useUserAccount` answers.
 * @param {Function} args.guard The guard of the security family: opens "Confirm it is you" when an answer asks for a proof.
 */
export function useUserSensitive({ account, guard }) {
  const editor = useCardEditor();
  const [openKeys, setOpenKeys] = useState([]);
  const isProved = useRef(false);
  const information = account.account.information_sensitive || {};
  const groupOf = (key) => SENSITIVE_GROUPS.find((group) => group.key === key);

  const confirm = useCallback(async () => {
    if (isProved.current) {
      return true;
    }

    let wasAsked = false;
    const answer = await guard(async () => {
      if (wasAsked) {
        return PROVED;
      }

      wasAsked = true;

      return PROOF_WANTED;
    });

    isProved.current = Boolean(answer?.success);

    return isProved.current;
  }, [guard]);

  const show = async (key) => {
    if (await confirm()) {
      setOpenKeys((keys) => [...keys, key]);
    }
  };

  const hide = (key) => setOpenKeys((keys) => keys.filter((open) => open !== key));

  const changesOf = (key) => (editor.key === key ? sensitiveChangesOf(groupOf(key), information, editor.draft) : {});

  return {
    editor,
    information,
    hasOpened: openKeys.length > 0,
    isOpen: (key) => openKeys.includes(key),
    show,
    hide,
    edit: (key) => editor.start(key, sensitiveDraftOf(groupOf(key), information)),
    hasChanges: (key) => Object.keys(changesOf(key)).length > 0,
    save: (key) => editor.submit(() => account.save({ information_sensitive: changesOf(key) })),
  };
}
