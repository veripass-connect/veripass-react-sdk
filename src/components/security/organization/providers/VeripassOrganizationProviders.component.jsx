import React, { useId } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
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
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { LIST_STATES, sentencesOf } from '@components/security/account/shared/security-flow';
import { PeopleButton } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { listTextOf } from '../rules/rule-texts';
import { OrganizationState } from '../shared/elements/VeripassOrganizationSecurityElements.component';
import { PROTOCOLS } from '../shared/organization-security-flow';
import { CONNECTOR_VIEWS } from './useOrganizationProviders.hook';
import { OrganizationConnectorDialog } from './VeripassOrganizationConnectorDialog.component';

const SUMMARY_NAMES = 2;

const nameOf = (connector, texts) => connector.name || texts.types[connector.type] || connector.type;

function summaryOf({ state, isOpen, texts, locale }) {
  if (state.state !== LIST_STATES.ready) {
    return '';
  }

  if (isOpen) {
    return texts.opened;
  }

  if (!state.connectors.length) {
    return texts.none;
  }

  // A draft signs nobody in: it is counted apart, never as connected.
  const connectors = state.connectors.filter((connector) => !connector.isDraft);
  const drafts = state.connectors.length - connectors.length;
  const draftsText = drafts === 1 ? texts.draftCountOne : fill(texts.draftCount, { count: drafts });
  const connectedText = connectedSummaryOf({ connectors, texts, locale });

  if (!drafts) {
    return connectedText;
  }

  return sentencesOf([connectedText || texts.noneConnected, draftsText]);
}

function connectedSummaryOf({ connectors, texts, locale }) {
  if (!connectors.length) {
    return '';
  }

  if (connectors.length > SUMMARY_NAMES) {
    return fill(texts.summaryCount, { count: connectors.length });
  }

  const names = listTextOf(
    connectors.map((connector) => nameOf(connector, texts)),
    locale,
  );

  return fill(connectors.length === 1 ? texts.summaryOne : texts.summary, { count: connectors.length, names });
}

function countOf(count, texts) {
  return count === 1 ? texts.summaryCountOne : fill(texts.summaryCount, { count });
}

function entrySummaryOf(connector, { texts, locale }) {
  const protocol = texts.protocols[connector.protocol] || '';

  if (connector.protocol === PROTOCOLS.ldap) {
    return sentencesOf([protocol, texts.directory]);
  }

  return connector.domains.length
    ? sentencesOf([protocol, fill(texts.forDomains, { domains: listTextOf(connector.domains, locale) })])
    : protocol;
}

/**
 * The row of the identity providers of an organization, opened in its place, with the record of a
 * provider and the dialog that removes one. `state` is what `useOrganizationProviders` answers.
 */
export const OrganizationProvidersRow = ({
  state,
  open,
  canManage,
  provedDomains = [],
  organizationName = '',
  copy,
  colors,
  locale,
  as = 'div',
}) => {
  const regionId = useId();
  const texts = copy.organization.providers;
  const connectorTexts = copy.organization.connector;
  const reason = canManage ? '' : copy.organization.panel.noPermission;
  const isReady = state.state === LIST_STATES.ready;
  const isEmpty = isReady && !state.connectors.length;
  const { dialog } = state;
  const target = dialog.view === CONNECTOR_VIEWS.remove ? dialog.connector : null;
  const add = (
    <PeopleButton colors={colors} reason={reason} onClick={state.openNew} lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}>
      {texts.connect}
    </PeopleButton>
  );

  return (
    <>
      <SecurityRow
        as={as}
        icon={HubOutlinedIcon}
        title={texts.title}
        summary={summaryOf({ state, isOpen: open.isOpen, texts, locale })}
        summaryShort={isReady && !open.isOpen && state.connectors.length ? countOf(state.connectors.length, texts) : ''}
        isOpen={open.isOpen && !isEmpty}
        regionId={regionId}
        colors={colors}
        action={
          isEmpty ? (
            add
          ) : (
            <SecurityToggle
              isOpen={open.isOpen}
              onToggle={open.toggle}
              controls={regionId}
              copy={copy}
              colors={colors}
              label={texts.title}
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
          state.connectors.map((connector) => (
            <SecurityEntry
              key={connector.id}
              title={nameOf(connector, texts)}
              summary={entrySummaryOf(connector, { texts, locale })}
              strong={connector.isOn && connector.isExternalOnly ? texts.onlyThis : ''}
              colors={colors}
              action={
                <>
                  {connector.isDraft && <OrganizationState colors={colors}>{texts.draft}</OrganizationState>}
                  {!connector.isOn && !connector.isDraft && <OrganizationState colors={colors}>{texts.off}</OrganizationState>}
                  <SecurityButton
                    colors={colors}
                    onClick={() => state.open(connector)}
                    aria-label={fill(texts.openNamed, { name: nameOf(connector, texts) })}
                  >
                    {canManage ? copy.common.open : copy.common.view}
                  </SecurityButton>
                </>
              }
            />
          ))}
        {isReady && <SecurityActions>{add}</SecurityActions>}
        {isReady && <SecurityHint colors={colors}>{texts.kinds}</SecurityHint>}
      </SecurityRow>
      {dialog.view === CONNECTOR_VIEWS.record && (
        <OrganizationConnectorDialog
          state={state}
          provedDomains={provedDomains}
          organizationName={organizationName}
          canManage={canManage}
          copy={copy}
          colors={colors}
          locale={locale}
        />
      )}
      <SecurityDialog
        isOpen={Boolean(target)}
        title={fill(connectorTexts.removeTitle, { name: target ? nameOf(target, texts) : '' })}
        lead={connectorTexts.removeLead}
        onClose={state.close}
        colors={colors}
        copy={copy}
        actions={
          <>
            <SecurityButton colors={colors} onClick={state.close}>
              {copy.common.cancel}
            </SecurityButton>
            <SecurityButton colors={colors} kind="danger" onClick={state.remove} isBusy={dialog.isBusy}>
              {connectorTexts.removeAction}
            </SecurityButton>
          </>
        }
      >
        {target?.isOn && target.isExternalOnly && <AccessNotice tone="warn">{connectorTexts.removeOnly}</AccessNotice>}
        {dialog.error && target && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
      </SecurityDialog>
    </>
  );
};
