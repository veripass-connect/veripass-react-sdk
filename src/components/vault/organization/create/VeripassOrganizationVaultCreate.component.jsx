import React, { useEffect, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  PeopleAutocomplete,
  PeopleButton,
  PeopleDialog,
  PeopleField,
  PeoplePerson,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

export const ACCESS_OPTION_KINDS = Object.freeze({ team: 'team', person: 'person' });

/**
 * The teams and the people that can get access, for an autocomplete. A team vault takes only people of
 * its team, so once a team is chosen only its members are offered.
 */
export function accessOptionsOf({ teams = [], people = [], teamMembersOf, copy, excludeIds = [], teamId = '' }) {
  const teamOptions = teamId
    ? []
    : teams.map((team) => {
        const count = teamMembersOf(team.id).length;

        return {
          key: `team-${team.id}`,
          kind: ACCESS_OPTION_KINDS.team,
          id: team.id,
          label: team.name,
          sub: fill(count === 1 ? copy.orgCreate.teamOptionOne : copy.orgCreate.teamOption, { count }),
        };
      });
  const allowed = teamId ? new Set(teamMembersOf(teamId)) : null;
  const personOptions = people
    .filter((person) => !excludeIds.includes(person.id) && (!allowed || allowed.has(person.id)))
    .map((person) => ({
      key: `person-${person.id}`,
      kind: ACCESS_OPTION_KINDS.person,
      id: person.id,
      label: person.name || person.email,
      sub: person.email,
      person,
    }));

  return [...teamOptions, ...personOptions];
}

/** An option of the access autocomplete. `itemProps` are the ones MUI gives, without its `key`. */
export const AccessOption = ({ option, colors, itemProps }) => (
  <Box component="li" {...itemProps}>
    {option.person ? (
      <PeoplePerson person={option.person} size={28} colors={colors} />
    ) : (
      <Box className="veripass-d-flex veripass-flex-column">
        <Box component="span" sx={{ fontWeight: 600 }}>
          {option.label}
        </Box>
        <Box component="span" sx={{ fontSize: 13, color: colors.soft }}>
          {option.sub}
        </Box>
      </Box>
    )}
  </Box>
);

/**
 * «Create vault»: a name and who has access, one team or people of the organization. The key is made
 * on this device and delivered sealed to each member.
 */
export const VeripassOrganizationVaultCreate = ({ isOpen, teams, people, teamMembersOf, copy, colors, onClose, onCreate }) => {
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState([]);
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const team = chosen.find((option) => option.kind === ACCESS_OPTION_KINDS.team) || null;
  const options = useMemo(
    () =>
      accessOptionsOf({
        teams,
        people,
        teamMembersOf,
        copy,
        teamId: team?.id || '',
        excludeIds: chosen.map((option) => option.id),
      }),
    [teams, people, teamMembersOf, copy, team, chosen],
  );
  const reason = name.trim() && chosen.length ? '' : copy.orgCreate.reason;

  useEffect(() => {
    if (isOpen) {
      setName('');
      setChosen([]);
      setFailure('');
    }
  }, [isOpen]);

  const onSubmit = async () => {
    if (reason || isBusy) {
      return;
    }

    setIsBusy(true);
    setFailure('');

    const answer = await onCreate({
      name: name.trim(),
      teamId: team?.id || '',
      userIds: chosen.filter((option) => option.kind === ACCESS_OPTION_KINDS.person).map((option) => option.id),
    });

    setIsBusy(false);

    if (answer.isCancelled) {
      return;
    }

    if (!answer.ok) {
      setFailure(copy.orgCreate.failed);
      return;
    }

    onClose(answer, name.trim());
  };

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={copy.orgCreate.title}
      icon={LockOutlinedIcon}
      width="min(760px, 94vw)"
      bodyHeight={420}
      canClose={!isBusy}
      keepsTyped
      colors={colors}
      copy={copy}
      onClose={() => onClose(null)}
      onSubmit={onSubmit}
      actions={
        <>
          <PeopleButton colors={colors} onClick={() => onClose(null)} disabled={isBusy}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton kind="main" type="submit" colors={colors} isBusy={isBusy} reason={reason}>
            {copy.orgCreate.create}
          </PeopleButton>
        </>
      }
    >
      <PeopleField
        label={copy.orgCreate.name}
        value={name}
        onChange={(event) => setName(event.target.value)}
        colors={colors}
        autoFocus
      />
      <PeopleAutocomplete
        multiple
        label={copy.orgCreate.who}
        placeholder={copy.orgCreate.whoPlaceholder}
        options={options}
        value={chosen}
        filterSelectedOptions
        getOptionLabel={(option) => option.label}
        isOptionEqualToValue={(option, value) => option.key === value.key}
        renderOption={({ key, ...itemProps }, option) => (
          <AccessOption key={option.key} itemProps={itemProps} option={option} colors={colors} />
        )}
        onChange={(event, value) => setChosen(value)}
        colors={colors}
        copy={copy}
      />
      {team && <AccessNotice tone="info">{fill(copy.record.onlyTeam, { team: team.label })}</AccessNotice>}
      <AccessNotice tone="info">{copy.orgCreate.info}</AccessNotice>
      {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
    </PeopleDialog>
  );
};
