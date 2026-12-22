import React, { useId } from 'react';
import LaptopOutlinedIcon from '@mui/icons-material/LaptopOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { useAuth } from '@hooks/useAuth.hook';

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
} from '../shared/elements/VeripassSecurityElements.component';
import { LIST_STATES, countryOf, whenOf } from '../shared/security-flow';
import { useSecurityBase, useSecurityLook, useSecurityNotice, useSecurityOpen } from '../shared/useSecurityBase.hook';
import { SecurityStandalone } from '../shared/VeripassSecurityStandalone.component';
import { useSecuritySessions } from './useSecuritySessions.hook';

/** "Chrome on macOS", or what is known of it. */
export const deviceNameOf = ({ browser, system }, copy) => {
  if (browser && system) {
    return fill(copy.common.device, { browser, system });
  }

  return browser || system || copy.common.unknownDevice;
};

/** When something happened, as the end of a sentence: "today", "2 hours ago", "on December 14, 2026". */
export const whenTextOf = (moment, { copy, locale }) => {
  const when = whenOf(moment, { locale });

  if (!when) {
    return '';
  }

  return when.kind === 'day' ? fill(copy.common.onDay, { day: when.text }) : when.text;
};

function summaryOf({ state, isOpen, copy }) {
  if (state.state !== LIST_STATES.ready) {
    return '';
  }

  if (isOpen) {
    return copy.sessions.opened;
  }

  const count = state.sessions.length;

  if (!state.current) {
    return count === 1 ? copy.sessions.summaryPlainOne : fill(copy.sessions.summaryPlain, { count });
  }

  return fill(count === 1 ? copy.sessions.summaryOne : copy.sessions.summary, {
    count,
    device: deviceNameOf(state.current, copy),
  });
}

/** On a phone the closed row says only how many there are. */
function summaryShortOf({ state, isOpen, copy }) {
  if (state.state !== LIST_STATES.ready || isOpen || !state.current) {
    return '';
  }

  return state.sessions.length === 1
    ? copy.sessions.summaryPlainOne
    : fill(copy.sessions.summaryPlain, { count: state.sessions.length });
}

function entrySummaryOf({ session, copy, locale }) {
  const country = countryOf(session.country, locale);
  const used = session.isActiveNow
    ? copy.sessions.activeNow
    : fill(copy.sessions.lastUsed, { when: whenTextOf(session.lastSeenAt, { copy, locale }) });

  return country ? `${country}. ${used}` : used;
}

/** The row of the open sessions, opened in its place. `state` is what `useSecuritySessions` answers. */
export const SecuritySessionsRow = ({ state, open, copy, colors, locale, as = 'div' }) => {
  const regionId = useId();
  const isReady = state.state === LIST_STATES.ready;
  const count = state.sessions.length;

  return (
    <>
      <SecurityRow
        as={as}
        icon={LaptopOutlinedIcon}
        title={copy.sessions.title}
        summary={summaryOf({ state, isOpen: open.isOpen, copy })}
        summaryShort={summaryShortOf({ state, isOpen: open.isOpen, copy })}
        isOpen={open.isOpen}
        regionId={regionId}
        colors={colors}
        action={
          <SecurityToggle
            isOpen={open.isOpen}
            onToggle={open.toggle}
            controls={regionId}
            copy={copy}
            colors={colors}
            label={copy.sessions.title}
          />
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
        {isReady && state.action.error && !state.action.isConfirmingAll && (
          <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>
        )}
        {isReady &&
          state.sessions.map((session) => (
            <SecurityEntry
              key={session.id}
              title={deviceNameOf(session, copy)}
              summary={entrySummaryOf({ session, copy, locale })}
              strong={session.isCurrent ? copy.sessions.current : ''}
              colors={colors}
              action={
                <SecurityButton
                  colors={colors}
                  onClick={() => state.closeOne(session)}
                  disabled={session.isCurrent}
                  isBusy={state.action.busyId === session.id}
                  title={session.isCurrent ? copy.sessions.current : undefined}
                  aria-label={fill(copy.sessions.closeNamed, { device: deviceNameOf(session, copy) })}
                >
                  {copy.sessions.close}
                </SecurityButton>
              }
            />
          ))}
        {isReady && (
          <SecurityActions>
            <SecurityButton colors={colors} kind="danger" onClick={state.askCloseAll}>
              {copy.sessions.closeAll}
            </SecurityButton>
            <SecurityHint colors={colors}>{copy.sessions.closeAllHint}</SecurityHint>
          </SecurityActions>
        )}
      </SecurityRow>
      <SecurityDialog
        isOpen={state.action.isConfirmingAll}
        title={copy.sessions.closeAllTitle}
        lead={count === 1 ? copy.sessions.closeAllLeadOne : fill(copy.sessions.closeAllLead, { count })}
        onClose={state.cancelCloseAll}
        colors={colors}
        copy={copy}
        actions={
          <>
            <SecurityButton colors={colors} onClick={state.cancelCloseAll}>
              {copy.common.cancel}
            </SecurityButton>
            <SecurityButton colors={colors} kind="danger" onClick={state.closeAll} isBusy={state.action.isBusy}>
              {copy.sessions.closeAllConfirm}
            </SecurityButton>
          </>
        }
      >
        {state.action.error && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
      </SecurityDialog>
    </>
  );
};

/**
 * The open sessions of the signed-in person, as one row that any product mounts. Closing all of
 * them signs the person out here too: `onSignedOut` replaces what the SDK does by default
 * (`logout` of `useAuth`).
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {boolean} [props.defaultOpen=false] Starts with the list opened.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onChanged] Called once another session was closed.
 * @param {Function} [props.onSignedOut] Called once every session was closed.
 */
export const VeripassSecuritySessions = ({
  ui = null,
  locale = 'en',
  defaultOpen = false,
  onChanged = null,
  onSignedOut = null,
  ...args
}) => {
  const look = useSecurityLook({ ui, locale });
  const base = useSecurityBase(args);
  const auth = useAuth();
  const open = useSecurityOpen(defaultOpen);
  const { notice, announce } = useSecurityNotice();
  const state = useSecuritySessions({
    services: base.services,
    proof: { guard: base.guard },
    onChanged: () => {
      announce(look.copy.sessions.closed);
      onChanged?.();
    },
    onSignedOut: onSignedOut || (() => auth?.logout?.()),
  });

  return (
    <SecurityStandalone look={look} notice={notice} proofDialog={base.proofDialog}>
      <SecuritySessionsRow state={state} open={open} {...look} />
    </SecurityStandalone>
  );
};
