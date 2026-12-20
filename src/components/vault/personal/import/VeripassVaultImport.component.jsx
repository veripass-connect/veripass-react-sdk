import React, { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessCheckbox, AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import {
  PeopleButton,
  PeopleDialog,
  PeopleFacts,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { IMPORT_ERRORS, IMPORT_SOURCES, readExport, summarizeImport } from '@/utils/vault-crypto';

import { VaultStepLine, VaultText } from '../../shared/elements/VeripassVaultElements.component';

export const IMPORT_STEPS = Object.freeze({ choose: 'choose', review: 'review', importing: 'importing' });

const ACCEPTED_FILES = {
  [IMPORT_SOURCES.bitwarden]: '.json,.csv',
  [IMPORT_SOURCES.keepass]: '.xml,.csv',
  [IMPORT_SOURCES.lastpass]: '.csv',
  [IMPORT_SOURCES.csv]: '.csv',
};

/** The sentence of an import error, with the name of the source and the columns it needs. */
export function importErrorTextOf(error, copy) {
  const source = copy.import.options[error?.source]?.title || '';
  const columns = (error?.columns || []).join(', ');

  if (error?.code === IMPORT_ERRORS.missingColumns) {
    return fill(
      error.source === IMPORT_SOURCES.csv ? copy.import.errors.missing_columns_csv : copy.import.errors.missing_columns,
      { source, columns },
    );
  }

  return fill(copy.import.errors[error?.code] || copy.import.errors.unreadable, { source });
}

const SourceOption = ({ source, isChosen, copy, colors, onChoose }) => (
  <Box
    component="label"
    className="veripass-d-flex veripass-align-items-start"
    sx={{
      gap: '10px',
      padding: '10px 12px',
      borderRadius: '8px',
      border: `1px solid ${isChosen ? colors.accent : colors.hair}`,
      backgroundColor: isChosen ? colors.tint : colors.surface,
      cursor: 'pointer',
    }}
  >
    <input
      type="radio"
      name="veripass-vault-import-source"
      checked={isChosen}
      onChange={() => onChoose(source)}
      style={{ marginTop: 3, accentColor: colors.accent }}
    />
    <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
      <Box component="span" sx={{ fontSize: 14.5, lineHeight: '20px', fontWeight: 600, color: colors.ink }}>
        {copy.import.options[source].title}
      </Box>
      <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
        {copy.import.options[source].text}
      </Box>
    </Box>
  </Box>
);

/**
 * Importing from another manager: the file is read on this device, each item encrypted before it
 * is saved, and what is already in the vault is not duplicated.
 */
export const VeripassVaultImport = ({ isOpen, entries, copy, colors, onClose, onImport, onDone }) => {
  const [step, setStep] = useState(IMPORT_STEPS.choose);
  const [source, setSource] = useState(IMPORT_SOURCES.bitwarden);
  const [file, setFile] = useState(null);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [isFlagged, setIsFlagged] = useState(true);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const input = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setStep(IMPORT_STEPS.choose);
    setFile(null);
    setSummary(null);
    setError('');
    setIsFlagged(true);
  }, [isOpen]);

  const read = async (chosen, from = source) => {
    if (!chosen) {
      return;
    }

    setFile(chosen);
    setSummary(null);
    setError('');

    try {
      const items = readExport({ source: from, content: await chosen.text() });

      setSummary(summarizeImport({ items, existing: entries.map((entry) => entry.content) }));
    } catch (failure) {
      setError(importErrorTextOf(failure, copy));
    }
  };

  const run = async () => {
    setStep(IMPORT_STEPS.importing);
    setProgress({ done: 0, total: summary.items.length });

    const answer = await onImport({
      items: summary.items,
      flag: isFlagged,
      onProgress: (done, total) => setProgress({ done, total }),
    });

    if (!answer?.ok) {
      setStep(IMPORT_STEPS.review);
      setError(answer?.isCancelled ? '' : copy.import.failed);
      return;
    }

    onDone?.(fill(copy.import.done, { count: answer.count }));
  };

  const count = summary?.items.length || 0;
  const actionLabel = count === 1 ? copy.import.actionOne : fill(copy.import.action, { count });
  const isChoose = step === IMPORT_STEPS.choose;

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={copy.import.title}
      icon={FileUploadOutlinedIcon}
      width="min(760px, 94vw)"
      bodyHeight={600}
      canClose={step !== IMPORT_STEPS.importing}
      colors={colors}
      copy={copy}
      onClose={onClose}
      actions={
        step === IMPORT_STEPS.importing ? null : (
          <>
            <PeopleButton colors={colors} onClick={isChoose ? onClose : () => setStep(IMPORT_STEPS.choose)}>
              {isChoose ? copy.common.cancel : copy.common.back}
            </PeopleButton>
            {isChoose ? (
              <PeopleButton
                kind="main"
                colors={colors}
                reason={summary ? '' : copy.import.drop}
                onClick={() => setStep(IMPORT_STEPS.review)}
              >
                {copy.common.continue}
              </PeopleButton>
            ) : (
              <PeopleButton kind="main" colors={colors} reason={count ? '' : copy.import.nothing} onClick={run}>
                {actionLabel}
              </PeopleButton>
            )}
          </>
        )
      }
    >
      <VaultStepLine colors={colors}>{isChoose ? copy.import.chooseStep : copy.import.reviewStep}</VaultStepLine>
      <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '12px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {isChoose && (
          <>
            <Box
              role="radiogroup"
              aria-label={copy.import.sources}
              sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '8px' }}
            >
              {Object.values(IMPORT_SOURCES).map((option) => (
                <SourceOption
                  key={option}
                  source={option}
                  isChosen={option === source}
                  copy={copy}
                  colors={colors}
                  onChoose={(next) => {
                    setSource(next);
                    read(file, next);
                  }}
                />
              ))}
            </Box>
            <Box
              className="veripass-d-flex veripass-align-items-center veripass-flex-wrap"
              sx={{
                gap: '12px',
                padding: '14px',
                borderRadius: '10px',
                border: `1px dashed ${colors.line}`,
                backgroundColor: colors.subtle,
              }}
            >
              <InsertDriveFileOutlinedIcon aria-hidden="true" sx={{ fontSize: 22, color: colors.soft }} />
              <Box
                component="span"
                sx={{ flex: 1, minWidth: 160, fontSize: 14, color: file ? colors.ink : colors.soft, overflowWrap: 'anywhere' }}
              >
                {file?.name || copy.import.drop}
              </Box>
              <SecurityButton colors={colors} onClick={() => input.current?.click()}>
                {file ? copy.import.replace : copy.import.pick}
              </SecurityButton>
              <input
                ref={input}
                type="file"
                hidden
                accept={ACCEPTED_FILES[source]}
                aria-label={copy.import.drop}
                onChange={(event) => {
                  read(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
            </Box>
            {error && <AccessNotice tone="error">{error}</AccessNotice>}
            {summary && (
              <AccessNotice tone="done">{fill(copy.import.read, { file: file.name, count: summary.total })}</AccessNotice>
            )}
            <VaultText colors={colors} size={13}>
              {copy.import.local}
            </VaultText>
          </>
        )}
        {step === IMPORT_STEPS.review && summary && (
          <>
            <PeopleFacts
              colors={colors}
              emptyText="0"
              facts={[
                { label: copy.import.facts.passwords, value: String(summary.passwords) },
                { label: copy.import.facts.notes, value: String(summary.notes) },
                { label: copy.import.facts.codes, value: String(summary.codes) },
                { label: copy.import.facts.duplicates, value: fill(copy.import.duplicates, { count: summary.duplicates }) },
              ]}
            />
            {summary.withoutSite > 0 && (
              <AccessNotice tone="warn">
                {summary.withoutSite === 1
                  ? copy.import.withoutSiteOne
                  : fill(copy.import.withoutSite, { count: summary.withoutSite })}
              </AccessNotice>
            )}
            {!count && <AccessNotice tone="info">{copy.import.nothing}</AccessNotice>}
            <AccessCheckbox id="veripass-vault-import-flag" checked={isFlagged} onChange={setIsFlagged} colors={colors}>
              {copy.import.flag}
            </AccessCheckbox>
            {error && <AccessNotice tone="error">{error}</AccessNotice>}
            <VaultText colors={colors} size={13}>
              {copy.import.local}
            </VaultText>
          </>
        )}
        {step === IMPORT_STEPS.importing && (
          <Box role="status" className="veripass-d-flex veripass-flex-column" sx={{ gap: '10px', paddingTop: '24px' }}>
            <VaultText colors={colors} align="center" color={colors.ink}>
              {fill(copy.import.importing, progress)}
            </VaultText>
            <Box sx={{ height: 6, borderRadius: '3px', backgroundColor: colors.hair, overflow: 'hidden' }}>
              <Box
                sx={{
                  height: '100%',
                  width: `${progress.total ? (100 * progress.done) / progress.total : 0}%`,
                  backgroundColor: colors.accent,
                }}
              />
            </Box>
          </Box>
        )}
      </Box>
    </PeopleDialog>
  );
};
