import React from 'react';
import { Box, LinearProgress } from '@mui/material';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityButton,
  SecurityDialog,
  SecurityHint,
  SecurityLoading,
  SecurityRow,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import { AuditFacts } from '../shared/elements/VeripassAuditElements.component';
import { EXPORT_FILE_ENTRIES, EXPORT_STATES, countOf } from '../shared/organization-audit-flow';

const DIALOG_WIDTH = 480;

/**
 * The row of the export of the log.
 *
 * @component
 * @param {Object} props
 * @param {Function} props.onExport Opens the export.
 * @param {Object} props.look `{ copy, colors }`.
 * @param {string} [props.as='div'] The element of the row.
 */
export const VeripassAuditExportRow = ({ onExport, look, as = 'div' }) => {
  const { copy, colors } = look;
  const texts = copy.audit.export;

  return (
    <SecurityRow
      as={as}
      icon={FileDownloadOutlinedIcon}
      title={texts.title}
      summary={texts.summary}
      colors={colors}
      action={
        <SecurityButton colors={colors} onClick={onExport}>
          {texts.action}
        </SecurityButton>
      }
    />
  );
};

const Progress = ({ dialog, texts, colors, locale }) => (
  <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '10px' }}>
    <Box component="p" role="status" sx={{ margin: 0, fontSize: 14, lineHeight: '20px', color: colors.ink }}>
      {fill(texts.progress, { file: countOf(dialog.file, locale), files: countOf(dialog.files, locale) })}
    </Box>
    <LinearProgress
      variant="determinate"
      value={Math.min(100, (dialog.saved / Math.max(1, dialog.files)) * 100)}
      aria-label={texts.progressLabel}
      sx={{
        height: 6,
        borderRadius: '3px',
        backgroundColor: colors.subtle,
        '& .MuiLinearProgress-bar': { borderRadius: '3px', backgroundColor: colors.accent },
      }}
    />
  </Box>
);

/**
 * The export of the log: what will come down, the files as they come and the end. Closing it
 * while it runs stops the export; the files already saved are whole.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.exporting What `useAuditExport` returns.
 * @param {Object} props.look `{ copy, colors, locale }`.
 */
export const VeripassAuditExportDialog = ({ exporting, look }) => {
  const { copy, colors, locale } = look;
  const texts = copy.audit.export;
  const { dialog, start, close } = exporting;
  const isDone = dialog.state === EXPORT_STATES.done;
  const isRunning = dialog.state === EXPORT_STATES.running;
  const isReady = dialog.state === EXPORT_STATES.ready;
  const isFailed = dialog.state === EXPORT_STATES.failed;
  const hasEntries = dialog.total > 0;
  const cancel = (
    <SecurityButton colors={colors} onClick={close}>
      {isFailed || (isReady && !hasEntries) ? copy.common.close : copy.common.cancel}
    </SecurityButton>
  );
  const actionsOf = {
    [EXPORT_STATES.counting]: cancel,
    [EXPORT_STATES.ready]: (
      <>
        {cancel}
        {hasEntries && (
          <SecurityButton colors={colors} kind="main" onClick={start}>
            {texts.start}
          </SecurityButton>
        )}
      </>
    ),
    [EXPORT_STATES.running]: (
      <>
        {cancel}
        <SecurityButton colors={colors} kind="main" disabled>
          {texts.running}
        </SecurityButton>
      </>
    ),
    [EXPORT_STATES.failed]: cancel,
    [EXPORT_STATES.done]: (
      <SecurityButton colors={colors} kind="main" onClick={close}>
        {copy.common.done}
      </SecurityButton>
    ),
  };
  const doneText = dialog.files === 1 ? texts.doneOne : fill(texts.done, { files: countOf(dialog.files, locale) });

  return (
    <SecurityDialog
      isOpen={dialog.state !== EXPORT_STATES.closed}
      title={isDone ? texts.doneTitle : texts.dialogTitle}
      lead={isDone ? doneText : texts.lead}
      onClose={close}
      width={DIALOG_WIDTH}
      colors={colors}
      copy={copy}
      actions={actionsOf[dialog.state] || null}
    >
      {dialog.state === EXPORT_STATES.counting && <SecurityLoading label={texts.counting} colors={colors} rows={1} />}
      {isReady && hasEntries && (
        <>
          <AuditFacts
            facts={[
              { key: 'entries', label: texts.entries, value: countOf(dialog.total, locale) },
              {
                key: 'files',
                label: texts.files,
                value: fill(texts.filesValue, {
                  files: countOf(dialog.files, locale),
                  size: countOf(EXPORT_FILE_ENTRIES, locale),
                }),
              },
            ]}
            colors={colors}
          />
          <SecurityHint colors={colors}>{texts.note}</SecurityHint>
        </>
      )}
      {isReady && !hasEntries && <SecurityHint colors={colors}>{texts.empty}</SecurityHint>}
      {isRunning && <Progress dialog={dialog} texts={texts} colors={colors} locale={locale} />}
      {isFailed && <AccessNotice tone="error">{dialog.file ? texts.failed : texts.countFailed}</AccessNotice>}
      {isDone && <SecurityHint colors={colors}>{texts.doneNote}</SecurityHint>}
    </SecurityDialog>
  );
};
