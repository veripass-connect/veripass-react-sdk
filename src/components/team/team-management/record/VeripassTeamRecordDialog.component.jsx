import React, { useEffect, useId, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  PEOPLE_DIALOG_NARROW,
  PeopleAutocomplete,
  PeopleButton,
  PeopleDialog,
  PeopleField,
  PeopleFormGrid,
  PeopleLink,
  PeoplePerson,
  PeopleTabs,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { SAVE_OUTCOMES, pluralOf } from '@components/user/user-management/shared/people-flow';

import {
  EDITABLE_STATUSES,
  MEMBERS_SHOWN,
  TEAM_EVENTS,
  TEAM_ROLES,
  TEAM_TABS,
  candidatesOf,
  matchesPerson,
  teamChangesOf,
} from '../../shared/team-flow';
import { VeripassTeamAccess, useTeamRoleTexts } from './VeripassTeamAccess.component';

const DIALOG_WIDTH = 'min(760px, 94vw)';
const DIALOG_HEIGHT = 600;
const CONFIRM_WIDTH = 440;
const ROLE_WIDTH = 132;

export const membersTextOf = (count, copy) =>
  pluralOf(count, {
    none: copy.list.membersNone,
    one: copy.list.membersOne,
    many: fill(copy.list.membersMany, { count }),
  });

const failureOf = (outcome, copy) => (outcome === SAVE_OUTCOMES.refused ? copy.common.actionRefused : copy.common.actionFailed);

const MemberRow = ({ member, isReadOnly, isBusy, look, onRole, onRemove }) => {
  const { copy, colors } = look;
  const name = member.person.name || copy.common.unknownPerson;
  const roles = [TEAM_ROLES.lead, TEAM_ROLES.member];

  return (
    <Box
      component="li"
      className="veripass-d-flex veripass-align-items-center"
      sx={{
        gap: '12px',
        padding: '8px 12px',
        borderRadius: '8px',
        backgroundColor: colors.subtle,
        listStyle: 'none',
        // On a phone the person takes the first line; the role and the action go under it.
        [PEOPLE_DIALOG_NARROW]: { flexWrap: 'wrap', '& > span:first-of-type': { flexBasis: '100%' } },
      }}
    >
      <PeoplePerson person={member.person} fallbackName={copy.common.unknownPerson} colors={colors} />
      <PeopleAutocomplete
        isDense
        disableClearable
        ariaLabel={fill(copy.record.roleLabelOf, { name })}
        options={roles}
        value={member.role}
        disabled={isReadOnly || isBusy}
        title={isReadOnly ? copy.list.readOnlyReason : undefined}
        colors={colors}
        copy={copy}
        getOptionLabel={(role) => copy.roles[role]}
        onChange={(event, role) => onRole(member, role)}
        sx={{ width: ROLE_WIDTH, flex: 'none' }}
      />
      <PeopleButton
        colors={colors}
        kind="danger"
        aria-label={fill(copy.record.removeLabel, { name })}
        reason={isReadOnly ? copy.list.readOnlyReason : ''}
        disabled={isBusy}
        onClick={() => onRemove(member)}
      >
        {copy.common.remove}
      </PeopleButton>
    </Box>
  );
};

const MembersTab = ({ team, teams, organization, isReadOnly, look, texts, announce, onRemove }) => {
  const { copy, colors } = look;
  const [picked, setPicked] = useState(null);
  const [isAll, setIsAll] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const candidates = useMemo(() => candidatesOf({ people: teams.people, members: team.members }), [teams.people, team.members]);
  const shown = isAll ? team.members : team.members.slice(0, MEMBERS_SHOWN);
  const organizationName = organization.name || copy.common.theOrganization;
  // A team that gives roles refuses a person who would get more than who adds them holds.
  const addRefused =
    (team.roles.length === 1 &&
      fill(copy.access.addRefusedOne, { role: texts.nameOf(team.roles[0]), organization: organizationName })) ||
    (team.roles.length > 1 && fill(copy.access.addRefusedMany, { organization: organizationName })) ||
    copy.common.actionRefused;

  const run = async (action, event, payload) => {
    setIsBusy(true);
    setFailure('');

    const { outcome } = await action();

    setIsBusy(false);

    if (outcome !== SAVE_OUTCOMES.done) {
      setFailure(outcome === SAVE_OUTCOMES.refused && event === TEAM_EVENTS.memberAdded ? addRefused : failureOf(outcome, copy));
      return false;
    }

    announce(event, payload);

    return true;
  };

  const add = async () => {
    const isAdded = await run(() => teams.addMember(team.id, picked.id), TEAM_EVENTS.memberAdded, {
      team_id: team.id,
      user_id: picked.id,
    });

    if (isAdded) {
      setPicked(null);
    }
  };

  const changeRole = (member, role) =>
    run(() => teams.changeRole(member.membershipId, role), TEAM_EVENTS.memberRoleChanged, {
      team_id: team.id,
      user_id: member.person.id,
      role,
    });

  return (
    <>
      {isReadOnly && <AccessNotice tone="info">{copy.record.readOnly}</AccessNotice>}
      {team.roles.length > 0 && (
        <AccessNotice tone="info">{fill(copy.access.gives, { roles: texts.givenOf(team.roles) })}</AccessNotice>
      )}
      {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
      {!isReadOnly && (
        <Box className="veripass-d-flex" sx={{ gap: '10px', alignItems: 'flex-start', paddingTop: '6px' }}>
          <PeopleAutocomplete
            label={copy.record.addLabel}
            placeholder={copy.record.addPlaceholder}
            options={candidates}
            value={picked}
            colors={colors}
            copy={copy}
            getOptionLabel={(person) => person.name || person.email}
            getOptionDisabled={(person) => person.isMember}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            filterOptions={(options, { inputValue }) => options.filter((person) => matchesPerson(person, inputValue))}
            onChange={(event, person) => setPicked(person)}
            renderOption={({ key, ...optionProps }, person) => (
              <li key={person.id} {...optionProps}>
                <PeoplePerson person={person} isMuted={person.isMember} colors={colors} />
                {person.isMember && (
                  <Box component="span" sx={{ flex: 'none', fontSize: 13, color: 'var(--veripass-ui-text-tertiary, #8a93a2)' }}>
                    {copy.record.alreadyMember}
                  </Box>
                )}
              </li>
            )}
          />
          <PeopleButton
            colors={colors}
            reason={picked ? '' : copy.record.addReason}
            isBusy={isBusy && Boolean(picked)}
            onClick={add}
            sx={{ height: 46 }}
          >
            {copy.common.add}
          </PeopleButton>
        </Box>
      )}
      {!team.members.length && (
        <Box component="p" sx={{ margin: 0, fontSize: 14, lineHeight: '20px', color: colors.soft }}>
          {copy.record.noMembers}
        </Box>
      )}
      <Box component="ul" className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px', margin: 0, padding: 0 }}>
        {shown.map((member) => (
          <MemberRow
            key={member.membershipId}
            member={member}
            isReadOnly={isReadOnly}
            isBusy={isBusy}
            look={look}
            onRole={changeRole}
            onRemove={onRemove}
          />
        ))}
      </Box>
      {team.members.length > MEMBERS_SHOWN && (
        <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '10px', fontSize: 13, color: colors.soft }}>
          <span>{fill(copy.record.showing, { shown: shown.length, total: team.members.length })}</span>
          {!isAll && (
            <PeopleLink colors={colors} onClick={() => setIsAll(true)}>
              {copy.record.showAll}
            </PeopleLink>
          )}
        </Box>
      )}
    </>
  );
};

const DataTab = ({ team, draft, setDraft, error, isReadOnly, look, onDelete }) => {
  const { copy, colors } = look;
  const statuses = EDITABLE_STATUSES.includes(draft.status) ? EDITABLE_STATUSES : [...EDITABLE_STATUSES, draft.status];

  return (
    <>
      <PeopleFormGrid>
        <PeopleField
          label={copy.record.name}
          placeholder={copy.record.namePlaceholder}
          value={draft.name}
          error={error}
          colors={colors}
          disabled={isReadOnly}
          onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
        />
        <PeopleAutocomplete
          disableClearable
          label={copy.record.status}
          options={statuses}
          value={draft.status}
          disabled={isReadOnly}
          colors={colors}
          copy={copy}
          getOptionLabel={(status) => copy.statuses[status] || status}
          onChange={(event, status) => setDraft((current) => ({ ...current, status }))}
        />
      </PeopleFormGrid>
      <PeopleField
        label={copy.record.slug}
        value={team.slug}
        hint={copy.record.slugHint}
        colors={colors}
        InputProps={{ readOnly: true }}
        sx={{ '& .MuiOutlinedInput-root': { backgroundColor: colors.subtle } }}
      />
      <PeopleField
        label={copy.record.description}
        placeholder={copy.record.descriptionPlaceholder}
        value={draft.description}
        colors={colors}
        disabled={isReadOnly}
        isMultiline
        onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
      />
      <Box
        className="veripass-d-flex veripass-align-items-center"
        sx={{
          gap: '12px',
          padding: '12px 14px',
          border: '1px solid var(--veripass-ui-danger-line, #fecdd3)',
          borderRadius: '10px',
          [PEOPLE_DIALOG_NARROW]: { flexWrap: 'wrap', '& > div:first-of-type': { flexBasis: '100%' } },
        }}
      >
        <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
          <Box component="span" sx={{ fontSize: 15, lineHeight: '20px', fontWeight: 600, color: colors.ink }}>
            {copy.record.deleteTitle}
          </Box>
          <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
            {copy.record.deleteText}
          </Box>
        </Box>
        <PeopleButton colors={colors} kind="danger" reason={isReadOnly ? copy.list.readOnlyReason : ''} onClick={onDelete}>
          {copy.common.delete}
        </PeopleButton>
      </Box>
    </>
  );
};

/**
 * The record of a team in a dialog with three tabs of the same size: its members (add a person,
 * change a role, remove), its access (the roles it gives to its members) and its data (name,
 * status, description, delete). Removing a person, removing a role and deleting the team ask first.
 *
 * @component
 * @param {Object} props
 * @param {Object|null} props.team The row of `useTeams` to show; null closes the dialog.
 * @param {Object} props.teams What `useTeams` answers.
 * @param {{ id: string, name: string }} props.organization
 * @param {boolean} props.isReadOnly Who looks cannot change teams: every action keeps its place and says why.
 * @param {boolean} [props.isAccessReadOnly] Who looks cannot manage members, so cannot change what the team gives.
 *   By default, the same as `isReadOnly`.
 * @param {{ copy: Object, colors: Object }} props.look
 * @param {Function} props.onClose
 * @param {Function} props.announce Called with `(event, payload)` after every change.
 */
export const VeripassTeamRecordDialog = ({
  team,
  teams,
  organization,
  isReadOnly,
  isAccessReadOnly = isReadOnly,
  look,
  onClose,
  announce,
}) => {
  const { copy, colors } = look;
  const idPrefix = useId();
  const [tab, setTab] = useState(TEAM_TABS.members);
  const [draft, setDraft] = useState({ name: '', description: '', status: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [leaving, setLeaving] = useState(null);
  const [droppedRole, setDroppedRole] = useState(null);
  const texts = useTeamRoleTexts(look);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfirmBusy, setIsConfirmBusy] = useState(false);
  const teamId = team?.id;

  useEffect(() => {
    if (!team) {
      return;
    }

    setTab(TEAM_TABS.members);
    setDraft({ name: team.name, description: team.description, status: team.status });
    setError('');
    setNotice(null);
    // Only a different team resets what is being edited: its own reloads must not, so `team` is left out on purpose.
  }, [teamId]);

  if (!team) {
    return null;
  }

  const changes = teamChangesOf(team, draft);
  const hasChanges = Object.keys(changes).length > 0;
  const membersText = membersTextOf(team.memberCount, copy);
  const lead = team.leader
    ? fill(copy.record.lead, { members: membersText, leader: team.leader.name || copy.common.unknownPerson })
    : fill(copy.record.leadNoLeader, { members: membersText });

  const save = async () => {
    if (!draft.name.trim()) {
      setError(copy.record.nameRequired);
      return;
    }

    setError('');
    setIsSaving(true);

    const { outcome } = await teams.saveTeam(team.id, changes);

    setIsSaving(false);

    if (outcome !== SAVE_OUTCOMES.done) {
      setNotice({ tone: 'error', text: failureOf(outcome, copy) });
      return;
    }

    setNotice({ tone: 'done', text: copy.record.saved });
    announce(TEAM_EVENTS.updated, { id: team.id, ...changes });
  };

  const confirm = async (action, event, payload) => {
    setIsConfirmBusy(true);

    const { outcome } = await action();

    setIsConfirmBusy(false);
    setLeaving(null);
    setDroppedRole(null);
    setIsDeleting(false);

    if (outcome !== SAVE_OUTCOMES.done) {
      setNotice({ tone: 'error', text: failureOf(outcome, copy) });
      return false;
    }

    announce(event, payload);

    return true;
  };

  const removeMember = () =>
    confirm(() => teams.removeMember(leaving.membershipId), TEAM_EVENTS.memberRemoved, {
      team_id: team.id,
      user_id: leaving.person.id,
    });

  const removeRole = () =>
    confirm(() => teams.takeRole(droppedRole.id), TEAM_EVENTS.roleRemoved, { team_id: team.id, role_id: droppedRole.roleId });

  const deleteTeam = async () => {
    const isDeleted = await confirm(() => teams.deleteTeam(team.id), TEAM_EVENTS.deleted, { id: team.id });

    if (isDeleted) {
      onClose();
    }
  };

  const saveReason = isReadOnly ? copy.list.readOnlyReason : hasChanges ? '' : copy.record.noChanges;
  const given = team.roles.length ? texts.givenOf(team.roles) : '';
  const organizationName = organization.name || copy.common.theOrganization;
  const deleteText = pluralOf(team.memberCount, {
    none: copy.confirmDelete.textNone,
    one: given ? fill(copy.confirmDelete.textOneRoles, { roles: given }) : copy.confirmDelete.textOne,
    many: fill(given ? copy.confirmDelete.textManyRoles : copy.confirmDelete.textMany, { count: team.memberCount, roles: given }),
  });
  const leaveText =
    (given && fill(copy.confirmRemove.textRoles, { organization: organizationName, roles: given })) ||
    (organization.name
      ? fill(copy.confirmRemove.text, { organization: organization.name })
      : copy.confirmRemove.textNoOrganization);
  const dropRoleText = pluralOf(team.memberCount, {
    none: copy.confirmRemoveRole.textNone,
    one: copy.confirmRemoveRole.textOne,
    many: fill(copy.confirmRemoveRole.textMany, { count: team.memberCount }),
  });

  return (
    <>
      <PeopleDialog
        isOpen
        title={team.name}
        lead={lead}
        icon={GroupsOutlinedIcon}
        width={DIALOG_WIDTH}
        bodyHeight={DIALOG_HEIGHT}
        colors={colors}
        copy={copy}
        onClose={onClose}
        keepsTyped={hasChanges}
        actions={
          tab === TEAM_TABS.data && (
            <>
              <PeopleButton colors={colors} onClick={onClose} disabled={isSaving}>
                {copy.common.cancel}
              </PeopleButton>
              <PeopleButton colors={colors} kind="main" reason={saveReason} isBusy={isSaving} onClick={save}>
                {copy.common.save}
              </PeopleButton>
            </>
          )
        }
      >
        <PeopleTabs
          tabs={[
            { key: TEAM_TABS.members, label: copy.record.tabMembers },
            { key: TEAM_TABS.access, label: copy.record.tabAccess },
            { key: TEAM_TABS.data, label: copy.record.tabData },
          ]}
          current={tab}
          onChange={setTab}
          label={copy.record.tabs}
          colors={colors}
          idPrefix={idPrefix}
        />
        <Box
          role="tabpanel"
          id={`${idPrefix}-panel-${tab}`}
          aria-labelledby={`${idPrefix}-tab-${tab}`}
          className="veripass-d-flex veripass-flex-column"
          sx={{ gap: '14px', flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: '2px' }}
        >
          {notice && <AccessNotice tone={notice.tone}>{notice.text}</AccessNotice>}
          {tab === TEAM_TABS.members && (
            <MembersTab
              team={team}
              teams={teams}
              organization={organization}
              isReadOnly={isReadOnly}
              look={look}
              texts={texts}
              announce={announce}
              onRemove={setLeaving}
            />
          )}
          {tab === TEAM_TABS.access && (
            <VeripassTeamAccess
              team={team}
              teams={teams}
              organization={organization}
              isReadOnly={isAccessReadOnly}
              look={look}
              texts={texts}
              announce={announce}
              onRemove={setDroppedRole}
            />
          )}
          {tab === TEAM_TABS.data && (
            <DataTab
              team={team}
              draft={draft}
              setDraft={setDraft}
              error={error}
              isReadOnly={isReadOnly}
              look={look}
              onDelete={() => setIsDeleting(true)}
            />
          )}
        </Box>
      </PeopleDialog>
      <PeopleDialog
        isOpen={Boolean(droppedRole)}
        title={fill(copy.confirmRemoveRole.title, { role: droppedRole ? texts.nameOf(droppedRole) : '', team: team.name })}
        lead={dropRoleText}
        width={CONFIRM_WIDTH}
        colors={colors}
        copy={copy}
        canClose={!isConfirmBusy}
        onClose={() => setDroppedRole(null)}
        actions={
          <>
            <PeopleButton colors={colors} onClick={() => setDroppedRole(null)} disabled={isConfirmBusy}>
              {copy.common.cancel}
            </PeopleButton>
            <PeopleButton colors={colors} kind="danger" isBusy={isConfirmBusy} onClick={removeRole}>
              {copy.common.remove}
            </PeopleButton>
          </>
        }
      />
      <PeopleDialog
        isOpen={Boolean(leaving)}
        title={fill(copy.confirmRemove.title, { person: leaving?.person.name || copy.common.unknownPerson, team: team.name })}
        lead={leaveText}
        width={CONFIRM_WIDTH}
        colors={colors}
        copy={copy}
        canClose={!isConfirmBusy}
        onClose={() => setLeaving(null)}
        actions={
          <>
            <PeopleButton colors={colors} onClick={() => setLeaving(null)} disabled={isConfirmBusy}>
              {copy.common.cancel}
            </PeopleButton>
            <PeopleButton colors={colors} kind="danger" isBusy={isConfirmBusy} onClick={removeMember}>
              {copy.common.remove}
            </PeopleButton>
          </>
        }
      />
      <PeopleDialog
        isOpen={isDeleting}
        title={fill(copy.confirmDelete.title, { team: team.name })}
        lead={deleteText}
        width={CONFIRM_WIDTH}
        colors={colors}
        copy={copy}
        canClose={!isConfirmBusy}
        onClose={() => setIsDeleting(false)}
        actions={
          <>
            <PeopleButton colors={colors} onClick={() => setIsDeleting(false)} disabled={isConfirmBusy}>
              {copy.common.cancel}
            </PeopleButton>
            <PeopleButton colors={colors} kind="danger" isBusy={isConfirmBusy} onClick={deleteTeam}>
              {copy.common.delete}
            </PeopleButton>
          </>
        }
      />
    </>
  );
};
