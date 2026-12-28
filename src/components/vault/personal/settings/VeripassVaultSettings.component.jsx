import React, { useEffect, useState } from 'react';
import { Box, Switch } from '@mui/material';
import DeleteForeverOutlinedIcon from '@mui/icons-material/DeleteForeverOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import PinOutlinedIcon from '@mui/icons-material/PinOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityButton,
  SecurityEntry,
  SecurityGroup,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import {
  PeopleAutocomplete,
  PeopleButton,
  PeopleDialog,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { newRecoveryKey } from '@/utils/vault-crypto';

import {
  VaultBack,
  VaultDanger,
  VaultField,
  VaultText,
  VaultTitle,
  saveFile,
} from '../../shared/elements/VeripassVaultElements.component';
import { LOCK_MINUTE_OPTIONS, dayText } from '../../shared/vault-flow';
import { VaultConfirmStep, VaultKitStep, VaultPhraseStep } from '../create/VeripassVaultCreate.component';

export const SETTINGS_DIALOGS = Object.freeze({ phrase: 'phrase', kit: 'kit', export: 'export', delete: 'delete' });
const EXPORT_FORMATS = Object.freeze({ encrypted: 'encrypted', csv: 'csv' });

/** When the phrase (and the kit with it) was last set: the last change, or the creation of the keys. */
const sinceOf = (keys) => keys?.rotated_at || keys?.created || null;

const minutesLabelOf = (copy, minutes) =>
  minutes === 1 ? copy.settings.minute : minutes === 60 ? copy.settings.hour : fill(copy.settings.minutes, { count: minutes });

const failureOf = (answer, copy) => {
  if (answer?.ok || answer?.isCancelled) {
    return '';
  }

  return answer?.error === 'wrong_phrase' ? copy.unlock.wrong : copy.settings.failed;
};

/** Changing the master phrase: the current one, then the new one with its strength, on this device. */
const VaultPhraseDialog = ({ isOpen, copy, colors, locale, personal, onClose, onChange, onDone }) => {
  const [current, setCurrent] = useState('');
  const [isChecked, setIsChecked] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setCurrent('');
    setIsChecked(false);
    setError('');
  }, [isOpen]);

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={copy.settings.changePhraseTitle}
      lead={copy.settings.changePhraseLead}
      icon={KeyOutlinedIcon}
      width="min(760px, 94vw)"
      bodyHeight={660}
      keepsTyped={Boolean(current)}
      colors={colors}
      copy={copy}
      onClose={onClose}
    >
      <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '14px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {error && <AccessNotice tone="error">{error}</AccessNotice>}
        {!isChecked ? (
          <>
            <VaultField
              id="veripass-vault-current-phrase"
              label={copy.settings.currentPhrase}
              value={current}
              isSecret
              showLabel={copy.phrase.show}
              hideLabel={copy.phrase.hide}
              colors={colors}
              autoFocus
              onChange={(event) => setCurrent(event.target.value)}
            />
            <SecurityButton
              kind="main"
              colors={colors}
              disabled={!current}
              sx={{ alignSelf: 'flex-end' }}
              onClick={() => setIsChecked(true)}
            >
              {copy.common.continue}
            </SecurityButton>
          </>
        ) : (
          <VaultPhraseStep
            copy={copy}
            colors={colors}
            locale={locale}
            personal={personal}
            stepLabel={copy.settings.newPhrase}
            onContinue={async (next) => {
              const answer = await onChange({ current, next });
              const failure = failureOf(answer, copy);

              setError(failure);

              if (answer?.error === 'wrong_phrase') {
                setIsChecked(false);
              }

              if (answer?.ok) {
                onDone(copy.settings.phraseChanged);
              }
            }}
          />
        )}
      </Box>
    </PeopleDialog>
  );
};

/** A new recovery kit: the phrase, the PDF and the check of its last group. The previous kit stops working. */
const VaultKitDialog = ({ isOpen, copy, colors, locale, email, onClose, onChange, onDone }) => {
  const [phrase, setPhrase] = useState('');
  const [step, setStep] = useState('phrase');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [keptAt, setKeptAt] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setPhrase('');
    setStep('phrase');
    setRecoveryKey(isOpen ? newRecoveryKey() : '');
    setKeptAt(null);
    setError('');
  }, [isOpen]);

  const views = {
    phrase: (
      <>
        <VaultField
          id="veripass-vault-kit-phrase"
          label={copy.unlock.field}
          value={phrase}
          isSecret
          showLabel={copy.phrase.show}
          hideLabel={copy.phrase.hide}
          colors={colors}
          autoFocus
          onChange={(event) => setPhrase(event.target.value)}
        />
        <SecurityButton
          kind="main"
          colors={colors}
          disabled={!phrase}
          sx={{ alignSelf: 'flex-end' }}
          onClick={() => setStep('kit')}
        >
          {copy.common.continue}
        </SecurityButton>
      </>
    ),
    kit: (
      <VaultKitStep
        copy={copy}
        colors={colors}
        locale={locale}
        email={email}
        recoveryKey={recoveryKey}
        keptAt={keptAt}
        stepLabel={copy.settings.kit}
        onKept={setKeptAt}
        onBack={() => setStep('phrase')}
        onContinue={() => setStep('confirm')}
      />
    ),
    confirm: (
      <VaultConfirmStep
        copy={copy}
        colors={colors}
        recoveryKey={recoveryKey}
        stepLabel={copy.settings.kit}
        actionLabel={copy.common.save}
        onBack={() => setStep('kit')}
        onConfirm={async () => {
          const answer = await onChange({ phrase, recoveryKey });

          setError(failureOf(answer, copy));

          if (answer?.error === 'wrong_phrase') {
            setStep('phrase');
          }

          if (answer?.ok) {
            onDone(copy.settings.kitChanged);
          }
        }}
      />
    ),
  };

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={copy.settings.newKitTitle}
      lead={copy.settings.newKitLead}
      icon={PinOutlinedIcon}
      width="min(760px, 94vw)"
      bodyHeight={660}
      keepsTyped={Boolean(phrase)}
      colors={colors}
      copy={copy}
      onClose={onClose}
    >
      <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '14px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {error && <AccessNotice tone="error">{error}</AccessNotice>}
        {views[step]}
      </Box>
    </PeopleDialog>
  );
};

/** Exporting: a file encrypted with the phrase, or a CSV in clear, made on this device. */
const VaultExportDialog = ({ isOpen, copy, colors, onClose, onExport }) => {
  const [format, setFormat] = useState(EXPORT_FORMATS.encrypted);
  const [phrase, setPhrase] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setFormat(EXPORT_FORMATS.encrypted);
    setPhrase('');
    setError('');
  }, [isOpen]);

  const download = async () => {
    setIsBusy(true);
    setError('');

    const answer = await onExport({ format: format === EXPORT_FORMATS.csv ? 'csv' : 'encrypted', phrase });

    setIsBusy(false);

    if (!answer?.ok) {
      setError(failureOf(answer, copy));
      return;
    }

    const isCsv = format === EXPORT_FORMATS.csv;

    saveFile({
      bytes: new TextEncoder().encode(answer.text),
      name: isCsv ? 'veripass-vault.csv' : 'veripass-vault.json',
      type: isCsv ? 'text/csv' : 'application/json',
    });
    onClose();
  };

  const options = [
    { key: EXPORT_FORMATS.encrypted, title: copy.settings.exportEncrypted, text: copy.settings.exportEncryptedHint },
    { key: EXPORT_FORMATS.csv, title: copy.settings.exportCsv, text: copy.settings.exportCsvHint },
  ];

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={copy.settings.exportTitle}
      icon={FileDownloadOutlinedIcon}
      width={560}
      bodyHeight={460}
      colors={colors}
      copy={copy}
      onClose={onClose}
      onSubmit={download}
      actions={
        <>
          <PeopleButton colors={colors} onClick={onClose}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton
            kind="main"
            type="submit"
            colors={colors}
            isBusy={isBusy}
            reason={phrase ? '' : copy.settings.exportConfirm}
          >
            {copy.settings.exportAction}
          </PeopleButton>
        </>
      }
    >
      <Box
        role="radiogroup"
        aria-label={copy.settings.exportTitle}
        className="veripass-d-flex veripass-flex-column"
        sx={{ gap: '8px' }}
      >
        {options.map((option) => (
          <Box
            key={option.key}
            component="label"
            className="veripass-d-flex veripass-align-items-start"
            sx={{
              gap: '10px',
              padding: '10px 12px',
              borderRadius: '8px',
              border: `1px solid ${format === option.key ? colors.accent : colors.hair}`,
              backgroundColor: format === option.key ? colors.tint : colors.surface,
              cursor: 'pointer',
            }}
          >
            <input
              type="radio"
              name="veripass-vault-export"
              checked={format === option.key}
              onChange={() => setFormat(option.key)}
              style={{ marginTop: 3, accentColor: colors.accent }}
            />
            <Box component="span" className="veripass-d-flex veripass-flex-column">
              <Box component="span" sx={{ fontSize: 14.5, fontWeight: 600, color: colors.ink }}>
                {option.title}
              </Box>
              <Box component="span" sx={{ fontSize: 13, color: colors.soft }}>
                {option.text}
              </Box>
            </Box>
          </Box>
        ))}
      </Box>
      <VaultField
        id="veripass-vault-export-phrase"
        label={copy.unlock.field}
        value={phrase}
        isSecret
        hint={copy.settings.exportConfirm}
        error={error}
        showLabel={copy.phrase.show}
        hideLabel={copy.phrase.hide}
        colors={colors}
        onChange={(event) => setPhrase(event.target.value)}
      />
    </PeopleDialog>
  );
};

/** Deleting the vault: the consequence in red and a word to type. It asks for a recent proof. */
const VaultDeleteDialog = ({ isOpen, copy, colors, onClose, onDelete }) => {
  const [typed, setTyped] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');
  const word = copy.settings.deleteWord;

  useEffect(() => {
    setTyped('');
    setError('');
  }, [isOpen]);

  const confirm = async () => {
    if (typed.trim().toLowerCase() !== word) {
      return;
    }

    setIsBusy(true);

    const answer = await onDelete();

    setIsBusy(false);
    setError(failureOf(answer, copy));
  };

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={copy.settings.deleteTitle}
      icon={DeleteForeverOutlinedIcon}
      width={560}
      colors={colors}
      copy={copy}
      onClose={onClose}
      onSubmit={confirm}
      actions={
        <>
          <PeopleButton colors={colors} onClick={onClose}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton
            kind="danger"
            type="submit"
            colors={colors}
            isBusy={isBusy}
            reason={typed.trim().toLowerCase() === word ? '' : fill(copy.settings.deleteType, { word })}
          >
            {copy.settings.deleteVault}
          </PeopleButton>
        </>
      }
    >
      <VaultDanger colors={colors}>{copy.settings.deleteLead}</VaultDanger>
      <VaultField
        id="veripass-vault-delete-word"
        label={fill(copy.settings.deleteType, { word })}
        value={typed}
        error={error}
        colors={colors}
        onChange={(event) => setTyped(event.target.value)}
      />
    </PeopleDialog>
  );
};

/**
 * The settings of the vault: how it opens, when it locks and the data. Changing the phrase, a new
 * kit, turning the passkey on or off and deleting ask for a recent proof (step-up).
 */
export const VeripassVaultSettings = ({ vault, copy, colors, locale, person = {}, showBack = true, onBack, onNotice }) => {
  const [dialog, setDialog] = useState(null);
  const [passkeyError, setPasskeyError] = useState('');
  const [isPasskeyBusy, setIsPasskeyBusy] = useState(false);
  const personal = [person.email, person.name].filter(Boolean);
  const close = () => setDialog(null);
  const done = (text) => {
    setDialog(null);
    onNotice?.(text);
  };
  const minuteOptions = LOCK_MINUTE_OPTIONS.map((minutes) => ({ minutes, label: minutesLabelOf(copy, minutes) }));
  const passkeyReason = vault.canEnrolPasskey ? '' : copy.settings.passkeyUnsupported;
  const passkeySummary = passkeyReason
    ? passkeyReason
    : vault.hasPasskeyUnlock
      ? copy.settings.passkeyOn
      : copy.settings.passkeyOff;

  const passkeyOnChange = async (isOn) => {
    setIsPasskeyBusy(true);
    setPasskeyError('');

    const answer = isOn ? await vault.enablePasskey() : await vault.disablePasskey();

    setIsPasskeyBusy(false);

    if (!answer?.ok && !answer?.isCancelled && answer?.error !== 'cancelled') {
      setPasskeyError(copy.settings.passkeyFailed);
    }
  };

  return (
    <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '18px', minWidth: 0 }}>
      {showBack && (
        <VaultBack colors={colors} onClick={onBack}>
          {copy.settings.back}
        </VaultBack>
      )}
      <VaultTitle colors={colors} size={20}>
        {copy.settings.title}
      </VaultTitle>
      <SecurityGroup title={copy.settings.openGroup} colors={colors}>
        <li>
          <SecurityEntry
            title={copy.settings.passkey}
            summary={passkeySummary}
            colors={colors}
            action={
              <Switch
                checked={vault.hasPasskeyUnlock}
                disabled={Boolean(passkeyReason) || isPasskeyBusy}
                title={passkeyReason || undefined}
                onChange={(event) => passkeyOnChange(event.target.checked)}
                inputProps={{ 'aria-label': copy.settings.passkey, role: 'switch' }}
                sx={{
                  '& .MuiSwitch-track': { backgroundColor: 'var(--veripass-ui-text-tertiary, #000)' },
                  '& .MuiSwitch-switchBase.Mui-checked': { color: colors.accent },
                  '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { backgroundColor: colors.accent, opacity: 0.5 },
                }}
              />
            }
          />
        </li>
        {passkeyError && (
          <li>
            <AccessNotice tone="error">{passkeyError}</AccessNotice>
          </li>
        )}
        <li>
          <SecurityEntry
            title={copy.settings.phrase}
            summary={sinceOf(vault.keys) ? fill(copy.settings.phraseSince, { date: dayText(sinceOf(vault.keys), locale) }) : ''}
            colors={colors}
            action={
              <SecurityButton colors={colors} onClick={() => setDialog(SETTINGS_DIALOGS.phrase)}>
                {copy.common.change}
              </SecurityButton>
            }
          />
        </li>
        <li>
          <SecurityEntry
            title={copy.settings.kit}
            summary={sinceOf(vault.keys) ? fill(copy.settings.kitSince, { date: dayText(sinceOf(vault.keys), locale) }) : ''}
            colors={colors}
            action={
              <SecurityButton colors={colors} onClick={() => setDialog(SETTINGS_DIALOGS.kit)}>
                {copy.settings.kitNew}
              </SecurityButton>
            }
          />
        </li>
      </SecurityGroup>
      <SecurityGroup title={copy.settings.lockGroup} colors={colors}>
        <li>
          <SecurityEntry
            title={copy.settings.lockAfter}
            summary={copy.settings.lockAfterHint}
            colors={colors}
            action={
              <PeopleAutocomplete
                isDense
                disableClearable
                options={minuteOptions}
                value={minuteOptions.find((option) => option.minutes === vault.lockMinutes) || minuteOptions[2]}
                getOptionLabel={(option) => option.label}
                isOptionEqualToValue={(option, value) => option.minutes === value.minutes}
                ariaLabel={copy.settings.lockTime}
                colors={colors}
                copy={copy}
                onChange={(event, option) => option && vault.setLockMinutes(option.minutes)}
                sx={{ width: 150, flex: 'none' }}
              />
            }
          />
        </li>
      </SecurityGroup>
      <SecurityGroup title={copy.settings.dataGroup} colors={colors}>
        <li>
          <SecurityEntry
            title={copy.settings.export}
            summary={copy.settings.exportHint}
            colors={colors}
            action={
              <SecurityButton colors={colors} onClick={() => setDialog(SETTINGS_DIALOGS.export)}>
                {copy.settings.export}
              </SecurityButton>
            }
          />
        </li>
        <li>
          <SecurityEntry
            title={copy.settings.deleteVault}
            summary={copy.settings.deleteHint}
            colors={colors}
            action={
              <SecurityButton kind="danger" colors={colors} onClick={() => setDialog(SETTINGS_DIALOGS.delete)}>
                {copy.common.delete}
              </SecurityButton>
            }
          />
        </li>
      </SecurityGroup>
      <VaultText colors={colors} size={13}>
        {copy.device}
      </VaultText>
      <VaultDeleteDialog
        isOpen={dialog === SETTINGS_DIALOGS.delete}
        copy={copy}
        colors={colors}
        onClose={close}
        onDelete={vault.deleteVault}
      />
      <VaultPhraseDialog
        isOpen={dialog === SETTINGS_DIALOGS.phrase}
        copy={copy}
        colors={colors}
        locale={locale}
        personal={personal}
        onClose={close}
        onChange={vault.changePhrase}
        onDone={done}
      />
      <VaultKitDialog
        isOpen={dialog === SETTINGS_DIALOGS.kit}
        copy={copy}
        colors={colors}
        locale={locale}
        email={person.email}
        onClose={close}
        onChange={vault.changeKit}
        onDone={done}
      />
      <VaultExportDialog
        isOpen={dialog === SETTINGS_DIALOGS.export}
        copy={copy}
        colors={colors}
        onClose={close}
        onExport={vault.exportVault}
      />
    </Box>
  );
};
