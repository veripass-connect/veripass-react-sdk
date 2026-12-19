import { useRef } from 'react';

import { emptyRow, entriesOfBag, patchOfRows, rowsOfBag, validateRows } from '../../user-metadata-values';
import { useCardEditor } from '../../useCardEditor.hook';

/** Whether the rows stand for something else than what is stored: an empty row left behind changes nothing. */
const differs = (rows, bag) => JSON.stringify(patchOfRows(rows, bag)) !== JSON.stringify(Object.fromEntries(entriesOfBag(bag)));

/**
 * The metadata of an account as rows of a name and a value, one bag edited at a time. A value is
 * saved with the type its text has; a datum nobody touched is saved exactly as it was.
 *
 * @param {Object} args
 * @param {Object} args.account What `useUserAccount` answers.
 */
export function useUserMetadata({ account }) {
  const editor = useCardEditor();
  const nextId = useRef(0);
  const metadata = account.account.user_metadata || {};
  const rows = editor.draft?.rows || [];
  const newRow = () => {
    nextId.current += 1;

    return emptyRow(`new-${nextId.current}`);
  };
  const changeRows = (change) => editor.change((draft) => ({ ...draft, rows: change(draft.rows) }));
  const hasChanges = (bag) => editor.key === bag && differs(rows, metadata[bag]);

  return {
    editor,
    rows,
    errors: editor.draft?.errors || {},
    rowsOf: (bag) => rowsOfBag(metadata[bag]),
    edit: (bag) => {
      const stored = rowsOfBag(metadata[bag]);

      editor.start(bag, { rows: stored.length ? stored : [newRow()], errors: {} });
    },
    addRow: () => changeRows((current) => [...current, newRow()]),
    removeRow: (id) => changeRows((current) => current.filter((row) => row.id !== id)),
    changeRow: (id, changes) => changeRows((current) => current.map((row) => (row.id === id ? { ...row, ...changes } : row))),
    hasChanges,
    save: (bag) => {
      const errors = validateRows(rows);

      if (Object.keys(errors).length) {
        editor.change({ errors });
        return null;
      }

      return editor.submit(() => account.save({ user_metadata: { [bag]: patchOfRows(rows, metadata[bag]) } }));
    },
  };
}
