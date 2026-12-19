import React, { useEffect, useState } from 'react';
import FingerprintOutlinedIcon from '@mui/icons-material/FingerprintOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import MailOutlineOutlinedIcon from '@mui/icons-material/MailOutlineOutlined';
import PasswordOutlinedIcon from '@mui/icons-material/PasswordOutlined';
import PhonelinkLockOutlinedIcon from '@mui/icons-material/PhonelinkLockOutlined';
import SmsOutlinedIcon from '@mui/icons-material/SmsOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { VeripassAccessCodeInput } from '@components/auth/access/shared/code-input/VeripassAccessCodeInput.component';
import {
  AccessField,
  AccessHint,
  AccessLink,
  AccessNotice,
  AccessOption,
  AccessPrimaryButton,
  AccessStack,
} from '@components/auth/access/shared/elements/VeripassAccessElements.component';

import {
  SecurityButton,
  SecurityDialog,
  SecurityFailure,
  SecurityFieldError,
  SecurityLoading,
} from '../shared/elements/VeripassSecurityElements.component';
import { LIST_STATES, PROOF_METHODS, isPasswordProof, isSentProof } from '../shared/security-flow';
import { PROOF_ERRORS, PROOF_VIEWS } from './useSecurityProof.hook';

const CODE_LENGTH = 6;
const METHOD_ICONS = Object.freeze({
  [PROOF_METHODS.authenticator]: PhonelinkLockOutlinedIcon,
  [PROOF_METHODS.emailCode]: MailOutlineOutlinedIcon,
  [PROOF_METHODS.phoneCode]: SmsOutlinedIcon,
  [PROOF_METHODS.recoveryCode]: KeyOutlinedIcon,
  [PROOF_METHODS.password]: PasswordOutlinedIcon,
  [PROOF_METHODS.directory]: PasswordOutlinedIcon,
});

const isBoxed = (method) => method === PROOF_METHODS.authenticator || isSentProof(method);

function leadOf({ method, copy }) {
  if (!method) {
    return copy.proof.lead;
  }

  if (method.method === PROOF_METHODS.authenticator) {
    return copy.proof.authenticatorLead;
  }

  if (isSentProof(method.method)) {
    return fill(copy.proof.sentLead, { destination: method.hint });
  }

  if (method.method === PROOF_METHODS.directory) {
    return copy.proof.lead;
  }

  return method.method === PROOF_METHODS.password ? copy.proof.passwordLead : copy.proof.recoveryLead;
}

function fieldLabelOf({ method, copy }) {
  const labels = {
    [PROOF_METHODS.password]: copy.proof.passwordField,
    [PROOF_METHODS.directory]: copy.proof.directoryField,
  };

  return labels[method.method] || copy.proof.recoveryField;
}

function errorOf({ error, method, copy }) {
  const texts = {
    [PROOF_ERRORS.wrong]: isPasswordProof(method?.method) ? copy.proof.wrongPassword : copy.proof.wrongCode,
    [PROOF_ERRORS.passkey]: copy.proof.passkeyFailed,
    [PROOF_ERRORS.send]: copy.proof.sendFailed,
    [PROOF_ERRORS.limited]: copy.common.tooMany,
    [PROOF_ERRORS.failed]: copy.common.actionFailed,
  };

  return error ? texts[error] : '';
}

/**
 * The dialog "Confirm it is you". It draws what `useSecurityProof` says: the ways the person has,
 * then the one they chose. Mounted once by the panel, or by a section that stands alone.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.proof The `dialog` of `useSecurityProof`.
 * @param {Object} props.copy The texts of the family (`securityCopyOf`).
 * @param {Object} props.colors The colours of the family (`accessThemeOf`).
 */
export const VeripassSecurityProof = ({ proof, copy, colors }) => {
  const [typed, setTyped] = useState('');
  const method = proof.method;
  const isCodeView = proof.view === PROOF_VIEWS.code && Boolean(method);
  const passkey = proof.methods.items.find((entry) => entry.method === PROOF_METHODS.passkey);
  const others = proof.methods.items.filter((entry) => entry.method !== PROOF_METHODS.passkey);
  const error = errorOf({ error: proof.error, method, copy });
  // The password of the directory is drawn with the link, as its board: it leads to the list of ways.
  const canGoBack = proof.methods.items.length > 1 || method?.method === PROOF_METHODS.directory;
  const hasNoWay = proof.methods.state === LIST_STATES.ready && proof.methods.items.length === 0;
  const isComplete = isCodeView && (isBoxed(method.method) ? typed.length === CODE_LENGTH : typed.trim().length > 0);

  useEffect(() => {
    setTyped('');
  }, [proof.view, method?.method, proof.isOpen]);

  const submit = () => {
    if (isComplete && !proof.isBusy) {
      proof.prove(isBoxed(method.method) ? typed : typed.trim());
    }
  };

  const actions = isCodeView ? (
    <>
      <SecurityButton colors={colors} onClick={proof.cancel}>
        {copy.common.cancel}
      </SecurityButton>
      <SecurityButton colors={colors} kind="main" type="submit" isBusy={proof.isBusy} disabled={!isComplete}>
        {copy.common.confirm}
      </SecurityButton>
    </>
  ) : null;

  return (
    <SecurityDialog
      isOpen={proof.isOpen}
      title={copy.proof.title}
      lead={leadOf({ method: isCodeView ? method : null, copy })}
      onClose={proof.cancel}
      onSubmit={isCodeView ? submit : null}
      actions={actions}
      colors={colors}
      copy={copy}
    >
      {!isCodeView && proof.methods.state === LIST_STATES.loading && (
        <SecurityLoading label={copy.common.loading} colors={colors} />
      )}
      {!isCodeView && proof.methods.state === LIST_STATES.failed && (
        <SecurityFailure message={copy.common.loadFailed} retryLabel={copy.common.retry} onRetry={proof.retry} colors={colors} />
      )}
      {!isCodeView && proof.methods.state === LIST_STATES.ready && (
        <>
          {error && <AccessNotice tone="error">{error}</AccessNotice>}
          {hasNoWay && <AccessNotice tone="warn">{copy.proof.noWay}</AccessNotice>}
          {passkey && (
            <AccessPrimaryButton
              colors={colors}
              onClick={() => proof.choose(passkey)}
              isBusy={proof.isBusy}
              lead={<FingerprintOutlinedIcon sx={{ fontSize: 20 }} />}
            >
              {copy.proof.passkey}
            </AccessPrimaryButton>
          )}
          {others.length > 0 && (
            <AccessStack gap={8}>
              {others.map((entry) => (
                <AccessOption
                  key={`${entry.method}:${entry.factorId || ''}`}
                  icon={METHOD_ICONS[entry.method]}
                  title={copy.proof.methods[entry.method].title}
                  hint={fill(copy.proof.methods[entry.method].hint, { destination: entry.hint })}
                  onClick={() => proof.choose(entry)}
                  disabled={proof.isBusy}
                  colors={colors}
                />
              ))}
            </AccessStack>
          )}
        </>
      )}
      {isCodeView && isBoxed(method.method) && (
        <AccessStack gap={10}>
          <VeripassAccessCodeInput
            value={typed}
            onChange={setTyped}
            hasError={Boolean(error)}
            disabled={proof.isBusy}
            autoFocus
            colors={colors}
            copy={copy}
          />
          <SecurityFieldError colors={colors}>{error}</SecurityFieldError>
        </AccessStack>
      )}
      {isCodeView && !isBoxed(method.method) && (
        <AccessField
          id="veripass-security-proof"
          label={fieldLabelOf({ method, copy })}
          type={isPasswordProof(method.method) ? 'password' : 'text'}
          autoComplete={isPasswordProof(method.method) ? 'current-password' : 'off'}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          error={error}
          autoFocus
          colors={colors}
          copy={copy}
        />
      )}
      {isCodeView && method.method === PROOF_METHODS.directory && (
        <AccessHint colors={colors}>{copy.proof.directoryHelp}</AccessHint>
      )}
      {isCodeView && canGoBack && (
        <div>
          <AccessLink colors={colors} onClick={proof.back}>
            {copy.proof.other}
          </AccessLink>
        </div>
      )}
    </SecurityDialog>
  );
};
