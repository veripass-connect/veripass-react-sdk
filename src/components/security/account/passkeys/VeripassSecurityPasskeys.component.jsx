import React, { useEffect, useId, useState } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import FingerprintOutlinedIcon from '@mui/icons-material/FingerprintOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessField, AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { PASSKEY_ERRORS } from '@/utils/webauthn';

import {
  SecurityActions,
  SecurityButton,
  SecurityDialog,
  SecurityEntry,
  SecurityFailure,
  SecurityHint,
  SecurityLoading,
  SecurityRow,
  SecurityToggle,
  SecurityWaiting,
} from '../shared/elements/VeripassSecurityElements.component';
import { LIST_STATES, dayOf, whenOf } from '../shared/security-flow';
import { useSecurityBase, useSecurityLook, useSecurityNotice, useSecurityOpen } from '../shared/useSecurityBase.hook';
import { SecurityStandalone } from '../shared/VeripassSecurityStandalone.component';
import { PASSKEY_VIEWS, useSecurityPasskeys } from './useSecurityPasskeys.hook';

const LABEL_LENGTH = 60;

function summaryOf({ state, isOpen, isSecondStepRequired, copy }) {
  if (state.state !== LIST_STATES.ready) {
    return '';
  }

  if (!state.passkeys.length) {
    return isSecondStepRequired ? copy.passkeys.noneRequired : copy.passkeys.none;
  }

  if (isOpen) {
    return copy.passkeys.opened;
  }

  return state.passkeys.length === 1 ? copy.passkeys.summaryOne : fill(copy.passkeys.summary, { count: state.passkeys.length });
}

/** On a phone the closed row says only how many there are. */
function summaryShortOf({ state, isOpen, copy }) {
  if (state.state !== LIST_STATES.ready || isOpen || !state.passkeys.length) {
    return '';
  }

  return state.passkeys.length === 1
    ? copy.passkeys.summaryShortOne
    : fill(copy.passkeys.summaryShort, { count: state.passkeys.length });
}

function entrySummaryOf({ passkey, copy, locale }) {
  const used = whenOf(passkey.lastUsedAt, { locale });
  const usedText = used
    ? fill(copy.passkeys.used, { when: used.kind === 'day' ? fill(copy.common.onDay, { day: used.text }) : used.text })
    : copy.passkeys.neverUsed;

  return `${fill(copy.passkeys.created, { day: dayOf(passkey.createdAt, locale) })}. ${usedText}`;
}

const failureOf = ({ reason, copy }) =>
  ({
    [PASSKEY_ERRORS.cancelled]: copy.passkeys.failedCancelled,
    [PASSKEY_ERRORS.alreadyRegistered]: copy.passkeys.failedAlready,
  })[reason] || copy.passkeys.failedOther;

const PasskeyDialogs = ({ state, copy, colors }) => {
  const [label, setLabel] = useState('');
  const { dialog } = state;
  const target = dialog.target;
  const name = target?.label || copy.passkeys.defaultName;

  useEffect(() => {
    if (dialog.view === PASSKEY_VIEWS.name) {
      setLabel(dialog.label || '');
    }
  }, [dialog.view, dialog.label]);

  return (
    <>
      <SecurityDialog
        isOpen={dialog.view === PASSKEY_VIEWS.name || dialog.view === PASSKEY_VIEWS.waiting}
        title={copy.passkeys.dialogTitle}
        lead={copy.passkeys.dialogLead}
        onClose={state.close}
        onSubmit={dialog.view === PASSKEY_VIEWS.name ? () => state.add(label.trim()) : null}
        colors={colors}
        copy={copy}
        actions={
          dialog.view === PASSKEY_VIEWS.name ? (
            <>
              <SecurityButton colors={colors} onClick={state.close}>
                {copy.common.cancel}
              </SecurityButton>
              <SecurityButton colors={colors} kind="main" type="submit" lead={<FingerprintOutlinedIcon sx={{ fontSize: 16 }} />}>
                {copy.common.continue}
              </SecurityButton>
            </>
          ) : (
            <SecurityButton colors={colors} onClick={state.close}>
              {copy.common.cancel}
            </SecurityButton>
          )
        }
      >
        {dialog.view === PASSKEY_VIEWS.name ? (
          <AccessField
            id="veripass-security-passkey-name"
            label={copy.passkeys.name}
            value={label}
            onChange={(event) => setLabel(event.target.value.slice(0, LABEL_LENGTH))}
            autoComplete="off"
            autoFocus
            colors={colors}
            copy={copy}
          />
        ) : (
          <SecurityWaiting colors={colors}>{copy.passkeys.waiting}</SecurityWaiting>
        )}
      </SecurityDialog>
      <SecurityDialog
        isOpen={dialog.view === PASSKEY_VIEWS.failed}
        title={copy.passkeys.failedTitle}
        onClose={state.close}
        colors={colors}
        copy={copy}
        actions={
          <>
            <SecurityButton colors={colors} onClick={state.close}>
              {copy.common.close}
            </SecurityButton>
            <SecurityButton colors={colors} kind="main" onClick={() => state.add(dialog.label)}>
              {copy.common.retry}
            </SecurityButton>
          </>
        }
      >
        <AccessNotice tone="error">{failureOf({ reason: dialog.reason, copy })}</AccessNotice>
        <SecurityHint colors={colors}>{copy.passkeys.failedHint}</SecurityHint>
      </SecurityDialog>
      <SecurityDialog
        isOpen={dialog.view === PASSKEY_VIEWS.remove}
        title={fill(copy.passkeys.removeTitle, { name })}
        lead={copy.passkeys.removeLead}
        onClose={state.close}
        colors={colors}
        copy={copy}
        actions={
          <>
            <SecurityButton colors={colors} onClick={state.close}>
              {copy.common.cancel}
            </SecurityButton>
            <SecurityButton colors={colors} kind="danger" onClick={state.remove} isBusy={dialog.isBusy}>
              {copy.common.remove}
            </SecurityButton>
          </>
        }
      >
        {dialog.error && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
      </SecurityDialog>
    </>
  );
};

/** The row of the passkeys, opened in its place, with its dialogs. `state` is what `useSecurityPasskeys` answers. */
export const SecurityPasskeysRow = ({
  state,
  open,
  isSecondStepRequired = false,
  isAddPrimary = true,
  copy,
  colors,
  locale,
  as = 'div',
}) => {
  const regionId = useId();
  const isReady = state.state === LIST_STATES.ready;
  const isEmpty = isReady && !state.passkeys.length;
  const addButton = (kind, lead = null) => (
    <SecurityButton
      colors={colors}
      kind={kind}
      lead={lead}
      onClick={state.openAdd}
      disabled={!state.isSupported}
      title={state.isSupported ? undefined : copy.passkeys.unsupported}
    >
      {copy.passkeys.add}
    </SecurityButton>
  );

  return (
    <>
      <SecurityRow
        as={as}
        icon={FingerprintOutlinedIcon}
        title={copy.passkeys.title}
        summary={summaryOf({ state, isOpen: open.isOpen, isSecondStepRequired, copy })}
        summaryShort={summaryShortOf({ state, isOpen: open.isOpen, copy })}
        isOpen={open.isOpen && !isEmpty}
        regionId={regionId}
        colors={colors}
        action={
          isEmpty ? (
            addButton(isAddPrimary ? 'main' : 'plain')
          ) : (
            <SecurityToggle
              isOpen={open.isOpen}
              onToggle={open.toggle}
              controls={regionId}
              copy={copy}
              colors={colors}
              label={copy.passkeys.title}
            />
          )
        }
      >
        {state.state === LIST_STATES.loading && <SecurityLoading label={copy.common.loading} colors={colors} />}
        {state.state === LIST_STATES.failed && (
          <SecurityFailure
            message={copy.common.loadFailed}
            retryLabel={copy.common.retry}
            onRetry={state.reload}
            colors={colors}
          />
        )}
        {isReady &&
          state.passkeys.map((passkey) => (
            <SecurityEntry
              key={passkey.id}
              title={passkey.label || copy.passkeys.defaultName}
              summary={entrySummaryOf({ passkey, copy, locale })}
              strong={passkey.isCurrent ? copy.passkeys.usedNow : ''}
              colors={colors}
              action={
                <SecurityButton
                  colors={colors}
                  kind="danger"
                  onClick={() => state.openRemove(passkey)}
                  aria-label={`${copy.common.remove}: ${passkey.label || copy.passkeys.defaultName}`}
                >
                  {copy.common.remove}
                </SecurityButton>
              }
            />
          ))}
        {isReady && <SecurityActions>{addButton('plain', <AddOutlinedIcon sx={{ fontSize: 16 }} />)}</SecurityActions>}
      </SecurityRow>
      <PasskeyDialogs state={state} copy={copy} colors={colors} />
    </>
  );
};

/**
 * The passkeys of the signed-in person, as one row that any product mounts.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {boolean} [props.defaultOpen=false] Starts with the list opened.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onChanged] Called with `'added'` or `'removed'`.
 */
export const VeripassSecurityPasskeys = ({ ui = null, locale = 'en', defaultOpen = false, onChanged = null, ...args }) => {
  const look = useSecurityLook({ ui, locale });
  const base = useSecurityBase(args);
  const open = useSecurityOpen(defaultOpen);
  const { notice, announce } = useSecurityNotice();
  const state = useSecurityPasskeys({
    services: base.services,
    proof: { guard: base.guard },
    onChanged: (change) => {
      announce(change === 'added' ? look.copy.passkeys.added : '');
      open.setIsOpen(true);
      onChanged?.(change);
    },
  });

  return (
    <SecurityStandalone look={look} notice={notice} proofDialog={base.proofDialog}>
      <SecurityPasskeysRow state={state} open={open} {...look} />
    </SecurityStandalone>
  );
};
