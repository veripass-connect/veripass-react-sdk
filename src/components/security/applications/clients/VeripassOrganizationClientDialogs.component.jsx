import React, { useState } from 'react';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityButton, SecurityDialog } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import {
  OrganizationChoice,
  OrganizationCopyLine,
} from '@components/security/organization/shared/elements/VeripassOrganizationSecurityElements.component';

import { CLIENT_FAMILIES, DEFAULT_OVERLAP, SECRET_OVERLAPS } from '../shared/organization-applications-flow';
import { OrganizationClientDialog } from './VeripassOrganizationClientDialog.component';
import { CLIENT_VIEWS } from './useOrganizationClients.hook';

const SECRET_WIDTH = 480;
const SMALL_WIDTH = 460;

/** The secret of a client, the only time it is shown, next to its identifier. It closes only on purpose. */
const SecretDialog = ({ state, copy, colors }) => {
  const texts = copy.applications.client;
  const { client, family, secret } = state.dialog;

  return (
    <SecurityDialog
      isOpen
      title={texts.secretTitle}
      lead={family === CLIENT_FAMILIES.service ? texts.secretLeadService : texts.secretLeadApp}
      width={SECRET_WIDTH}
      canClose={false}
      colors={colors}
      copy={copy}
      onClose={state.closeSecret}
      actions={
        <SecurityButton colors={colors} kind="main" onClick={state.closeSecret}>
          {copy.common.done}
        </SecurityButton>
      }
    >
      <OrganizationCopyLine label={texts.clientId} value={client.id} colors={colors} copy={copy} />
      <OrganizationCopyLine label={texts.secret} value={secret} colors={colors} copy={copy} />
    </SecurityDialog>
  );
};

/** Replacing the secret of a client: how long the previous one keeps working. */
const RotateDialog = ({ state, copy, colors }) => {
  const texts = copy.applications.client;
  const { client, family, isBusy, error } = state.dialog;
  const [keepSeconds, setKeepSeconds] = useState(DEFAULT_OVERLAP);

  return (
    <SecurityDialog
      isOpen
      title={fill(texts.rotateTitle, { name: client.name })}
      lead={texts.rotateLead}
      width={SMALL_WIDTH}
      canClose={!isBusy}
      colors={colors}
      copy={copy}
      onClose={state.close}
      onSubmit={() => state.rotate({ keepSeconds })}
      actions={
        <>
          <SecurityButton colors={colors} onClick={state.close} disabled={isBusy}>
            {copy.common.cancel}
          </SecurityButton>
          <SecurityButton colors={colors} kind="main" type="submit" isBusy={isBusy}>
            {texts.rotate}
          </SecurityButton>
        </>
      }
    >
      {error && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
      <OrganizationChoice
        label={texts.keep}
        value={keepSeconds}
        options={SECRET_OVERLAPS.map((seconds) => ({ value: seconds, label: texts.keepOptions[seconds] }))}
        onChange={setKeepSeconds}
        hint={family === CLIENT_FAMILIES.service ? texts.keepHintService : texts.keepHint}
        disabled={isBusy}
        colors={colors}
        copy={copy}
      />
    </SecurityDialog>
  );
};

function retireLeadOf({ family, people, texts }) {
  if (family === CLIENT_FAMILIES.service) {
    return texts.retireLeadService;
  }

  if (!people) {
    return texts.retireLeadApp;
  }

  return people === 1 ? texts.retireLeadAppGrantsOne : fill(texts.retireLeadAppGrants, { count: people });
}

/** Retiring a client for good: what stops and who loses what they allowed. */
const RetireDialog = ({ state, peopleOfClient, copy, colors }) => {
  const texts = copy.applications.client;
  const { client, family, isBusy, error } = state.dialog;

  return (
    <SecurityDialog
      isOpen
      title={fill(texts.retireTitle, { name: client.name })}
      lead={retireLeadOf({ family, people: peopleOfClient(client.id), texts })}
      width={SMALL_WIDTH}
      canClose={!isBusy}
      colors={colors}
      copy={copy}
      onClose={state.close}
      actions={
        <>
          <SecurityButton colors={colors} onClick={state.close} disabled={isBusy}>
            {copy.common.cancel}
          </SecurityButton>
          <SecurityButton colors={colors} kind="danger" onClick={state.retire} isBusy={isBusy}>
            {texts.retireAction}
          </SecurityButton>
        </>
      }
    >
      {error && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
    </SecurityDialog>
  );
};

/**
 * The dialogs of the applications and the services of an organization: the record, the secret
 * shown once, replacing it and retiring. Both rows share them, so the panel draws them once.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.state What `useOrganizationClients` answers.
 * @param {Function} props.peopleOfClient How many people allowed a client, by its id.
 */
export const OrganizationClientDialogs = ({ state, peopleOfClient, ...props }) => {
  const { view } = state.dialog;
  const { copy, colors } = props;

  if (view === CLIENT_VIEWS.record) {
    return <OrganizationClientDialog state={state} {...props} />;
  }

  if (view === CLIENT_VIEWS.secret) {
    return <SecretDialog state={state} copy={copy} colors={colors} />;
  }

  if (view === CLIENT_VIEWS.rotate) {
    return <RotateDialog state={state} copy={copy} colors={colors} />;
  }

  if (view === CLIENT_VIEWS.retire) {
    return <RetireDialog state={state} peopleOfClient={peopleOfClient} copy={copy} colors={colors} />;
  }

  return null;
};
