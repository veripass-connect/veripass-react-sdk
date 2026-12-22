import React, { useEffect, useState } from 'react';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessCheckbox, AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';

import {
  SecurityButton,
  SecurityCodes,
  SecurityCopyButton,
  SecurityDialog,
  SecurityRow,
  SecuritySteps,
} from '../shared/elements/VeripassSecurityElements.component';
import { LIST_STATES, recoveryFileOf } from '../shared/security-flow';
import { useSecurityBase, useSecurityLook } from '../shared/useSecurityBase.hook';
import { SecurityStandalone } from '../shared/VeripassSecurityStandalone.component';
import { RECOVERY_VIEWS, useSecurityRecoveryCodes } from './useSecurityRecoveryCodes.hook';

function download({ codes, copy }) {
  const file = new Blob([recoveryFileOf({ codes, title: copy.recovery.fileTitle, note: copy.recovery.fileNote })], {
    type: 'text/plain',
  });
  const address = URL.createObjectURL(file);
  const link = document.createElement('a');

  link.href = address;
  link.download = copy.recovery.fileName;
  link.click();
  URL.revokeObjectURL(address);
}

/**
 * The codes, shown once. It has no way out but "Done", and "Done" waits for the person to say
 * they saved them. `step` draws "Step 3 of 3" when the codes close the set-up of a first method.
 */
export const SecurityCodesDialog = ({ isOpen, codes, isFirst = false, step = null, onDone, copy, colors }) => {
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    setIsSaved(false);
  }, [isOpen]);

  return (
    <SecurityDialog
      isOpen={isOpen}
      title={isFirst ? copy.recovery.firstTitle : copy.recovery.newTitle}
      lead={isFirst ? copy.recovery.firstLead : copy.recovery.newLead}
      canClose={false}
      width={480}
      colors={colors}
      copy={copy}
      actions={
        <SecurityButton colors={colors} kind="main" onClick={onDone} disabled={!isSaved}>
          {copy.common.done}
        </SecurityButton>
      }
    >
      {step && <SecuritySteps current={step.current} total={step.total} copy={copy} colors={colors} />}
      <SecurityCodes codes={codes} label={copy.recovery.list} colors={colors} />
      <div className="veripass-d-flex veripass-flex-wrap" style={{ gap: 10 }}>
        <SecurityCopyButton text={codes.join('\n')} colors={colors} copy={copy} />
        <SecurityButton
          colors={colors}
          onClick={() => download({ codes, copy })}
          lead={<DownloadOutlinedIcon sx={{ fontSize: 16 }} />}
        >
          {copy.common.download}
        </SecurityButton>
      </div>
      <AccessCheckbox id="veripass-security-codes-saved" checked={isSaved} onChange={setIsSaved} colors={colors}>
        {copy.recovery.saved}
      </AccessCheckbox>
    </SecurityDialog>
  );
};

function summaryOf({ state, isSecondStepRequired, copy }) {
  if (state.state !== LIST_STATES.ready) {
    return '';
  }

  if (!state.total) {
    return isSecondStepRequired ? copy.recovery.noneRequired : copy.recovery.none;
  }

  return fill(copy.recovery.left, { remaining: state.remaining, total: state.total });
}

/** The row of the recovery codes, with its dialogs. `state` is what `useSecurityRecoveryCodes` answers. */
export const SecurityRecoveryCodesRow = ({
  state,
  canGenerate = null,
  isSecondStepRequired = false,
  copy,
  colors,
  as = 'div',
}) => {
  const summary = summaryOf({ state, isSecondStepRequired, copy });
  const isAllowed = canGenerate === null ? state.total > 0 : canGenerate;

  return (
    <>
      <SecurityRow
        as={as}
        icon={KeyOutlinedIcon}
        title={copy.recovery.title}
        summary={summary}
        colors={colors}
        action={
          <SecurityButton
            colors={colors}
            onClick={state.openConfirm}
            disabled={!isAllowed}
            title={isAllowed ? undefined : summary}
          >
            {copy.recovery.generate}
          </SecurityButton>
        }
      />
      <SecurityDialog
        isOpen={state.dialog.view === RECOVERY_VIEWS.confirm}
        title={copy.recovery.confirmTitle}
        lead={copy.recovery.confirmLead}
        onClose={state.close}
        colors={colors}
        copy={copy}
        actions={
          <>
            <SecurityButton colors={colors} onClick={state.close}>
              {copy.common.cancel}
            </SecurityButton>
            <SecurityButton colors={colors} kind="main" onClick={state.generate} isBusy={state.dialog.isBusy}>
              {copy.recovery.confirmAction}
            </SecurityButton>
          </>
        }
      >
        {state.dialog.error && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
      </SecurityDialog>
      <SecurityCodesDialog
        isOpen={state.dialog.view === RECOVERY_VIEWS.codes}
        codes={state.dialog.codes}
        onDone={state.close}
        copy={copy}
        colors={colors}
      />
    </>
  );
};

/**
 * The recovery codes of the signed-in person, as one row that any product mounts.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onChanged] Called once a new batch was generated.
 */
export const VeripassSecurityRecoveryCodes = ({ ui = null, locale = 'en', onChanged = null, ...args }) => {
  const look = useSecurityLook({ ui, locale });
  const base = useSecurityBase(args);
  const state = useSecurityRecoveryCodes({ services: base.services, proof: { guard: base.guard }, onChanged });

  return (
    <SecurityStandalone look={look} proofDialog={base.proofDialog}>
      <SecurityRecoveryCodesRow state={state} {...look} />
    </SecurityStandalone>
  );
};
