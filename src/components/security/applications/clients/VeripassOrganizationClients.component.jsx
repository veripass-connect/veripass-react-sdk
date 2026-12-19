import React from 'react';
import AppsOutlinedIcon from '@mui/icons-material/AppsOutlined';
import TerminalOutlinedIcon from '@mui/icons-material/TerminalOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { SecurityButton, SecurityEntry } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { dayOf } from '@components/security/account/shared/security-flow';

import { ApplicationsRow } from '../shared/elements/VeripassOrganizationApplicationsRow.component';
import { CLIENT_FAMILIES, namesOf } from '../shared/organization-applications-flow';

function appSummaryOf(client, { copy, locale }) {
  const kind = copy.applications.client.kinds[client.kind] || client.kind;

  return client.createdAt ? fill(copy.applications.apps.entry, { kind, day: dayOf(client.createdAt, locale) }) : kind;
}

function serviceSummaryOf(client, { copy, locale, resourceNames }) {
  const texts = copy.applications.services;
  const kind = copy.applications.client.kinds[client.kind] || client.kind;

  if (!client.resources.length) {
    return fill(texts.entryNoApi, { kind });
  }

  const apis = namesOf(
    client.resources.map((identifier) => resourceNames[identifier] || identifier),
    locale,
  );

  return fill(texts.entry, { kind, apis });
}

const ClientsRow = ({ family, state, open, canManage, isReadOnly, resourceNames = {}, as, copy, colors, locale }) => {
  const isService = family === CLIENT_FAMILIES.service;
  const texts = isService ? copy.applications.services : copy.applications.apps;
  const clients = isService ? state.services : state.apps;
  const summaryOf = isService ? serviceSummaryOf : appSummaryOf;

  return (
    <ApplicationsRow
      as={as}
      icon={isService ? TerminalOutlinedIcon : AppsOutlinedIcon}
      texts={texts}
      listState={state.state}
      count={clients.length}
      open={open}
      canManage={canManage}
      isReadOnly={isReadOnly}
      addLabel={texts.register}
      onAdd={() => state.openNew(family)}
      isAddMain={!isService}
      onRetry={state.reload}
      copy={copy}
      colors={colors}
    >
      {clients.map((client) => (
        <SecurityEntry
          key={client.id}
          title={client.name}
          summary={summaryOf(client, { copy, locale, resourceNames })}
          colors={colors}
          action={
            <SecurityButton
              colors={colors}
              onClick={() => state.open(client)}
              aria-label={fill(texts.openNamed, { name: client.name })}
            >
              {canManage ? copy.common.open : copy.common.view}
            </SecurityButton>
          }
        />
      ))}
    </ApplicationsRow>
  );
};

/** The applications of an organization people sign in to with their account. */
export const OrganizationAppsRow = (props) => <ClientsRow family={CLIENT_FAMILIES.app} {...props} />;

/** The services, workflows and agents of an organization that sign in by themselves. */
export const OrganizationServicesRow = (props) => <ClientsRow family={CLIENT_FAMILIES.service} {...props} />;
