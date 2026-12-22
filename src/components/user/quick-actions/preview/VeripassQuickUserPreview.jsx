import React from 'react';
import { Box } from '@mui/material';
import { useNavigate } from '@link-loom/react-sdk';

import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

import { SecurityRoot } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { NAVIGATION_TARGETS, personOf } from '@components/user/user-management/manager/user-manager-flow';
import { userManagerCopyOf } from '@components/user/user-management/manager/user-manager.copy';
import {
  PeopleButton,
  PeopleCard,
  PeopleDialog,
  PeopleFacts,
  PeopleFormActions,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import {
  LOAD_STATES,
  VERIFICATION_LEVELS,
  longDayOf,
  personNameOf,
  phoneTextOf,
  verificationOf,
} from '@components/user/user-management/shared/people-flow';
import { usePeopleLook, usePeopleServices, usePeopleSession } from '@components/user/user-management/shared/usePeopleBase.hook';

import { useUserQuickPreview } from './useUserQuickPreview.hook';

const CARD_WIDTH = 520;
// Where the account opens when the host gives no `onNavigate`: the page of the account in the portal.
const ACCOUNT_PATH = '/client/users/management';

const LEVEL_TEXT = Object.freeze({
  [VERIFICATION_LEVELS.verified]: 'verified',
  [VERIFICATION_LEVELS.identified]: 'identified',
  [VERIFICATION_LEVELS.none]: 'none',
});

/** What the quick view knows of a person: the texts of its two forms and the facts it lists. */
const usePreview = ({ entity, ui, locale, organization, services, apiKey, environment }) => {
  const look = usePeopleLook({ ui, locale, copyOf: userManagerCopyOf });
  const { copy } = look;
  const resolved = usePeopleServices({ services, apiKey, environment });
  const session = usePeopleSession({ organization });
  const person = personOf(entity);
  const preview = useUserQuickPreview({
    services: resolved,
    userId: person.id,
    organizationId: session.organization.id,
    builtInNames: copy.access.builtInRoles,
  });
  const isLoading = preview.state === LOAD_STATES.loading;
  const listOf = (names) => (isLoading ? copy.common.loading : names.join(', ') || copy.preview.none);

  return {
    look,
    person,
    name: personNameOf(person.profile) || copy.shell.nameless,
    email: person.profile.primary_email_address || '',
    facts: [
      { key: 'user', label: copy.preview.user, value: person.profile.username },
      { key: 'phone', label: copy.preview.phone, value: phoneTextOf(person.profile.primary_phone_number) },
      {
        key: 'verification',
        label: copy.preview.verification,
        value: copy.verification[LEVEL_TEXT[verificationOf(person.profile)]],
      },
      {
        key: 'since',
        label: copy.preview.memberSince,
        value: isLoading ? copy.common.loading : longDayOf(preview.since, locale),
      },
      { key: 'roles', label: copy.preview.roles, value: listOf(preview.roles) },
      { key: 'teams', label: copy.preview.teams, value: listOf(preview.teams) },
    ],
  };
};

const OpenAccountButton = ({ person, look, onNavigate, onOpened }) => {
  const navigate = useNavigate();

  const openAccount = () => {
    if (onNavigate) {
      onNavigate(NAVIGATION_TARGETS.account, person.id);
    } else {
      navigate(`${ACCOUNT_PATH}/${person.id}`);
    }

    onOpened?.();
  };

  return (
    <PeopleButton colors={look.colors} kind="main" onClick={openAccount}>
      {look.copy.preview.open}
    </PeopleButton>
  );
};

/**
 * The quick view of a person, for a host that already has where to show it (a popup of its own, a
 * side of a page): who they are, how far they were verified and what they have in the
 * organization of who looks. "Open the account" asks the host for its page through `onNavigate`,
 * and without it goes to the page of the account in the portal (`/client/users/management/{id}`).
 *
 * @component
 * @param {Object} props
 * @param {Object} props.entity The person: an account (`{ id, identity, profile }`) or its profile laid flat with the id on it.
 * @param {Function} [props.onNavigate] Called with `('account', id)` to open the account. Without it the browser goes to the page of the account in the portal.
 * @param {Function} [props.setIsOpen] Called with `false` to close the place it is shown in. Without it "Close" is not drawn.
 * @param {{ theme: Object, copy: Object }} [props.ui]
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {{ id: string, name: string }} [props.organization] The organization of who looks, when the host knows it.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey]
 * @param {string} [props.environment]
 */
export const VeripassQuickUserPreview = ({
  entity,
  onNavigate = null,
  setIsOpen = null,
  ui = null,
  locale = 'en',
  organization = null,
  services = null,
  environment = 'production',
  apiKey = '',
}) => {
  const { look, person, name, email, facts } = usePreview({ entity, ui, locale, organization, services, apiKey, environment });
  const { copy, colors } = look;
  const close = setIsOpen ? () => setIsOpen(false) : null;

  return (
    <SecurityRoot colors={colors}>
      <PeopleCard colors={colors} aria-label={name} sx={{ maxWidth: CARD_WIDTH, gap: '20px', padding: '24px' }}>
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '4px' }}>
          <Box component="h2" sx={{ margin: 0, fontSize: 20, lineHeight: '26px', fontWeight: 700, color: colors.ink }}>
            {name}
          </Box>
          <Box component="p" sx={{ margin: 0, fontSize: 14, lineHeight: '20px', color: colors.soft, overflowWrap: 'anywhere' }}>
            {email}
          </Box>
        </Box>
        <PeopleFacts colors={colors} emptyText={copy.common.empty} facts={facts} />
        <PeopleFormActions>
          {close && (
            <PeopleButton colors={colors} onClick={close}>
              {copy.common.close}
            </PeopleButton>
          )}
          <OpenAccountButton person={person} look={look} onNavigate={onNavigate} onOpened={close} />
        </PeopleFormActions>
      </PeopleCard>
    </SecurityRoot>
  );
};

/**
 * The quick view of a person as a dialog. It takes what `VeripassQuickUserPreview` takes, and:
 *
 * @component
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {Function} props.onClose Called when the person closes it or opens the account.
 */
export const VeripassQuickUserPreviewDialog = ({
  isOpen,
  onClose,
  entity,
  onNavigate = null,
  ui = null,
  locale = 'en',
  organization = null,
  services = null,
  environment = 'production',
  apiKey = '',
}) => {
  const { look, person, name, email, facts } = usePreview({ entity, ui, locale, organization, services, apiKey, environment });
  const { copy, colors } = look;

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={name}
      lead={email}
      width={CARD_WIDTH}
      colors={colors}
      copy={copy}
      onClose={onClose}
      actions={
        <>
          <PeopleButton colors={colors} onClick={onClose}>
            {copy.common.close}
          </PeopleButton>
          <OpenAccountButton person={person} look={look} onNavigate={onNavigate} onOpened={onClose} />
        </>
      }
    >
      <PeopleFacts colors={colors} emptyText={copy.common.empty} facts={facts} />
    </PeopleDialog>
  );
};
