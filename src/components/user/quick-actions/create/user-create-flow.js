/**
 * What the guided "create a person" dialog decides, without React: the roles and the teams a
 * person can be left with, the steps of its banner and what the review tells.
 */
import { intlLocaleOf } from '../../../../i18n/locale.js';
import { roleOptionsOf, teamRolesOf } from '../../../team/shared/team-flow.js';
import { SCOPE_KINDS, organizationDetailOf } from '../../user-management/manager/user-access-map.js';

export const CREATE_VIEWS = Object.freeze({ who: 'who', access: 'access', review: 'review', done: 'done' });
export const STEP_STATES = Object.freeze({ done: 'done', todo: 'todo' });

const DELETED = 'deleted';
const statusNameOf = (record) => (typeof record?.status === 'string' ? record.status : record?.status?.name || '');
const isLive = (record) => statusNameOf(record) !== DELETED;

/**
 * The roles a person can hold in the whole organization, one per kind. A role of one application
 * is given from the person's account, where its application is chosen. A role that names no
 * application (older data) cannot be given at all: the service gives a role in an application.
 */
export function organizationRolesOf({ roles = [], applications = [], projects = [] } = {}) {
  const detail = organizationDetailOf({ roles, applications, projects });
  const seen = new Set();

  return roleOptionsOf({ detail })
    .filter((role) => role.scope.kind === SCOPE_KINDS.organization)
    .filter((role) => role.appId)
    .filter((role) => {
      const key = role.roleSlug || role.id;

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);

      return true;
    })
    .map((role) => ({ ...role, isDefault: Boolean(detail.rolesById.get(role.id)?.is_default) }));
}

/** The role a new person starts with: the one the organization marks as its default, the least it gives. */
export const defaultRoleOf = (roles = []) => roles.find((role) => role.isDefault) || null;

/** The teams of the organization a person can be added to, by name, each with the roles it gives. */
export function teamChoicesOf({
  teams = [],
  assignments = [],
  roles = [],
  applications = [],
  projects = [],
  locale = 'en',
} = {}) {
  const detail = organizationDetailOf({ roles, applications, projects });
  const given = teamRolesOf({ assignments, detail, locale });

  return teams
    .filter(isLive)
    .map((team) => ({ id: team.id, name: team.name || team.slug || '', roles: given.get(team.id) || [] }))
    .filter((team) => team.name)
    .sort((left, right) => left.name.localeCompare(right.name, intlLocaleOf(locale), { sensitivity: 'base' }));
}

/** The steps of the banner. Without an organization nobody is given a role or a team: that step is not there. */
export function createStepsOf({ view, hasAccessStep, texts }) {
  const steps = [
    { key: CREATE_VIEWS.who, name: texts.stepWho },
    ...(hasAccessStep ? [{ key: CREATE_VIEWS.access, name: texts.stepAccess }] : []),
    { key: CREATE_VIEWS.review, name: texts.stepReview },
  ];
  const isReady = view === CREATE_VIEWS.done;
  const current = steps.findIndex((step) => step.key === view);

  return {
    current: isReady ? '' : view,
    position: current + 1,
    total: steps.length,
    steps: steps.map((step, index) => {
      const isDone = isReady || index < current;

      return {
        ...step,
        state: isDone ? STEP_STATES.done : STEP_STATES.todo,
        stateText: isDone ? texts.stateDone : texts.stateTodo,
      };
    }),
  };
}

/**
 * What the review shows. Of a person who already has an account only their name is told: the rest
 * of their data is theirs and is not shown to who adds them.
 */
export function reviewFactsOf({ draft, existingName = '', role = null, teams = [], hasAccessStep, labels }) {
  const typedName = `${draft.firstName || ''} ${draft.lastName || ''}`.trim();
  const own = existingName
    ? []
    : [
        { key: 'email', label: labels.email, value: (draft.email || '').trim() },
        { key: 'phone', label: labels.phone, value: (draft.phone || '').trim() },
      ];
  const access = hasAccessStep
    ? [
        { key: 'role', label: labels.role, value: role?.name || '' },
        { key: 'teams', label: labels.teams, value: teams.map((team) => team.name).join(', ') },
      ]
    : [];

  return [
    { key: 'name', label: labels.name, value: existingName || typedName },
    { key: 'document', label: labels.document, value: (draft.document || '').trim() },
    ...own,
    ...access,
  ];
}
