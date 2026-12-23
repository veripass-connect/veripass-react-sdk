import React from 'react';
import Box from '@mui/material/Box';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice, AccessStack } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import {
  PEOPLE_NARROW,
  PeopleDialog,
  PeopleEmpty,
  PeopleField,
  PeopleMono,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { problemText } from '../dialogs/VeripassRoleDialogs.component';
import {
  ROLE_PROBLEMS,
  permissionDraftProblemsOf,
  sentenceOf,
  slugSuggestionOf,
  titleStopOf,
} from '../shared/organization-roles-flow';

const EMPTY_DRAFT = Object.freeze({ name: '', slug: '', description: '' });
const EXAMPLE = 'vendors.manage';

/**
 * The dialog that creates a permission of an application (boards 466 and 467) or changes the
 * name and the sentence of one. The identifier is suggested from the name until the person writes
 * their own, and never changes after it is created.
 */
const PermissionDialog = ({ target, application, catalog, onCreate, onChange, onClose, look }) => {
  const { copy, colors } = look;
  const texts = copy.roles;
  const permission = target?.permission || null;
  const [draft, setDraft] = React.useState(EMPTY_DRAFT);
  const [isSlugOwn, setSlugOwn] = React.useState(false);
  const [problems, setProblems] = React.useState({});
  const [isBusy, setBusy] = React.useState(false);
  const values = { application: application?.name || texts.applications.unnamed, example: EXAMPLE };

  React.useEffect(() => {
    setDraft(permission ? { name: permission.name, slug: permission.slug, description: permission.description } : EMPTY_DRAFT);
    setSlugOwn(Boolean(permission));
    setProblems({});
  }, [target, permission]);

  const write = (field) => (event) => {
    const value = event.target.value;

    setProblems((shown) => ({ ...shown, [field]: '' }));
    setDraft((current) => {
      if (field === 'name' && !isSlugOwn) {
        return { ...current, name: value, slug: slugSuggestionOf(value) };
      }

      return { ...current, [field]: value };
    });

    if (field === 'slug') {
      setSlugOwn(true);
    }
  };

  const submit = async () => {
    const others = (application?.permissions || []).filter((entry) => entry.id !== permission?.id);
    const found = permission
      ? permissionDraftProblemsOf({ draft: { ...draft, slug: permission.slug }, catalog, existing: others })
      : permissionDraftProblemsOf({ draft, catalog, existing: others });

    if (Object.keys(found).length) {
      setProblems(found);
      return;
    }

    setBusy(true);
    const outcome = permission
      ? await onChange({ permissionId: permission.id, draft })
      : await onCreate({ applicationId: application.id, draft });

    setBusy(false);

    if (outcome?.isDone) {
      onClose();
      return;
    }

    if (outcome?.isCancelled) {
      return;
    }

    const problem = outcome?.problem || ROLE_PROBLEMS.failed;
    const isOfSlug = [ROLE_PROBLEMS.reserved, ROLE_PROBLEMS.invalid, ROLE_PROBLEMS.veripassCatalog].includes(problem);

    setProblems(isOfSlug ? { slug: problem } : { form: problem });
  };

  return (
    <PeopleDialog
      isOpen={Boolean(target)}
      title={permission ? texts.permissions.changeTitle : texts.permissions.dialogTitle}
      lead={fill(texts.permissions.dialogLead, values)}
      icon={KeyOutlinedIcon}
      width={520}
      onClose={onClose}
      onSubmit={submit}
      colors={colors}
      copy={copy}
      actions={
        <>
          <SecurityButton colors={colors} onClick={onClose} disabled={isBusy}>
            {copy.common.cancel}
          </SecurityButton>
          <SecurityButton colors={colors} kind="main" type="submit" isBusy={isBusy}>
            {permission ? copy.common.save : texts.permissions.create}
          </SecurityButton>
        </>
      }
    >
      <AccessStack gap={16}>
        {problems.form && <AccessNotice tone="error">{problemText(problems.form, texts, values)}</AccessNotice>}
        <PeopleField
          label={texts.permissions.name}
          value={draft.name}
          onChange={write('name')}
          error={problemText(problems.name, texts, values)}
          autoFocus
          colors={colors}
        />
        <PeopleField
          label={texts.permissions.slug}
          value={draft.slug}
          onChange={write('slug')}
          disabled={Boolean(permission)}
          error={problemText(problems.slug, texts, values)}
          hint={fill(permission ? texts.permissions.slugFixed : texts.permissions.slugHint, values)}
          inputProps={{ spellCheck: false, autoCapitalize: 'none' }}
          colors={colors}
        />
        <PeopleField
          label={texts.permissions.description}
          value={draft.description}
          onChange={write('description')}
          isMultiline
          colors={colors}
        />
      </AccessStack>
    </PeopleDialog>
  );
};

/**
 * The own permissions of one application (boards 464 and 465): what each one is called, what the
 * application reads, and how many of its roles hold it. Only that application receives them.
 */
export const ApplicationPermissionsList = ({ application, catalog, canManage, onCreate, onChange, look }) => {
  const { copy, colors } = look;
  const texts = copy.roles;
  const [target, setTarget] = React.useState(null);
  const values = { application: application?.name || texts.applications.unnamed };
  const permissions = application?.permissions || [];
  const rolesOf = (permissionId) =>
    (application?.roles || []).filter((role) => role.permissions.some((permission) => permission.id === permissionId)).length;
  const rolesText = (count) =>
    count === 1 ? texts.permissions.rolesOne : count ? fill(texts.permissions.rolesMany, { count }) : texts.permissions.rolesNone;
  const newButton = canManage && (
    <SecurityButton colors={colors} kind="main" lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />} onClick={() => setTarget({})}>
      {texts.permissions.new}
    </SecurityButton>
  );

  return (
    <AccessStack gap={12}>
      {permissions.length === 0 ? (
        <PeopleEmpty
          icon={KeyOutlinedIcon}
          title={sentenceOf(fill(texts.permissions.emptyTitle, values))}
          text={fill(texts.permissions.empty, values)}
          action={newButton || null}
          colors={colors}
        />
      ) : (
        <>
          <Box className="veripass-d-flex veripass-align-items-center veripass-justify-content-between" sx={{ gap: '12px' }}>
            <Box component="h3" sx={{ margin: 0, fontSize: 15, lineHeight: '20px', fontWeight: 700, color: colors.ink }}>
              {fill(texts.permissions.title, values)}
            </Box>
            {newButton}
          </Box>
          <Box
            component="ul"
            sx={{ listStyle: 'none', margin: 0, padding: 0, border: `1px solid ${colors.hair}`, borderRadius: '8px' }}
          >
            {permissions.map((permission, index) => (
              <Box
                key={permission.id}
                component="li"
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto auto',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '6px 10px',
                  borderTop: index ? `1px solid ${colors.hair}` : 0,
                  [PEOPLE_NARROW]: { gridTemplateColumns: '1fr auto' },
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Box sx={{ fontSize: 13, lineHeight: '18px', fontWeight: 600, color: colors.ink }}>{permission.name}</Box>
                  <Box sx={{ fontSize: 12, lineHeight: '16px', color: colors.soft }}>
                    <PeopleMono colors={colors}>{permission.slug}</PeopleMono>
                    {permission.description ? `. ${permission.description}` : ''}
                  </Box>
                </Box>
                <Box sx={{ fontSize: 12, color: colors.soft, whiteSpace: 'nowrap', [PEOPLE_NARROW]: { display: 'none' } }}>
                  {rolesText(rolesOf(permission.id))}
                </Box>
                {canManage ? (
                  <SecurityButton colors={colors} kind="quiet" onClick={() => setTarget({ permission })}>
                    {texts.permissions.change}
                  </SecurityButton>
                ) : (
                  <span />
                )}
              </Box>
            ))}
          </Box>
          <AccessNotice tone="info">
            <strong>{titleStopOf(sentenceOf(fill(texts.permissions.onlyTitle, values)))}</strong>{' '}
            {fill(texts.permissions.only, values)}
          </AccessNotice>
        </>
      )}
      <PermissionDialog
        target={target}
        application={application}
        catalog={catalog}
        onCreate={onCreate}
        onChange={onChange}
        onClose={() => setTarget(null)}
        look={look}
      />
    </AccessStack>
  );
};
