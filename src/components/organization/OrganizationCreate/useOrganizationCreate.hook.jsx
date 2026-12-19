import { useCallback, useMemo, useRef, useState } from 'react';
import { useAuth, useAdminContext } from '@hooks/useAuth.hook';
import {
  AuthStandardService,
  OrganizationManagementService,
  OrganizationMembershipService,
  TenancyProvisioningService,
} from '@services';
import { fill } from '@components/auth/access/shared/access.copy';
import { ORGANIZATION_EVENTS, dispatchOrganizationEvent } from '@components/organization/shared/organization-context.events';
import {
  CREATE_OUTCOMES,
  SLUG_STATES,
  isSlug,
  readCreateAnswer,
  recoverTimedOutCreate,
  slugOf,
  typedSlugOf,
} from '@components/organization/start/shared/organization-flow';
import { useSlugAvailability } from '@components/organization/start/shared/useSlugAvailability.hook';

export const ORGANIZATION_CREATE_NAMESPACE = 'veripass';
export const ORGANIZATION_CREATE_ACTIONS = Object.freeze({
  CREATED: 'veripass-organization-create::created',
  FAILED: 'veripass-organization-create::failed',
});
export const CREATE_PHASES = Object.freeze({
  form: 'form',
  creating: 'creating',
  entering: 'entering',
  done: 'done',
  failed: 'failed',
});
export const CREATE_FAILURES = Object.freeze({
  timeout: CREATE_OUTCOMES.timeout,
  unreachable: CREATE_OUTCOMES.unreachable,
  failed: CREATE_OUTCOMES.failed,
  notAllowed: 'not_allowed',
});

const SLUG_TAKEN_STATUS = 409;
const NOT_ALLOWED_STATUS = 403;
const PROVISIONING_TIMEOUT_MILLISECONDS = 120000;
const EMPTY_FORM = { name: '', slug: '', isSlugEdited: false };

const statusOf = (answer) => Number(answer?.status || answer?.transport?.status) || null;

/** What a recovered create stands for, as the service would have answered it. */
const answerOfRecovered = (recovered, { wantsApplication }) => {
  if (recovered.outcome === CREATE_OUTCOMES.created) {
    const organization = recovered.organization;

    return { success: true, status: 200, result: wantsApplication ? { organization, application: null } : organization };
  }

  return recovered.outcome === CREATE_OUTCOMES.slugTaken
    ? { success: false, status: SLUG_TAKEN_STATUS }
    : { success: false, isTimeout: true };
};

/** Why nothing was created, from what the service answered. */
export function failureOf(answer) {
  if (statusOf(answer) === NOT_ALLOWED_STATUS) {
    return CREATE_FAILURES.notAllowed;
  }

  const { outcome } = readCreateAnswer(answer);

  return outcome === CREATE_OUTCOMES.timeout || outcome === CREATE_OUTCOMES.unreachable ? outcome : CREATE_FAILURES.failed;
}

/**
 * Creates an organization for the signed-in person and makes it their active context. The form and
 * the guided dialog draw what this hook says; every call to Veripass is here.
 *
 * A host administrator is not switched: the new organization becomes their fixed administrator
 * context.
 *
 * @param {Object} args
 * @param {Object} args.copy The texts (`organizationCopyOf`).
 * @param {string} [args.apiKey]
 * @param {string} [args.environment]
 * @param {Object} [args.services] Stand-ins: `organizationService`, `authService`, `provisioningService`, `membershipService`.
 * @param {{ name?: string, slug?: string, isSlugEdited?: boolean }} [args.organizationForm] What the form starts with.
 * @param {boolean} [args.asksApplication=false] Offers a first application, created with the organization.
 * @param {boolean} [args.defaultCreateApp=true]
 * @param {boolean} [args.holdsEntry=false] Waits for `finish` before the session changes and the host is told.
 * @param {function({ organization: Object, session: Object|null }): void} [args.onCreated]
 * @param {function({ message: string, response: Object }): void} [args.onError]
 * @param {function(Object): void} [args.onEvent]
 */
export const useOrganizationCreate = ({
  copy,
  apiKey = '',
  environment = undefined,
  services = null,
  organizationForm = null,
  asksApplication = false,
  defaultCreateApp = true,
  holdsEntry = false,
  onCreated = null,
  onError = null,
  onEvent = null,
}) => {
  const { login, user } = useAuth();
  const { isAdmin, setAdminContext } = useAdminContext();
  const [form, setForm] = useState({ ...EMPTY_FORM, ...organizationForm });
  const [appForm, setAppForm] = useState({ ...EMPTY_FORM, createApp: defaultCreateApp !== false });
  const [phase, setPhase] = useState(CREATE_PHASES.form);
  const [error, setError] = useState('');
  const [failure, setFailure] = useState(null);
  const [isJustTaken, setIsJustTaken] = useState(false);
  const [outcome, setOutcome] = useState(null);
  const isFinishing = useRef(false);
  const hasTimedOut = useRef(false);
  const offersApplication = asksApplication && !isAdmin;

  const active = useMemo(() => {
    const settings = { apiKey, settings: { environment } };

    return {
      organizationService: services?.organizationService || new OrganizationManagementService(settings),
      authService: services?.authService || new AuthStandardService(settings),
      membershipService:
        services?.membershipService || new OrganizationMembershipService({ apiKey, settings: { environment, session: true } }),
      provisioningService: offersApplication
        ? services?.provisioningService ||
          new TenancyProvisioningService({ apiKey, settings: { environment, timeout: PROVISIONING_TIMEOUT_MILLISECONDS } })
        : null,
    };
  }, [services, apiKey, environment, offersApplication]);

  const slug = useSlugAvailability({
    slug: form.slug,
    check: active.organizationService.getSlugAvailability
      ? (typed) => active.organizationService.getSlugAvailability(typed)
      : null,
  });
  const isTaken = slug.state === SLUG_STATES.taken || isJustTaken;
  const takenText = slug.suggestion ? fill(copy.create.slugTakenTry, { suggestion: slug.suggestion }) : copy.create.slugTaken;
  const invalidText = form.slug && !isSlug(form.slug) ? copy.create.slugInvalid : '';
  const slugError = isTaken ? takenText : invalidText;
  const canSubmit = Boolean(form.name.trim()) && isSlug(form.slug) && !isTaken;
  const isLoading = phase === CREATE_PHASES.creating || phase === CREATE_PHASES.entering;
  const wantsApplication = offersApplication && appForm.createApp;

  const change = useCallback((changes) => {
    setError('');
    setIsJustTaken(false);
    setForm((current) => ({ ...current, ...changes }));
  }, []);

  const setName = useCallback(
    (name) => change({ name, ...(form.isSlugEdited ? {} : { slug: slugOf(name) }) }),
    [change, form.isSlugEdited],
  );

  const setSlug = useCallback((typed) => change({ slug: typedSlugOf(typed), isSlugEdited: true }), [change]);

  const setApp = useCallback((changes) => {
    setAppForm((current) => {
      const next = { ...current, ...changes };

      if (changes.slug !== undefined) {
        return { ...next, slug: typedSlugOf(changes.slug), isSlugEdited: true };
      }

      return changes.name !== undefined && !current.isSlugEdited ? { ...next, slug: slugOf(changes.name) } : next;
    });
  }, []);

  const reportFailure = useCallback(
    (message, response) => {
      setError(message);

      if (onError) {
        onError({ message, response });
      }

      if (onEvent) {
        onEvent({
          action: ORGANIZATION_CREATE_ACTIONS.FAILED,
          namespace: ORGANIZATION_CREATE_NAMESPACE,
          payload: null,
          error: { message, response },
        });
      }
    },
    [onError, onEvent],
  );

  const fail = useCallback(
    (kind, response) => {
      setFailure(kind);
      setPhase(CREATE_PHASES.failed);
      reportFailure(kind === CREATE_FAILURES.notAllowed ? copy.dialog.notAllowed : copy.dialog.failed, response);
    },
    [copy, reportFailure],
  );

  const announceCreated = useCallback(
    ({ organization, session }) => {
      const shouldReload = dispatchOrganizationEvent(ORGANIZATION_EVENTS.created, { organization, session });

      if (onCreated) {
        onCreated({ organization, session });
      }

      if (onEvent) {
        onEvent({
          action: ORGANIZATION_CREATE_ACTIONS.CREATED,
          namespace: ORGANIZATION_CREATE_NAMESPACE,
          payload: { organization, session },
          error: null,
        });
      }

      return shouldReload;
    },
    [onCreated, onEvent],
  );

  /** The session takes the new organization and the host is told. */
  const enter = useCallback(
    async (created) => {
      if (created.adminContext) {
        setAdminContext(created.adminContext);
        announceCreated({ organization: created.organization, session: null });
        return;
      }

      if (!created.session) {
        announceCreated({ organization: created.organization, session: null });
        return;
      }

      await login({ user: created.session });

      if (announceCreated({ organization: created.organization, session: created.session })) {
        window.location.reload();
      }
    },
    [announceCreated, login, setAdminContext],
  );

  const settle = useCallback(
    async (created) => {
      if (!holdsEntry) {
        await enter(created);
        setPhase(CREATE_PHASES.form);
        return;
      }

      setOutcome(created);
      setPhase(CREATE_PHASES.done);
    },
    [enter, holdsEntry],
  );

  const create = useCallback(() => {
    const typed = { display_name: form.name.trim(), slug: form.slug };

    if (!wantsApplication) {
      return active.organizationService.create({ profile: typed }, { session: true });
    }

    return active.provisioningService.provisionWorkspace({
      organization: { ...typed, description: '' },
      application: { name: appForm.name.trim(), slug: appForm.slug || slugOf(appForm.name) },
      admin: { id: user?.id || user?.identity || null },
    });
  }, [active, appForm, form, user, wantsApplication]);

  /** After a timeout the organization may already exist: it is looked for before it is sent again. */
  const createOnce = useCallback(async () => {
    if (!hasTimedOut.current || !active.organizationService.getByParameters) {
      return create();
    }

    const recovered = await recoverTimedOutCreate({
      slug: form.slug,
      userId: user?.id || user?.identity || '',
      findBySlug: (typed) =>
        active.organizationService.getByParameters({ queryselector: 'slug', search: typed }, { session: true }),
      findMembership: ({ userId, organizationId }) =>
        active.membershipService.getByParameters({ queryselector: 'user-id', search: userId, organization_id: organizationId }),
    });

    return recovered ? answerOfRecovered(recovered, { wantsApplication }) : create();
  }, [active, create, form.slug, user, wantsApplication]);

  const submit = useCallback(async () => {
    if (isLoading || !canSubmit) {
      return;
    }

    setPhase(CREATE_PHASES.creating);
    setError('');
    setFailure(null);

    try {
      const answer = await createOnce();

      hasTimedOut.current = readCreateAnswer(answer).outcome === CREATE_OUTCOMES.timeout;

      if (!answer?.success || !answer.result) {
        if (statusOf(answer) === SLUG_TAKEN_STATUS) {
          setIsJustTaken(true);
          setPhase(CREATE_PHASES.form);
          reportFailure(copy.dialog.failed, answer);
          return;
        }

        fail(failureOf(answer), answer);
        return;
      }

      const organization = wantsApplication ? answer.result.organization || answer.result : answer.result;
      const application = wantsApplication ? answer.result.application || null : null;

      if (isAdmin) {
        await settle({
          organization,
          application,
          session: null,
          adminContext: {
            organization_id: organization.id,
            identity: organization.identity,
            slug: organization.profile?.slug,
            display_name: organization.profile?.display_name,
          },
        });
        return;
      }

      setPhase(CREATE_PHASES.entering);

      const switched = await active.authService.switchContext({ target_organization_id: organization.id });
      const session = switched?.success && switched.result ? switched.result : null;

      if (!session && !holdsEntry) {
        fail(CREATE_FAILURES.failed, switched);
        return;
      }

      await settle({ organization, application, session, adminContext: null });
    } catch (exception) {
      fail(CREATE_FAILURES.failed, exception);
    }
  }, [active, canSubmit, copy, createOnce, fail, holdsEntry, isAdmin, isLoading, reportFailure, settle, wantsApplication]);

  /** After `holdsEntry`: the person goes into the organization they created. */
  const finish = useCallback(async () => {
    if (!outcome || isFinishing.current) {
      return;
    }

    isFinishing.current = true;
    await enter(outcome);
  }, [enter, outcome]);

  const backToForm = useCallback(() => {
    setFailure(null);
    setError('');
    setPhase(CREATE_PHASES.form);
  }, []);

  return {
    form,
    appForm,
    phase,
    error,
    failure,
    outcome,
    slug,
    slugError,
    isTaken,
    isJustTaken,
    canSubmit,
    isLoading,
    isAdmin,
    offersApplication,
    actions: { setName, setSlug, setApp, submit, finish, backToForm },
  };
};
