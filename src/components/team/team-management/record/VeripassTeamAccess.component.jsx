import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box } from '@mui/material';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import VpnKeyOutlinedIcon from '@mui/icons-material/VpnKeyOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { scopeTextOf } from '@components/user/user-management/manager/sections/access/VeripassUserAccessDialogs.component';
import { userManagerCopyOf } from '@components/user/user-management/manager/user-manager.copy';
import {
  PEOPLE_DIALOG_NARROW,
  PeopleAutocomplete,
  PeopleButton,
  PeopleEmpty,
  PeopleLink,
  PeopleSkeleton,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES, SAVE_OUTCOMES, matchesText, pluralOf } from '@components/user/user-management/shared/people-flow';

import { TEAM_EVENTS, givenTextOf } from '../../shared/team-flow';

/** The texts of the roles (their names in the language of the screen, where they reach, what they allow). */
export function useTeamRoleTexts(look) {
  const roleCopy = useMemo(() => userManagerCopyOf({ locale: look.locale }), [look.locale]);

  return useMemo(() => {
    // The roles every organization is born with are named in the language of the screen.
    const nameOf = (role) => roleCopy.access.builtInRoles[role.roleSlug] || role.name;

    return {
      nameOf,
      whereOf: (role) => scopeTextOf(role.scope, roleCopy),
      permissionOf: (name, titles) => roleCopy.permissions[name] || titles[name]?.title || name,
      givenOf: (roles) =>
        givenTextOf({
          roles,
          nameOf,
          inApplication: look.copy.access.roleIn,
          and: look.copy.common.and,
        }),
    };
  }, [roleCopy, look.copy]);
}

const Allows = ({ role, loadPermissions, texts, look }) => {
  const { copy, colors } = look;
  const [read, setRead] = useState({ state: LOAD_STATES.loading, names: [], titles: {} });
  const loader = useRef(loadPermissions);

  loader.current = loadPermissions;

  useEffect(() => {
    let isAlive = true;

    loader.current({ roleId: role.roleId, slug: role.roleSlug }).then((next) => isAlive && setRead(next));

    return () => {
      isAlive = false;
    };
  }, [role.roleId, role.roleSlug]);

  return (
    <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px', padding: '0 12px 6px' }}>
      {read.state === LOAD_STATES.loading && (
        <PeopleSkeleton label={copy.access.allowsLoading} rows={1} height={22} colors={colors} />
      )}
      {read.state !== LOAD_STATES.loading && (
        <Box component="p" role="status" sx={{ margin: 0, fontSize: 14, lineHeight: '22px', color: colors.ink }}>
          {read.state === LOAD_STATES.refused && copy.access.allowsRefused}
          {read.state === LOAD_STATES.failed && copy.access.allowsFailed}
          {read.state === LOAD_STATES.ready && !read.names.length && copy.access.allowsNone}
          {read.state === LOAD_STATES.ready &&
            read.names.length > 0 &&
            `${read.names.map((name) => texts.permissionOf(name, read.titles)).join(', ')}.`}
        </Box>
      )}
      <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft }}>
        {copy.access.allowsNote}
      </Box>
    </Box>
  );
};

const RoleRow = ({ role, isOpen, isReadOnly, isBusy, texts, loadPermissions, look, onToggle, onRemove }) => {
  const { copy, colors } = look;
  const name = texts.nameOf(role);

  return (
    <Box component="li" className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px', listStyle: 'none' }}>
      <Box
        className="veripass-d-flex veripass-align-items-center"
        sx={{
          gap: '12px',
          padding: '10px 12px',
          borderRadius: '8px',
          backgroundColor: colors.subtle,
          // On a phone the role takes the first line; its actions go under it.
          [PEOPLE_DIALOG_NARROW]: { flexWrap: 'wrap', '& > div:first-of-type': { flexBasis: '100%' } },
        }}
      >
        <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
          <Box component="span" sx={{ fontSize: 15, lineHeight: '20px', fontWeight: 600, color: colors.ink }}>
            {name}
          </Box>
          <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
            {texts.whereOf(role)}
          </Box>
        </Box>
        <PeopleLink
          colors={colors}
          aria-expanded={isOpen}
          aria-label={fill(isOpen ? copy.access.hideLabel : copy.access.whatAllowsLabel, { role: name })}
          onClick={() => onToggle(role.id)}
        >
          {isOpen ? copy.common.hide : copy.access.whatAllows}
        </PeopleLink>
        <PeopleButton
          colors={colors}
          kind="danger"
          aria-label={fill(copy.access.removeLabel, { role: name })}
          reason={isReadOnly ? copy.access.readOnlyReason : ''}
          disabled={isBusy}
          onClick={() => onRemove(role)}
        >
          {copy.common.remove}
        </PeopleButton>
      </Box>
      {isOpen && <Allows role={role} loadPermissions={loadPermissions} texts={texts} look={look} />}
    </Box>
  );
};

/**
 * Tab "Access" of a team: the roles it gives to its members. A role is added from a list of the
 * roles of the organization, what it allows opens in its place, and removing one asks first.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.team The row of `useTeams`.
 * @param {Object} props.teams What `useTeams` answers.
 * @param {{ id: string, name: string }} props.organization
 * @param {boolean} props.isReadOnly Who looks cannot manage members: every action keeps its place and says why.
 * @param {{ copy: Object, colors: Object, locale: string }} props.look
 * @param {Object} props.texts What `useTeamRoleTexts` answers.
 * @param {Function} props.announce Called with `(event, payload)` after a role is given.
 * @param {Function} props.onRemove Called with the role to remove: the dialog asks first.
 */
export const VeripassTeamAccess = ({ team, teams, organization, isReadOnly, look, texts, announce, onRemove }) => {
  const { copy, colors } = look;
  const [picked, setPicked] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const options = useMemo(() => teams.roleOptionsOf(team.roles), [teams, team.roles]);
  const organizationName = organization.name || copy.common.theOrganization;

  if (teams.accessState !== LOAD_STATES.ready) {
    return (
      <Box className="veripass-d-flex veripass-align-items-center veripass-justify-content-center" sx={{ flex: 1 }}>
        <PeopleEmpty
          icon={ErrorOutlineOutlinedIcon}
          tone="block"
          title={copy.access.failedTitle}
          text={copy.access.failedText}
          colors={colors}
          action={
            <PeopleButton colors={colors} kind="main" onClick={teams.reload}>
              {copy.common.retry}
            </PeopleButton>
          }
        />
      </Box>
    );
  }

  const add = async () => {
    setIsBusy(true);
    setFailure('');

    const { outcome } = await teams.giveRole(team.id, picked.id);

    setIsBusy(false);

    if (outcome === SAVE_OUTCOMES.refused) {
      setFailure(fill(copy.access.refused, { role: texts.nameOf(picked), organization: organizationName }));
      return;
    }

    if (outcome !== SAVE_OUTCOMES.done) {
      setFailure(copy.common.actionFailed);
      return;
    }

    announce(TEAM_EVENTS.roleGiven, { team_id: team.id, role_id: picked.id });
    setPicked(null);
  };

  return (
    <>
      {isReadOnly ? (
        <AccessNotice tone="info">{copy.access.readOnly}</AccessNotice>
      ) : (
        <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft }}>
          {copy.access.how}
        </Box>
      )}
      {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
      <Box className="veripass-d-flex" sx={{ gap: '10px', alignItems: 'flex-start', paddingTop: '6px' }}>
        <PeopleAutocomplete
          label={copy.access.addLabel}
          placeholder={copy.access.addPlaceholder}
          options={options}
          value={picked}
          disabled={isReadOnly}
          title={isReadOnly ? copy.access.readOnlyReason : undefined}
          colors={colors}
          copy={copy}
          getOptionLabel={(role) => texts.nameOf(role)}
          getOptionDisabled={(role) => role.isGiven}
          isOptionEqualToValue={(option, value) => option.id === value.id}
          filterOptions={(list, { inputValue }) =>
            list.filter((role) => matchesText([texts.nameOf(role), texts.whereOf(role)], inputValue))
          }
          onChange={(event, role) => {
            setPicked(role);
            setFailure('');
          }}
          renderOption={({ key, ...optionProps }, role) => (
            <li key={role.id} {...optionProps}>
              <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
                <Box component="span" sx={{ fontSize: 14, lineHeight: '20px', color: colors.ink }}>
                  {texts.nameOf(role)}
                </Box>
                <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
                  {texts.whereOf(role)}
                </Box>
              </Box>
              {role.isGiven && (
                <Box component="span" sx={{ flex: 'none', fontSize: 13, color: 'var(--veripass-ui-text-tertiary, #8a93a2)' }}>
                  {copy.access.alreadyGiven}
                </Box>
              )}
            </li>
          )}
        />
        <PeopleButton
          colors={colors}
          kind="main"
          reason={(isReadOnly && copy.access.readOnlyReason) || (picked ? '' : copy.access.addReason)}
          isBusy={isBusy}
          onClick={add}
          sx={{ height: 46 }}
        >
          {copy.common.add}
        </PeopleButton>
      </Box>
      {!team.roles.length && (
        <Box className="veripass-d-flex veripass-align-items-center veripass-justify-content-center" sx={{ flex: 1 }}>
          <PeopleEmpty
            icon={VpnKeyOutlinedIcon}
            title={copy.access.emptyTitle}
            text={pluralOf(team.memberCount, {
              none: copy.access.emptyTextNone,
              one: copy.access.emptyTextOne,
              many: fill(copy.access.emptyTextMany, { count: team.memberCount }),
            })}
            colors={colors}
          />
        </Box>
      )}
      <Box component="ul" className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px', margin: 0, padding: 0 }}>
        {team.roles.map((role) => (
          <RoleRow
            key={role.id}
            role={role}
            isOpen={openId === role.id}
            isReadOnly={isReadOnly}
            isBusy={isBusy}
            texts={texts}
            loadPermissions={teams.loadPermissions}
            look={look}
            onToggle={(id) => setOpenId((current) => (current === id ? null : id))}
            onRemove={onRemove}
          />
        ))}
      </Box>
    </>
  );
};
