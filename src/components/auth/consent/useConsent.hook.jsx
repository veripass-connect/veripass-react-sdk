import { useMemo, useState } from 'react';

import {
  CONSENT_DECISIONS,
  CONSENT_PHASES,
  CONSENT_PROBLEMS,
  CONSENT_VIEWS,
  consentPostOf,
  consentViewOf,
  grantOf,
  originNoticeOf,
  problemOf,
  readConsent,
} from './shared/consent-flow';

const PHASE_OF_DECISION = Object.freeze({
  [CONSENT_DECISIONS.allow]: CONSENT_PHASES.returning,
  [CONSENT_DECISIONS.deny]: CONSENT_PHASES.cancelled,
});

/**
 * Posts a form the way a person would: the provider answers with redirects that take the browser
 * back to the application, which a request made by script cannot follow.
 */
const postForm = ({ action, fields }) => {
  const form = document.createElement('form');

  form.method = 'post';
  form.action = action;
  form.hidden = true;

  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement('input');

    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
};

/**
 * The consent of a person to an application, without the screen: the model read, the organization
 * chosen, what the application gets there, the view that makes, and the two decisions.
 *
 * @param {Object} params
 * @param {Object} params.consent The model the service answers (`describeConsent`).
 * @param {{ consent?: string, leave?: string }} [params.actions] Where the browser posts each decision.
 * @param {string} [params.problem] The name of a problem the service answered.
 * @param {string} [params.organizationId] The organization chosen at first; the one the problem is about.
 * @param {function({ decision: string, organizationId: string }): void} [params.onDecision] Called instead of posting.
 */
export const useConsent = ({ consent = null, actions = null, problem = '', organizationId = '', onDecision = null } = {}) => {
  const model = useMemo(() => readConsent(consent), [consent]);
  const [chosenId, setChosenId] = useState(organizationId);
  const [phase, setPhase] = useState(CONSENT_PHASES.asking);
  const [hasChosen, setHasChosen] = useState(false);
  const answered = problemOf(problem);
  const isRefusalOfOne =
    answered === CONSENT_PROBLEMS.nothingToGive &&
    model.isReadable &&
    model.organizations.some((organization) => organization.id === organizationId);
  const refusedOrganizationId = isRefusalOfOne ? organizationId : '';
  const grant = grantOf({ consent: model, organizationId: chosenId, refusedOrganizationId });
  const chosen = grant.organization?.id || '';
  const isPersonal = grant.isPersonal === true;
  const canDecide =
    Boolean(onDecision) ||
    Boolean(consentPostOf({ decision: CONSENT_DECISIONS.allow, organizationId: chosen, actions, isPersonal }));
  const view = consentViewOf({ consent: model, grant, phase, canDecide });
  // A refusal for one organization is drawn as its own view; any other problem stands until the person chooses again.
  const standing = refusedOrganizationId || hasChosen ? '' : answered;

  const choose = (nextId) => {
    if (phase !== CONSENT_PHASES.asking || !model.isReadable) {
      return;
    }

    if (!model.organizations.some((organization) => organization.id === nextId)) {
      return;
    }

    setChosenId(nextId);
    setHasChosen(true);
  };

  const decide = (decision) => {
    if (phase !== CONSENT_PHASES.asking || view === CONSENT_VIEWS.failed) {
      return;
    }

    if (decision === CONSENT_DECISIONS.allow && view !== CONSENT_VIEWS.ask) {
      return;
    }

    if (onDecision) {
      setPhase(PHASE_OF_DECISION[decision]);
      onDecision({ decision, organizationId: chosen });
      return;
    }

    const post = consentPostOf({ decision, organizationId: chosen, actions, isPersonal });

    if (!post) {
      return;
    }

    setPhase(PHASE_OF_DECISION[decision]);
    postForm(post);
  };

  return {
    view,
    consent: model,
    organization: grant.organization,
    organizationId: chosen,
    isPersonal,
    grant,
    problem: view === CONSENT_VIEWS.failed ? answered : standing,
    originNotice: originNoticeOf(model),
    choose,
    allow: () => decide(CONSENT_DECISIONS.allow),
    cancel: () => decide(CONSENT_DECISIONS.deny),
  };
};
