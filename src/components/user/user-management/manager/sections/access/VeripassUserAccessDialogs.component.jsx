import React, { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';

import {
  PeopleAutocomplete,
  PeopleButton,
  PeopleDialog,
  PeopleField,
  PeopleFormGrid,
  PeopleSkeleton,
} from '../../../shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES, SAVE_OUTCOMES, momentToDateInput } from '../../../shared/people-flow';
import { failureTextOf } from '../../shell/VeripassUserManagerShell.component';
import { SCOPE_KINDS, applicationsForProject, profileBindingsOf, roleNameOf, rolesForApplication } from '../../user-access-map';
import { TYPE_WEIGHTS } from '@constants/compact-look';

const ALLOWS_WIDTH = 520;
const DIALOG_WIDTH = 480;

export const scopeTextOf = (scope, copy) => {
  if (scope.kind === SCOPE_KINDS.organization) {
    return copy.access.scopeOrganization;
  }

  if (scope.kind === SCOPE_KINDS.unknown) {
    return copy.access.scopeUnknown;
  }

  return scope.project
    ? fill(copy.access.scopeApplicationProject, { application: scope.application, project: scope.project })
    : fill(copy.access.scopeApplication, { application: scope.application });
};

const allowsLeadOf = ({ scope, organization, copy }) => {
  if (scope.kind === SCOPE_KINDS.organization) {
    return fill(copy.access.allows.leadOrganization, { organization });
  }

  return scope.kind === SCOPE_KINDS.application
    ? fill(copy.access.allows.leadApplication, { organization, application: scope.application })
    : fill(copy.access.allows.leadUnknown, { organization });
};

const nameOf = (record) => record?.name || record?.slug || '';

/** The name of a role: the ones every organization is born with are named in the language of the screen. */
export const roleTextOf = (role, detail, copy) => {
  const slug = role.roleSlug || detail?.rolesById.get(role.roleId)?.slug || '';

  return copy.access.builtInRoles[slug] || roleNameOf(role, detail);
};

const storedRoleTextOf = (role, copy) => copy.access.builtInRoles[role?.slug] || nameOf(role);
const emptyRoleDraft = () => ({ application: null, project: null, role: null, from: momentToDateInput(Date.now()), until: '' });

/** The latest value of something a parent rebuilds on every render, for an effect that must not run again because of it. */
function useLatest(value) {
  const latest = useRef(value);

  latest.current = value;

  return latest;
}

/**
 * Dialog "What the role allows": the permissions a role gives, by their names in the language of
 * the screen. It only informs: what a role allows is changed in the administration of the organization.
 *
 * @component
 * @param {Object} props
 * @param {{ roleId: string, slug: string, name: string, scope: Object }|null} props.role The role to tell about, or null when closed.
 * @param {string} props.organizationName
 * @param {Function} props.loadPermissions Answers `{ state, names, titles }`.
 */
export const UserRoleAllowsDialog = ({ role, organizationName, loadPermissions, look, onClose }) => {
  const { copy, colors } = look;
  const [read, setRead] = useState({ state: LOAD_STATES.loading, names: [], titles: {} });
  const roleId = role?.roleId;
  const slug = role?.slug;
  const loader = useLatest(loadPermissions);

  useEffect(() => {
    let isAlive = true;

    if (!roleId) {
      return undefined;
    }

    setRead({ state: LOAD_STATES.loading, names: [], titles: {} });
    loader.current({ roleId, slug }).then((next) => isAlive && setRead(next));

    return () => {
      isAlive = false;
    };
  }, [roleId, slug, loader]);

  if (!role) {
    return null;
  }

  return (
    <PeopleDialog
      isOpen
      title={fill(copy.access.allows.title, { role: role.name })}
      lead={allowsLeadOf({ scope: role.scope, organization: organizationName, copy })}
      width={ALLOWS_WIDTH}
      colors={colors}
      copy={copy}
      onClose={onClose}
      actions={
        <PeopleButton colors={colors} onClick={onClose}>
          {copy.common.close}
        </PeopleButton>
      }
    >
      {read.state === LOAD_STATES.loading && (
        <PeopleSkeleton label={copy.access.allows.loading} rows={4} height={28} colors={colors} />
      )}
      {read.state === LOAD_STATES.refused && <AccessNotice tone="info">{copy.access.allows.refused}</AccessNotice>}
      {read.state === LOAD_STATES.failed && <AccessNotice tone="error">{copy.common.loadFailed}</AccessNotice>}
      {read.state === LOAD_STATES.ready && !read.names.length && (
        <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft }}>
          {copy.access.allows.none}
        </Box>
      )}
      {read.state === LOAD_STATES.ready && read.names.length > 0 && (
        <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.ink, overflowY: 'auto' }}>
          {`${read.names.map((name) => copy.permissions[name] || read.titles[name]?.title || name).join(', ')}.`}
        </Box>
      )}
      <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft }}>
        {copy.access.allows.note}
      </Box>
    </PeopleDialog>
  );
};

/**
 * Dialog "Add a role": an application, its project when it has one, the role and since when.
 *
 * @component
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {Object} props.detail The lookups of the organization (`organizationDetailOf`).
 * @param {string} props.personName
 * @param {string} props.organizationName
 * @param {Function} props.onSubmit Called with `{ applicationId, projectId, role, from, until }`; answers `{ outcome }`.
 */
export const UserAddRoleDialog = ({ isOpen, detail, personName, organizationName, look, onClose, onSubmit }) => {
  const { copy, colors } = look;
  const texts = copy.access.role;
  const [draft, setDraft] = useState(emptyRoleDraft);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [failure, setFailure] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDraft(emptyRoleDraft());
      setErrors({});
      setFailure('');
    }
  }, [isOpen]);

  const submit = async () => {
    const found = {
      ...(draft.application ? {} : { application: texts.applicationRequired }),
      ...(draft.role ? {} : { role: texts.roleRequired }),
    };

    setErrors(found);

    if (Object.keys(found).length) {
      return;
    }

    setIsSaving(true);
    setFailure('');

    const { outcome } = await onSubmit({
      applicationId: draft.application.id,
      projectId: draft.project?.id || draft.application.project_id || '',
      role: draft.role,
      from: draft.from,
      until: draft.until,
    });

    setIsSaving(false);

    if (outcome === SAVE_OUTCOMES.done) {
      onClose();
      return;
    }

    setFailure(outcome);
  };

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={texts.title}
      lead={fill(texts.lead, { person: personName, organization: organizationName })}
      width={DIALOG_WIDTH}
      colors={colors}
      copy={copy}
      canClose={!isSaving}
      onClose={onClose}
      onSubmit={submit}
      actions={
        <>
          <PeopleButton colors={colors} onClick={onClose} disabled={isSaving}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton colors={colors} kind="main" type="submit" isBusy={isSaving}>
            {texts.submit}
          </PeopleButton>
        </>
      }
    >
      {failure && <AccessNotice tone="error">{failureTextOf(failure, copy)}</AccessNotice>}
      <PeopleAutocomplete
        isDense
        label={texts.application}
        placeholder={texts.applicationPlaceholder}
        options={applicationsForProject(detail, draft.project?.id)}
        value={draft.application}
        error={errors.application}
        colors={colors}
        copy={copy}
        getOptionLabel={nameOf}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        onChange={(event, application) =>
          setDraft((current) => ({
            ...current,
            application,
            project: detail?.projectsById.get(application?.project_id) || current.project,
            role: null,
          }))
        }
      />
      <PeopleAutocomplete
        isDense
        label={texts.project}
        placeholder={texts.projectPlaceholder}
        options={detail?.projects || []}
        value={draft.project}
        colors={colors}
        copy={copy}
        getOptionLabel={nameOf}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        onChange={(event, project) =>
          setDraft((current) => ({
            ...current,
            project,
            application: project && current.application?.project_id !== project.id ? null : current.application,
            role: project && current.application?.project_id !== project.id ? null : current.role,
          }))
        }
      />
      <PeopleAutocomplete
        isDense
        label={texts.role}
        placeholder={texts.rolePlaceholder}
        options={rolesForApplication(detail, draft.application?.id)}
        value={draft.role}
        error={errors.role}
        colors={colors}
        copy={copy}
        getOptionLabel={(role) => storedRoleTextOf(role, copy)}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        onChange={(event, role) => setDraft((current) => ({ ...current, role }))}
      />
      <PeopleFormGrid>
        <PeopleField
          isDense
          type="date"
          label={texts.from}
          value={draft.from}
          colors={colors}
          onChange={(event) => setDraft((current) => ({ ...current, from: event.target.value }))}
        />
        <PeopleField
          isDense
          type="date"
          label={texts.until}
          hint={texts.untilHint}
          value={draft.until}
          colors={colors}
          onChange={(event) => setDraft((current) => ({ ...current, until: event.target.value }))}
        />
      </PeopleFormGrid>
    </PeopleDialog>
  );
};

/**
 * Dialog "Apply an access profile": a profile of the organization and the roles it gives.
 *
 * @component
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {Object} props.detail The lookups of the organization.
 * @param {Function} props.loadProfiles Answers `{ state, items }`.
 * @param {Function} props.onSubmit Called with the id of the profile; answers `{ outcome }`.
 */
export const UserApplyProfileDialog = ({ isOpen, detail, loadProfiles, look, onClose, onSubmit }) => {
  const { copy, colors } = look;
  const texts = copy.access.profile;
  const [profiles, setProfiles] = useState({ state: LOAD_STATES.loading, items: [] });
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [failure, setFailure] = useState('');
  const loader = useLatest(loadProfiles);

  useEffect(() => {
    let isAlive = true;

    if (!isOpen) {
      return undefined;
    }

    setProfile(null);
    setError('');
    setFailure('');
    setProfiles({ state: LOAD_STATES.loading, items: [] });
    loader.current().then((read) => isAlive && setProfiles(read));

    return () => {
      isAlive = false;
    };
  }, [isOpen, loader]);

  const submit = async () => {
    if (!profile) {
      setError(texts.profileRequired);
      return;
    }

    setIsSaving(true);
    setFailure('');

    const { outcome } = await onSubmit(profile.id);

    setIsSaving(false);

    if (outcome === SAVE_OUTCOMES.done) {
      onClose();
      return;
    }

    setFailure(outcome);
  };

  const bindings = profile ? profileBindingsOf(profile, detail, copy.access.builtInRoles) : [];

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={texts.title}
      lead={texts.lead}
      width={DIALOG_WIDTH}
      colors={colors}
      copy={copy}
      canClose={!isSaving}
      onClose={onClose}
      onSubmit={submit}
      actions={
        <>
          <PeopleButton colors={colors} onClick={onClose} disabled={isSaving}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton colors={colors} kind="main" type="submit" isBusy={isSaving}>
            {texts.submit}
          </PeopleButton>
        </>
      }
    >
      {failure && <AccessNotice tone="error">{failureTextOf(failure, copy)}</AccessNotice>}
      {profiles.state === LOAD_STATES.refused && <AccessNotice tone="info">{texts.refused}</AccessNotice>}
      {profiles.state === LOAD_STATES.failed && <AccessNotice tone="error">{copy.common.loadFailed}</AccessNotice>}
      <PeopleAutocomplete
        isDense
        label={texts.profile}
        placeholder={texts.profilePlaceholder}
        options={profiles.items}
        loading={profiles.state === LOAD_STATES.loading}
        loadingText={copy.common.loading}
        value={profile}
        error={error}
        colors={colors}
        copy={copy}
        getOptionLabel={nameOf}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        onChange={(event, chosen) => {
          setProfile(chosen);
          setError('');
        }}
      />
      {profile && (
        <Box
          component="ul"
          aria-label={texts.preview}
          className="veripass-d-flex veripass-flex-column"
          sx={{ gap: '6px', minHeight: 0, margin: 0, padding: 0, listStyle: 'none', overflowY: 'auto' }}
        >
          {!bindings.length && (
            <Box component="li" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
              {texts.noBindings}
            </Box>
          )}
          {bindings.map((binding) => (
            <Box
              key={binding.key}
              component="li"
              className="veripass-d-flex veripass-flex-column"
              sx={{ padding: '6px 10px', borderRadius: '8px', backgroundColor: colors.subtle }}
            >
              <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', fontWeight: TYPE_WEIGHTS.strong, color: colors.ink }}>
                {binding.roleName}
              </Box>
              <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
                {scopeTextOf(binding.scope, copy)}
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </PeopleDialog>
  );
};

/**
 * Dialog "Add to an organization": the person stays as a member of one of the organizations of
 * who looks.
 *
 * @component
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {Array<{ id: string, name: string }>} props.organizations The ones the person is not part of yet.
 * @param {Function} props.onSubmit Called with the id of the organization; answers `{ outcome }`.
 */
export const UserAddOrganizationDialog = ({ isOpen, organizations, look, onClose, onSubmit }) => {
  const { copy, colors } = look;
  const texts = copy.access.organization;
  const [organization, setOrganization] = useState(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [failure, setFailure] = useState('');
  const offered = useLatest(organizations);

  useEffect(() => {
    if (isOpen) {
      setOrganization(offered.current.length === 1 ? offered.current[0] : null);
      setError('');
      setFailure('');
    }
  }, [isOpen, offered]);

  const submit = async () => {
    if (!organization) {
      setError(texts.organizationRequired);
      return;
    }

    setIsSaving(true);
    setFailure('');

    const { outcome } = await onSubmit(organization.id);

    setIsSaving(false);

    if (outcome === SAVE_OUTCOMES.done) {
      onClose();
      return;
    }

    setFailure(outcome);
  };

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={texts.title}
      lead={texts.lead}
      colors={colors}
      copy={copy}
      canClose={!isSaving}
      onClose={onClose}
      onSubmit={submit}
      actions={
        <>
          <PeopleButton colors={colors} onClick={onClose} disabled={isSaving}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton colors={colors} kind="main" type="submit" isBusy={isSaving}>
            {texts.submit}
          </PeopleButton>
        </>
      }
    >
      {failure && <AccessNotice tone="error">{failureTextOf(failure, copy)}</AccessNotice>}
      <PeopleAutocomplete
        isDense
        label={texts.organization}
        placeholder={texts.organizationPlaceholder}
        options={organizations}
        value={organization}
        error={error}
        colors={colors}
        copy={copy}
        getOptionLabel={(option) => option.name || copy.access.nameless}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        onChange={(event, chosen) => {
          setOrganization(chosen);
          setError('');
        }}
      />
    </PeopleDialog>
  );
};

/** Dialog that asks before a role is taken away. */
export const UserRemoveRoleDialog = ({ role, personName, organizationName, look, onClose, onConfirm }) => {
  const { copy, colors } = look;
  const [isSaving, setIsSaving] = useState(false);
  const [failure, setFailure] = useState('');

  useEffect(() => {
    setFailure('');
  }, [role?.id]);

  if (!role) {
    return null;
  }

  const confirm = async () => {
    setIsSaving(true);

    const { outcome } = await onConfirm(role.id);

    setIsSaving(false);

    if (outcome === SAVE_OUTCOMES.done) {
      onClose();
      return;
    }

    setFailure(outcome);
  };

  return (
    <PeopleDialog
      isOpen
      title={fill(copy.access.confirmRemove.title, { role: role.name })}
      lead={fill(copy.access.confirmRemove.text, { person: personName, organization: organizationName })}
      colors={colors}
      copy={copy}
      canClose={!isSaving}
      onClose={onClose}
      actions={
        <>
          <PeopleButton colors={colors} onClick={onClose} disabled={isSaving}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton colors={colors} kind="danger" isBusy={isSaving} onClick={confirm}>
            {copy.common.remove}
          </PeopleButton>
        </>
      }
    >
      {failure && <AccessNotice tone="error">{failureTextOf(failure, copy)}</AccessNotice>}
    </PeopleDialog>
  );
};
