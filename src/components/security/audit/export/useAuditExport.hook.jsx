import { useCallback, useEffect, useRef, useState } from 'react';

import {
  EXPORT_FILE_ENTRIES,
  EXPORT_STATES,
  exportFileNameOf,
  exportFilesOf,
  readEntries,
  readExport,
} from '../shared/organization-audit-flow';

const CLOSED = Object.freeze({ state: EXPORT_STATES.closed, total: 0, files: 0, file: 0, saved: 0 });
const MOST_FILES = 10000;

/** Leaves a file in the downloads of the person. */
export function saveToDownloads({ name, text }) {
  const address = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');

  link.href = address;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(address), 1000);
}

/**
 * The export of the security log of an organization: the entries in order, with their seals and
 * the public keys that sign them, cut into files as the service answers them. Each file is saved
 * as it came, so the tool that checks an export away from the service reads it.
 *
 * @param {Object} args
 * @param {Object} args.services The services of the log.
 * @param {string} args.organizationId The organization.
 * @param {Function} [args.saveFile] Receives `{ name, text }` for each file. By default it goes to the downloads.
 * @param {Function} [args.onRead] Called when an export that saved something ends: exporting adds entries to the log.
 */
export function useAuditExport({ services, organizationId, saveFile = saveToDownloads, onRead = null }) {
  const [dialog, setDialog] = useState(CLOSED);
  const run = useRef(0);
  const savedFiles = useRef(0);
  const isAlive = useRef(true);

  useEffect(() => {
    isAlive.current = true;

    return () => {
      isAlive.current = false;
    };
  }, []);

  const isCurrent = (ticket) => isAlive.current && ticket === run.current;

  const open = useCallback(async () => {
    const ticket = (run.current += 1);

    setDialog({ ...CLOSED, state: EXPORT_STATES.counting });

    const newest = readEntries(
      await services.auditService.get({ queryselector: 'organization-id', search: organizationId, pageSize: 1 }),
    );

    if (!isCurrent(ticket)) {
      return;
    }

    const total = newest.ok ? newest.entries[0]?.sequence || 0 : 0;

    setDialog({
      ...CLOSED,
      state: newest.ok ? EXPORT_STATES.ready : EXPORT_STATES.failed,
      total,
      files: exportFilesOf(total),
    });
  }, [services, organizationId]);

  const close = useCallback(() => {
    run.current += 1;
    setDialog(CLOSED);

    if (savedFiles.current) {
      savedFiles.current = 0;
      onRead?.();
    }
  }, [onRead]);

  const start = useCallback(async () => {
    const ticket = (run.current += 1);
    let from = 1;
    let saved = 0;

    setDialog((current) => ({ ...current, state: EXPORT_STATES.running, file: 1, saved: 0 }));

    for (let file = 0; file < MOST_FILES; file += 1) {
      const part = readExport(
        await services.auditService.get({
          queryselector: 'export',
          organization_id: organizationId,
          from,
          limit: EXPORT_FILE_ENTRIES,
        }),
      );

      if (!isCurrent(ticket)) {
        return;
      }

      if (!part.ok) {
        setDialog((current) => ({ ...current, state: EXPORT_STATES.failed, saved }));
        return;
      }

      if (part.last) {
        saveFile({ name: exportFileNameOf(part), text: JSON.stringify(part.file) });
        saved += 1;
        savedFiles.current = saved;
      }

      if (part.nextFrom === null) {
        break;
      }

      from = part.nextFrom;
      const next = saved + 1;

      setDialog((current) => ({ ...current, file: next, files: Math.max(current.files, next), saved }));
    }

    setDialog((current) => ({ ...current, state: EXPORT_STATES.done, files: saved, saved }));
  }, [services, organizationId, saveFile]);

  return { dialog, open, start, close };
}
