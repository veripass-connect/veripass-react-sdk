import React from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import WorkspacesOutlinedIcon from '@mui/icons-material/WorkspacesOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { intlLocaleOf, languageOf } from '../../../../i18n/locale.js';
import { AccessNotice, AccessStack } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import {
  PeopleAutocomplete,
  PeopleAvatar,
  PeopleDialog,
  PeopleField,
  PeopleSmallTitle,
  PeopleTabs,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { permissionGroupsOf, ROLE_PROBLEMS, sentenceOf, titleStopOf } from '../shared/organization-roles-flow';

const DIALOG_WIDTH = 560;
const BODY_HEIGHT = 340;

const countText = (count, texts) => (count === 1 ? texts.one : count ? fill(texts.many, { count }) : texts.none);
// Chinese joins a list with its own marks ("甲、乙和丙"); the other languages keep "a, b and c".
const listText = (items, and, locale) => {
  if (items.length < 2) {
    return items.join('');
  }

  if (languageOf(locale) === 'zh') {
    return new Intl.ListFormat(intlLocaleOf(locale), { style: 'long', type: 'conjunction' }).format(items);
  }

  return `${items.slice(0, -1).join(', ')} ${and} ${items.at(-1)}`;
};

/** The people of a role, by name: never an id. */
const PeopleList = ({ ids, names, texts, colors }) =>
  ids.length ? (
    <Box component="ul" sx={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '10px' }}>
      {ids.map((id) => (
        <Box key={id} component="li" className="veripass-d-flex veripass-align-items-center" sx={{ gap: '10px' }}>
          <PeopleAvatar id={id} name={names[id] || ''} size={28} colors={colors} />
          <Box component="span" sx={{ fontSize: 13, color: colors.ink }}>
            {names[id] || texts.people.nameless}
          </Box>
        </Box>
      ))}
    </Box>
  ) : (
    <Box component="p" sx={{ margin: 0, fontSize: 13, color: colors.soft }}>
      {texts.people.empty}
    </Box>
  );

const problemText = (problem, texts, values) => (problem ? fill(texts.problems[problem] || texts.problems.failed, values) : '');

/**
 * A role of Veripass (board 461): what it holds, grouped by what it acts on, and who holds it. It
 * comes with Veripass, so nothing in it changes.
 */
export const VeripassRoleDialog = ({ role, catalog, names, organizationName, onClose, onGiveRole, look }) => {
  const { copy, colors } = look;
  const texts = copy.roles;
  const [tab, setTab] = React.useState('permissions');
  const groups = role ? permissionGroupsOf({ slug: role.slug, catalog }) : [];
  const title = role ? texts.veripass.names[role.slug] || role.name : '';

  return (
    <PeopleDialog
      isOpen={Boolean(role)}
      title={title}
      lead={fill(texts.veripassRole.lead, { organization: organizationName || '' })}
      icon={LockOutlinedIcon}
      width={DIALOG_WIDTH}
      bodyHeight={BODY_HEIGHT}
      onClose={onClose}
      colors={colors}
      copy={copy}
      actions={
        <>
          <SecurityButton colors={colors} onClick={onClose}>
            {copy.common.close}
          </SecurityButton>
          {onGiveRole && role && (
            <SecurityButton colors={colors} kind="main" onClick={() => onGiveRole({ role })}>
              {texts.veripassRole.give}
            </SecurityButton>
          )}
        </>
      }
    >
      <PeopleTabs
        tabs={[
          { key: 'permissions', label: texts.veripassRole.tabs.permissions },
          { key: 'people', label: `${texts.veripassRole.tabs.people} (${role?.people.length || 0})` },
        ]}
        current={tab}
        onChange={setTab}
        label={texts.veripassRole.tabsLabel}
        colors={colors}
        idPrefix="veripass-role"
      />
      <Box role="tabpanel" id={`veripass-role-panel-${tab}`} sx={{ overflowY: 'auto', flex: 1, minHeight: 0 }}>
        {tab === 'permissions' ? (
          <AccessStack gap={14}>
            <AccessNotice tone="info">
              <strong>{texts.veripassRole.sealedTitle}.</strong> {texts.veripassRole.sealedText}
            </AccessNotice>
            {groups.length ? (
              groups.map((group) => (
                <Box key={group.resource}>
                  <PeopleSmallTitle colors={colors} as="h3">
                    {texts.veripassRole.resources[group.resource] || group.resource}
                  </PeopleSmallTitle>
                  <Box component="p" sx={{ margin: '4px 0 0', fontSize: 13, lineHeight: '18px', color: colors.soft }}>
                    {group.titles.join(', ')}
                  </Box>
                </Box>
              ))
            ) : (
              <Box component="p" sx={{ margin: 0, fontSize: 13, color: colors.soft }}>
                {texts.veripassRole.noPermissions}
              </Box>
            )}
          </AccessStack>
        ) : (
          <PeopleList ids={role?.people || []} names={names} texts={texts} colors={colors} />
        )}
      </Box>
    </PeopleDialog>
  );
};

/**
 * Who administers the organization only through the role of a product (board 462). For each
 * person: what happens today, what will happen when the rule applies, and the two ways out.
 */
export const VeripassRoleReviewDialog = ({
  isOpen,
  review,
  names,
  applicationNames,
  organizationName,
  onGive,
  onKeep,
  onClose,
  look,
}) => {
  const { copy, colors, locale } = look;
  const texts = copy.roles;
  const [busy, setBusy] = React.useState('');
  const [problem, setProblem] = React.useState('');
  const organization = organizationName || '';
  const run = async (key, action) => {
    setBusy(key);
    setProblem('');
    const outcome = await action();

    setBusy('');
    setProblem(outcome?.isDone || outcome?.isCancelled ? '' : outcome?.problem || ROLE_PROBLEMS.failed);
  };

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={fill(texts.review.title, { organization })}
      lead={texts.review.lead}
      icon={AdminPanelSettingsOutlinedIcon}
      width={640}
      onClose={onClose}
      colors={colors}
      copy={copy}
      actions={
        <SecurityButton colors={colors} onClick={onClose}>
          {copy.common.close}
        </SecurityButton>
      }
    >
      <AccessStack gap={14}>
        {problem && <AccessNotice tone="error">{problemText(problem, texts, {})}</AccessNotice>}
        {review.people.length === 0 && <AccessNotice tone="done">{texts.review.empty}</AccessNotice>}
        {review.people.map((person) => {
          const name = names[person.userId] || texts.people.nameless;
          const roleNames = person.roles.map((role) => role.roleName).filter(Boolean);
          const application = listText(
            [...new Set(person.roles.map((role) => applicationNames[role.appId] || texts.applications.unnamed))],
            texts.role.and,
            locale,
          );

          return (
            <Box key={person.userId} sx={{ border: `1px solid ${colors.hair}`, borderRadius: '8px', padding: '10px' }}>
              <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '10px' }}>
                <PeopleAvatar id={person.userId} name={name} size={28} colors={colors} />
                <Box sx={{ minWidth: 0 }}>
                  <Box sx={{ fontSize: 13, fontWeight: 600, color: colors.ink }}>{name}</Box>
                  <Box sx={{ fontSize: 13, color: colors.soft }}>
                    {fill(texts.review.byRole, { role: listText(roleNames, texts.role.and, locale) })}
                  </Box>
                </Box>
              </Box>
              <Box
                component="dl"
                sx={{ margin: '8px 0', display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 10px', fontSize: 13 }}
              >
                <Box component="dt" sx={{ fontWeight: 600, color: colors.ink }}>
                  {texts.review.today}
                </Box>
                <Box component="dd" sx={{ margin: 0, color: colors.soft }}>
                  {fill(texts.review.todayText, { organization, application })}
                </Box>
                <Box component="dt" sx={{ fontWeight: 600, color: colors.ink }}>
                  {texts.review.later}
                </Box>
                <Box component="dd" sx={{ margin: 0, color: colors.soft }}>
                  {fill(texts.review.laterText, { application })}
                </Box>
              </Box>
              <Box className="veripass-d-flex veripass-flex-wrap" sx={{ gap: '8px' }}>
                <SecurityButton
                  colors={colors}
                  kind="main"
                  isBusy={busy === `give-${person.userId}`}
                  disabled={Boolean(busy)}
                  onClick={() => run(`give-${person.userId}`, () => onGive({ userId: person.userId, name }))}
                >
                  {texts.review.give}
                </SecurityButton>
                <SecurityButton
                  colors={colors}
                  isBusy={busy === `keep-${person.userId}`}
                  disabled={Boolean(busy)}
                  onClick={() => run(`keep-${person.userId}`, () => onKeep({ person, name, application }))}
                >
                  {fill(texts.review.keep, { application })}
                </SecurityButton>
              </Box>
            </Box>
          );
        })}
        <AccessNotice tone="info">
          <strong>{texts.review.meanwhileTitle}.</strong> {texts.review.meanwhile}
        </AccessNotice>
      </AccessStack>
    </PeopleDialog>
  );
};

/**
 * A role of an application (board 468), new or saved: its name, the permissions of that
 * application it holds, how the application receives them, and who holds it. Deleting asks
 * first (board 469).
 */
export const VeripassApplicationRoleDialog = ({
  target,
  application,
  names,
  organizationName,
  isReadOnly,
  onSave,
  onDelete,
  onClose,
  look,
}) => {
  const { copy, colors, locale } = look;
  const texts = copy.roles;
  const role = target?.role || null;
  const isNew = Boolean(target) && !role;
  const [tab, setTab] = React.useState('details');
  const [name, setName] = React.useState('');
  const [chosen, setChosen] = React.useState([]);
  const [problem, setProblem] = React.useState('');
  const [isBusy, setBusy] = React.useState(false);
  const [isConfirming, setConfirming] = React.useState(false);
  const appName = application?.name || texts.applications.unnamed;
  const values = { application: appName, organization: organizationName || '', example: 'invoices.approve' };
  const options = application?.permissions || [];

  React.useEffect(() => {
    setTab('details');
    setName(role?.name || '');
    setChosen((role?.permissions || []).map((permission) => permission.id));
    setProblem('');
    setConfirming(false);
  }, [target, role]);

  const chosenPermissions = options.filter((permission) => chosen.includes(permission.id));
  const peopleCount = role?.people.length || 0;
  const lead = isNew
    ? fill(texts.role.lead, values)
    : fill(peopleCount === 1 ? texts.role.leadPeopleOne : peopleCount ? texts.role.leadPeopleMany : texts.role.lead, {
        ...values,
        count: peopleCount,
      });
  const tabs = [
    { key: 'details', label: texts.role.tabs.details },
    { key: 'permissions', label: `${texts.role.tabs.permissions} (${chosen.length})` },
    ...(isNew ? [] : [{ key: 'people', label: `${texts.role.tabs.people} (${peopleCount})` }]),
  ];

  const save = async () => {
    setBusy(true);
    setProblem('');
    const outcome = await onSave({ roleId: role?.id || '', applicationId: application.id, name, chosenIds: chosen });

    setBusy(false);

    if (outcome?.isDone) {
      onClose();
      return;
    }

    if (!outcome?.isCancelled) {
      setProblem(outcome?.problem || ROLE_PROBLEMS.failed);
    }
  };

  const remove = async () => {
    setBusy(true);
    const outcome = await onDelete({ roleId: role.id, name: role.name });

    setBusy(false);

    if (outcome?.isDone) {
      onClose();
      return;
    }

    setConfirming(false);

    if (!outcome?.isCancelled) {
      setProblem(outcome?.problem || ROLE_PROBLEMS.failed);
    }
  };

  if (isConfirming && role) {
    return (
      <PeopleDialog
        isOpen
        title={fill(texts.role.deleteTitle, { role: role.name })}
        icon={WorkspacesOutlinedIcon}
        width={480}
        onClose={() => setConfirming(false)}
        colors={colors}
        copy={copy}
        actions={
          <>
            <SecurityButton colors={colors} onClick={() => setConfirming(false)} disabled={isBusy}>
              {copy.common.cancel}
            </SecurityButton>
            <SecurityButton colors={colors} kind="danger" isBusy={isBusy} onClick={remove}>
              {texts.role.deleteConfirm}
            </SecurityButton>
          </>
        }
      >
        <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft }}>
          {fill(
            peopleCount === 1 ? texts.role.deleteTextOne : peopleCount ? texts.role.deleteTextMany : texts.role.deleteTextNone,
            { ...values, count: peopleCount },
          )}
        </Box>
      </PeopleDialog>
    );
  }

  return (
    <PeopleDialog
      isOpen={Boolean(target)}
      title={isNew ? texts.role.newTitle : role?.name || ''}
      lead={lead}
      icon={ManageAccountsOutlinedIcon}
      width={DIALOG_WIDTH}
      bodyHeight={BODY_HEIGHT}
      onClose={onClose}
      colors={colors}
      copy={copy}
      onSubmit={isReadOnly ? undefined : save}
      actions={
        <>
          {!isNew && !isReadOnly && (
            <SecurityButton
              colors={colors}
              kind="danger"
              sx={{ marginRight: 'auto' }}
              onClick={() => setConfirming(true)}
              disabled={isBusy}
            >
              {texts.role.delete}
            </SecurityButton>
          )}
          <SecurityButton colors={colors} onClick={onClose} disabled={isBusy}>
            {isReadOnly ? copy.common.close : copy.common.cancel}
          </SecurityButton>
          {!isReadOnly && (
            <SecurityButton colors={colors} kind="main" type="submit" isBusy={isBusy}>
              {copy.common.save}
            </SecurityButton>
          )}
        </>
      }
    >
      <PeopleTabs
        tabs={tabs}
        current={tab}
        onChange={setTab}
        label={texts.role.tabsLabel}
        colors={colors}
        idPrefix="veripass-app-role"
      />
      <Box
        role="tabpanel"
        id={`veripass-app-role-panel-${tab}`}
        sx={{ overflowY: 'auto', flex: 1, minHeight: 0, paddingTop: '4px' }}
      >
        <AccessStack gap={14}>
          {problem && <AccessNotice tone="error">{problemText(problem, texts, values)}</AccessNotice>}
          {tab === 'details' && (
            <PeopleField
              label={texts.role.name}
              value={name}
              onChange={(event) => setName(event.target.value)}
              error={problem === ROLE_PROBLEMS.required ? texts.problems.required : ''}
              disabled={isReadOnly}
              autoFocus={isNew}
              colors={colors}
            />
          )}
          {tab === 'permissions' && (
            <>
              {options.length ? (
                <PeopleAutocomplete
                  multiple
                  disableCloseOnSelect
                  options={options}
                  value={chosenPermissions}
                  getOptionLabel={(permission) => permission.name}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  onChange={(event, picked) => setChosen(picked.map((permission) => permission.id))}
                  renderTags={(picked, getTagProps) =>
                    picked.map((permission, index) => (
                      <Chip
                        {...getTagProps({ index })}
                        key={permission.id}
                        size="small"
                        label={permission.name}
                        sx={{ backgroundColor: colors.tint, color: colors.ink, '& .MuiChip-deleteIcon': { color: colors.soft } }}
                      />
                    ))
                  }
                  label={fill(texts.role.permissionsField, values)}
                  placeholder={fill(texts.role.permissionsPlaceholder, values)}
                  hint={fill(texts.role.permissionsHint, values)}
                  disabled={isReadOnly}
                  colors={colors}
                  copy={copy}
                />
              ) : (
                <AccessNotice tone="info">{sentenceOf(fill(texts.role.noPermissionsYet, values))}</AccessNotice>
              )}
              <AccessNotice tone="info">
                <strong>{titleStopOf(fill(texts.role.deliveryTitle, values))}</strong>{' '}
                {chosenPermissions.length
                  ? fill(texts.role.delivery, {
                      ...values,
                      permissions: listText(
                        chosenPermissions.map((permission) => permission.slug),
                        texts.role.and,
                        locale,
                      ),
                    })
                  : fill(texts.role.deliveryNone, values)}
              </AccessNotice>
            </>
          )}
          {tab === 'people' && <PeopleList ids={role?.people || []} names={names} texts={texts} colors={colors} />}
        </AccessStack>
      </Box>
    </PeopleDialog>
  );
};

export { countText, listText, problemText };
