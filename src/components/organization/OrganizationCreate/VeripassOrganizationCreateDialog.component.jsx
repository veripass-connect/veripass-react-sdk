import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { fill } from '@components/auth/access/shared/access.copy';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import { AccessNotice, AccessStack } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SLUG_STATES } from '@components/organization/start/shared/organization-flow';
import { organizationCopyOf } from '@components/organization/start/shared/organization.copy';
import {
  OrganizationCard,
  OrganizationProgress,
  OrganizationSlugStatus,
  OrganizationSwitch,
  PROGRESS_STATES,
} from '@components/organization/start/shared/elements/VeripassOrganizationElements.component';
import { SecurityHint } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { GUIDED_STEP_STATES, GuidedDialog } from '@components/shared/guided/VeripassGuidedDialog.component';
import { PeopleButton, PeopleField } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { legacyCopyOf } from './VeripassOrganizationCreate.component';
import { CREATE_FAILURES, CREATE_PHASES, useOrganizationCreate } from './useOrganizationCreate.hook';
import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

const HOST_FALLBACK = 'Veripass';
const DIALOG_HEIGHT = 480;
const NAME_MAX_LENGTH = 120;
const VIEWS = Object.freeze({
  name: 'name',
  application: 'application',
  creating: 'creating',
  done: 'done',
  failed: 'failed',
});
const VIEW_OF_PHASE = Object.freeze({
  [CREATE_PHASES.creating]: VIEWS.creating,
  [CREATE_PHASES.entering]: VIEWS.creating,
  [CREATE_PHASES.done]: VIEWS.done,
  [CREATE_PHASES.failed]: VIEWS.failed,
});

/** The steps of the banner: the ones a person fills, then the organization, ready. */
const bannerStepsOf = ({ texts, view, offersApplication }) => {
  const names = [
    { key: VIEWS.name, name: texts.stepName },
    ...(offersApplication ? [{ key: VIEWS.application, name: texts.stepApplication }] : []),
    { key: VIEWS.done, name: texts.stepDone },
  ];
  const isReady = view === VIEWS.done;
  const filled = names.findIndex((step) => step.key === view);
  const current = isReady ? null : filled === -1 ? names.length - 1 : filled;

  return {
    current,
    steps: names.map((step, index) => {
      const isDone = isReady || index < current;
      const isLast = index === names.length - 1;

      return {
        ...step,
        state: isDone ? GUIDED_STEP_STATES.done : GUIDED_STEP_STATES.todo,
        stateText: isLast ? '' : isDone ? texts.stateDone : texts.stateTodo,
      };
    }),
  };
};

const Guided = ({
  onClose,
  onCreated,
  onInvitePeople,
  mode,
  defaultCreateApp,
  ui,
  locale,
  apiKey,
  environment,
  organizationForm,
  services,
  onError,
  onEvent,
}) => {
  const ids = useId();
  const titleRef = useRef(null);
  const invitesNext = useRef(false);
  const [step, setStep] = useState(VIEWS.name);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const copy = useMemo(() => organizationCopyOf({ locale, copy: legacyCopyOf(ui?.copy) }), [locale, ui?.copy]);
  const texts = copy.guided;

  const handleCreated = (result) => {
    if (onCreated) {
      onCreated(result);
    }

    if (onClose) {
      onClose();
    }

    if (invitesNext.current && onInvitePeople) {
      onInvitePeople({ organization: result.organization });
    }
  };

  const flow = useOrganizationCreate({
    copy,
    apiKey,
    environment,
    services,
    organizationForm,
    asksApplication: mode === 'developer',
    defaultCreateApp,
    holdsEntry: true,
    onCreated: handleCreated,
    onError,
    onEvent,
  });
  const { form, appForm, slug, slugError, outcome, actions } = flow;
  const view = VIEW_OF_PHASE[flow.phase] || step;
  const organizationName = outcome?.organization?.profile?.display_name || form.name.trim();
  const say = (text) => fill(text, { organization: organizationName, host: ui?.hostName || HOST_FALLBACK });
  const banner = bannerStepsOf({ texts, view, offersApplication: flow.offersApplication });
  const formSteps = flow.offersApplication ? 2 : 1;
  const stepLine = (current) => (formSteps > 1 ? fill(copy.common.step, { current, total: formSteps }) : '');
  const nameReason = !form.name.trim() ? copy.create.nameRequired : slugError || (flow.canSubmit ? '' : copy.create.slugInvalid);
  const applicationReason = appForm.createApp && !appForm.name.trim() ? copy.application.nameRequired : '';
  const hasEntered = Boolean(outcome?.session || outcome?.adminContext);

  useEffect(() => {
    if (view !== VIEWS.name && view !== VIEWS.application) {
      titleRef.current?.focus();
    }
  }, [view]);

  // An identifier taken while sending is fixed where it is written: the step of the name.
  useEffect(() => {
    if (flow.isJustTaken) {
      setStep(VIEWS.name);
    }
  }, [flow.isJustTaken]);

  const goToApplication = () => {
    if (!nameReason) {
      setStep(VIEWS.application);
    }
  };

  const backToForm = (target) => {
    setStep(target);
    actions.backToForm();
  };

  const enter = (invites) => {
    invitesNext.current = invites;
    actions.finish();
  };

  const close = () => {
    if (view === VIEWS.done) {
      enter(false);
      return;
    }

    if (onClose) {
      onClose();
    }
  };

  const primaryOf = {
    [VIEWS.name]: flow.offersApplication ? goToApplication : actions.submit,
    [VIEWS.application]: () => !applicationReason && actions.submit(),
    [VIEWS.done]: () => enter(false),
    [VIEWS.failed]: actions.submit,
  };

  const handleKeyDown = (event) => {
    const isField = event.target?.tagName === 'INPUT' && event.target.getAttribute('role') !== 'switch';

    if (event.key !== 'Enter' || event.defaultPrevented || !isField || !primaryOf[view]) {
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

  const renderName = () => ({
    over: stepLine(1),
    title: texts.nameTitle,
    lead: texts.nameLead,
    body: (
      <>
        <PeopleField
          id={`${ids}name`}
          label={copy.create.name}
          value={form.name}
          onChange={(event) => actions.setName(event.target.value)}
          autoComplete="organization"
          autoFocus
          colors={colors}
          inputProps={{ maxLength: NAME_MAX_LENGTH }}
        />
        <AccessStack gap={6}>
          <PeopleField
            id={`${ids}slug`}
            label={copy.create.slug}
            value={form.slug}
            onChange={(event) => actions.setSlug(event.target.value)}
            error={slugError}
            autoComplete="off"
            colors={colors}
            inputProps={{ spellCheck: false, autoCapitalize: 'none' }}
          />
          {!slugError && slug.state === SLUG_STATES.free && (
            <OrganizationSlugStatus tone="free" colors={colors}>
              {fill(copy.create.slugFree, { slug: form.slug })}
            </OrganizationSlugStatus>
          )}
          {!slugError && slug.state === SLUG_STATES.checking && (
            <OrganizationSlugStatus colors={colors}>{copy.create.slugChecking}</OrganizationSlugStatus>
          )}
          <SecurityHint colors={colors}>{copy.dialog.slugHint}</SecurityHint>
        </AccessStack>
      </>
    ),
    actions: (
      <>
        {onClose && button(copy.common.cancel, onClose, { kind: 'plain' })}
        {button(flow.offersApplication ? copy.common.continue : copy.create.submit, primaryOf[VIEWS.name], {
          kind: 'main',
          reason: nameReason,
        })}
      </>
    ),
  });

  const renderApplication = () => ({
    over: stepLine(2),
    title: copy.application.title,
    lead: copy.application.lead,
    body: (
      <>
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
            <PeopleField
              id={`${ids}app`}
              label={copy.application.name}
              value={appForm.name}
              onChange={(event) => actions.setApp({ name: event.target.value })}
              autoFocus
              colors={colors}
              inputProps={{ maxLength: NAME_MAX_LENGTH }}
            />
            <PeopleField
              id={`${ids}appslug`}
              label={copy.application.slug}
              value={appForm.slug}
              onChange={(event) => actions.setApp({ slug: event.target.value })}
              autoComplete="off"
              colors={colors}
              inputProps={{ spellCheck: false, autoCapitalize: 'none' }}
            />
          </>
        )}
        <SecurityHint colors={colors}>{texts.applicationHint}</SecurityHint>
      </>
    ),
    actions: (
      <>
        {button(texts.back, () => setStep(VIEWS.name), { kind: 'plain' })}
        {button(copy.create.submit, primaryOf[VIEWS.application], { kind: 'main', reason: applicationReason })}
      </>
    ),
  });

  const renderCreating = () => {
    const isEntering = flow.phase === CREATE_PHASES.entering;

    return {
      title: say(copy.creating.title),
      lead: copy.creating.lead,
      body: (
        <OrganizationProgress
          runningLabel={copy.creating.running}
          colors={colors}
          items={[
            {
              state: isEntering ? PROGRESS_STATES.done : PROGRESS_STATES.now,
              text: isEntering ? copy.creating.created : copy.creating.creatingNow,
            },
            { state: isEntering ? PROGRESS_STATES.done : PROGRESS_STATES.wait, text: say(copy.creating.connecting) },
            { state: isEntering ? PROGRESS_STATES.now : PROGRESS_STATES.wait, text: copy.creating.preparing },
          ]}
        />
      ),
      actions: null,
    };
  };

  const renderDone = () => ({
    title: say(copy.done.title),
    lead: hasEntered ? copy.done.lead : copy.done.leadNoSession,
    body: (
      <>
        <OrganizationCard
          name={organizationName}
          slug={outcome?.organization?.profile?.slug || form.slug}
          badge={copy.done.badge}
          colors={colors}
        />
        <SecurityHint colors={colors}>{texts.next}</SecurityHint>
      </>
    ),
    actions: (
      <>
        {onInvitePeople && hasEntered && button(texts.invite, () => enter(true), { kind: 'plain' })}
        {button(hasEntered ? say(copy.done.enter) : copy.common.close, primaryOf[VIEWS.done], { kind: 'main' })}
      </>
    ),
  });

  const renderFailed = () => {
    const isNotAllowed = flow.failure === CREATE_FAILURES.notAllowed;
    const reason = isNotAllowed ? copy.dialog.notAllowed : texts[flow.failure] || texts.failed;

    return {
      title: copy.error.createTitle,
      lead:
        { [CREATE_FAILURES.notAllowed]: texts.notAllowedLead, [CREATE_FAILURES.timeout]: texts.timeoutLead }[flow.failure] ||
        texts.failedLead,
      body: <AccessNotice tone="error">{reason}</AccessNotice>,
      actions: isNotAllowed ? (
        button(copy.common.close, onClose, { kind: 'main' })
      ) : (
        <>
          {button(texts.back, () => backToForm(flow.offersApplication ? VIEWS.application : VIEWS.name), {
            kind: 'plain',
          })}
          {button(texts.retry, primaryOf[VIEWS.failed], { kind: 'main' })}
        </>
      ),
    };
  };

  const renderOf = {
    [VIEWS.name]: renderName,
    [VIEWS.application]: renderApplication,
    [VIEWS.creating]: renderCreating,
    [VIEWS.done]: renderDone,
    [VIEWS.failed]: renderFailed,
  };
  const shown = renderOf[view]();

  return (
    <GuidedDialog
      mode="dialog"
      isOpen
      label={copy.dialog.title}
      banner={{
        title: texts.bannerTitle,
        lead: texts.bannerLead,
        label: texts.steps,
        steps: banner.steps,
        current: banner.current === null ? '' : banner.steps[banner.current].key,
      }}
      over={shown.over || ''}
      title={shown.title}
      lead={shown.lead}
      titleRef={titleRef}
      actions={shown.actions}
      onClose={close}
      canClose={view !== VIEWS.creating}
      keepsTyped={!outcome && Boolean(form.name.trim())}
      closeLabel={copy.common.close}
      colors={colors}
      height={DIALOG_HEIGHT}
      onKeyDown={handleKeyDown}
    >
      <AccessStack gap={18}>{shown.body}</AccessStack>
    </GuidedDialog>
  );
};

/**
 * Creates an organization in a guided dialog, for a product where the person is already signed in:
 * the brand banner with the steps on the left, one step at a time on the right, and at the end the
 * organization, ready. It closes itself once the person goes into the organization.
 *
 * @component
 * @param {Object} props The props of `VeripassOrganizationCreate`, and:
 * @param {boolean} [props.open=false]
 * @param {function(): void} [props.onClose]
 * @param {function({ organization: Object, session: Object|null }): void} [props.onCreated] Called when the person goes in.
 * @param {'host'|'developer'} [props.mode='host'] `developer` asks for a first application.
 * @param {boolean} [props.defaultCreateApp=true]
 * @param {function({ organization: Object }): void} [props.onInvitePeople] Shows "Invite people" at the end.
 */
export const VeripassOrganizationCreateDialog = ({
  open = false,
  onClose = null,
  onCreated = null,
  onInvitePeople = null,
  mode = 'host',
  defaultCreateApp = true,
  ui = {},
  locale = 'en',
  apiKey = '',
  environment = undefined,
  organizationForm = null,
  services = null,
  onError = null,
  onEvent = null,
}) => {
  if (!open) {
    return null;
  }

  return (
    <Guided
      onClose={onClose}
      onCreated={onCreated}
      onInvitePeople={onInvitePeople}
      mode={mode}
      defaultCreateApp={defaultCreateApp}
      ui={ui}
      locale={locale}
      apiKey={apiKey}
      environment={environment}
      organizationForm={organizationForm}
      services={services}
      onError={onError}
      onEvent={onEvent}
    />
  );
};
