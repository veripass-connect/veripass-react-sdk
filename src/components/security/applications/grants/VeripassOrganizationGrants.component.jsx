import React from 'react';
import PowerOutlinedIcon from '@mui/icons-material/PowerOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityButton,
  SecurityDialog,
  SecurityEntry,
  SecurityHint,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { dayOf } from '@components/security/account/shared/security-flow';
import { PeopleAvatar, PeopleButton } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { ApplicationCanList } from '../shared/elements/VeripassOrganizationApplicationsElements.component';
import { ApplicationsRow } from '../shared/elements/VeripassOrganizationApplicationsRow.component';
import { grantLinesOf, tellsIdentity } from '../shared/organization-applications-flow';
import { GRANT_VIEWS } from './useOrganizationGrants.hook';

const DETAIL_WIDTH = 480;
const SMALL_WIDTH = 460;

/** The two names of an access, as the screen says them: never an id. */
const namesOfGrant = (grant, { names, texts }) => ({
  person: names[grant.userId] || texts.unknownPerson,
  application: grant.clientName || texts.unknownApplication,
});

const DetailDialog = ({ state, titles, organizationName, canManage, copy, colors, locale }) => {
  const texts = copy.applications.grants;
  const { grant } = state.dialog;
  const day = dayOf(grant.grantedAt, locale);
  const lines = [
    ...(tellsIdentity(grant) ? [texts.identity] : []),
    ...grantLinesOf(grant, titles).map((line) => fill(texts.line, line)),
  ];

  return (
    <SecurityDialog
      isOpen
      title={fill(texts.detailTitle, namesOfGrant(grant, { names: state.names, texts }))}
      lead={
        organizationName ? fill(texts.detailLead, { day, organization: organizationName }) : fill(texts.detailLeadNoName, { day })
      }
      width={DETAIL_WIDTH}
      colors={colors}
      copy={copy}
      onClose={state.close}
      actions={
        <>
          <PeopleButton
            colors={colors}
            kind="danger"
            reason={canManage ? '' : copy.applications.panel.noPermission}
            onClick={() => state.openRevoke(grant)}
          >
            {texts.revokeAction}
          </PeopleButton>
          <SecurityButton colors={colors} onClick={state.close}>
            {copy.common.close}
          </SecurityButton>
        </>
      }
    >
      {lines.length ? (
        <ApplicationCanList label={texts.canLabel} lines={lines} colors={colors} />
      ) : (
        <SecurityHint colors={colors}>{texts.nothing}</SecurityHint>
      )}
      <SecurityHint colors={colors}>{texts.detailNote}</SecurityHint>
    </SecurityDialog>
  );
};

const RevokeDialog = ({ state, organizationName, copy, colors }) => {
  const texts = copy.applications.grants;
  const { grant, isBusy, error } = state.dialog;
  const named = namesOfGrant(grant, { names: state.names, texts });

  return (
    <SecurityDialog
      isOpen
      title={fill(texts.revokeTitle, named)}
      lead={
        organizationName
          ? fill(texts.revokeLead, { ...named, organization: organizationName })
          : fill(texts.revokeLeadNoName, named)
      }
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
          <SecurityButton colors={colors} kind="danger" onClick={state.revoke} isBusy={isBusy}>
            {texts.revoke}
          </SecurityButton>
        </>
      }
    >
      {error && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
    </SecurityDialog>
  );
};

/**
 * What the people of an organization allowed applications to do with their account: who, which
 * application and since when. An administrator sees what each one allows and can take it away.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.state What `useOrganizationGrants` answers.
 * @param {Object} props.open What `useSecurityOpen` answers.
 * @param {Object} props.titles The titles of the permissions, by name.
 * @param {boolean} props.canManage Whether the person may take an access away.
 * @param {boolean} props.isReadOnly Whether the person may change nothing in the panel.
 */
export const OrganizationGrantsRow = ({
  state,
  open,
  titles,
  organizationName,
  canManage,
  isReadOnly,
  as,
  copy,
  colors,
  locale,
}) => {
  const texts = copy.applications.grants;
  const { view } = state.dialog;
  const noPermission = copy.applications.panel.noPermission;

  return (
    <>
      <ApplicationsRow
        as={as}
        icon={PowerOutlinedIcon}
        texts={texts}
        listState={state.state}
        count={state.people}
        open={open}
        canManage={canManage}
        isReadOnly={isReadOnly}
        emptyOpen={texts.emptyOpen}
        onRetry={state.reload}
        copy={copy}
        colors={colors}
      >
        {state.grants.map((grant) => {
          const named = namesOfGrant(grant, { names: state.names, texts });

          return (
            <SecurityEntry
              key={grant.id}
              lead={<PeopleAvatar name={named.person} id={grant.userId} colors={colors} />}
              title={named.person}
              summary={fill(texts.entry, { application: named.application, day: dayOf(grant.grantedAt, locale) })}
              colors={colors}
              action={
                <>
                  <SecurityButton colors={colors} onClick={() => state.open(grant)} aria-label={fill(texts.viewNamed, named)}>
                    {texts.view}
                  </SecurityButton>
                  <PeopleButton
                    colors={colors}
                    kind="danger"
                    reason={canManage ? '' : noPermission}
                    onClick={() => state.openRevoke(grant)}
                    aria-label={fill(texts.revokeNamed, named)}
                  >
                    {texts.revoke}
                  </PeopleButton>
                </>
              }
            />
          );
        })}
      </ApplicationsRow>
      {view === GRANT_VIEWS.detail && (
        <DetailDialog
          state={state}
          titles={titles}
          organizationName={organizationName}
          canManage={canManage}
          copy={copy}
          colors={colors}
          locale={locale}
        />
      )}
      {view === GRANT_VIEWS.revoke && (
        <RevokeDialog state={state} organizationName={organizationName} copy={copy} colors={colors} />
      )}
    </>
  );
};
