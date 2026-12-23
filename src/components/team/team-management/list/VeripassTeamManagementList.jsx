import React, { useMemo, useState } from 'react';
import { Box, InputAdornment } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice, AccessStack } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityFailure,
  SecurityHeading,
  SecurityRoot,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import {
  PEOPLE_NARROW,
  PeopleAvatar,
  PeopleButton,
  PeopleCard,
  PeopleEmpty,
  PeopleField,
  PeopleSkeleton,
  PeopleTable,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES, pluralOf } from '@components/user/user-management/shared/people-flow';
import { usePeopleLook, usePeopleServices, usePeopleSession } from '@components/user/user-management/shared/usePeopleBase.hook';

import { TEAM_EVENTS, TEAM_STATUSES, matchesTeam } from '../../shared/team-flow';
import { teamCopyOf } from '../../shared/team.copy';
import { useTeams } from '../../shared/useTeams.hook';
import { VeripassTeamCreateDialog } from '../create/VeripassTeamCreateDialog.component';
import { VeripassTeamRecordDialog, membersTextOf } from '../record/VeripassTeamRecordDialog.component';

const PAGE_WIDTH = 1076;
const SEARCH_WIDTH = 320;
const TABLE_TEMPLATE = '1.5fr 0.7fr 1fr 0.6fr 0.5fr 76px';
const NARROW_TEMPLATE = '1fr auto';
const LEADER_AVATAR = 22;

const softLine = (colors) => ({ fontSize: 12, lineHeight: '16px', color: colors.soft });

function cellsOf({ row, isReadOnly, accessState, look, onOpen }) {
  const { copy, colors } = look;
  const membersText = membersTextOf(row.memberCount, copy);
  const actionLabel = isReadOnly ? copy.list.viewLabel : copy.list.openLabel;

  return [
    <Box key="team" className="veripass-d-flex veripass-flex-column">
      <Box component="span" sx={{ fontWeight: 600 }}>
        {row.name}
      </Box>
      <Box component="span" sx={{ ...softLine(colors), [PEOPLE_NARROW]: { display: 'none' } }}>
        {row.description || copy.list.noDescription}
      </Box>
      <Box component="span" sx={{ ...softLine(colors), display: 'none', [PEOPLE_NARROW]: { display: 'inline' } }}>
        {membersText}
      </Box>
    </Box>,
    membersText,
    row.leader ? (
      <Box key="leader" component="span" className="veripass-d-flex veripass-align-items-center" sx={{ gap: '8px' }}>
        <PeopleAvatar name={row.leader.name} id={row.leader.id} src={row.leader.avatarUrl} size={LEADER_AVATAR} colors={colors} />
        {row.leader.name || copy.common.unknownPerson}
      </Box>
    ) : (
      <Box key="leader" component="span" sx={{ color: colors.soft }}>
        {copy.list.noLeader}
      </Box>
    ),
    <Box key="access" component="span" sx={{ color: row.roles.length ? colors.ink : colors.soft }}>
      {accessState === LOAD_STATES.ready &&
        pluralOf(row.roles.length, {
          none: copy.list.accessNone,
          one: copy.list.accessOne,
          many: fill(copy.list.accessMany, { count: row.roles.length }),
        })}
    </Box>,
    row.status === TEAM_STATUSES.active ? null : (
      <Box key="status" component="span" sx={softLine(colors)}>
        {copy.statuses[row.status] || row.status}
      </Box>
    ),
    <PeopleButton key="action" colors={colors} aria-label={fill(actionLabel, { team: row.name })} onClick={() => onOpen(row.id)}>
      {isReadOnly ? copy.common.view : copy.common.open}
    </PeopleButton>,
  ];
}

/**
 * The teams of an organization in one page: the list with its search and its count, the dialog
 * that creates a team and the record of each one (its members and its data). Who cannot manage
 * teams sees everything, with each action in its place saying why it cannot be used.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme: { brandPrimary, brandPrimaryForeground, linkColor }, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {boolean} [props.readOnly=false] Who looks cannot create or change teams.
 * @param {boolean} [props.readOnlyAccess] Who looks cannot manage members, so cannot change the roles a team gives.
 *   By default, the same as `readOnly`.
 * @param {{ id: string, name: string }} [props.organization] The organization whose teams are shown. By default, the one of the session.
 * @param {boolean} [props.isFramed=true] Draws the page behind the list. False when the host already has one.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onEvent] Called with `{ action, namespace: 'veripass', payload }` after every change (`TEAM_EVENTS`).
 */
export const VeripassTeamManagementList = ({
  ui = null,
  locale = 'en',
  readOnly = false,
  readOnlyAccess = readOnly,
  organization: givenOrganization = null,
  isFramed = true,
  services: givenServices = null,
  apiKey = '',
  environment = undefined,
  onEvent = null,
}) => {
  // -----------------------------------------------------
  // 1. Hooks
  // -----------------------------------------------------
  const look = usePeopleLook({ ui, locale, copyOf: teamCopyOf });
  const services = usePeopleServices({ services: givenServices, apiKey, environment });
  const { organization } = usePeopleSession({ organization: givenOrganization });
  const teams = useTeams({ services, organizationId: organization.id, locale });

  // -----------------------------------------------------
  // 2. UI States
  // -----------------------------------------------------
  const [search, setSearch] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [openTeamId, setOpenTeamId] = useState(null);
  const [notice, setNotice] = useState('');

  // -----------------------------------------------------
  // 3. Configs / Constants
  // -----------------------------------------------------
  const { copy, colors } = look;
  const isReady = teams.state === LOAD_STATES.ready;
  const shown = useMemo(() => teams.rows.filter((row) => matchesTeam(row, search)), [teams.rows, search]);
  const openTeam = teams.rows.find((row) => row.id === openTeamId) || null;
  const total = teams.rows.length;
  const countText =
    shown.length < total
      ? fill(copy.list.countOf, { shown: shown.length, count: total })
      : total === 1
        ? copy.list.countOne
        : fill(copy.list.countMany, { count: total });
  const createReason = readOnly ? copy.list.readOnlyReason : isReady ? '' : copy.list.loading;
  const lead = organization.name ? fill(copy.list.lead, { organization: organization.name }) : copy.list.leadNoOrganization;

  // -----------------------------------------------------
  // 4. Component Functions
  // -----------------------------------------------------
  const announce = (action, payload) => onEvent?.({ action, namespace: 'veripass', payload });

  const teamOnCreated = ({ team, failedMembers }) => {
    setIsCreating(false);
    setNotice(failedMembers ? fill(copy.create.partial, { count: failedMembers }) : '');
    announce(TEAM_EVENTS.created, team);
  };

  const createButton = (sx) => (
    <PeopleButton
      colors={colors}
      kind="main"
      reason={createReason}
      lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
      onClick={() => setIsCreating(true)}
      sx={sx}
    >
      {copy.list.create}
    </PeopleButton>
  );

  // -----------------------------------------------------
  // 5. Render
  // -----------------------------------------------------
  const body = {
    [LOAD_STATES.loading]: () => <PeopleSkeleton label={copy.list.loading} colors={colors} />,
    [LOAD_STATES.failed]: () => (
      <SecurityFailure message={copy.list.failed} retryLabel={copy.common.retry} onRetry={teams.reload} colors={colors} />
    ),
    [LOAD_STATES.refused]: () => <PeopleEmpty icon={BlockOutlinedIcon} text={copy.list.refused} colors={colors} tone="block" />,
    [LOAD_STATES.missing]: () => <PeopleEmpty icon={GroupsOutlinedIcon} text={copy.list.noOrganization} colors={colors} />,
    [LOAD_STATES.ready]: () => {
      if (!total) {
        return (
          <PeopleEmpty
            icon={GroupsOutlinedIcon}
            title={copy.list.emptyTitle}
            text={copy.list.emptyText}
            colors={colors}
            action={createButton({ marginTop: '6px' })}
          />
        );
      }

      if (!shown.length) {
        return (
          <Box component="p" role="status" sx={{ margin: 0, padding: '14px 10px', fontSize: 13, color: colors.soft }}>
            {fill(copy.list.noMatches, { search: search.trim() })}
          </Box>
        );
      }

      return (
        <PeopleTable
          label={copy.list.table}
          template={TABLE_TEMPLATE}
          narrowTemplate={NARROW_TEMPLATE}
          colors={colors}
          columns={[
            { key: 'team', title: copy.list.columnTeam },
            { key: 'members', title: copy.list.columnMembers, isHiddenNarrow: true },
            { key: 'leader', title: copy.list.columnLeader, isHiddenNarrow: true },
            { key: 'access', title: copy.list.columnAccess, isHiddenNarrow: true },
            { key: 'status', hiddenTitle: copy.record.columnStatus, isHiddenNarrow: true },
            { key: 'action', hiddenTitle: copy.record.columnAction },
          ]}
          rows={shown.map((row) => ({
            key: row.id,
            cells: cellsOf({ row, isReadOnly: readOnly, accessState: teams.accessState, look, onOpen: setOpenTeamId }),
          }))}
        />
      );
    },
  }[teams.state];

  return (
    <SecurityRoot colors={colors} padded={isFramed}>
      <AccessStack gap={12} style={{ maxWidth: PAGE_WIDTH }}>
        <SecurityHeading
          title={copy.list.title}
          lead={lead}
          leadShort={organization.name ? fill(copy.list.leadShort, { organization: organization.name }) : ''}
          colors={colors}
        />
        {readOnly && <AccessNotice tone="info">{copy.list.readOnly}</AccessNotice>}
        {notice && <AccessNotice tone="warn">{notice}</AccessNotice>}
        <PeopleCard colors={colors} aria-label={copy.list.table}>
          <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '10px' }}>
            <PeopleField
              isDense
              placeholder={copy.list.search}
              value={search}
              colors={colors}
              inputProps={{ 'aria-label': copy.list.search }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon sx={{ fontSize: 16, color: colors.soft }} />
                  </InputAdornment>
                ),
              }}
              onChange={(event) => setSearch(event.target.value)}
              sx={{ maxWidth: SEARCH_WIDTH, [PEOPLE_NARROW]: { maxWidth: 'none' } }}
            />
            {isReady && total > 0 && (
              <Box component="span" role="status" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
                {countText}
              </Box>
            )}
            <Box sx={{ marginLeft: 'auto', [PEOPLE_NARROW]: { display: 'none' } }}>{createButton()}</Box>
          </Box>
          {body()}
          <Box sx={{ display: 'none', [PEOPLE_NARROW]: { display: 'block' } }}>{createButton({ width: '100%' })}</Box>
        </PeopleCard>
      </AccessStack>
      <VeripassTeamCreateDialog
        isOpen={isCreating}
        teams={teams}
        organization={organization}
        look={look}
        onClose={() => setIsCreating(false)}
        onCreated={teamOnCreated}
      />
      <VeripassTeamRecordDialog
        team={openTeam}
        teams={teams}
        organization={organization}
        isReadOnly={readOnly}
        isAccessReadOnly={readOnlyAccess}
        look={look}
        onClose={() => setOpenTeamId(null)}
        announce={announce}
      />
    </SecurityRoot>
  );
};
