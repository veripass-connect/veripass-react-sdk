import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Box } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import { useAuth } from '@hooks/useAuth.hook';

import { fill } from '@components/auth/access/shared/access.copy';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import {
  AccessField,
  AccessHeading,
  AccessHint,
  AccessIdentityChip,
  AccessLink,
  AccessMark,
  AccessNotice,
  AccessOption,
  AccessPrimaryButton,
  AccessSecondaryButton,
  AccessSpinner,
  AccessStack,
  leaveTo,
} from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VeripassAccessShell, hostLogoOf } from '@components/auth/access/shared/shell/VeripassAccessShell.component';

import {
  JOIN_REASONS,
  SLUG_STATES,
  START_CHOICES,
  START_VIEWS,
  dayOf,
  emailOf,
  firstNameOf,
  isSlug,
  matchesSearch,
  stepOf,
  viewOfHash,
} from './shared/organization-flow';
import { organizationCopyOf } from './shared/organization.copy';
import {
  OrganizationAvatar,
  OrganizationCard,
  OrganizationChoice,
  OrganizationChoices,
  OrganizationList,
  OrganizationOverline,
  OrganizationProgress,
  OrganizationRow,
  OrganizationSearch,
  OrganizationSlugStatus,
  OrganizationSwitch,
  PROGRESS_STATES,
} from './shared/elements/VeripassOrganizationElements.component';
import { useSlugAvailability } from './shared/useSlugAvailability.hook';
import { CREATING_PHASES, ERROR_KINDS, GONE_KINDS, LIST_STATES, useOrganizationStart } from './useOrganizationStart.hook';

const FOCUS_MARK = { 'data-veripass-focus': 'true' };
const HOST_FALLBACK = 'Veripass';

/**
 * Where a person starts once their account exists: they join an organization that invited them or
 * admits their email, create their own, or go on without one. One component draws every step; the
 * steps are in `useOrganizationStart`, for a host that wants its own screens.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `logo`, `heroImage`, `theme`, `copy`, `loginUrl`, `defaultAction` (`join`, `create`, `solo`), `defaultCreateApp`.
 * @param {string} [props.locale='en'] Language of the texts (`en`, `es`).
 * @param {{ name?: string, logoSrc?: string, logoOnDarkSrc?: string }} [props.organization] The product that mounts the screen.
 * @param {Object} [props.user] The signed-in person; the one of `useAuth()` when it is not given.
 * @param {'host'|'developer'} [props.mode='host'] `developer` asks for a first application when creating.
 * @param {string} [props.apiKey]
 * @param {string} [props.environment]
 * @param {Object} [props.services] Stand-ins for the services, for tests and stories.
 * @param {string} [props.invitationToken] The token of an invitation email: the screen opens on that invitation.
 * @param {function(string, Event): void} [props.onNavigate] Called with `sign-in`, `invite-team` or `verify-organization` instead of following a link.
 * @param {function({ kind: string, result: Object, session: Object|null, organization: Object|null }): void} [props.onDone]
 *   Called when the person presses the button that enters: `kind` is `created`, `joined` or `solo`.
 */
export const VeripassOrganizationStart = ({
  ui = null,
  locale = 'en',
  organization = null,
  user = null,
  mode = 'host',
  apiKey = '',
  environment = undefined,
  services = null,
  invitationToken = '',
  onNavigate = null,
  onDone = null,
}) => {
  const auth = useAuth();
  const person = user || auth?.user || null;
  const copy = useMemo(() => organizationCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const host = organization?.name || HOST_FALLBACK;
  const email = emailOf(person);
  const ids = useId();
  const bodyRef = useRef(null);
  const headingRef = useRef(null);
  const [search, setSearch] = useState('');
  const [profile, setProfile] = useState(() => {
    const known = person?.payload?.profile || person?.profile || {};

    return {
      firstName: known.first_name || '',
      lastName: known.last_name || '',
      displayName: known.display_name || '',
      isEdited: false,
    };
  });
  const initialView = useMemo(() => (typeof window === 'undefined' ? null : viewOfHash(window.location.hash)), []);

  const flow = useOrganizationStart({
    user: person,
    services,
    apiKey,
    environment,
    mode,
    defaultAction: ui?.defaultAction,
    defaultCreateApp: ui?.defaultCreateApp,
    initialView,
    invitationToken,
    signIn: auth?.login ? (session) => auth.login(session) : null,
    onDone,
  });
  const { view, actions, error, outcome, organizationForm, appForm } = flow;
  const hasInvitation = Boolean(flow.invitation);
  const slug = useSlugAvailability({ slug: view === START_VIEWS.create ? organizationForm.slug : '', check: flow.checkSlug });
  const organizationName = outcome.organization?.name || flow.invitation?.organization.name || organizationForm.name.trim();
  const say = (text, values = {}) => fill(text, { host, email, organization: organizationName, ...values });
  const step = stepOf({ view, choice: flow.choice, asksProfile: flow.asksProfile, isDeveloper: flow.isDeveloper });
  const leave = (target) => leaveTo({ target, onNavigate });

  useEffect(() => {
    const target = bodyRef.current?.querySelector('[data-veripass-focus]') || headingRef.current;

    target?.focus();
  }, [view, hasInvitation]);

  const errorText = (where, texts) => (error?.where === where ? texts[error.key] || copy.error.failed : '');
  const submit = (work) => (event) => {
    event.preventDefault();

    if (!flow.isBusy) {
      work();
    }
  };
  const overline = step ? <OrganizationOverline colors={colors}>{say(copy.common.step, step)}</OrganizationOverline> : null;
  const backLink = (onClick = actions.back, label = copy.common.back) => (
    <AccessHint align="center" colors={colors}>
      <AccessLink onClick={onClick} colors={colors} disabled={flow.isBusy}>
        {label}
      </AccessLink>
    </AccessHint>
  );

  const renderHub = () => {
    const signInHref = ui?.loginUrl || '';
    const toSignIn = leave('sign-in');

    return (
      <AccessStack component="form" gap={20} onSubmit={submit(actions.next)} noValidate>
        <AccessHeading title={copy.hub.title} lead={say(copy.hub.lead)} colors={colors} headingRef={headingRef} />
        <OrganizationChoices label={copy.hub.group} value={flow.choice} onChange={actions.pick}>
          <OrganizationChoice
            value={START_CHOICES.join}
            icon={GroupsOutlinedIcon}
            title={copy.hub.joinTitle}
            hint={say(copy.hub.joinHint)}
            colors={colors}
          />
          <OrganizationChoice
            value={START_CHOICES.create}
            icon={ApartmentOutlinedIcon}
            title={copy.hub.createTitle}
            hint={say(copy.hub.createHint)}
            colors={colors}
          />
          <OrganizationChoice
            value={START_CHOICES.solo}
            icon={ExploreOutlinedIcon}
            title={copy.hub.soloTitle}
            hint={say(copy.hub.soloHint)}
            colors={colors}
          />
        </OrganizationChoices>
        <AccessPrimaryButton type="submit" isBusy={flow.busy === 'solo'} colors={colors}>
          {copy.common.continue}
        </AccessPrimaryButton>
        {(toSignIn || signInHref) && (
          <AccessHint align="center" colors={colors}>
            <AccessLink href={toSignIn ? null : signInHref} onClick={toSignIn} colors={colors}>
              {copy.hub.otherAccount}
            </AccessLink>
          </AccessHint>
        )}
      </AccessStack>
    );
  };

  const renderProfile = () => {
    const set = (name) => (event) => {
      const value = event.target.value;

      actions.clearError();
      setProfile((current) => {
        const next = { ...current, [name]: value, isEdited: current.isEdited || name === 'displayName' };

        return next.isEdited ? next : { ...next, displayName: `${next.firstName} ${next.lastName}`.trim() };
      });
    };
    const isComplete = Boolean(profile.firstName.trim() && profile.lastName.trim() && profile.displayName.trim());

    return (
      <AccessStack component="form" gap={20} onSubmit={submit(() => actions.saveProfile(profile))} noValidate>
        {overline}
        <AccessHeading title={copy.profile.title} lead={copy.profile.lead} colors={colors} headingRef={headingRef} />
        {errorText('form', copy.error) && <AccessNotice tone="error">{copy.error.profile}</AccessNotice>}
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px' }}>
          <AccessField
            id={`${ids}first`}
            label={copy.profile.firstName}
            value={profile.firstName}
            onChange={set('firstName')}
            autoComplete="given-name"
            colors={colors}
            copy={copy}
            inputProps={FOCUS_MARK}
          />
          <AccessField
            id={`${ids}last`}
            label={copy.profile.lastName}
            value={profile.lastName}
            onChange={set('lastName')}
            autoComplete="family-name"
            colors={colors}
            copy={copy}
          />
        </Box>
        <AccessStack gap={6}>
          <AccessField
            id={`${ids}display`}
            label={copy.profile.displayName}
            value={profile.displayName}
            onChange={set('displayName')}
            autoComplete="nickname"
            colors={colors}
            copy={copy}
          />
          <AccessHint colors={colors}>{copy.profile.displayHint}</AccessHint>
        </AccessStack>
        <AccessPrimaryButton type="submit" disabled={!isComplete} isBusy={flow.busy === 'profile'} colors={colors}>
          {copy.common.continue}
        </AccessPrimaryButton>
        {backLink()}
      </AccessStack>
    );
  };

  const reasonOf = (item) => {
    if (item.reason === JOIN_REASONS.domain) {
      return say(copy.choose.domain, { domain: item.domain });
    }

    const { invitedBy, positionTitle } = item.invitation;
    const texts = [
      [invitedBy && positionTitle, copy.choose.invited],
      [invitedBy, copy.choose.invitedNoRole],
      [positionTitle, copy.choose.invitedNoName],
    ];

    return say(texts.find(([applies]) => applies)?.[1] || copy.choose.invitedPlain, { inviter: invitedBy, role: positionTitle });
  };

  const renderChoose = () => {
    const { state, items } = flow.list;
    const shown = items.filter((item) => matchesSearch(item, search));
    const toCreate = () => actions.go(START_VIEWS.create);
    const title = <AccessHeading title={copy.choose.title} colors={colors} headingRef={headingRef} />;

    if (state === LIST_STATES.loading) {
      return (
        <AccessStack gap={20}>
          {overline}
          {title}
          <Box className="veripass-d-flex veripass-justify-content-center" sx={{ padding: '24px 0' }}>
            <AccessSpinner label={copy.common.loading} colors={colors} />
          </Box>
        </AccessStack>
      );
    }

    if (state === LIST_STATES.failed) {
      return (
        <AccessStack gap={20}>
          {overline}
          {title}
          <AccessNotice tone="error">{copy.choose.loadFailed}</AccessNotice>
          <AccessSecondaryButton onClick={actions.loadJoinable} colors={colors} {...FOCUS_MARK}>
            {copy.choose.retry}
          </AccessSecondaryButton>
          {backLink()}
        </AccessStack>
      );
    }

    if (!items.length) {
      return (
        <AccessStack gap={20}>
          {overline}
          <AccessHeading
            title={copy.choose.title}
            lead={email ? say(copy.choose.leadEmpty) : ''}
            colors={colors}
            headingRef={headingRef}
          />
          <AccessNotice tone="info">{copy.choose.empty}</AccessNotice>
          <AccessStack gap={10}>
            <AccessSecondaryButton onClick={toCreate} lead={<AddOutlinedIcon sx={{ fontSize: 18 }} />} colors={colors}>
              {copy.choose.create}
            </AccessSecondaryButton>
            <AccessHint align="center" colors={colors}>
              {copy.choose.emptyHint}
            </AccessHint>
          </AccessStack>
          {backLink(() => {
            actions.pick(START_CHOICES.solo);
            actions.back();
          }, copy.choose.solo)}
        </AccessStack>
      );
    }

    return (
      <AccessStack gap={20}>
        {overline}
        <AccessHeading
          title={copy.choose.title}
          lead={email ? say(copy.choose.lead) : copy.choose.leadNoEmail}
          colors={colors}
          headingRef={headingRef}
        />
        <OrganizationSearch
          id={`${ids}search`}
          label={copy.choose.search}
          placeholder={copy.choose.searchPlaceholder}
          value={search}
          onChange={setSearch}
          colors={colors}
        />
        {shown.length ? (
          <OrganizationList label={copy.choose.list}>
            {shown.map((item) => (
              <OrganizationRow
                key={item.key}
                name={item.organization.name}
                reason={reasonOf(item)}
                action={item.invitation ? copy.choose.accept : copy.choose.join}
                actionLabel={say(item.invitation ? copy.choose.acceptNamed : copy.choose.joinNamed, {
                  organization: item.organization.name,
                })}
                onAction={() => actions.join(item)}
                isBusy={flow.busy === `join:${item.key}`}
                disabled={flow.isBusy}
                colors={colors}
              />
            ))}
          </OrganizationList>
        ) : (
          <AccessHint colors={colors} role="status">
            {copy.choose.noMatch}
          </AccessHint>
        )}
        <AccessHint colors={colors}>
          {copy.choose.missing}{' '}
          <AccessLink onClick={toCreate} colors={colors} size={13} disabled={flow.isBusy}>
            {copy.choose.missingLink}
          </AccessLink>
          .
        </AccessHint>
        {backLink()}
      </AccessStack>
    );
  };

  const renderInvitation = () => {
    const found = flow.invitation;

    if (!found) {
      return (
        <Box className="veripass-d-flex veripass-justify-content-center" sx={{ padding: '48px 0' }}>
          <AccessSpinner label={copy.common.loading} colors={colors} />
        </Box>
      );
    }

    const { invitedBy, positionTitle, validUntil } = found.invitation;

    return (
      <AccessStack gap={20}>
        <OrganizationAvatar name={found.organization.name} size={48} radius={12} colors={colors} />
        <AccessHeading
          title={say(invitedBy ? copy.invitation.title : copy.invitation.titleNoName, { inviter: invitedBy })}
          lead={say(positionTitle ? copy.invitation.lead : copy.invitation.leadNoRole, { role: positionTitle })}
          colors={colors}
          headingRef={headingRef}
        />
        {email && <AccessIdentityChip email={email} colors={colors} />}
        {errorText('form', copy.error) && <AccessNotice tone="error">{copy.error.joinLead}</AccessNotice>}
        <AccessStack gap={10}>
          <AccessPrimaryButton
            onClick={actions.acceptInvitation}
            isBusy={flow.busy === 'accept'}
            disabled={flow.isBusy}
            colors={colors}
            {...FOCUS_MARK}
          >
            {copy.invitation.accept}
          </AccessPrimaryButton>
          <AccessSecondaryButton
            onClick={actions.declineInvitation}
            isBusy={flow.busy === 'decline'}
            disabled={flow.isBusy}
            colors={colors}
          >
            {copy.invitation.decline}
          </AccessSecondaryButton>
        </AccessStack>
        {validUntil && (
          <AccessHint align="center" colors={colors}>
            {say(copy.invitation.expires, { day: dayOf(validUntil, locale) })}
          </AccessHint>
        )}
      </AccessStack>
    );
  };

  const renderSlugStatus = () => {
    if (slug.state === SLUG_STATES.free) {
      return (
        <OrganizationSlugStatus tone="free" colors={colors}>
          {say(copy.create.slugFree, { slug: organizationForm.slug })}
        </OrganizationSlugStatus>
      );
    }

    if (slug.state === SLUG_STATES.checking) {
      return <OrganizationSlugStatus colors={colors}>{copy.create.slugChecking}</OrganizationSlugStatus>;
    }

    return null;
  };

  const renderCreate = () => {
    const isTaken = slug.state === SLUG_STATES.taken;
    const takenText = slug.suggestion ? say(copy.create.slugTakenTry, { suggestion: slug.suggestion }) : copy.create.slugTaken;
    const invalidText = organizationForm.slug && !isSlug(organizationForm.slug) ? copy.create.slugInvalid : '';
    const slugError = errorText('slug', copy.error) || (isTaken ? takenText : invalidText);
    const canSubmit = Boolean(organizationForm.name.trim()) && isSlug(organizationForm.slug) && !isTaken;

    return (
      <AccessStack component="form" gap={20} onSubmit={submit(actions.submitOrganization)} noValidate>
        {overline}
        <AccessHeading title={copy.create.title} lead={say(copy.create.lead)} colors={colors} headingRef={headingRef} />
        <AccessField
          id={`${ids}name`}
          label={copy.create.name}
          value={organizationForm.name}
          onChange={(event) => actions.setOrganizationName(event.target.value)}
          error={errorText('name', { nameRequired: copy.create.nameRequired })}
          autoComplete="organization"
          colors={colors}
          copy={copy}
          inputProps={{ ...FOCUS_MARK, maxLength: 120 }}
        />
        <AccessStack gap={6}>
          <AccessField
            id={`${ids}slug`}
            label={copy.create.slug}
            value={organizationForm.slug}
            onChange={(event) => actions.setOrganizationSlug(event.target.value)}
            error={slugError}
            autoComplete="off"
            colors={colors}
            copy={copy}
            inputProps={{ spellCheck: false, autoCapitalize: 'none' }}
          />
          {!slugError && renderSlugStatus()}
          <AccessHint colors={colors}>{copy.create.slugHint}</AccessHint>
        </AccessStack>
        <AccessNotice tone="info">{copy.create.notice}</AccessNotice>
        <AccessPrimaryButton type="submit" disabled={!canSubmit} colors={colors}>
          {flow.isDeveloper ? copy.common.continue : copy.create.submit}
        </AccessPrimaryButton>
        {backLink()}
      </AccessStack>
    );
  };

  const renderApplication = () => (
    <AccessStack component="form" gap={20} onSubmit={submit(actions.submitApplication)} noValidate>
      {overline}
      <AccessHeading title={copy.application.title} lead={copy.application.lead} colors={colors} headingRef={headingRef} />
      <OrganizationSwitch
        id={`${ids}toggle`}
        title={copy.application.toggle}
        hint={copy.application.toggleHint}
        checked={appForm.createApp}
        onChange={(createApp) => actions.setApp({ createApp })}
        colors={colors}
      />
      {appForm.createApp && (
        <>
          <AccessField
            id={`${ids}app`}
            label={copy.application.name}
            value={appForm.name}
            onChange={(event) => actions.setApp({ name: event.target.value })}
            error={errorText('appName', { appNameRequired: copy.application.nameRequired })}
            colors={colors}
            copy={copy}
            inputProps={{ ...FOCUS_MARK, maxLength: 120 }}
          />
          <AccessField
            id={`${ids}appslug`}
            label={copy.application.slug}
            value={appForm.slug}
            onChange={(event) => actions.setApp({ slug: event.target.value })}
            autoComplete="off"
            colors={colors}
            copy={copy}
            inputProps={{ spellCheck: false, autoCapitalize: 'none' }}
          />
        </>
      )}
      <AccessHint colors={colors}>{say(copy.application.hint)}</AccessHint>
      <AccessPrimaryButton type="submit" colors={colors}>
        {copy.create.submit}
      </AccessPrimaryButton>
      {backLink(() => actions.go(START_VIEWS.create))}
    </AccessStack>
  );

  const renderCreating = () => {
    const isEntering = flow.phase === CREATING_PHASES.entering;
    const after = isEntering ? PROGRESS_STATES.done : PROGRESS_STATES.wait;

    return (
      <AccessStack gap={20}>
        <AccessHeading title={say(copy.creating.title)} lead={copy.creating.lead} colors={colors} headingRef={headingRef} />
        <OrganizationProgress
          runningLabel={copy.creating.running}
          colors={colors}
          items={[
            {
              state: isEntering ? PROGRESS_STATES.done : PROGRESS_STATES.now,
              text: isEntering ? copy.creating.created : copy.creating.creatingNow,
            },
            { state: after, text: say(copy.creating.connecting) },
            { state: isEntering ? PROGRESS_STATES.now : PROGRESS_STATES.wait, text: copy.creating.preparing },
          ]}
        />
      </AccessStack>
    );
  };

  const enterButton = (label) => (
    <AccessPrimaryButton onClick={actions.finish} colors={colors} {...FOCUS_MARK}>
      {label}
    </AccessPrimaryButton>
  );

  const renderDone = () => {
    const toInvite = leave('invite-team');
    const toVerify = leave('verify-organization');

    return (
      <AccessStack gap={20}>
        <AccessMark tone="done" />
        <AccessHeading
          title={say(copy.done.title)}
          lead={outcome.session ? copy.done.lead : copy.done.leadNoSession}
          colors={colors}
          headingRef={headingRef}
        />
        <OrganizationCard name={organizationName} slug={outcome.organization?.slug} badge={copy.done.badge} colors={colors} />
        {enterButton(say(copy.done.enter))}
        {(toInvite || toVerify) && (
          <AccessStack gap={8}>
            <AccessHint colors={colors}>{copy.done.next}</AccessHint>
            {toInvite && (
              <AccessOption
                icon={GroupsOutlinedIcon}
                title={copy.done.inviteTitle}
                hint={copy.done.inviteHint}
                onClick={toInvite}
                colors={colors}
              />
            )}
            {toVerify && (
              <AccessOption
                icon={VerifiedUserOutlinedIcon}
                title={copy.done.verifyTitle}
                hint={copy.done.verifyHint}
                onClick={toVerify}
                colors={colors}
              />
            )}
          </AccessStack>
        )}
      </AccessStack>
    );
  };

  const renderJoined = () => {
    const leads = [
      [!outcome.session, copy.joined.leadNoSession],
      [outcome.role, copy.joined.lead],
    ];

    return (
      <AccessStack gap={20}>
        <AccessMark tone="done" />
        <AccessHeading
          title={say(copy.joined.title)}
          lead={say(leads.find(([applies]) => applies)?.[1] || copy.joined.leadNoRole, { role: outcome.role })}
          colors={colors}
          headingRef={headingRef}
        />
        <OrganizationCard
          name={organizationName}
          slug={outcome.organization?.slug}
          badge={outcome.role || copy.joined.member}
          colors={colors}
        />
        {enterButton(say(copy.joined.enter))}
      </AccessStack>
    );
  };

  const renderSolo = () => {
    const name = firstNameOf(person) || profile.firstName.trim();

    return (
      <AccessStack gap={20}>
        <AccessMark tone="done" />
        <AccessHeading
          title={name ? say(copy.solo.title, { name }) : copy.solo.titleNoName}
          lead={say(copy.solo.lead)}
          colors={colors}
          headingRef={headingRef}
        />
        {enterButton(say(copy.solo.enter))}
      </AccessStack>
    );
  };

  const renderError = () => {
    const kind = flow.failure?.kind;
    const failedName = flow.failure?.organization?.name;
    const texts = {
      [ERROR_KINDS.create]: {
        title: copy.error.createTitle,
        lead: copy.error[flow.failure?.reason] || copy.error.failed,
        back: copy.error.backToForm,
        to: START_VIEWS.create,
      },
      [ERROR_KINDS.join]: {
        title: say(copy.error.joinTitle, { organization: failedName }),
        lead: copy.error.joinLead,
        back: copy.common.back,
        to: flow.invitation ? START_VIEWS.invitation : START_VIEWS.choose,
      },
      [ERROR_KINDS.invitation]: {
        title: copy.error.invitationTitle,
        lead: copy.error.joinLead,
        back: copy.common.back,
        to: START_VIEWS.hub,
      },
      [ERROR_KINDS.solo]: {
        title: say(copy.error.soloTitle),
        lead: copy.error.joinLead,
        back: copy.common.back,
        to: START_VIEWS.hub,
      },
    }[kind] || { title: copy.error.createTitle, lead: copy.error.failed, back: copy.common.back, to: START_VIEWS.hub };

    return (
      <AccessStack gap={20}>
        <AccessMark tone="error" />
        <AccessHeading title={texts.title} lead={texts.lead} colors={colors} headingRef={headingRef} />
        <AccessPrimaryButton onClick={actions.retry} isBusy={flow.isBusy} colors={colors} {...FOCUS_MARK}>
          {copy.error.retry}
        </AccessPrimaryButton>
        {backLink(() => actions.go(texts.to), texts.back)}
      </AccessStack>
    );
  };

  const renderRefused = () => (
    <AccessStack gap={20}>
      <AccessMark tone="error" glyph={BlockOutlinedIcon} />
      <AccessHeading title={say(copy.refused.title)} lead={copy.refused.lead} colors={colors} headingRef={headingRef} />
      {email && (
        <>
          <AccessHint colors={colors}>{copy.refused.ask}</AccessHint>
          <AccessIdentityChip email={email} colors={colors} />
        </>
      )}
      <AccessSecondaryButton onClick={actions.back} colors={colors} {...FOCUS_MARK}>
        {copy.refused.back}
      </AccessSecondaryButton>
    </AccessStack>
  );

  const renderDenied = () => (
    <AccessStack gap={20}>
      <AccessMark tone="error" glyph={BlockOutlinedIcon} />
      <AccessHeading title={copy.denied.title} lead={copy.denied.lead} colors={colors} headingRef={headingRef} />
      <AccessHint colors={colors}>{copy.denied.hint}</AccessHint>
      <AccessSecondaryButton onClick={actions.back} colors={colors} {...FOCUS_MARK}>
        {copy.denied.back}
      </AccessSecondaryButton>
    </AccessStack>
  );

  const renderGone = () => {
    const texts = {
      [GONE_KINDS.declined]: { tone: 'info', title: copy.invitation.declinedTitle, lead: copy.invitation.declinedLead },
      [GONE_KINDS.notYours]: { tone: 'error', title: copy.gone.notYoursTitle, lead: copy.gone.notYoursLead },
    }[flow.gone] || { tone: 'warn', title: copy.gone.title, lead: copy.gone.lead };

    return (
      <AccessStack gap={20}>
        <AccessMark tone={texts.tone} />
        <AccessHeading title={texts.title} lead={texts.lead} colors={colors} headingRef={headingRef} />
        <AccessSecondaryButton onClick={actions.back} colors={colors} {...FOCUS_MARK}>
          {copy.gone.back}
        </AccessSecondaryButton>
      </AccessStack>
    );
  };

  const views = {
    [START_VIEWS.hub]: renderHub,
    [START_VIEWS.profile]: renderProfile,
    [START_VIEWS.choose]: renderChoose,
    [START_VIEWS.invitation]: renderInvitation,
    [START_VIEWS.create]: renderCreate,
    [START_VIEWS.application]: renderApplication,
    [START_VIEWS.creating]: renderCreating,
    [START_VIEWS.done]: renderDone,
    [START_VIEWS.joined]: renderJoined,
    [START_VIEWS.solo]: renderSolo,
    [START_VIEWS.error]: renderError,
    [START_VIEWS.refused]: renderRefused,
    [START_VIEWS.denied]: renderDenied,
    [START_VIEWS.gone]: renderGone,
  };

  return (
    <VeripassAccessShell heroImage={ui?.heroImage} logo={ui?.logo || hostLogoOf({ organization })} theme={ui?.theme}>
      <Box ref={bodyRef} className="veripass-d-flex veripass-flex-column" sx={{ gap: '20px' }}>
        {(views[view] || renderHub)()}
      </Box>
    </VeripassAccessShell>
  );
};
