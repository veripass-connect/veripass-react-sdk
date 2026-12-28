import React from 'react';
import DevicesOutlinedIcon from '@mui/icons-material/DevicesOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VeripassAccountSecurity } from '@components/security/account/VeripassAccountSecurity.component';
import { VeripassPersonOpenSessions } from '@components/security/organization/sessions/VeripassPersonOpenSessions.component';

import { PeopleButton, PeopleCard, PeopleSmallTitle } from '../../../shared/elements/VeripassPeopleElements.component';
import { PanelRow, PanelRows, PanelSectionHeading, PanelText } from '../../shell/VeripassUserPanelElements.component';
import { USER_SECTIONS } from '../../user-manager-flow';
import { RESET_LINK_STATES, useUserSecurity } from './useUserSecurity.hook';

const OtherAccountSecurity = ({ account, services, look, host, session, onSent }) => {
  const { copy, colors } = look;
  const security = useUserSecurity({ services, account, onSent });
  const name = account.firstName || account.name || copy.shell.nameless;
  const ownerReason = fill(copy.security.ownerReason, { name });
  const person = {
    id: account.account.id,
    name: account.name || '',
    email: account.account.profile?.primary_email_address || '',
  };

  return (
    <>
      <PanelSectionHeading section={USER_SECTIONS.security} account={account} look={look} lead={copy.security.otherNotice} />
      {security.state === RESET_LINK_STATES.sent && (
        <AccessNotice tone="done">{fill(copy.security.linkSent, { email: security.email })}</AccessNotice>
      )}
      {security.state === RESET_LINK_STATES.limited && <AccessNotice tone="warn">{copy.security.linkLimited}</AccessNotice>}
      {security.state === RESET_LINK_STATES.failed && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
      <PeopleCard colors={colors} aria-label={copy.security.group}>
        <PeopleSmallTitle colors={colors}>{copy.security.group}</PeopleSmallTitle>
        <PanelRows>
          <PanelRow
            icon={LockOutlinedIcon}
            title={copy.security.password}
            summary={copy.security.passwordText}
            colors={colors}
            action={
              <PeopleButton
                colors={colors}
                reason={security.email ? '' : copy.security.noEmail}
                isBusy={security.state === RESET_LINK_STATES.sending}
                onClick={security.sendLink}
              >
                {copy.security.sendLink}
              </PeopleButton>
            }
          />
          {[
            { icon: SecurityOutlinedIcon, title: copy.security.twoStep },
            { icon: KeyOutlinedIcon, title: copy.security.passkeys },
          ].map(({ icon, title }) => (
            <PanelRow
              key={title}
              icon={icon}
              title={title}
              summary={copy.security.ownerSees}
              colors={colors}
              action={
                <PeopleButton colors={colors} reason={ownerReason} aria-label={`${copy.common.manage}: ${title}`}>
                  {copy.common.manage}
                </PeopleButton>
              }
            />
          ))}
        </PanelRows>
        <PanelText colors={colors}>{fill(copy.security.footnote, { name })}</PanelText>
      </PeopleCard>
      {session?.organization?.id && (
        <VeripassPersonOpenSessions
          organizationId={session.organization.id}
          organizationName={session.organization.name}
          person={person}
          ui={host?.ui}
          locale={host?.locale}
          services={host?.services}
          apiKey={host?.apiKey}
          environment={host?.environment}
        >
          {(sessions) => (
            <PeopleCard colors={colors} aria-label={sessions.group}>
              <PeopleSmallTitle colors={colors}>{sessions.group}</PeopleSmallTitle>
              <PanelRow
                as="div"
                icon={DevicesOutlinedIcon}
                title={sessions.title}
                summary={sessions.summary}
                colors={colors}
                action={
                  <PeopleButton
                    colors={colors}
                    reason={sessions.reason}
                    onClick={sessions.open}
                    aria-label={`${sessions.see}: ${sessions.title}`}
                  >
                    {sessions.see}
                  </PeopleButton>
                }
              />
            </PeopleCard>
          )}
        </VeripassPersonOpenSessions>
      )}
    </>
  );
};

/**
 * Section "Security" of an account. On the person's own account it is the whole security panel;
 * on somebody else's it sends the link to create a new password, says who manages the rest and
 * shows the sessions they have open in the organization of who looks.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {Object} props.services What `usePeopleServices` answers.
 * @param {{ ui: Object, locale: string, services: Object, apiKey: string, environment: string }} props.host
 *   What the host handed the manager, passed on to the security panel as it came.
 * @param {Object} [props.session] What `usePeopleSession` answers: with its organization, the section also shows
 *   the sessions the person has open in it, which an administrator may close.
 * @param {Function} [props.onSent] Called with the email once the link was sent.
 */
export const VeripassUserSecurity = ({ account, services, look, host, session = null, onSent = null }) => {
  if (!account.isOwn) {
    return (
      <OtherAccountSecurity account={account} services={services} look={look} host={host} session={session} onSent={onSent} />
    );
  }

  return (
    <VeripassAccountSecurity
      ui={host.ui}
      locale={host.locale}
      isFramed={false}
      services={host.services}
      apiKey={host.apiKey}
      environment={host.environment}
    />
  );
};
