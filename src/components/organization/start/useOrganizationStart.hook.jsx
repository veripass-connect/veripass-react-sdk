import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AuthStandardService,
  OrganizationAdmissionService,
  OrganizationManagementService,
  OrganizationMembershipService,
  TenancyProvisioningService,
  UserProfileService,
} from '@services';

import {
  CREATE_OUTCOMES,
  JOIN_OUTCOMES,
  START_CHOICES,
  START_VIEWS,
  choiceOf,
  needsProfile,
  readCreateAnswer,
  readInvitation,
  readJoinAnswer,
  readJoinable,
  recoverTimedOutCreate,
  slugOf,
  typedSlugOf,
  viewOfChoice,
} from './shared/organization-flow';

export const ERROR_KINDS = Object.freeze({ create: 'create', join: 'join', solo: 'solo', invitation: 'invitation' });
export const GONE_KINDS = Object.freeze({ gone: 'gone', notYours: 'not_yours', declined: 'declined' });
export const CREATING_PHASES = Object.freeze({ creating: 'creating', entering: 'entering' });
export const LIST_STATES = Object.freeze({ loading: 'loading', ready: 'ready', failed: 'failed' });

const PROVISIONING_TIMEOUT_MILLISECONDS = 120000;
const DRAFT_KEY = 'veripass::organization-start::draft';
const EMPTY_ORGANIZATION = { name: '', slug: '', isSlugEdited: false };

/** What the person typed, kept for the tab: a reload or a failure does not make them write it again. */
const draft = {
  read(owner) {
    try {
      const kept = JSON.parse(window.sessionStorage.getItem(DRAFT_KEY)) || {};

      // What another person wrote in this tab is not shown to this one.
      return kept.owner === owner ? kept : {};
    } catch (failure) {
      return {};
    }
  },
  write(value) {
    try {
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(value));
    } catch (failure) {
      // A browser that keeps nothing only loses the draft.
    }
  },
  clear() {
    try {
      window.sessionStorage.removeItem(DRAFT_KEY);
    } catch (failure) {
      // Nothing was kept.
    }
  },
};

/**
 * How a person starts in an organization once their account exists: they join one that invited
 * them or admits their email, create their own, or go on alone. The screens draw what this hook
 * says; every call to the service and every decision about the next step is here.
 *
 * @param {Object} args
 * @param {Object} args.user The signed-in person, or the partial session a sign-up left.
 * @param {Object} [args.services] Stand-ins for the services, for tests and stories.
 * @param {string} [args.apiKey]
 * @param {string} [args.environment]
 * @param {'host'|'developer'} [args.mode='host'] `developer` asks for a first application.
 * @param {string} [args.defaultAction] The choice selected at first.
 * @param {boolean} [args.defaultCreateApp=true]
 * @param {string} [args.initialView] A view to open instead of the choices (`choose`, `create`).
 * @param {string} [args.invitationToken] The token of an invitation email: opens that invitation.
 * @param {function(Object): Promise} [args.signIn] Takes the session the service opened (`useAuth().login`).
 * @param {function(Object): void} [args.onDone] Called with `{ kind, result, session }` when the person enters.
 */
export const useOrganizationStart = ({
  user = null,
  services = null,
  apiKey = '',
  environment = undefined,
  mode = 'host',
  defaultAction = undefined,
  defaultCreateApp = true,
  initialView = null,
  invitationToken = '',
  signIn = null,
  onDone = null,
}) => {
  const isDeveloper = mode === 'developer';
  const userId = user?.id || user?.identity || null;
  const saved = useMemo(() => draft.read(userId), [userId]);
  const hasSession = Boolean(user?.token);
  const [view, setView] = useState(invitationToken ? START_VIEWS.invitation : initialView || START_VIEWS.hub);
  const [choice, setChoice] = useState(() => choiceOf(saved.choice || defaultAction));
  const [organizationForm, setOrganizationForm] = useState({ ...EMPTY_ORGANIZATION, ...saved.organizationForm });
  const [appForm, setAppForm] = useState({
    createApp: defaultCreateApp !== false,
    ...EMPTY_ORGANIZATION,
    ...saved.appForm,
  });
  const [isProfileSaved, setIsProfileSaved] = useState(false);
  const [list, setList] = useState({ state: LIST_STATES.loading, items: [] });
  const [invitation, setInvitation] = useState(null);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [failure, setFailure] = useState(null);
  const [gone, setGone] = useState(GONE_KINDS.gone);
  const [phase, setPhase] = useState(CREATING_PHASES.creating);
  const [outcome, setOutcome] = useState({ organization: null, role: '', session: null, result: null });
  const afterProfile = useRef(null);
  const lastWork = useRef(null);
  const hasTimedOut = useRef(false);
  const isMounted = useRef(true);
  const lastLoad = useRef({ list: 0, invitation: 0 });
  const asksProfile = needsProfile(user) && !isProfileSaved;

  const active = useMemo(() => {
    if (services) {
      return services;
    }

    const settings = { settings: { environment }, apiKey };

    return {
      organizationService: new OrganizationManagementService(settings),
      provisioningService: new TenancyProvisioningService({
        settings: { environment, timeout: PROVISIONING_TIMEOUT_MILLISECONDS },
        apiKey,
      }),
      userProfileService: new UserProfileService(settings),
      authService: new AuthStandardService(settings),
      admissionService: new OrganizationAdmissionService(settings),
      membershipService: new OrganizationMembershipService({ settings: { environment, session: true }, apiKey }),
    };
  }, [services, environment, apiKey]);

  useEffect(() => {
    isMounted.current = true;

    return () => {
      isMounted.current = false;
    };
  }, []);

  const isSettled = [START_VIEWS.done, START_VIEWS.joined, START_VIEWS.solo].includes(view);

  useEffect(() => {
    if (isSettled) {
      draft.clear();
      return;
    }

    draft.write({ owner: userId, choice, organizationForm, appForm });
  }, [isSettled, userId, choice, organizationForm, appForm]);

  const go = useCallback((next) => {
    setError(null);
    setView(next);
  }, []);

  /** Runs a call to the service: one at a time, and a thrown failure is an answer nobody could read. */
  const run = useCallback(async (name, work) => {
    setBusy(name);
    setError(null);

    try {
      return await work();
    } catch (thrown) {
      return thrown?.isTimeout || thrown?.success === false ? thrown : null;
    } finally {
      if (isMounted.current) {
        setBusy(null);
      }
    }
  }, []);

  /** Takes the session the service opened, so the person does not sign in again. */
  const takeSession = useCallback(
    async (session) => {
      if (!session || !signIn) {
        return null;
      }

      try {
        await signIn({ user: session });

        return session;
      } catch (thrown) {
        return null;
      }
    },
    [signIn],
  );

  const fail = useCallback((kind, detail = {}) => {
    setFailure({ kind, ...detail });
    setView(START_VIEWS.error);
  }, []);

  /* Joining */

  const loadJoinable = useCallback(async () => {
    const load = ++lastLoad.current.list;

    setList({ state: LIST_STATES.loading, items: [] });

    let items = null;

    try {
      items = active.admissionService ? readJoinable(await active.admissionService.getJoinable()) : [];
    } catch (thrown) {
      items = null;
    }

    // Only the last time the list was asked for is shown.
    if (isMounted.current && load === lastLoad.current.list) {
      setList(items ? { state: LIST_STATES.ready, items } : { state: LIST_STATES.failed, items: [] });
    }
  }, [active]);

  useEffect(() => {
    if (view === START_VIEWS.choose) {
      loadJoinable();
    }
  }, [view, loadJoinable]);

  const settleJoin = useCallback(
    async (read, { organization, role }) => {
      if (read.outcome === JOIN_OUTCOMES.joined) {
        const session = await takeSession(read.session);

        setOutcome({ organization, role, session, result: read.result });
        go(START_VIEWS.joined);
        return;
      }

      if (read.outcome === JOIN_OUTCOMES.refused) {
        setOutcome((current) => ({ ...current, organization }));
        go(START_VIEWS.refused);
        return;
      }

      if (read.outcome === JOIN_OUTCOMES.ruleDenied) {
        go(START_VIEWS.denied);
        return;
      }

      if (read.outcome === JOIN_OUTCOMES.gone || read.outcome === JOIN_OUTCOMES.notYours) {
        setGone(read.outcome === JOIN_OUTCOMES.gone ? GONE_KINDS.gone : GONE_KINDS.notYours);
        go(START_VIEWS.gone);
        return;
      }

      fail(ERROR_KINDS.join, { organization });
    },
    [fail, go, takeSession],
  );

  const join = useCallback(
    (item) => {
      const work = async () => {
        const answer = await run(`join:${item.key}`, () =>
          item.invitation
            ? active.admissionService.acceptInvitation({ id: item.invitation.id })
            : active.authService.joinOrganization({ identity: userId, organization_id: item.organization.id }),
        );

        await settleJoin(readJoinAnswer(answer), {
          organization: item.organization,
          role: item.invitation?.positionTitle || '',
        });
      };

      lastWork.current = work;

      return work();
    },
    [active, run, settleJoin, userId],
  );

  /* An invitation opened from its email */

  const loadInvitation = useCallback(async () => {
    const load = ++lastLoad.current.invitation;

    setInvitation(null);
    setView(START_VIEWS.invitation);

    let answer = null;

    try {
      answer = await active.admissionService?.getInvitation({ token: invitationToken });
    } catch (thrown) {
      answer = null;
    }

    if (!isMounted.current || load !== lastLoad.current.invitation) {
      return;
    }

    const found = readInvitation(answer);

    if (found) {
      setInvitation(found);
      return;
    }

    const { outcome: read } = readJoinAnswer(answer);

    if (read === JOIN_OUTCOMES.unreachable || read === JOIN_OUTCOMES.failed) {
      lastWork.current = loadInvitation;
      fail(ERROR_KINDS.invitation);
      return;
    }

    setGone(read === JOIN_OUTCOMES.notYours ? GONE_KINDS.notYours : GONE_KINDS.gone);
    setView(START_VIEWS.gone);
  }, [active, fail, invitationToken]);

  useEffect(() => {
    if (invitationToken) {
      loadInvitation();
    }
  }, [invitationToken, loadInvitation]);

  const acceptInvitation = useCallback(() => {
    const work = async () => {
      const answer = await run('accept', () => active.admissionService.acceptInvitation({ token: invitationToken }));

      await settleJoin(readJoinAnswer(answer), {
        organization: invitation.organization,
        role: invitation.invitation.positionTitle,
      });
    };

    lastWork.current = work;

    return work();
  }, [active, invitation, invitationToken, run, settleJoin]);

  const declineInvitation = useCallback(async () => {
    const answer = await run('decline', () => active.admissionService.declineInvitation({ token: invitationToken }));

    if (!answer?.success) {
      setError({ key: 'failed', where: 'form' });
      return;
    }

    setGone(GONE_KINDS.declined);
    go(START_VIEWS.gone);
  }, [active, go, invitationToken, run]);

  /* Going on alone */

  const goSolo = useCallback(() => {
    const work = async () => {
      const answer = await run('solo', () => active.authService.registerApp({ identity: userId }));
      const read = readJoinAnswer(answer);

      if (read.outcome === JOIN_OUTCOMES.ruleDenied) {
        go(START_VIEWS.denied);
        return;
      }

      if (read.outcome !== JOIN_OUTCOMES.joined) {
        fail(ERROR_KINDS.solo);
        return;
      }

      const session = await takeSession(read.session);

      setOutcome({ organization: null, role: '', session, result: read.result });
      go(START_VIEWS.solo);
    };

    lastWork.current = work;

    return work();
  }, [active, fail, go, run, takeSession, userId]);

  /* Creating */

  const enterCreated = useCallback(
    async (organizationId) => {
      if (!organizationId || !hasSession || !active.authService?.switchContext) {
        return null;
      }

      try {
        const answer = await active.authService.switchContext({ target_organization_id: organizationId });

        return answer?.success && answer.result ? await takeSession(answer.result) : null;
      } catch (thrown) {
        return null;
      }
    },
    [active, hasSession, takeSession],
  );

  /** After a timeout the organization may already exist: it is looked for before it is sent again. */
  const recoverCreate = useCallback(
    async (slug) => {
      if (!hasTimedOut.current || !active.organizationService?.getByParameters || !active.membershipService) {
        return null;
      }

      try {
        return await recoverTimedOutCreate({
          slug,
          userId,
          findBySlug: (typed) =>
            active.organizationService.getByParameters({ queryselector: 'slug', search: typed }, { session: true }),
          findMembership: ({ organizationId }) =>
            active.membershipService.getByParameters({
              queryselector: 'user-id',
              search: userId,
              organization_id: organizationId,
            }),
        });
      } catch (thrown) {
        return { outcome: CREATE_OUTCOMES.timeout };
      }
    },
    [active, userId],
  );

  const create = useCallback(() => {
    const work = async () => {
      const typed = { name: organizationForm.name.trim(), slug: organizationForm.slug };
      const application =
        isDeveloper && appForm.createApp ? { name: appForm.name.trim(), slug: appForm.slug || slugOf(appForm.name) } : undefined;

      setPhase(CREATING_PHASES.creating);
      go(START_VIEWS.creating);

      const recovered = await recoverCreate(typed.slug);
      const read =
        recovered ||
        readCreateAnswer(
          await run('create', () =>
            active.provisioningService.provisionWorkspace({
              organization: { display_name: typed.name, slug: typed.slug, description: '' },
              application,
              admin: { id: userId },
            }),
          ),
        );

      hasTimedOut.current = read.outcome === CREATE_OUTCOMES.timeout;

      if (read.outcome === CREATE_OUTCOMES.slugTaken) {
        setError({ key: 'slugTaken', where: 'slug' });
        setView(START_VIEWS.create);
        return;
      }

      if (read.outcome !== CREATE_OUTCOMES.created) {
        fail(ERROR_KINDS.create, { reason: read.outcome });
        return;
      }

      const organization = {
        id: read.organization?.id || null,
        name: read.organization?.profile?.display_name || read.organization?.display_name || typed.name,
        slug: read.organization?.profile?.slug || read.organization?.slug || typed.slug,
      };

      setPhase(CREATING_PHASES.entering);

      const session = await enterCreated(organization.id);

      if (!isMounted.current) {
        return;
      }

      setOutcome({
        organization,
        role: '',
        session,
        result: { organization: read.organization || typed, application: read.application || application || null },
      });
      go(START_VIEWS.done);
    };

    lastWork.current = work;

    return work();
  }, [active, appForm, enterCreated, fail, go, isDeveloper, organizationForm, recoverCreate, run, userId]);

  const submitOrganization = useCallback(() => {
    if (!organizationForm.name.trim()) {
      setError({ key: 'nameRequired', where: 'name' });
      return null;
    }

    if (isDeveloper) {
      go(START_VIEWS.application);
      return null;
    }

    return create();
  }, [create, go, isDeveloper, organizationForm.name]);

  const submitApplication = useCallback(() => {
    if (appForm.createApp && !appForm.name.trim()) {
      setError({ key: 'appNameRequired', where: 'appName' });
      return null;
    }

    return create();
  }, [appForm, create]);

  /* The name of the person */

  const saveProfile = useCallback(
    async ({ firstName, lastName, displayName }) => {
      const answer = await run('profile', () =>
        active.userProfileService.update({
          id: userId,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          display_name: displayName.trim(),
        }),
      );

      if (!answer?.success) {
        setError({ key: 'profile', where: 'form' });
        return;
      }

      setIsProfileSaved(true);

      const next = afterProfile.current || START_VIEWS.hub;

      afterProfile.current = null;

      if (next === START_VIEWS.solo) {
        await goSolo();
        return;
      }

      go(next);
    },
    [active, go, goSolo, run, userId],
  );

  /* The choices */

  const next = useCallback(() => {
    const target = viewOfChoice(choice);

    if (asksProfile) {
      afterProfile.current = target;
      go(START_VIEWS.profile);
      return null;
    }

    return choice === START_CHOICES.solo ? goSolo() : go(target);
  }, [asksProfile, choice, go, goSolo]);

  const setOrganizationName = useCallback((name) => {
    setError(null);
    setOrganizationForm((current) => ({ ...current, name, slug: current.isSlugEdited ? current.slug : slugOf(name) }));
  }, []);

  const setOrganizationSlug = useCallback((slug) => {
    setError(null);
    setOrganizationForm((current) => ({ ...current, slug: typedSlugOf(slug), isSlugEdited: true }));
  }, []);

  const setApp = useCallback((changes) => {
    setError(null);
    setAppForm((current) => {
      const merged = { ...current, ...changes };

      if (changes.slug !== undefined) {
        return { ...merged, slug: typedSlugOf(changes.slug), isSlugEdited: true };
      }

      return changes.name !== undefined && !current.isSlugEdited ? { ...merged, slug: slugOf(changes.name) } : merged;
    });
  }, []);

  const finish = useCallback(() => {
    const kinds = { [START_VIEWS.done]: 'created', [START_VIEWS.joined]: 'joined', [START_VIEWS.solo]: 'solo' };

    draft.clear();
    onDone?.({ kind: kinds[view], result: outcome.result, session: outcome.session, organization: outcome.organization });
  }, [onDone, outcome, view]);

  const checkSlug = useMemo(
    () =>
      active.organizationService?.getSlugAvailability ? (slug) => active.organizationService.getSlugAvailability(slug) : null,
    [active],
  );

  return {
    view,
    choice,
    isDeveloper,
    asksProfile,
    hasSession: Boolean(outcome.session) || hasSession,
    organizationForm,
    appForm,
    list,
    invitation,
    outcome,
    failure,
    gone,
    phase,
    error,
    busy,
    isBusy: Boolean(busy),
    checkSlug,
    actions: {
      pick: setChoice,
      next,
      go,
      back: () => go(START_VIEWS.hub),
      saveProfile,
      loadJoinable,
      join,
      acceptInvitation,
      declineInvitation,
      setOrganizationName,
      setOrganizationSlug,
      setApp,
      submitOrganization,
      submitApplication,
      retry: () => lastWork.current?.(),
      finish,
      clearError: () => setError(null),
    },
  };
};
