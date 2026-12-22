import React, { useEffect, useId, useRef, useState } from 'react';
import { Box } from '@mui/material';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';

import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessMark, AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { AccessPicker } from '@components/auth/access/shared/picker/VeripassAccessPicker.component';
import { SecurityHint } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { GUIDED_PHONE, GuidedDialog } from '@components/shared/guided/VeripassGuidedDialog.component';
import { givenTextOf } from '@components/team/shared/team-flow';
import { CREATE_ERRORS } from '@components/user/user-management/manager/user-manager-flow';
import { userManagerCopyOf } from '@components/user/user-management/manager/user-manager.copy';
import {
  PeopleButton,
  PeopleEmpty,
  PeopleFacts,
  PeopleField,
  PeopleFormGrid,
  PeopleSkeleton,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES, SAVE_OUTCOMES, personNameOf } from '@components/user/user-management/shared/people-flow';
import { usePeopleLook, usePeopleServices } from '@components/user/user-management/shared/usePeopleBase.hook';

import { CREATE_VIEWS, createStepsOf, reviewFactsOf } from './user-create-flow';
import { useUserCreateAccess } from './useUserCreateAccess.hook';
import { CREATE_WARNINGS, INVITATION_STATES, useUserQuickCreate } from './useUserQuickCreate.hook';

const DIALOG_HEIGHT = 540;
const FIELDS_OF_PERSON = ['firstName', 'lastName', 'email', 'phone'];

const Guided = ({
  onClose,
  onCreated,
  onOpenAccount,
  ui,
  locale,
  organization,
  sendsSignInEmail,
  onEvent,
  services,
  environment,
  apiKey,
}) => {
  const ids = useId();
  const titleRef = useRef(null);
  const look = usePeopleLook({ ui, locale, copyOf: userManagerCopyOf });
  const resolved = usePeopleServices({ services, apiKey, environment });
  const { copy, colors } = look;
  const texts = copy.create.guided;
  const hasOrganization = Boolean(organization?.id);
  const organizationName = organization?.name || '';
  const [view, setView] = useState(CREATE_VIEWS.who);
  const [roleId, setRoleId] = useState(null);
  const [teamIds, setTeamIds] = useState([]);
  const [created, setCreated] = useState(null);
  const access = useUserCreateAccess({ services: resolved, organizationId: organization?.id, locale });
  const chosenRoleId = roleId === null ? access.defaultRole?.id || '' : roleId;
  const role = access.roles.find((option) => option.id === chosenRoleId) || null;
  const teams = access.teams.filter((team) => teamIds.includes(team.id));
  const roleTextOf = (option) => copy.access.builtInRoles[option.roleSlug] || option.name;

  const create = useUserQuickCreate({
    services: resolved,
    organization,
    sendsSignInEmail,
    onEvent,
    onCreated: (account, detail) => {
      setCreated({
        account,
        name: personNameOf(account?.profile || {}),
        roleName: role ? roleTextOf(role) : '',
        ...detail,
      });
      setView(CREATE_VIEWS.done);
      onCreated?.(account, detail);
    },
  });
  const { draft, errors } = create;
  // A person who already has an account is only invited: a role or a team is given once they join.
  const isInviting = created ? !created.isNew : create.isExisting;
  const hasAccessStep = hasOrganization && !isInviting;
  const banner = createStepsOf({ view, hasAccessStep, texts });
  const over = view === CREATE_VIEWS.done ? '' : fill(texts.step, { current: banner.position, total: banner.total });
  const isWorking = create.isSaving || create.isChecking;

  useEffect(() => {
    if (view !== CREATE_VIEWS.who) {
      titleRef.current?.focus();
    }
  }, [view]);

  const goOn = async () => {
    if (isWorking) {
      return;
    }

    const lookup = await create.check();

    if (!lookup) {
      return;
    }

    setView(hasOrganization && !lookup.account ? CREATE_VIEWS.access : CREATE_VIEWS.review);
  };

  const createAnother = () => {
    setCreated(null);
    setRoleId(null);
    setTeamIds([]);
    setView(CREATE_VIEWS.who);
  };

  const openAccount = () => {
    onOpenAccount(created.account);
    onClose?.();
  };

  const primaryOf = {
    [CREATE_VIEWS.who]: goOn,
    [CREATE_VIEWS.access]: () => setView(CREATE_VIEWS.review),
    [CREATE_VIEWS.review]: () => !isWorking && create.submit({ role, teams }),
  };

  const handleKeyDown = (event) => {
    const isPlainField = event.target?.tagName === 'INPUT' && event.target.getAttribute('role') !== 'combobox';

    if (event.key !== 'Enter' || event.defaultPrevented || !isPlainField || !primaryOf[view]) {
      return;
    }

    event.preventDefault();
    primaryOf[view]();
  };

  const button = (label, onClick, props = {}) => (
    <PeopleButton colors={colors} onClick={onClick} {...props}>
      {label}
    </PeopleButton>
  );

  const fieldProps = (field) => ({
    id: `${ids}${field}`,
    label: copy.create[field],
    placeholder: copy.create[`${field}Placeholder`],
    value: draft[field],
    error: errors[field] ? copy.create[CREATE_ERRORS[field]] : '',
    colors,
    onChange: (event) => create.change({ [field]: event.target.value }),
  });

  const foundHint = fill(organizationName ? texts.foundHint : texts.foundHintAlone, { name: create.existingName });
  const failure =
    { [SAVE_OUTCOMES.refused]: copy.create.refused, [SAVE_OUTCOMES.failed]: copy.common.actionFailed }[create.failure] || '';

  const renderWho = () => ({
    title: texts.whoTitle,
    lead: texts.whoLead,
    body: (
      <>
        {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
        <PeopleField
          {...fieldProps('document')}
          hint={create.isExisting ? foundHint : copy.create.documentHint}
          inputProps={{ inputMode: 'numeric' }}
          autoFocus
          onBlur={() => create.findExisting()}
        />
        <Box sx={{ [GUIDED_PHONE]: { '& > div': { gridTemplateColumns: '1fr' } } }}>
          <PeopleFormGrid>
            {FIELDS_OF_PERSON.map((field) => (
              <PeopleField
                key={field}
                {...fieldProps(field)}
                type={{ email: 'email', phone: 'tel' }[field]}
                disabled={create.isExisting}
              />
            ))}
          </PeopleFormGrid>
        </Box>
      </>
    ),
    actions: (
      <>
        {onClose && button(copy.common.cancel, onClose, { disabled: isWorking })}
        {button(texts.continue, goOn, { kind: 'main', isBusy: create.isChecking })}
      </>
    ),
  });

  const renderAccessBody = () => {
    if (access.state === LOAD_STATES.loading) {
      return <PeopleSkeleton label={copy.common.loading} rows={2} height={56} colors={colors} />;
    }

    if (access.state === LOAD_STATES.refused) {
      return (
        <PeopleEmpty icon={LockOutlinedIcon} title={texts.accessRefusedTitle} text={texts.accessRefusedText} colors={colors} />
      );
    }

    if (access.state !== LOAD_STATES.ready) {
      return (
        <PeopleEmpty
          icon={ErrorOutlineOutlinedIcon}
          tone="block"
          title={texts.accessFailedTitle}
          text={texts.accessFailedText}
          colors={colors}
          action={button(copy.common.retry, access.reload, { kind: 'main' })}
        />
      );
    }

    return (
      <>
        <AccessPicker
          id={`${ids}role`}
          label={texts.role}
          placeholder={texts.rolePlaceholder}
          value={chosenRoleId}
          options={access.roles.map((option) => ({ value: option.id, label: roleTextOf(option) }))}
          onChange={setRoleId}
          hint={role ? texts.roleHints[role.roleSlug] || '' : texts.roleNone}
          noOptionsText={copy.common.noOptions}
          disabled={!access.roles.length}
          colors={colors}
        />
        <AccessPicker
          id={`${ids}teams`}
          label={texts.teams}
          multiple
          placeholder={texts.teamsPlaceholder}
          value={teamIds}
          options={access.teams.map((team) => ({ value: team.id, label: team.name }))}
          onChange={setTeamIds}
          removeLabel={(name) => fill(texts.removeTeam, { name })}
          hint={access.teams.length ? '' : texts.teamsNone}
          noOptionsText={copy.common.noOptions}
          disabled={!access.teams.length}
          colors={colors}
        />
        {teams
          .filter((team) => team.roles.length)
          .map((team) => (
            <SecurityHint key={team.id} colors={colors}>
              {fill(texts.teamGives, {
                team: team.name,
                roles: givenTextOf({
                  roles: team.roles,
                  nameOf: roleTextOf,
                  inApplication: texts.roleIn,
                  and: copy.access.and,
                }),
              })}
            </SecurityHint>
          ))}
      </>
    );
  };

  const renderAccess = () => ({
    title: texts.accessTitle,
    lead: fill(texts.accessLead, { organization: organizationName }),
    body: renderAccessBody(),
    actions: (
      <>
        {button(texts.back, () => setView(CREATE_VIEWS.who))}
        {button(texts.continue, primaryOf[CREATE_VIEWS.access], { kind: 'main' })}
      </>
    ),
  });

  const reviewLeadOf = () => {
    if (create.isExisting) {
      return organizationName
        ? fill(texts.reviewLeadExisting, { organization: organizationName })
        : texts.reviewLeadExistingAlone;
    }

    return sendsSignInEmail ? fill(texts.reviewLead, { email: draft.email.trim() }) : texts.reviewLeadNoEmail;
  };

  const renderReview = () => ({
    title: isInviting && hasOrganization ? texts.reviewTitleInvite : texts.reviewTitle,
    lead: reviewLeadOf(),
    body: (
      <>
        {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
        <Box sx={{ padding: '14px', borderRadius: '10px', backgroundColor: colors.tint }}>
          <PeopleFacts
            colors={colors}
            emptyText={copy.preview.none}
            facts={reviewFactsOf({
              draft,
              existingName: create.existingName,
              role: role ? { name: roleTextOf(role) } : null,
              teams,
              hasAccessStep,
              labels: {
                name: texts.factName,
                document: texts.factDocument,
                email: copy.create.email,
                phone: copy.create.phone,
                role: texts.role,
                teams: texts.teams,
              },
            })}
          />
        </Box>
      </>
    ),
    actions: (
      <>
        {button(texts.back, () => setView(hasAccessStep ? CREATE_VIEWS.access : CREATE_VIEWS.who), {
          disabled: create.isSaving,
        })}
        {button(isInviting && hasOrganization ? texts.submitInvite : texts.submit, primaryOf[CREATE_VIEWS.review], {
          kind: 'main',
          isBusy: isWorking,
        })}
      </>
    ),
  });

  const doneTextsOf = () => {
    const place = { name: created.name, organization: organizationName };

    if (created.invitation === INVITATION_STATES.sent) {
      return { title: fill(texts.doneTitleInvited, place), lead: texts.doneLeadInvited };
    }

    if (created.invitation === INVITATION_STATES.member) {
      return { title: fill(texts.doneTitleMember, place), lead: texts.doneLeadExisting };
    }

    if (!created.isNew) {
      return { title: fill(texts.doneTitleExistingAlone, place), lead: organizationName ? '' : texts.doneLeadExisting };
    }

    const hasJoined = organizationName && !created.warnings.includes(CREATE_WARNINGS.membership);
    const hasEmailWarning = created.warnings.includes(CREATE_WARNINGS.email);
    // The warning about the email already says what to do: the sentence is not said twice.
    const sentLead = hasEmailWarning ? '' : texts.doneLead;

    return {
      title: fill(hasJoined ? texts.doneTitle : texts.doneTitleAlone, place),
      lead: sendsSignInEmail ? sentLead : texts.doneLeadNoEmail,
    };
  };

  const renderDone = () => {
    const done = doneTextsOf();
    const warningTexts = {
      [CREATE_WARNINGS.membership]: fill(copy.create.membershipFailed, { organization: organizationName }),
      [CREATE_WARNINGS.email]: copy.create.emailFailed,
      [CREATE_WARNINGS.invitation]: fill(texts.invitationFailed, { name: created.name, organization: organizationName }),
      [CREATE_WARNINGS.role]: fill(texts.roleFailed, { role: created.roleName }),
      [CREATE_WARNINGS.team]: fill(texts.teamFailed, { teams: created.failedTeams.map((team) => team.name).join(', ') }),
    };

    return {
      title: '',
      lead: '',
      body: (
        <Box
          className="veripass-d-flex veripass-flex-column veripass-align-items-center veripass-justify-content-center"
          sx={{ flex: 1, gap: '12px', textAlign: 'center' }}
        >
          <AccessMark tone="done" />
          <Box
            component="h1"
            ref={titleRef}
            tabIndex={-1}
            sx={{ margin: 0, fontSize: 20, lineHeight: '26px', fontWeight: 700, color: colors.ink, outline: 'none' }}
          >
            {done.title}
          </Box>
          {done.lead && (
            <Box component="p" sx={{ margin: 0, maxWidth: 420, fontSize: 14, lineHeight: '20px', color: colors.soft }}>
              {done.lead}
            </Box>
          )}
          {created.warnings.map((warning) => (
            <Box key={warning} sx={{ width: '100%', textAlign: 'left' }}>
              <AccessNotice tone="warn">{warningTexts[warning]}</AccessNotice>
            </Box>
          ))}
        </Box>
      ),
      actions: (
        <>
          {button(texts.another, createAnother)}
          {created.account?.id &&
            button(texts.open, openAccount, { kind: 'main', reason: onOpenAccount ? '' : copy.preview.openReason })}
        </>
      ),
    };
  };

  const renderOf = {
    [CREATE_VIEWS.who]: renderWho,
    [CREATE_VIEWS.access]: renderAccess,
    [CREATE_VIEWS.review]: renderReview,
    [CREATE_VIEWS.done]: renderDone,
  };
  const shown = renderOf[view]();

  return (
    <GuidedDialog
      mode="dialog"
      isOpen
      label={copy.create.title}
      banner={{
        title: texts.bannerTitle,
        lead: organizationName ? fill(copy.create.lead, { organization: organizationName }) : copy.create.leadNoOrganization,
        label: texts.steps,
        steps: banner.steps,
        current: banner.current,
      }}
      over={over}
      title={shown.title}
      lead={shown.lead}
      titleRef={shown.title ? titleRef : null}
      actions={shown.actions}
      onClose={onClose}
      canClose={!create.isSaving}
      keepsTyped={!created && Object.values(create.draft).some((value) => String(value || '').trim())}
      closeLabel={copy.common.close}
      colors={colors}
      height={DIALOG_HEIGHT}
      onKeyDown={handleKeyDown}
    >
      {shown.body}
    </GuidedDialog>
  );
};

/**
 * "Create a person" in a guided dialog: the brand banner with the steps on the left and one step
 * at a time on the right: who they are, what they can do in the organization (their role and
 * their teams), the review, and the person, created. A new account gets the email to create its
 * password. A person who already has an account keeps it as it is and, with an organization, gets
 * an invitation to join it: they become a member when they accept.
 *
 * @component
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {Function} props.onClose Called when the person closes it.
 * @param {Function} [props.onCreated] Called with the account that was created or found, and
 *   `{ warnings, isNew, failedTeams, invitation }` (see `useUserQuickCreate`).
 * @param {Function} [props.onOpenAccount] Called with the account by "Open their account". Without it the button says why it cannot.
 * @param {{ theme: Object, copy: Object }} [props.ui]
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {{ id: string, name: string }} [props.organization] The organization the person is left a member of. Without
 *   it the dialog only creates the account and does not ask for a role or teams.
 * @param {boolean} [props.sendsSignInEmail=true] Sends a new account the link to create its password.
 * @param {Function} [props.onEvent] Called with `{ action, namespace: 'veripass', payload, error }`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey]
 * @param {string} [props.environment]
 */
export const VeripassUserCreateGuidedDialog = ({
  isOpen,
  onClose,
  onCreated = null,
  onOpenAccount = null,
  ui = null,
  locale = 'en',
  organization = null,
  sendsSignInEmail = true,
  onEvent = null,
  services = null,
  environment = 'production',
  apiKey = '',
}) => {
  if (!isOpen) {
    return null;
  }

  return (
    <Guided
      onClose={onClose}
      onCreated={onCreated}
      onOpenAccount={onOpenAccount}
      ui={ui}
      locale={locale}
      organization={organization}
      sendsSignInEmail={sendsSignInEmail}
      onEvent={onEvent}
      services={services}
      environment={environment}
      apiKey={apiKey}
    />
  );
};
