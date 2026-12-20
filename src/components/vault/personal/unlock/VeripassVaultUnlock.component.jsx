import React, { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import FingerprintOutlinedIcon from '@mui/icons-material/FingerprintOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import QrCodeScannerOutlinedIcon from '@mui/icons-material/QrCodeScannerOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import {
  AccessDivider,
  AccessHint,
  AccessLink,
  AccessNotice,
  AccessPrimaryButton,
  AccessSecondaryButton,
} from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { formatRecoveryKey, readRecoveryQr } from '@/utils/vault-crypto';

import { VaultCard, VaultCentre, VaultField, VaultText, VaultTitle } from '../../shared/elements/VeripassVaultElements.component';
import { VeripassVaultQrScanner, canScanQr } from '../../shared/scanner/VeripassVaultQrScanner.component';
import { LOCK_REASONS } from '../../shared/vault-flow';

const countTextOf = (copy, count) =>
  count > 1 ? fill(copy.unlock.count, { count }) : count === 1 ? copy.unlock.countOne : copy.unlock.countNone;

/** Seconds left of a wait, renewed every second. */
function useSecondsLeft(seconds) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    setLeft(seconds);

    if (!seconds) {
      return undefined;
    }

    const until = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const next = Math.max(0, Math.ceil((until - Date.now()) / 1000));

      setLeft(next);

      if (!next) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [seconds]);

  return left;
}

/**
 * The locked vault: a passkey as the main way where the browser gives a key to encrypt (PRF), or the
 * phrase. The phrase is checked on this device; the server never learns whether it was right.
 */
export const VeripassVaultUnlock = ({
  copy,
  colors,
  itemCount,
  canUsePasskey,
  lockReason,
  lockMinutes,
  waitSeconds,
  onUnlock,
  onUnlockWithPasskey,
  onRecover,
  title = '',
  lead = '',
}) => {
  const [phrase, setPhrase] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [isPasskeyBusy, setIsPasskeyBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const left = useSecondsLeft(wait || waitSeconds);
  const note =
    lockReason === LOCK_REASONS.idle
      ? fill(copy.unlock.autoLocked, { minutes: lockMinutes })
      : lockReason === LOCK_REASONS.manual
        ? copy.unlock.locked
        : '';

  const submit = async (event) => {
    event?.preventDefault();

    if (!phrase || isBusy || left) {
      return;
    }

    setIsBusy(true);
    setError('');

    const answer = await onUnlock(phrase);

    setIsBusy(false);

    if (answer.ok) {
      setPhrase('');
      return;
    }

    if (answer.error === 'waiting') {
      setError('');
      setWait(answer.seconds);
      return;
    }

    setError(copy.unlock.wrong);
  };

  const passkeyOnClick = async () => {
    setIsPasskeyBusy(true);
    setError('');

    const answer = await onUnlockWithPasskey();

    setIsPasskeyBusy(false);

    if (!answer.ok && answer.error !== 'cancelled') {
      setError(copy.unlock.passkeyFailed);
    }
  };

  return (
    <VaultCard
      colors={colors}
      gap={16}
      padding={20}
      component="form"
      noValidate
      onSubmit={submit}
      aria-label={title || copy.unlock.title}
    >
      {note && <AccessNotice tone="info">{note}</AccessNotice>}
      <VaultCentre gap={10}>
        <Box
          component="span"
          aria-hidden="true"
          className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
          sx={{ width: 48, height: 48, borderRadius: '12px', backgroundColor: colors.tint, color: colors.accent }}
        >
          <LockOutlinedIcon sx={{ fontSize: 24 }} />
        </Box>
        <VaultTitle colors={colors}>{title || copy.unlock.title}</VaultTitle>
        <VaultText colors={colors} size={13} align="center">
          {lead || countTextOf(copy, itemCount)}
        </VaultText>
      </VaultCentre>
      {canUsePasskey && (
        <>
          <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px' }}>
            <AccessPrimaryButton
              colors={colors}
              isBusy={isPasskeyBusy}
              lead={<FingerprintOutlinedIcon sx={{ fontSize: 20 }} />}
              onClick={passkeyOnClick}
              type="button"
            >
              {copy.unlock.passkey}
            </AccessPrimaryButton>
            <AccessHint colors={colors} align="center">
              {copy.unlock.passkeyHint}
            </AccessHint>
          </Box>
          <AccessDivider colors={colors}>{copy.unlock.or}</AccessDivider>
        </>
      )}
      <VaultField
        id="veripass-vault-unlock"
        label={copy.unlock.field}
        value={phrase}
        isSecret
        showLabel={copy.phrase.show}
        hideLabel={copy.phrase.hide}
        error={left ? fill(copy.unlock.waiting, { seconds: left }) : error}
        colors={colors}
        autoFocus={!canUsePasskey}
        onChange={(event) => {
          setPhrase(event.target.value);
          setError('');
        }}
      />
      {canUsePasskey ? (
        <AccessSecondaryButton colors={colors} isBusy={isBusy} disabled={Boolean(left)} type="submit">
          {copy.unlock.open}
        </AccessSecondaryButton>
      ) : (
        <AccessPrimaryButton colors={colors} isBusy={isBusy} disabled={Boolean(left)} type="submit">
          {copy.unlock.open}
        </AccessPrimaryButton>
      )}
      {onRecover && (
        <AccessHint colors={colors} align="center">
          {copy.unlock.forgot}{' '}
          <AccessLink colors={colors} size={13} onClick={onRecover}>
            {copy.unlock.useKit}
          </AccessLink>
        </AccessHint>
      )}
    </VaultCard>
  );
};

/** Opening with the kit: the key typed or the QR of the PDF. A key that does not match leaves the vault as it was. */
export const VeripassVaultRecover = ({ copy, colors, onRecover, onBack }) => {
  const [typed, setTyped] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const canScan = canScanQr();

  const submit = async (event) => {
    event?.preventDefault();

    const key = formatRecoveryKey(typed);

    if (!key) {
      setError(copy.recover.malformed);
      return;
    }

    setIsBusy(true);

    const answer = await onRecover(key);

    setIsBusy(false);

    if (!answer.ok) {
      setError(copy.recover.wrong);
    }
  };

  return (
    <VaultCard
      colors={colors}
      gap={14}
      padding={20}
      component="form"
      noValidate
      onSubmit={submit}
      aria-labelledby="veripass-vault-recover-title"
    >
      <VaultTitle id="veripass-vault-recover-title" colors={colors}>
        {copy.recover.title}
      </VaultTitle>
      <VaultText colors={colors}>{copy.recover.lead}</VaultText>
      <VaultField
        id="veripass-vault-recovery-key"
        label={copy.recover.field}
        value={typed}
        isMono
        error={error}
        colors={colors}
        onChange={(event) => {
          setTyped(event.target.value.toUpperCase());
          setError('');
        }}
      />
      <AccessSecondaryButton
        colors={colors}
        type="button"
        lead={<QrCodeScannerOutlinedIcon sx={{ fontSize: 18 }} />}
        disabled={!canScan}
        title={canScan ? undefined : copy.recover.scanUnsupported}
        onClick={() => setIsScanning(true)}
      >
        {copy.recover.scan}
      </AccessSecondaryButton>
      {!canScan && <AccessHint colors={colors}>{copy.recover.scanUnsupported}</AccessHint>}
      <AccessPrimaryButton colors={colors} isBusy={isBusy} type="submit">
        {copy.recover.open}
      </AccessPrimaryButton>
      <AccessHint colors={colors}>{copy.recover.hint}</AccessHint>
      <AccessHint colors={colors} align="center">
        <AccessLink colors={colors} size={13} onClick={onBack}>
          {copy.recover.back}
        </AccessLink>
      </AccessHint>
      <VeripassVaultQrScanner
        isOpen={isScanning}
        title={copy.recover.scanTitle}
        lead={copy.recover.scanLead}
        failedText={copy.recover.scanUnsupported}
        copy={copy}
        colors={colors}
        onClose={() => setIsScanning(false)}
        onRead={(text) => {
          setIsScanning(false);
          setTyped(readRecoveryQr(text) || text);
        }}
      />
    </VaultCard>
  );
};
