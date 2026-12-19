import { useCallback, useState } from 'react';

import { SAVE_OUTCOMES } from '../shared/people-flow';

/**
 * One card edited in its place at a time. `start(key, draft)` opens a card with a copy of its
 * values, `change` writes into the copy, `submit(action)` hands it to `action` and closes the card
 * when the change is done. While a card is open the others cannot be edited.
 *
 * @returns {{ key: string|null, draft: Object|null, isSaving: boolean, failure: string, start: Function,
 *   change: Function, cancel: Function, submit: Function }}
 */
export function useCardEditor() {
  const [editing, setEditing] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [failure, setFailure] = useState('');

  const start = useCallback((key, draft) => {
    setFailure('');
    setEditing({ key, draft });
  }, []);

  const change = useCallback((changes) => {
    setEditing((current) => {
      if (!current) {
        return current;
      }

      const next = typeof changes === 'function' ? changes(current.draft) : { ...current.draft, ...changes };

      return { ...current, draft: next };
    });
  }, []);

  const cancel = useCallback(() => {
    setFailure('');
    setEditing(null);
  }, []);

  const submit = useCallback(
    async (action) => {
      if (!editing) {
        return SAVE_OUTCOMES.cancelled;
      }

      setIsSaving(true);
      setFailure('');

      const { outcome } = await action(editing.draft);

      setIsSaving(false);

      if (outcome === SAVE_OUTCOMES.done) {
        setEditing(null);
      } else if (outcome !== SAVE_OUTCOMES.cancelled) {
        setFailure(outcome);
      }

      return outcome;
    },
    [editing],
  );

  return { key: editing?.key || null, draft: editing?.draft || null, isSaving, failure, start, change, cancel, submit };
}
