import React, { useEffect, useId, useState } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import MailOutlineOutlinedIcon from '@mui/icons-material/MailOutlineOutlined';
import PhonelinkLockOutlinedIcon from '@mui/icons-material/PhonelinkLockOutlined';
import SmsOutlinedIcon from '@mui/icons-material/SmsOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { Box } from '@mui/material';

import { fill } from '@components/auth/access/shared/access.copy';
import { VeripassAccessCodeInput } from '@components/auth/access/shared/code-input/VeripassAccessCodeInput.component';
import {
  AccessField,
  AccessLink,
  AccessNotice,
  AccessOption,
  AccessStack,
} from '@components/auth/access/shared/elements/VeripassAccessElements.component';

import { SecurityCodesDialog } from '../recovery-codes/VeripassSecurityRecoveryCodes.component';
import {
  SecurityActions,
  SecurityButton,
  SecurityDialog,
  SecurityEntry,
  SecurityFailure,
  SecurityFieldError,
  SecurityHint,
  SecurityLoading,
  SecurityMono,
  SecurityQr,
  SecurityRow,
  SecuritySteps,
  SecurityToggle,
  useCopied,
} from '../shared/elements/VeripassSecurityElements.component';
import { FACTOR_KINDS, LIST_STATES, dayOf, groupedSeedOf, sentencesOf, twoStepSummaryOf } from '../shared/security-flow';
import { useSecurityBase, useSecurityLook, useSecurityNotice, useSecurityOpen } from '../shared/useSecurityBase.hook';
import { useSecurityOverview } from '../shared/useSecurityOverview.hook';
import { SecurityStandalone } from '../shared/VeripassSecurityStandalone.component';
import { TWO_STEP_ERRORS, TWO_STEP_VIEWS, useSecurityTwoStep } from './useSecurityTwoStep.hook';
import { TYPE_WEIGHTS } from '@constants/compact-look';

const CODE_LENGTH = 6;
const NARROW = '@container veripass-security-dialog (max-width: 400px)';
const KIND_ICONS = Object.freeze({
  [FACTOR_KINDS.authenticator]: PhonelinkLockOutlinedIcon,
  [FACTOR_KINDS.email]: MailOutlineOutlinedIcon,
  [FACTOR_KINDS.phone]: SmsOutlinedIcon,
});
const KIND_LIMITS = Object.freeze({ [FACTOR_KINDS.authenticator]: 5, [FACTOR_KINDS.email]: 1, [FACTOR_KINDS.phone]: 3 });

const errorTextOf = ({ error, copy, wrong }) =>
  ({
    [TWO_STEP_ERRORS.wrong]: wrong,
    [TWO_STEP_ERRORS.limit]: copy.twoStep.limit,
    [TWO_STEP_ERRORS.limited]: copy.common.tooMany,
    [TWO_STEP_ERRORS.failed]: copy.common.actionFailed,
  })[error] || '';

function summaryOf({ state, isOpen, isRequired, copy }) {
  if (state.state !== LIST_STATES.ready) {
    return '';
  }

  const summary = twoStepSummaryOf({ factors: state.factors, isRequired });

  if (summary.isRequiredWithoutOwn) {
    return copy.twoStep.requiredByEmail;
  }

  if (!summary.isActive) {
    return copy.twoStep.off;
  }

  return isOpen
    ? copy.twoStep.activeOpened
    : fill(copy.twoStep.activeWith, { method: copy.twoStep.methods[summary.kind].inSentence });
}

function entrySummaryOf({ factor, copy, locale }) {
  const added = fill(copy.twoStep.methods[factor.kind].added, { day: dayOf(factor.addedAt, locale) });
  const lead = factor.label || factor.hint;

  return sentencesOf([lead, added]);
}

const CodeStep = ({ label, value, onChange, error, isBusy, copy, colors }) => (
  <AccessStack gap={10}>
    <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', fontWeight: TYPE_WEIGHTS.strong, color: colors.ink }}>
      {label}
    </Box>
    <VeripassAccessCodeInput
      value={value}
      onChange={onChange}
      hasError={Boolean(error)}
      disabled={isBusy}
      autoFocus
      colors={colors}
      copy={copy}
    />
    <SecurityFieldError colors={colors}>{error}</SecurityFieldError>
  </AccessStack>
);

const dialogActions = ({ state, copy, colors, confirmLabel, canConfirm }) => (
  <>
    <SecurityButton colors={colors} onClick={state.close}>
      {copy.common.cancel}
    </SecurityButton>
    <SecurityButton colors={colors} kind="main" type="submit" isBusy={state.dialog.isBusy} disabled={!canConfirm}>
      {confirmLabel}
    </SecurityButton>
  </>
);

const AuthenticatorDialog = ({ state, copy, colors }) => {
  const [code, setCode] = useState('');
  const [isCopied, copyText] = useCopied();
  const { dialog } = state;
  const isOpen = dialog.view === TWO_STEP_VIEWS.authenticator;
  const seed = dialog.setup?.seed || '';
  const error = errorTextOf({ error: dialog.error, copy, wrong: copy.twoStep.wrongCode });

  useEffect(() => {
    setCode('');
  }, [isOpen, dialog.factorId]);

  return (
    <SecurityDialog
      isOpen={isOpen}
      title={copy.twoStep.setupTitle}
      width={480}
      onClose={state.close}
      closesOnClickAway={false}
      onSubmit={() => code.length === CODE_LENGTH && !dialog.isBusy && state.confirm(code)}
      colors={colors}
      copy={copy}
      actions={dialogActions({ state, copy, colors, confirmLabel: copy.common.confirm, canConfirm: code.length === CODE_LENGTH })}
    >
      {dialog.isFirst && <SecuritySteps current={1} total={3} copy={copy} colors={colors} />}
      <Box sx={{ containerType: 'inline-size', containerName: 'veripass-security-dialog' }}>
        <Box
          className="veripass-d-flex"
          sx={{ gap: '16px', alignItems: 'flex-start', [NARROW]: { flexDirection: 'column', alignItems: 'center' } }}
        >
          <SecurityQr value={dialog.setup?.address || ''} label={copy.twoStep.qrLabel} colors={colors} cell={3} />
          <AccessStack gap={8}>
            <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.ink }}>
              {copy.twoStep.scan}
            </Box>
            <SecurityHint colors={colors}>{copy.twoStep.cannotScan}</SecurityHint>
            <SecurityMono colors={colors} label={copy.twoStep.seedLabel}>
              {groupedSeedOf(seed)}
            </SecurityMono>
            <div>
              <AccessLink colors={colors} size={13} onClick={() => copyText(seed)}>
                <span aria-live="polite">{isCopied ? copy.common.copied : copy.twoStep.copyKey}</span>
              </AccessLink>
            </div>
          </AccessStack>
        </Box>
      </Box>
      <CodeStep
        label={copy.twoStep.typeCode}
        value={code}
        onChange={setCode}
        error={error}
        isBusy={dialog.isBusy}
        copy={copy}
        colors={colors}
      />
    </SecurityDialog>
  );
};

const SentDialog = ({ state, copy, colors }) => {
  const [code, setCode] = useState('');
  const { dialog } = state;
  const isOpen = dialog.view === TWO_STEP_VIEWS.sent;
  const error = errorTextOf({ error: dialog.error, copy, wrong: copy.twoStep.wrongSentCode });

  useEffect(() => {
    setCode('');
  }, [isOpen, dialog.factorId]);

  return (
    <SecurityDialog
      isOpen={isOpen}
      title={dialog.kind === FACTOR_KINDS.phone ? copy.twoStep.phoneTitle : copy.twoStep.emailTitle}
      lead={fill(copy.twoStep.sentLead, { destination: dialog.destination })}
      onClose={state.close}
      closesOnClickAway={false}
      onSubmit={() => code.length === CODE_LENGTH && !dialog.isBusy && state.confirm(code)}
      colors={colors}
      copy={copy}
      actions={dialogActions({ state, copy, colors, confirmLabel: copy.common.confirm, canConfirm: code.length === CODE_LENGTH })}
    >
      <AccessStack gap={10}>
        <VeripassAccessCodeInput
          value={code}
          onChange={setCode}
          hasError={Boolean(error)}
          disabled={dialog.isBusy}
          autoFocus
          colors={colors}
          copy={copy}
        />
        <SecurityFieldError colors={colors}>{error}</SecurityFieldError>
      </AccessStack>
    </SecurityDialog>
  );
};

const PhoneDialog = ({ state, copy, colors }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const { dialog } = state;
  const isOpen = dialog.view === TWO_STEP_VIEWS.phone;
  const cleaned = phoneNumber.trim();

  useEffect(() => {
    setPhoneNumber('');
  }, [isOpen]);

  return (
    <SecurityDialog
      isOpen={isOpen}
      title={copy.twoStep.phoneTitle}
      lead={copy.twoStep.phoneLead}
      onClose={state.close}
      onSubmit={() => cleaned && !dialog.isBusy && state.sendToPhone(cleaned)}
      colors={colors}
      copy={copy}
      actions={dialogActions({ state, copy, colors, confirmLabel: copy.twoStep.sendCode, canConfirm: Boolean(cleaned) })}
    >
      <AccessField
        id="veripass-security-phone"
        label={copy.twoStep.phoneNumber}
        type="tel"
        autoComplete="tel"
        value={phoneNumber}
        onChange={(event) => setPhoneNumber(event.target.value)}
        error={errorTextOf({ error: dialog.error, copy, wrong: copy.common.actionFailed })}
        autoFocus
        colors={colors}
        copy={copy}
      />
    </SecurityDialog>
  );
};

const ChooseDialog = ({ state, email, copy, colors }) => {
  const { dialog } = state;
  const countOf = (kind) => state.factors.filter((factor) => factor.kind === kind).length;
  const hints = {
    [FACTOR_KINDS.authenticator]: copy.twoStep.authenticatorHint,
    [FACTOR_KINDS.email]: fill(copy.twoStep.emailHint, { email }),
    [FACTOR_KINDS.phone]: copy.twoStep.phoneHint,
  };
  const error = errorTextOf({ error: dialog.error, copy, wrong: copy.common.actionFailed });

  return (
    <SecurityDialog
      isOpen={dialog.view === TWO_STEP_VIEWS.choose}
      title={copy.twoStep.chooseTitle}
      lead={copy.twoStep.chooseLead}
      onClose={state.close}
      colors={colors}
      copy={copy}
    >
      {error && <AccessNotice tone="error">{error}</AccessNotice>}
      <AccessStack gap={8}>
        {Object.values(FACTOR_KINDS).map((kind) => {
          const isFull = countOf(kind) >= KIND_LIMITS[kind];

          return (
            <AccessOption
              key={kind}
              icon={KIND_ICONS[kind]}
              title={copy.twoStep.methods[kind].title}
              hint={isFull ? copy.twoStep.limit : hints[kind]}
              onClick={() => state.choose(kind)}
              disabled={dialog.isBusy || isFull}
              colors={colors}
            />
          );
        })}
      </AccessStack>
      <SecurityHint colors={colors}>{copy.twoStep.recommend}</SecurityHint>
    </SecurityDialog>
  );
};

const RemoveDialog = ({ state, organization, copy, colors }) => {
  const { dialog } = state;
  const target = dialog.target;
  const others = target ? state.factors.filter((factor) => factor.id !== target.id) : [];
  const isLast = Boolean(target) && !others.length;
  const methodOf = (factor) => copy.twoStep.methods[factor.kind].withArticle;
  const lead =
    isLast || !target
      ? ''
      : others.length === 1
        ? fill(copy.twoStep.removeLeadWith, { method: methodOf(others[0]) })
        : copy.twoStep.removeLeadMany;

  return (
    <SecurityDialog
      isOpen={dialog.view === TWO_STEP_VIEWS.remove}
      title={isLast || !target ? copy.twoStep.removeLastTitle : fill(copy.twoStep.removeTitle, { method: methodOf(target) })}
      lead={lead}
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
      {isLast && organization?.isSecondStepRequired && (
        <AccessNotice tone="warn">{fill(copy.twoStep.removeLastRequired, { organization: organization.name })}</AccessNotice>
      )}
      {isLast && !organization?.isSecondStepRequired && (
        <SecurityHint colors={colors}>{copy.twoStep.removeLastPlain}</SecurityHint>
      )}
      {isLast && <SecurityHint colors={colors}>{copy.twoStep.removeLastCodes}</SecurityHint>}
    </SecurityDialog>
  );
};

/** The row of the two steps, opened in its place, with its dialogs. `state` is what `useSecurityTwoStep` answers. */
export const SecurityTwoStepRow = ({ state, open, overview = null, copy, colors, locale, as = 'div' }) => {
  const regionId = useId();
  const isReady = state.state === LIST_STATES.ready;
  const isRequired = Boolean(overview?.organization?.isSecondStepRequired);
  const summary = twoStepSummaryOf({ factors: state.factors, isRequired });
  const isStarting = state.dialog.isBusy && !state.dialog.view;
  const closedAction = summary.isRequiredWithoutOwn ? (
    <SecurityButton colors={colors} kind="main" onClick={state.openChoose}>
      {copy.twoStep.addMethod}
    </SecurityButton>
  ) : (
    <SecurityButton colors={colors} onClick={state.activate} isBusy={isStarting}>
      {copy.twoStep.activate}
    </SecurityButton>
  );

  return (
    <>
      <SecurityRow
        as={as}
        icon={ShieldOutlinedIcon}
        title={copy.twoStep.title}
        summary={summaryOf({ state, isOpen: open.isOpen, isRequired, copy })}
        isOpen={open.isOpen && summary.isActive}
        regionId={regionId}
        colors={colors}
        action={
          isReady && !summary.isActive ? (
            closedAction
          ) : (
            <SecurityToggle
              isOpen={open.isOpen}
              onToggle={open.toggle}
              controls={regionId}
              copy={copy}
              colors={colors}
              label={copy.twoStep.title}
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
          state.factors.map((factor) => (
            <SecurityEntry
              key={factor.id}
              title={copy.twoStep.methods[factor.kind]?.title || factor.kind}
              summary={entrySummaryOf({ factor, copy, locale })}
              colors={colors}
              action={
                <SecurityButton
                  colors={colors}
                  kind="danger"
                  onClick={() => state.openRemove(factor)}
                  aria-label={`${copy.common.remove}: ${copy.twoStep.methods[factor.kind]?.title || factor.kind}`}
                >
                  {copy.common.remove}
                </SecurityButton>
              }
            />
          ))}
        {isReady && (
          <SecurityActions>
            <SecurityButton colors={colors} onClick={state.openChoose} lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}>
              {copy.twoStep.addMethod}
            </SecurityButton>
          </SecurityActions>
        )}
      </SecurityRow>
      <ChooseDialog state={state} email={overview?.email || ''} copy={copy} colors={colors} />
      <AuthenticatorDialog state={state} copy={copy} colors={colors} />
      <PhoneDialog state={state} copy={copy} colors={colors} />
      <SentDialog state={state} copy={copy} colors={colors} />
      <RemoveDialog state={state} organization={overview?.organization || null} copy={copy} colors={colors} />
      <SecurityCodesDialog
        isOpen={state.dialog.view === TWO_STEP_VIEWS.codes}
        codes={state.dialog.codes}
        isFirst
        step={state.dialog.kind === FACTOR_KINDS.authenticator ? { current: 3, total: 3 } : null}
        onDone={state.close}
        copy={copy}
        colors={colors}
      />
    </>
  );
};

/** The sentence that says what a change of the two steps left. */
export const twoStepNoticeOf = ({ change, kind, isFirst }, copy) => {
  if (change === 'removed') {
    return copy.twoStep.methodRemoved;
  }

  return isFirst ? copy.twoStep.methods[kind]?.ready || copy.twoStep.methodAdded : copy.twoStep.methodAdded;
};

/**
 * The two-step verification of the signed-in person, as one row that any product mounts.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {boolean} [props.defaultOpen=false] Starts with the methods opened.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onChanged] Called with `{ change, kind, isFirst }`.
 */
export const VeripassSecurityTwoStep = ({ ui = null, locale = 'en', defaultOpen = false, onChanged = null, ...args }) => {
  const look = useSecurityLook({ ui, locale });
  const base = useSecurityBase(args);
  const open = useSecurityOpen(defaultOpen);
  const { overview } = useSecurityOverview({ services: base.services });
  const { notice, announce } = useSecurityNotice();
  const state = useSecurityTwoStep({
    services: base.services,
    proof: { guard: base.guard },
    onChanged: (change) => {
      announce(twoStepNoticeOf(change, look.copy));
      onChanged?.(change);
    },
  });

  return (
    <SecurityStandalone look={look} notice={notice} proofDialog={base.proofDialog}>
      <SecurityTwoStepRow state={state} open={open} overview={overview} {...look} />
    </SecurityStandalone>
  );
};
