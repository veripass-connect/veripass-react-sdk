import React, { useEffect, useState } from 'react';
import { Box, IconButton } from '@mui/material';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  PeopleAutocomplete,
  PeopleButton,
  PeopleDialog,
  PeopleField,
  PeoplePerson,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { SAVE_OUTCOMES } from '@components/user/user-management/shared/people-flow';

import { matchesPerson, slugOf, validateTeam } from '../../shared/team-flow';

const DIALOG_WIDTH = 520;
const EMPTY_DRAFT = Object.freeze({ name: '', slug: '', description: '', members: [], isSlugTyped: false });

const MemberChip = ({ person, label, onDelete, colors, ...props }) => (
  <Box
    component="span"
    className="veripass-d-inline-flex veripass-align-items-center"
    sx={{
      gap: '4px',
      margin: '3px',
      padding: '2px 4px 2px 10px',
      borderRadius: '8px',
      backgroundColor: colors.tint,
      fontSize: 13,
      lineHeight: '20px',
      color: colors.ink,
    }}
    data-tag-index={props['data-tag-index']}
  >
    {person.name || person.email}
    <IconButton aria-label={label} onClick={onDelete} sx={{ width: 22, height: 22, color: colors.soft }}>
      <CloseOutlinedIcon sx={{ fontSize: 14 }} />
    </IconButton>
  </Box>
);

/**
 * The dialog that creates a team: its name, the identifier products know it by, what it does and
 * the first people in it. The identifier follows the name until the person writes their own.
 *
 * @component
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {Object} props.teams What `useTeams` answers.
 * @param {{ id: string, name: string }} props.organization Where the team stays.
 * @param {{ copy: Object, colors: Object }} props.look
 * @param {Function} props.onClose
 * @param {Function} props.onCreated Called with `{ team, failedMembers }`.
 */
export const VeripassTeamCreateDialog = ({ isOpen, teams, organization, look, onClose, onCreated }) => {
  const { copy, colors } = look;
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setDraft(EMPTY_DRAFT);
    setErrors({});
    setFailure('');
  }, [isOpen]);

  const changeName = (name) =>
    setDraft((current) => ({ ...current, name, slug: current.isSlugTyped ? current.slug : slugOf(name) }));

  const hasTyped = [draft.name, draft.slug, draft.description].some((value) => value.trim()) || draft.members.length > 0;

  const submit = async () => {
    const found = validateTeam({ name: draft.name, slug: draft.slug, takenSlugs: teams.rows.map((row) => row.slug) });

    setErrors(found);
    setFailure('');

    if (Object.keys(found).length) {
      return;
    }

    setIsBusy(true);

    const created = await teams.createTeam({
      name: draft.name.trim(),
      slug: draft.slug.trim(),
      description: draft.description.trim(),
      memberIds: draft.members.map((person) => person.id),
    });

    setIsBusy(false);

    if (created.outcome !== SAVE_OUTCOMES.done) {
      setFailure(created.outcome === SAVE_OUTCOMES.refused ? copy.common.actionRefused : copy.common.actionFailed);
      return;
    }

    onCreated({ team: created.result, failedMembers: created.failedMembers });
  };

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={copy.create.title}
      lead={organization.name ? fill(copy.create.lead, { organization: organization.name }) : ''}
      width={DIALOG_WIDTH}
      colors={colors}
      copy={copy}
      onClose={onClose}
      canClose={!isBusy}
      keepsTyped={hasTyped}
      onSubmit={submit}
      actions={
        <>
          <PeopleButton colors={colors} onClick={onClose} disabled={isBusy}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton colors={colors} kind="main" type="submit" isBusy={isBusy}>
            {copy.create.submit}
          </PeopleButton>
        </>
      }
    >
      {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
      <PeopleField
        label={copy.create.name}
        placeholder={copy.create.namePlaceholder}
        value={draft.name}
        error={errors.name ? copy.create[errors.name] : ''}
        colors={colors}
        autoFocus
        onChange={(event) => changeName(event.target.value)}
      />
      <PeopleField
        label={copy.create.slug}
        placeholder={copy.create.slugPlaceholder}
        value={draft.slug}
        error={errors.slug ? copy.create[errors.slug] : ''}
        hint={copy.create.slugHint}
        colors={colors}
        onChange={(event) => setDraft((current) => ({ ...current, slug: event.target.value, isSlugTyped: true }))}
      />
      <PeopleField
        label={copy.create.description}
        placeholder={copy.create.descriptionPlaceholder}
        value={draft.description}
        colors={colors}
        isMultiline
        onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
      />
      <PeopleAutocomplete
        multiple
        label={copy.create.firstMembers}
        placeholder={copy.create.firstMembersPlaceholder}
        options={teams.people}
        value={draft.members}
        colors={colors}
        copy={copy}
        filterSelectedOptions
        getOptionLabel={(person) => person.name || person.email}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        filterOptions={(options, { inputValue }) => options.filter((person) => matchesPerson(person, inputValue))}
        onChange={(event, members) => setDraft((current) => ({ ...current, members }))}
        renderOption={({ key, ...optionProps }, person) => (
          <li key={person.id} {...optionProps}>
            <PeoplePerson person={person} size={28} colors={colors} />
          </li>
        )}
        renderTags={(members, getTagProps) =>
          members.map((person, index) => {
            const { key, onDelete, ...tagProps } = getTagProps({ index });

            return (
              <MemberChip
                key={person.id}
                person={person}
                label={fill(copy.create.removeChip, { name: person.name || person.email })}
                onDelete={onDelete}
                colors={colors}
                {...tagProps}
              />
            );
          })
        }
      />
    </PeopleDialog>
  );
};
