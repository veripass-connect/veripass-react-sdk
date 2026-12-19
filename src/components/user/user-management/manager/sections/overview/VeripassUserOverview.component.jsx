import React from 'react';
import { Box } from '@mui/material';

import { fill } from '@components/auth/access/shared/access.copy';

import {
  PEOPLE_NARROW,
  PeopleButton,
  PeopleCard,
  PeopleLink,
  PeopleSmallTitle,
} from '../../../shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES, VERIFICATION_LEVELS, namesPhraseOf, pluralOf } from '../../../shared/people-flow';
import { NAVIGATION_TARGETS, USER_SECTIONS } from '../../user-manager-flow';
import { roleTextOf } from '../access/VeripassUserAccessDialogs.component';
import { whenTextOf } from '../activity/VeripassUserActivity.component';
import { useUserOverview } from './useUserOverview.hook';

const LEVEL_TEXT = Object.freeze({
  [VERIFICATION_LEVELS.verified]: 'verified',
  [VERIFICATION_LEVELS.identified]: 'identified',
  [VERIFICATION_LEVELS.none]: 'notVerified',
});

const accessLinesOf = ({ organizations, session, copy }) => {
  const first = organizations.find((organization) => organization.id === session.organization.id) || organizations[0];
  const count = pluralOf(organizations.length, {
    none: copy.overview.organizationsNone,
    one: copy.overview.organizationsOne,
    many: fill(copy.overview.organizationsMany, { count: organizations.length }),
  });

  if (!first?.roles.length) {
    return [count];
  }

  const roles = [...new Set(first.roles.map((role) => roleTextOf(role, null, copy)).filter(Boolean))].join(', ');

  // A role nobody could name is not announced with an empty name.
  if (!roles) {
    return [count];
  }

  return [`${count} ${fill(copy.overview.rolesIn, { organization: first.name || copy.access.nameless, roles })}`];
};

const securityLinesOf = ({ value, account, copy }) => {
  if (!account.isOwn) {
    return [fill(copy.overview.securityOther, { name: account.firstName || account.name || copy.shell.nameless })];
  }

  const passkeys = pluralOf(value.passkeyCount, {
    none: copy.overview.passkeysNone,
    one: copy.overview.passkeysOne,
    many: fill(copy.overview.passkeysMany, { count: value.passkeyCount }),
  });

  return [`${value.isTwoStepOn ? copy.overview.twoStepOn : copy.overview.twoStepOff} ${passkeys}`];
};

const contractLinesOf = ({ value, account, copy }) => {
  if (!account.isOwn) {
    return [copy.overview.contractsOther];
  }

  return [
    pluralOf(value.pendingCount, {
      none: copy.overview.contractsNone,
      one: copy.overview.contractsPendingOne,
      many: fill(copy.overview.contractsPendingMany, { count: value.pendingCount }),
    }),
  ];
};

const activityLinesOf = (last, look) => {
  const { copy } = look;

  if (!last) {
    return [copy.overview.activityNone];
  }

  return [fill(copy.overview.activityLast, { what: last.what || copy.activity.unnamed, when: whenTextOf(last.at, look) })];
};

/** The sentences of a tile: what it read, or that it is still reading, or that it could not. */
const linesOf = (read, { ready, refused, copy }) => {
  if (read.state === LOAD_STATES.loading) {
    return [copy.overview.loading];
  }

  if (read.state === LOAD_STATES.refused && refused) {
    return [refused];
  }

  return read.state === LOAD_STATES.ready ? ready() : [copy.overview.unavailable];
};

const Tile = ({ title, lines, section, onSection, look }) => {
  const { copy, colors } = look;

  return (
    <PeopleCard colors={colors} aria-label={title} sx={{ gap: '8px', padding: '16px' }}>
      <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '12px' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <PeopleSmallTitle colors={colors}>{title}</PeopleSmallTitle>
        </Box>
        <PeopleLink
          colors={colors}
          href={`#${section}`}
          aria-label={fill(copy.overview.viewLabel, { section: title })}
          onClick={() => onSection(section)}
        >
          {copy.common.view}
        </PeopleLink>
      </Box>
      <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '2px' }}>
        {lines.map((line) => (
          <Box key={line} component="p" sx={{ margin: 0, fontSize: 14, lineHeight: '20px', color: colors.ink }}>
            {line}
          </Box>
        ))}
      </Box>
    </PeopleCard>
  );
};

/**
 * Section "Overview" of an account: one sentence or two about each of its sections and the way
 * to it. It only informs; nothing is changed here. The pages of the host are offered only when
 * the host gave a way to open them.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {Object} props.services What `usePeopleServices` answers.
 * @param {Object} props.host What the host handed the manager.
 * @param {{ organization: { id: string } }} props.session Who looks and from which organization.
 * @param {Function} props.onSection Called with the section to go to.
 * @param {Function} [props.onNavigate] The host's way to its own pages.
 * @param {string} props.userId
 */
export const VeripassUserOverview = ({ account, services, host, session, look, onSection, onNavigate = null, userId }) => {
  const { copy, colors, locale } = look;
  const overview = useUserOverview({ services, account, host, locale });
  const tiles = [
    {
      section: USER_SECTIONS.accessMap,
      lines: linesOf(overview.access, {
        copy,
        refused: copy.access.refused,
        ready: () => accessLinesOf({ organizations: overview.access.value, session, copy }),
      }),
    },
    {
      section: USER_SECTIONS.security,
      lines: linesOf(overview.security, {
        copy,
        ready: () => securityLinesOf({ value: overview.security.value, account, copy }),
      }),
    },
    { section: USER_SECTIONS.biometrics, lines: [copy.overview[LEVEL_TEXT[account.level]]] },
    {
      section: USER_SECTIONS.accessMap,
      key: 'teams',
      title: copy.overview.teamsTitle,
      lines: linesOf(overview.teams, {
        copy,
        refused: copy.overview.teamsRefused,
        ready: () => [
          overview.teams.value.names.length ? `${namesPhraseOf(overview.teams.value.names, locale)}.` : copy.overview.teamsNone,
        ],
      }),
    },
    {
      section: USER_SECTIONS.contracts,
      lines: linesOf(overview.contracts, {
        copy,
        ready: () => contractLinesOf({ value: overview.contracts.value, account, copy }),
      }),
    },
    {
      section: USER_SECTIONS.logs,
      lines: linesOf(overview.activity, {
        copy,
        refused: copy.overview.activityRefused,
        ready: () => activityLinesOf(overview.activity.value, look),
      }),
    },
  ];

  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '14px',
          [PEOPLE_NARROW]: { gridTemplateColumns: '1fr' },
        }}
      >
        {tiles.map((tile) => (
          <Tile
            key={tile.key || tile.section}
            title={tile.title || copy.sections[tile.section]}
            lines={tile.lines}
            section={tile.section}
            onSection={onSection}
            look={look}
          />
        ))}
      </Box>
      {onNavigate && (
        <PeopleCard colors={colors} aria-label={copy.overview.hostTitle} sx={{ gap: '10px', padding: '16px' }}>
          <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '2px' }}>
            <PeopleSmallTitle colors={colors}>{copy.overview.hostTitle}</PeopleSmallTitle>
            <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft }}>
              {copy.overview.hostLead}
            </Box>
          </Box>
          <Box className="veripass-d-flex veripass-flex-wrap" sx={{ gap: '10px' }}>
            <PeopleButton colors={colors} onClick={() => onNavigate(NAVIGATION_TARGETS.organizations, userId)}>
              {copy.overview.organizations}
            </PeopleButton>
            <PeopleButton colors={colors} onClick={() => onNavigate(NAVIGATION_TARGETS.devices, userId)}>
              {copy.overview.devices}
            </PeopleButton>
          </Box>
        </PeopleCard>
      )}
    </>
  );
};
