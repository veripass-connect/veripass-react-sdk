import React, { useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

import { VeripassPersonVerificationCard } from '@components/identity/person-verification/status/VeripassPersonVerificationStatus.component';

import { SAVE_OUTCOMES } from '../shared/people-flow';
import { usePeopleLook, usePeopleServices, usePeopleSession } from '../shared/usePeopleBase.hook';
import { VeripassUserAccess } from './sections/access/VeripassUserAccess.component';
import { VeripassUserActivity } from './sections/activity/VeripassUserActivity.component';
import { VeripassUserContracts } from './sections/contracts/VeripassUserContracts.component';
import { VeripassUserIdentity } from './sections/identity/VeripassUserIdentity.component';
import { VeripassUserInformation } from './sections/information/VeripassUserInformation.component';
import { VeripassUserMetadata } from './sections/metadata/VeripassUserMetadata.component';
import { VeripassUserOverview } from './sections/overview/VeripassUserOverview.component';
import { VeripassUserPreferences } from './sections/preferences/VeripassUserPreferences.component';
import { VeripassUserProfile } from './sections/profile/VeripassUserProfile.component';
import { VeripassUserSecurity } from './sections/security/VeripassUserSecurity.component';
import { VeripassUserSensitive } from './sections/sensitive/VeripassUserSensitive.component';
import { VeripassUserVerification } from './sections/verification/VeripassUserVerification.component';
import { VeripassUserManagerShell } from './shell/VeripassUserManagerShell.component';
import { PanelSectionHeading } from './shell/VeripassUserPanelElements.component';
import {
  NAVIGATION_TARGETS,
  PUBLIC_PROFILE_ORIGIN,
  USER_EVENTS,
  USER_SECTIONS,
  contractSignUrlOf,
  personalPortalUrlOf,
  sectionOfHash,
} from './user-manager-flow';
import { userManagerCopyOf } from './user-manager.copy';
import { useUserAccount } from './useUserAccount.hook';

/**
 * The manager of an account: who it belongs to and its twelve sections, each edited in its place.
 * The section shown is the hash of the address (`#security`, `#profile`, `#contracts`…), so a
 * host links to one directly. It must be drawn inside a router.
 *
 * The manager never knows the addresses of a host: it asks for a page through `onNavigate`, and
 * what leads to a page of the host is only drawn when the host gave that way.
 *
 * @component
 * @param {Object} props
 * @param {string} props.userId The account to show: its id or its identity.
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onNavigate] Called with `(target, userId, detail)` to open a page of the host:
 *   `'devices'`, `'organizations'`, `'users'` (back to the list), `'teams'` (`detail.organizationId`, `detail.teamId`:
 *   the team that gives a role) and `'contract-sign'` (`detail.contractId`).
 * @param {string} [props.contractSignPath] The page of the host where a contract is signed or read. The manager goes to
 *   `{contractSignPath}/{contractId}?return_path=…` through the router. Without it, `onNavigate('contract-sign')` is used.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {{ theme: Object, copy: Object, card: Object }} [props.ui] The accent, any text to replace (`USER_MANAGER_COPY`) and
 *   the look of the panel: `card: { elevation, borderRadius, backgroundColor, borderColor, color, secondaryColor,
 *   menuBackgroundColor, selectedBackgroundColor }`. What `card` does not say keeps the look of the family.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {Function} [props.onEvent] Called with `{ action, namespace: 'veripass', payload }` after every change (`USER_EVENTS`).
 * @param {Function} [props.renderVerification] Draws the section "Verification" instead of what the manager shows:
 *   on the own account, the verification card with the way into the assistant; on another person's, the summary
 *   read from the profile. Called with `{ account, isOwn, level }`.
 * @param {string} [props.verificationContinueUrl] The page of the host that mounts `VeripassPersonVerificationPhone`,
 *   so the face step can be continued on a phone from the verification of the own account.
 * @param {string} [props.personalPortalUrl='https://me.veripass.com.co'] The portal where a person manages their own Veripass account.
 *   It is offered on the own account only. An empty text does not offer it.
 * @param {{ ids: Array<string>, isAdmin: boolean }} [props.viewer] Who looks, when the host knows it better than the session.
 * @param {{ id: string, name: string }} [props.organization] The organization of who looks, when the host knows it.
 * @param {boolean} [props.canEdit] Overrides who may change the account: by default its owner and a platform administrator.
 * @param {boolean} [props.canManageAccess=true] False when the host knows the person may not manage members.
 * @param {boolean} [props.isFramed=true] Draws the page behind. False when the host already gives one.
 */
const VeripassUserManager = ({
  userId,
  apiKey = '',
  environment = 'production',
  onNavigate = null,
  contractSignPath = '',
  locale = 'en',
  ui = null,
  services = null,
  onEvent = null,
  renderVerification = null,
  verificationContinueUrl = '',
  personalPortalUrl = PUBLIC_PROFILE_ORIGIN,
  viewer = null,
  organization = null,
  canEdit = undefined,
  canManageAccess = true,
  isFramed = true,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const look = usePeopleLook({ ui, locale, copyOf: userManagerCopyOf });
  const resolved = usePeopleServices({ services, apiKey, environment });
  const session = usePeopleSession({ organization, viewer });
  const loaded = useUserAccount({ services: resolved, userId, session, canEdit });
  const host = useMemo(() => ({ ui, locale, services, apiKey, environment }), [ui, locale, services, apiKey, environment]);
  const section = sectionOfHash(location.hash);

  const announce = useCallback((action, payload) => onEvent?.({ action, namespace: 'veripass', payload }), [onEvent]);
  const account = useMemo(
    () => ({
      ...loaded,
      save: async (changes) => {
        const read = await loaded.save(changes);

        if (read.outcome === SAVE_OUTCOMES.done) {
          announce(USER_EVENTS.updated, { userId: loaded.account.id, changed: Object.keys(changes) });
        }

        return read;
      },
    }),
    [loaded, announce],
  );

  const goToSection = (key) => navigate({ hash: `#${key}`, search: '' });
  const signPage = (contractId) =>
    navigate(contractSignUrlOf({ signPath: contractSignPath, contractId, returnPath: `${location.pathname}${location.hash}` }));
  const signThroughHost = (contractId) => onNavigate(NAVIGATION_TARGETS.contractSign, userId, { contractId });
  const onOpenContract = (contractSignPath && signPage) || (onNavigate && signThroughHost) || null;
  const shared = { account, services: resolved, look };

  const drawVerification = () => {
    if (renderVerification) {
      return renderVerification({ account: account.account, isOwn: account.isOwn, level: account.level });
    }

    // Only its owner verifies an identity: on the own account the real state and the way to continue.
    if (account.isOwn) {
      return <VeripassPersonVerificationCard {...host} continueUrl={verificationContinueUrl} onEvent={onEvent} />;
    }

    return <VeripassUserVerification {...shared} />;
  };

  const sections = {
    [USER_SECTIONS.overview]: () => (
      <VeripassUserOverview
        {...shared}
        host={host}
        session={session}
        onSection={goToSection}
        onNavigate={onNavigate}
        userId={userId}
      />
    ),
    [USER_SECTIONS.profile]: () => <VeripassUserProfile {...shared} />,
    [USER_SECTIONS.identity]: () => <VeripassUserIdentity {...shared} />,
    [USER_SECTIONS.information]: () => <VeripassUserInformation {...shared} />,
    [USER_SECTIONS.accessMap]: () => (
      <VeripassUserAccess
        {...shared}
        session={session}
        canManage={canManageAccess}
        onOpenTeam={
          onNavigate ? (organizationId, teamId) => onNavigate(NAVIGATION_TARGETS.teams, userId, { organizationId, teamId }) : null
        }
        onReviewRoles={onNavigate ? (organizationId) => onNavigate(NAVIGATION_TARGETS.roles, userId, { organizationId }) : null}
      />
    ),
    [USER_SECTIONS.security]: () => (
      <VeripassUserSecurity
        {...shared}
        host={host}
        session={session}
        onSent={(email) => announce(USER_EVENTS.resetLinkSent, { userId: account.account.id, email })}
      />
    ),
    [USER_SECTIONS.biometrics]: () => (
      <>
        <PanelSectionHeading section={USER_SECTIONS.biometrics} account={account} look={look} />
        {drawVerification()}
      </>
    ),
    [USER_SECTIONS.contracts]: () => <VeripassUserContracts {...shared} onOpen={onOpenContract} />,
    [USER_SECTIONS.sensitive]: () => <VeripassUserSensitive {...shared} host={host} />,
    [USER_SECTIONS.logs]: () => <VeripassUserActivity {...shared} />,
    [USER_SECTIONS.metadata]: () => <VeripassUserMetadata {...shared} />,
    [USER_SECTIONS.settings]: () => <VeripassUserPreferences {...shared} />,
  };

  return (
    <VeripassUserManagerShell
      account={account}
      section={section}
      onSection={goToSection}
      look={look}
      isFramed={isFramed}
      onNavigate={onNavigate}
      userId={userId}
      card={ui?.card}
      personalPortalUrl={personalPortalUrlOf({
        url: personalPortalUrl,
        isOwn: account.isOwn,
        username: account.account?.profile?.username,
        currentOrigin: window.location.origin,
      })}
    >
      {account.account && sections[section]()}
    </VeripassUserManagerShell>
  );
};

export default VeripassUserManager;
