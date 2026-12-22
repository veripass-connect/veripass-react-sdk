import React, { useCallback, useEffect, useRef, useState } from 'react';

import { fill } from '@components/auth/access/shared/access.copy';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import { whenTextOf } from '@components/security/account/sessions/VeripassSecuritySessions.component';
import { VeripassSecurityProof } from '@components/security/account/proof/VeripassSecurityProof.component';
import { LIST_STATES } from '@components/security/account/shared/security-flow';
import { useSecurityBase } from '@components/security/account/shared/useSecurityBase.hook';

import { readPersonSessions } from '../shared/organization-security-flow';
import { organizationSecurityCopyOf } from '../shared/organization-security.copy';
import { useOrganizationSecurityServices } from '../shared/useOrganizationSecurityServices.hook';
import { OrganizationPersonSessionsDialog } from './VeripassOrganizationMemberSessions.component';
import { useMemberSessionDialog } from './useOrganizationMemberSessions.hook';

const STATUS_FORBIDDEN = 403;
const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);

function summaryOf({ overview, texts, copy, locale }) {
  if (overview.state === LIST_STATES.loading) {
    return '';
  }

  if (overview.isForbidden) {
    return texts.forbidden;
  }

  if (overview.state === LIST_STATES.failed) {
    return copy.common.loadFailed;
  }

  if (!overview.sessions.length) {
    return texts.personSummaryNone;
  }

  const [latest] = overview.sessions;
  const used = latest.isActiveNow
    ? texts.activeNow
    : fill(texts.lastUsed, { when: whenTextOf(latest.lastSeenAt, { copy, locale }) });
  const count = overview.sessions.length;

  return fill(texts.personSummary, {
    sessions: count === 1 ? texts.sessionsOne : fill(texts.sessionsMany, { count }),
    used: lowerFirst(used),
  });
}

/**
 * The sessions one person has open in an organization, for the screen of their account: a sentence
 * that says how many there are and when the last was used, and the dialog that lists and closes them.
 * It draws nothing but the dialogs: the host draws the row through `children`.
 *
 * @component
 * @param {Object} props
 * @param {string} props.organizationId The organization of who looks.
 * @param {string} [props.organizationName] Its name, for the sentences.
 * @param {{ id: string, name: string, email: string }} props.person Whose sessions they are.
 * @param {Function} props.children `({ title, summary, open, reason, state })`: `reason` says why the sessions cannot be opened, or ''.
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onClosed] Called with `{ userId, closed }` after sessions are closed.
 */
export const VeripassPersonOpenSessions = ({
  organizationId,
  organizationName = '',
  person,
  children,
  ui = null,
  locale = 'en',
  services = null,
  apiKey = '',
  environment = undefined,
  onClosed = null,
}) => {
  const copy = React.useMemo(() => organizationSecurityCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = React.useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const texts = copy.organization.sessions;
  const base = useSecurityBase({ services, apiKey, environment });
  const own = useOrganizationSecurityServices({ services, apiKey, environment });
  const [overview, setOverview] = useState({ state: LIST_STATES.loading, sessions: [], isForbidden: false });
  const asked = useRef(0);

  const reload = useCallback(async () => {
    const ticket = (asked.current += 1);

    if (!organizationId || !person?.id) {
      setOverview({ state: LIST_STATES.ready, sessions: [], isForbidden: false });
      return;
    }

    const answer = await own.memberSessionService.get({
      queryselector: 'user-id',
      search: person.id,
      organization_id: organizationId,
    });
    const read = readPersonSessions(answer);

    if (ticket !== asked.current) {
      return;
    }

    setOverview({
      state: read.ok ? LIST_STATES.ready : LIST_STATES.failed,
      sessions: read.sessions,
      isForbidden: Number(answer?.status) === STATUS_FORBIDDEN,
    });
  }, [own, organizationId, person?.id]);

  useEffect(() => {
    reload();
  }, [reload]);

  const dialog = useMemberSessionDialog({
    services: own,
    guard: base.guard,
    organizationId,
    onClosedOne: () => {
      reload();
      onClosed?.({ userId: person.id, closed: 1 });
    },
    onClosedAll: ({ closed }) => {
      reload();
      onClosed?.({ userId: person.id, closed });
    },
  });
  const reason =
    (overview.isForbidden && texts.forbidden) ||
    (overview.state === LIST_STATES.ready && !overview.sessions.length && texts.personSummaryNone) ||
    '';

  return (
    <>
      {children({
        title: organizationName ? fill(texts.inOrganization, { organization: organizationName }) : texts.title,
        summary: summaryOf({ overview, texts, copy, locale }),
        open: () => dialog.open(person),
        reason,
        state: overview.state,
        see: texts.see,
        group: texts.groupWhere,
      })}
      <OrganizationPersonSessionsDialog
        dialog={dialog}
        organizationName={organizationName}
        copy={copy}
        colors={colors}
        locale={locale}
      />
      {base.proofDialog && <VeripassSecurityProof proof={base.proofDialog} copy={copy} colors={colors} />}
    </>
  );
};
