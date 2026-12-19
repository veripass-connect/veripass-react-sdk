import React from 'react';
import { Box } from '@mui/material';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VeripassAccountSecurity } from '@components/security/account/VeripassAccountSecurity.component';
import { VeripassPersonOpenSessions } from '@components/security/organization/sessions/VeripassPersonOpenSessions.component';

import {
  PEOPLE_NARROW,
  PeopleButton,
  PeopleCard,
  PeopleSmallTitle,
} from '../../../shared/elements/VeripassPeopleElements.component';
import { RESET_LINK_STATES, useUserSecurity } from './useUserSecurity.hook';

const Row = ({ title, summary, action, colors }) => (
  <Box
    className="veripass-d-flex"
    sx={{
      // In `sx`, not as a class: the class is `!important` and would win over the narrow rule.
      alignItems: 'center',
      gap: '12px',
      padding: '10px 12px',
      borderRadius: '8px',
      backgroundColor: colors.subtle,
      [PEOPLE_NARROW]: { flexDirection: 'column', alignItems: 'stretch', gap: '8px' },
    }}
  >
    <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
      <Box component="h3" sx={{ margin: 0, fontSize: 15, lineHeight: '20px', fontWeight: 600, color: colors.ink }}>
        {title}
      </Box>
      <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
        {summary}
      </Box>
    </Box>
    {action}
  </Box>
);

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
      <AccessNotice tone="info">{copy.security.otherNotice}</AccessNotice>
      {security.state === RESET_LINK_STATES.sent && (
        <AccessNotice tone="done">{fill(copy.security.linkSent, { email: security.email })}</AccessNotice>
      )}
      {security.state === RESET_LINK_STATES.limited && <AccessNotice tone="warn">{copy.security.linkLimited}</AccessNotice>}
      {security.state === RESET_LINK_STATES.failed && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
      <PeopleCard colors={colors} aria-label={copy.security.group}>
        <PeopleSmallTitle colors={colors}>{copy.security.group}</PeopleSmallTitle>
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
          <Row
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
          {[copy.security.twoStep, copy.security.passkeys].map((title) => (
            <Row
              key={title}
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
        </Box>
        <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft }}>
          {fill(copy.security.footnote, { name })}
        </Box>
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
              <Row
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
