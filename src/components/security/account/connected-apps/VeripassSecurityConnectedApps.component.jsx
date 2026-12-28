import React, { useId } from 'react';
import PowerOutlinedIcon from '@mui/icons-material/PowerOutlined';
import { Box } from '@mui/material';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';

import {
  SecurityButton,
  SecurityDialog,
  SecurityEntry,
  SecurityFailure,
  SecurityHint,
  SecurityLine,
  SecurityLoading,
  SecurityRow,
  SecurityToggle,
} from '../shared/elements/VeripassSecurityElements.component';
import { LIST_STATES, dayOf, initialsOf, phraseOf } from '../shared/security-flow';
import { useSecurityBase, useSecurityLook, useSecurityOpen } from '../shared/useSecurityBase.hook';
import { SecurityStandalone } from '../shared/VeripassSecurityStandalone.component';
import { useSecurityConnectedApps } from './useSecurityConnectedApps.hook';
import { TYPE_WEIGHTS } from '@constants/compact-look';

const APPLICATION_BACKGROUND = '#334155';

const ApplicationAvatar = ({ name }) => (
  <Box
    component="span"
    aria-hidden="true"
    className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
    sx={{
      width: 30,
      height: 30,
      borderRadius: '6px',
      backgroundColor: APPLICATION_BACKGROUND,
      color: '#ffffff',
      fontSize: 12,
      fontWeight: TYPE_WEIGHTS.title,
      flex: 'none',
    }}
  >
    {initialsOf(name)}
  </Box>
);

function summaryOf({ state, isOpen, copy }) {
  if (state.state !== LIST_STATES.ready) {
    return '';
  }

  if (isOpen) {
    return copy.apps.opened;
  }

  if (!state.applications.length) {
    return copy.apps.none;
  }

  return state.applications.length === 1 ? copy.apps.summaryOne : fill(copy.apps.summary, { count: state.applications.length });
}

const whereOf = (application, copy) =>
  application.organizationId
    ? fill(copy.apps.inOrganization, { organization: application.organizationName || application.organizationId })
    : copy.apps.personal;

/** The row of the connected applications, opened in its place. `state` is what `useSecurityConnectedApps` answers. */
export const SecurityConnectedAppsRow = ({ state, open, copy, colors, locale, as = 'div' }) => {
  const regionId = useId();
  const isReady = state.state === LIST_STATES.ready;
  const target = state.dialog.target;

  return (
    <>
      <SecurityRow
        as={as}
        icon={PowerOutlinedIcon}
        title={copy.apps.title}
        summary={summaryOf({ state, isOpen: open.isOpen, copy })}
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
            label={copy.apps.title}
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
        {isReady && !state.applications.length && <SecurityHint colors={colors}>{copy.apps.empty}</SecurityHint>}
        {isReady &&
          state.applications.map((application) => (
            <SecurityEntry
              key={application.id}
              lead={<ApplicationAvatar name={application.name} />}
              title={application.name}
              summary={whereOf(application, copy)}
              extra={
                <>
                  {application.permissions.length > 0 && (
                    <SecurityLine colors={colors}>
                      {fill(copy.apps.can, { things: phraseOf(application.permissions, locale) })}
                    </SecurityLine>
                  )}
                  {application.grantedAt && (
                    <SecurityLine colors={colors}>
                      {fill(copy.apps.since, { day: dayOf(application.grantedAt, locale) })}
                    </SecurityLine>
                  )}
                </>
              }
              colors={colors}
              action={
                <SecurityButton
                  colors={colors}
                  kind="danger"
                  onClick={() => state.openDisconnect(application)}
                  aria-label={fill(copy.apps.disconnectNamed, { name: application.name })}
                >
                  {copy.apps.disconnect}
                </SecurityButton>
              }
            />
          ))}
      </SecurityRow>
      <SecurityDialog
        isOpen={Boolean(target)}
        title={fill(copy.apps.disconnectTitle, { name: target?.name || '' })}
        lead={
          target?.organizationId
            ? fill(copy.apps.disconnectLead, { organization: target.organizationName || target.organizationId })
            : copy.apps.disconnectLeadPersonal
        }
        onClose={state.close}
        colors={colors}
        copy={copy}
        actions={
          <>
            <SecurityButton colors={colors} onClick={state.close}>
              {copy.common.cancel}
            </SecurityButton>
            <SecurityButton colors={colors} kind="danger" onClick={state.disconnect} isBusy={state.dialog.isBusy}>
              {copy.apps.disconnect}
            </SecurityButton>
          </>
        }
      >
        {state.dialog.error && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
      </SecurityDialog>
    </>
  );
};

/**
 * The connected applications of the signed-in person, as one row that any product mounts.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {boolean} [props.defaultOpen=false] Starts with the list opened.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onChanged] Called once an application was disconnected.
 */
export const VeripassSecurityConnectedApps = ({ ui = null, locale = 'en', defaultOpen = false, onChanged = null, ...args }) => {
  const look = useSecurityLook({ ui, locale });
  const base = useSecurityBase(args);
  const open = useSecurityOpen(defaultOpen);
  const state = useSecurityConnectedApps({ services: base.services, proof: { guard: base.guard }, onChanged });

  return (
    <SecurityStandalone look={look} proofDialog={base.proofDialog}>
      <SecurityConnectedAppsRow state={state} open={open} {...look} />
    </SecurityStandalone>
  );
};
