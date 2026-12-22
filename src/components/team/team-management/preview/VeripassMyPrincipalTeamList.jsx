import React, { useEffect, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import {
  SecurityFailure,
  SecurityLoading,
  SecurityRoot,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { PoweredBy } from '@components/shared/PoweredBy/PoweredBy.component';
import {
  PeopleAutocomplete,
  PeopleCard,
  PeopleEmpty,
  PeopleLink,
  PeoplePerson,
  PeopleSmallTitle,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES } from '@components/user/user-management/shared/people-flow';
import { usePeopleLook, usePeopleServices, usePeopleSession } from '@components/user/user-management/shared/usePeopleBase.hook';

import { MY_TEAM_SHOWN, TEAM_ROLES, myTeamsOf } from '../../shared/team-flow';
import { teamCopyOf } from '../../shared/team.copy';
import { useTeams } from '../../shared/useTeams.hook';

const CARD_WIDTH = 400;

const TeamMembers = ({ team, look }) => {
  const { copy, colors } = look;
  const [isAll, setIsAll] = useState(false);
  const shown = isAll ? team.members : team.members.slice(0, MY_TEAM_SHOWN);

  useEffect(() => setIsAll(false), [team.id]);

  return (
    <>
      <Box component="ul" className="veripass-d-flex veripass-flex-column" sx={{ gap: '12px', margin: 0, padding: 0 }}>
        {shown.map((member) => (
          <Box
            key={member.membershipId}
            component="li"
            className="veripass-d-flex veripass-align-items-center"
            sx={{ gap: '10px', listStyle: 'none' }}
          >
            <PeoplePerson person={member.person} fallbackName={copy.common.unknownPerson} colors={colors} />
            {member.role === TEAM_ROLES.lead && (
              <Box component="span" sx={{ flex: 'none', fontSize: 13, lineHeight: '18px', color: colors.soft }}>
                {copy.roles.lead}
              </Box>
            )}
          </Box>
        ))}
      </Box>
      {team.members.length > MY_TEAM_SHOWN && (
        <PeopleLink colors={colors} onClick={() => setIsAll((all) => !all)} aria-expanded={isAll}>
          {isAll ? copy.myTeam.seeLess : fill(copy.myTeam.seeAll, { count: team.members.length })}
        </PeopleLink>
      )}
    </>
  );
};

/**
 * "My team": the team of the signed-in person and who is in it, in a card. A person in several
 * teams picks which one to see; a person in none is told who can add them.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy, showLogo }`. `showLogo` draws "Powered by Veripass" under the card.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {{ id: string, name: string }} [props.organization] By default, the organization of the session.
 * @param {{ ids: Array<string> }} [props.viewer] By default, the person of the session.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 */
export const VeripassMyPrincipalTeamList = ({
  ui = null,
  locale = 'en',
  organization: givenOrganization = null,
  viewer = null,
  services: givenServices = null,
  apiKey = '',
  environment = undefined,
}) => {
  const look = usePeopleLook({ ui, locale, copyOf: teamCopyOf });
  const services = usePeopleServices({ services: givenServices, apiKey, environment });
  const session = usePeopleSession({ organization: givenOrganization, viewer });
  const teams = useTeams({ services, organizationId: session.organization.id, locale });
  const [pickedId, setPickedId] = useState(null);
  const { copy, colors } = look;

  const mine = useMemo(() => myTeamsOf({ rows: teams.rows, personIds: session.personIds }), [teams.rows, session.personIds]);
  const team = mine.find((row) => row.id === pickedId) || mine[0] || null;
  const hasNoTeam = teams.state === LOAD_STATES.missing || (teams.state === LOAD_STATES.ready && !team);

  return (
    <SecurityRoot colors={colors} sx={{ maxWidth: CARD_WIDTH }}>
      <PeopleCard colors={colors} aria-label={copy.myTeam.title}>
        <PeopleSmallTitle colors={colors}>{copy.myTeam.title}</PeopleSmallTitle>
        {teams.state === LOAD_STATES.loading && <SecurityLoading label={copy.myTeam.loading} colors={colors} rows={3} />}
        {[LOAD_STATES.failed, LOAD_STATES.refused].includes(teams.state) && (
          <SecurityFailure message={copy.myTeam.failed} retryLabel={copy.common.retry} onRetry={teams.reload} colors={colors} />
        )}
        {hasNoTeam && <PeopleEmpty icon={GroupsOutlinedIcon} text={copy.myTeam.empty} colors={colors} />}
        {teams.state === LOAD_STATES.ready && team && (
          <>
            {mine.length > 1 ? (
              <PeopleAutocomplete
                isDense
                disableClearable
                ariaLabel={copy.myTeam.team}
                options={mine}
                value={team}
                colors={colors}
                copy={copy}
                getOptionLabel={(row) => row.name}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                onChange={(event, row) => setPickedId(row.id)}
              />
            ) : (
              <Box component="p" sx={{ margin: 0, fontSize: 16, lineHeight: '22px', fontWeight: 700, color: colors.ink }}>
                {team.name}
              </Box>
            )}
            <TeamMembers team={team} look={look} />
          </>
        )}
      </PeopleCard>
      {ui?.showLogo && <PoweredBy />}
    </SecurityRoot>
  );
};
