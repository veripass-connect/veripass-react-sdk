import { useState } from 'react';

import { COVER_IMAGES } from '@constants/cover-images';
import { PROFILE_PICTURES } from '@constants/profile-pictures';
import { ACTION_OUTCOMES, readActionAnswer } from '@components/security/account/shared/security-flow';
import { LOAD_STATES, SAVE_OUTCOMES, itemsOf, personNameOf, readSave } from '@components/user/user-management/shared/people-flow';
import {
  USER_EVENTS,
  createErrorsOf,
  createPayloadOf,
  emptyCreateDraft,
} from '@components/user/user-management/manager/user-manager-flow';

export const CREATE_WARNINGS = Object.freeze({
  email: 'emailFailed',
  membership: 'membershipFailed',
  role: 'roleFailed',
  team: 'teamFailed',
});

/**
 * Creating a person: their document, their name and how to reach them. An account that already
 * has that document is found and used as it is. A new account has no password: its owner gets
 * the link to create one. With an `organization`, the person is left as a member of it.
 *
 * @param {Object} args
 * @param {Object} args.services What `usePeopleServices` answers.
 * @param {{ id: string, name: string }} [args.organization] The organization the person is added to. Without it nobody is added anywhere.
 * @param {boolean} [args.sendsSignInEmail=true] Sends a new account the link to create its password.
 * @param {Function} [args.onEvent] Called with `{ action, namespace: 'veripass', payload, error }` (`USER_EVENTS.created`, `USER_EVENTS.createError`).
 *   `USER_EVENTS.created` also carries `warnings`: what could not be done after the account (`CREATE_WARNINGS`).
 * @param {Function} [args.onCreated] Called with the account once everything was done, and
 *   `{ warnings, isNew, failedTeams }`.
 */
export function useUserQuickCreate({ services, organization = null, sendsSignInEmail = true, onEvent = null, onCreated = null }) {
  const [draft, setDraft] = useState(emptyCreateDraft);
  const [errors, setErrors] = useState({});
  const [existing, setExisting] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [failure, setFailure] = useState('');
  const [warnings, setWarnings] = useState([]);

  const emit = (action, detail) => onEvent?.({ action, namespace: 'veripass', ...detail });

  const findExisting = async (document = draft.document) => {
    const search = String(document || '').trim();

    if (!search) {
      setExisting(null);
      return { state: LOAD_STATES.ready, account: null };
    }

    const answer = await services.userManagementService.getByParameters({ queryselector: 'primary-national-id', search });
    const items = itemsOf(answer);
    const account = items?.[0] || null;

    setExisting(account);

    return { state: items ? LOAD_STATES.ready : LOAD_STATES.failed, account };
  };

  const change = (changes) => {
    setDraft((current) => ({ ...current, ...changes }));
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in changes))));

    if ('document' in changes) {
      setExisting(null);
    }
  };

  const fail = (outcome, error) => {
    setIsSaving(false);
    setFailure(outcome);
    emit(USER_EVENTS.createError, { error });
  };

  /** The role of the organization the person is left with: it lives in an application, so they are entitled to it first. */
  const giveRole = async ({ account, role }) => {
    const scope = { user_id: account.id, app_id: role.appId, organization_id: organization.id };
    const entitlement = readSave(await services.applicationEntitlementService.create(scope));

    if (entitlement.outcome !== SAVE_OUTCOMES.done) {
      return false;
    }

    const given = readSave(
      await services.applicationRoleAssignmentService.create({ ...scope, role_id: role.roleId, role_slug: role.roleSlug }),
    );

    return given.outcome === SAVE_OUTCOMES.done;
  };

  /** The teams the person could not be added to. */
  const joinTeams = async ({ account, teams }) => {
    const answers = await Promise.all(
      teams.map((team) =>
        services.teamUserMembershipService.create({ user_id: account.id, team_id: team.id, organization_id: organization.id }),
      ),
    );

    return teams.filter((team, index) => readSave(answers[index]).outcome !== SAVE_OUTCOMES.done);
  };

  const afterAccount = async ({ account, isNew, role, teams }) => {
    const found = [];
    const failedTeams = [];
    const email = account?.profile?.primary_email_address || draft.email.trim();

    if (organization?.id && account?.id) {
      const membership = readSave(
        await services.organizationMembershipService.create({ user_id: account.id, organization_id: organization.id }),
      );

      if (membership.outcome !== SAVE_OUTCOMES.done) {
        found.push(CREATE_WARNINGS.membership);
      }

      // Without the membership a role or a team would hang from nothing: they are not tried.
      if (membership.outcome === SAVE_OUTCOMES.done && role && !(await giveRole({ account, role }))) {
        found.push(CREATE_WARNINGS.role);
      }

      if (membership.outcome === SAVE_OUTCOMES.done && teams.length) {
        failedTeams.push(...(await joinTeams({ account, teams })));
      }

      if (failedTeams.length) {
        found.push(CREATE_WARNINGS.team);
      }
    }

    if (isNew && sendsSignInEmail && email) {
      const sent = readActionAnswer(await services.authService.emailRecoverPassword({ email }));

      if (sent.outcome !== ACTION_OUTCOMES.done) {
        found.push(CREATE_WARNINGS.email);
      }
    }

    return { warnings: found, failedTeams };
  };

  /** What is wrong with what was written, once the document was looked up. Answers the account found, or `false`. */
  const check = async () => {
    setFailure('');

    if (!draft.document.trim()) {
      setErrors(createErrorsOf(draft));
      return false;
    }

    setIsChecking(true);

    const lookup = await findExisting();

    // A document that could not be looked up is not taken for a new person: that would make a second account.
    if (lookup.state === LOAD_STATES.failed) {
      setIsChecking(false);
      setFailure(SAVE_OUTCOMES.failed);
      return false;
    }

    const found = createErrorsOf(draft, { isExisting: Boolean(lookup.account) });

    setIsChecking(false);
    setErrors(found);

    return Object.keys(found).length ? false : lookup;
  };

  /**
   * Creates the person. `role` (`{ roleId, roleSlug, appId }`) and `teams` (`[{ id, name }]`) are
   * what they are left with in the organization; without an `organization` they are not used.
   */
  const submit = async ({ role = null, teams = [] } = {}) => {
    setWarnings([]);

    const lookup = await check();

    if (!lookup) {
      return;
    }

    setIsSaving(true);

    const answer = lookup.account
      ? { success: true, status: 200, result: lookup.account }
      : await services.userManagementService.create(
          createPayloadOf(draft, { profilePictures: PROFILE_PICTURES, coverImages: COVER_IMAGES }),
        );
    const read = readSave(answer);

    if (read.outcome !== SAVE_OUTCOMES.done || !answer.result) {
      fail(read.outcome === SAVE_OUTCOMES.done ? SAVE_OUTCOMES.failed : read.outcome, answer);
      return;
    }

    const isNew = !lookup.account;
    const after = await afterAccount({ account: answer.result, isNew, role, teams });

    setIsSaving(false);
    setWarnings(after.warnings);
    setDraft(emptyCreateDraft());
    setExisting(null);
    emit(USER_EVENTS.created, { payload: answer, warnings: after.warnings });
    onCreated?.(answer.result, { warnings: after.warnings, isNew, failedTeams: after.failedTeams });
  };

  return {
    draft,
    errors,
    existingName: existing ? personNameOf(existing.profile || {}) : '',
    isExisting: Boolean(existing),
    isSaving,
    isChecking,
    failure,
    warnings,
    change,
    findExisting,
    check,
    submit,
  };
}
