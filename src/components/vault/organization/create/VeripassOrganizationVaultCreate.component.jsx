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

import { ACCESS_LEVELS, ACCESS_LEVEL_ORDER } from '../../shared/vault-flow';
import { ACCESS_OPTION_KINDS } from '../useOrganizationVaults.hook';

/**
 * The teams, the whole organization and the people that can get access, for an autocomplete. The
 * groups come first; `excludeKeys` leaves out what is already chosen or already has access.
 */
export function accessOptionsOf({
  teams = [],
  people = [],
  teamMembersOf,
  organizationSize = 0,
  copy,
  excludeKeys = [],
  onlyUserIds = null,
}) {
  const teamOptions = onlyUserIds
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
  const everyone = onlyUserIds
    ? []
    : [
        {
          key: 'organization',
          kind: ACCESS_OPTION_KINDS.organization,
          id: 'organization',
          label: copy.orgCreate.everyoneOption,
          sub: fill(copy.organization.people, { count: organizationSize }),
        },
      ];
  const allowed = onlyUserIds ? new Set(onlyUserIds) : null;
  const personOptions = people
    .filter((person) => !allowed || allowed.has(person.id))
    .map((person) => ({
      key: `person-${person.id}`,
      kind: ACCESS_OPTION_KINDS.person,
      id: person.id,
      label: person.name || person.email,
      sub: person.email,
      person,
    }));

  return [...teamOptions, ...everyone, ...personOptions].filter((option) => !excludeKeys.includes(option.key));
}

/** The levels of a shared vault, for an autocomplete: «Usar», «Usar y editar», «Administrar». */
export const levelOptionsOf = (copy) =>
  ACCESS_LEVEL_ORDER.map((level) => ({
    key: level,
    label: copy.organization.roles[level],
    hint: copy.organization.roleHints[level],
  }));

/** The level picker: an autocomplete of three, never typed. */
export const VaultLevelPicker = ({ value, label = '', ariaLabel = '', copy, colors, reason = '', isDense = false, onChange }) => {
  const options = levelOptionsOf(copy);
  const chosen = options.find((option) => option.key === value) || options[1];

  return (
    <Box title={reason || undefined} sx={{ width: '100%' }}>
      <PeopleAutocomplete
        label={label}
        ariaLabel={ariaLabel || label}
        options={options}
        value={chosen}
        disableClearable
        disabled={Boolean(reason)}
        isDense={isDense}
        getOptionLabel={(option) => option.label}
        isOptionEqualToValue={(option, current) => option.key === current.key}
        renderOption={({ key, ...itemProps }, option) => (
          <Box component="li" key={option.key} {...itemProps}>
            <Box className="veripass-d-flex veripass-flex-column">
              <Box component="span" sx={{ fontWeight: 600 }}>
                {option.label}
              </Box>
              <Box component="span" sx={{ fontSize: 13, color: colors.soft }}>
                {option.hint}
              </Box>
            </Box>
          </Box>
        )}
        onChange={(event, option) => option && onChange(option.key)}
        colors={colors}
        copy={copy}
      />
    </Box>
  );
};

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
 * «Create vault»: a name, what it is for, who has access (teams of Veripass, the whole organization or
 * people, in one autocomplete) and what they can do. The key is made on this device and delivered
 * sealed to each member; who has no vault in veripass.me yet gets it once she makes one.
 */
export const VeripassOrganizationVaultCreate = ({
  isOpen,
  teams,
  people,
  teamMembersOf,
  organizationSize = 0,
  copy,
  colors,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [chosen, setChosen] = useState([]);
  const [level, setLevel] = useState(ACCESS_LEVELS.edit);
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const options = useMemo(
    () =>
      accessOptionsOf({ teams, people, teamMembersOf, organizationSize, copy, excludeKeys: chosen.map((option) => option.key) }),
    [teams, people, teamMembersOf, organizationSize, copy, chosen],
  );
  const reason = name.trim() && chosen.length ? '' : copy.orgCreate.reason;
  const isTyped = Boolean(name || description || chosen.length);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setDescription('');
      setChosen([]);
      setLevel(ACCESS_LEVELS.edit);
      setFailure('');
    }
  }, [isOpen]);

  const onSubmit = async () => {
    if (reason || isBusy) {
      return;
    }

    setIsBusy(true);
    setFailure('');

    const answer = await onCreate({ name: name.trim(), description: description.trim(), options: chosen, level });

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
      bodyHeight={560}
      canClose={!isBusy}
      keepsTyped={isTyped}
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
      <PeopleField
        label={copy.orgCreate.purpose}
        value={description}
        isMultiline
        inputProps={{ maxLength: 500 }}
        onChange={(event) => setDescription(event.target.value)}
        colors={colors}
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
      <VaultLevelPicker label={copy.orgCreate.role} value={level} copy={copy} colors={colors} onChange={setLevel} />
      <AccessNotice tone="info">{copy.orgCreate.info}</AccessNotice>
      {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
    </PeopleDialog>
  );
};
