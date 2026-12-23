import React from 'react';
import Box from '@mui/material/Box';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import AppsOutlinedIcon from '@mui/icons-material/AppsOutlined';
import CloudOffOutlinedIcon from '@mui/icons-material/CloudOffOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import { AccessNotice, AccessStack } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { organizationsOf } from '@components/organization/OrganizationSwitcher/switcher-flow';
import { VeripassSecurityProof } from '@components/security/account/proof/VeripassSecurityProof.component';
import {
  SecurityButton,
  SecurityHeading,
  SecurityLoading,
  SecurityRoot,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { usePeopleNames } from '@components/security/applications/shared/usePeopleNames.hook';
import {
  PEOPLE_NARROW,
  PeopleDialog,
  PeopleEmpty,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { useAuth } from '@hooks/useAuth.hook';

import {
  VeripassApplicationRoleDialog,
  VeripassRoleDialog,
  VeripassRoleReviewDialog,
  countText,
} from './dialogs/VeripassRoleDialogs.component';
import { ApplicationPermissionsList } from './permissions/ApplicationPermissionsList.component';
import { VERIPASS_ROLES_SHOWN, emptyApplicationOf, sentenceOf, titleStopOf } from './shared/organization-roles-flow';
import { organizationRolesCopyOf } from './shared/organization-roles.copy';
import { useOrganizationRoles } from './useOrganizationRoles.hook';

const PANEL_WIDTH = 1040;

const DONE_TEXTS = {
  permissionCreated: ['permissions', 'created'],
  permissionChanged: ['permissions', 'changed'],
  roleCreated: ['role', 'created'],
  roleSaved: ['role', 'saved'],
  roleDeleted: ['role', 'deleted'],
  given: ['review', 'given'],
  kept: ['review', 'kept'],
};

function doneTextOf(change, texts) {
  const [group, key] = DONE_TEXTS[change?.change] || [];

  if (!group) {
    return '';
  }

  return fill(texts[group][key], { name: change.name, person: change.name, application: change.application || '' });
}

const cardSx = (colors) => ({
  border: `1px solid ${colors.hair}`,
  borderRadius: '8px',
  padding: '6px 10px',
  backgroundColor: colors.surface,
});

const ColumnHeading = ({ title, lead, colors }) => (
  <Box>
    <Box component="h2" sx={{ margin: 0, fontSize: 15, lineHeight: '20px', fontWeight: 700, color: colors.ink }}>
      {title}
    </Box>
    <Box component="p" sx={{ margin: '2px 0 0', fontSize: 13, lineHeight: '18px', color: colors.soft }}>
      {lead}
    </Box>
  </Box>
);

/** A card of a role: its name, what it gives in a line, how many people hold it, and how to open it. */
const RoleCard = ({ icon: Icon = null, name, summary, people, actionLabel, onOpen, texts, colors }) => (
  <Box component="li" className="veripass-d-flex veripass-align-items-center" sx={{ ...cardSx(colors), gap: '10px' }}>
    {Icon && (
      <Box
        component="span"
        aria-hidden="true"
        className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
        sx={{ width: 30, height: 30, borderRadius: '6px', backgroundColor: colors.tint, color: colors.accent, flex: 'none' }}
      >
        <Icon sx={{ fontSize: 16 }} />
      </Box>
    )}
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Box sx={{ fontSize: 13, lineHeight: '18px', fontWeight: 600, color: colors.ink }}>{name}</Box>
      <Box sx={{ fontSize: 12, lineHeight: '16px', color: colors.soft }}>{summary}</Box>
    </Box>
    <Box sx={{ fontSize: 12, color: colors.soft, whiteSpace: 'nowrap', [PEOPLE_NARROW]: { display: 'none' } }}>
      {countText(people.length, texts.people)}
    </Box>
    <SecurityButton colors={colors} kind="quiet" onClick={onOpen} aria-label={`${actionLabel}: ${name}`}>
      {actionLabel}
    </SecurityButton>
  </Box>
);

const listSx = { listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '6px' };

const Panel = ({ organizationId, organizationName, applicationId, applicationName, look, onGiveRole, onChanged, ...args }) => {
  const { copy, colors, locale } = look;
  const texts = copy.roles;
  const roles = useOrganizationRoles({ organizationId, locale, onChanged, ...args });
  const { access, layers, catalog, review, isReadOnly } = roles;
  const canManage = access.canManage;
  const [isShowingAll, setShowingAll] = React.useState(false);
  const [veripassRole, setVeripassRole] = React.useState(null);
  const [roleTarget, setRoleTarget] = React.useState(null);
  const [permissionsOf, setPermissionsOf] = React.useState('');
  const [isReviewing, setReviewing] = React.useState(false);
  const isVeripassApplication = Boolean(applicationId) && layers.veripassApplicationIds.includes(applicationId);
  const applications = applicationId
    ? isVeripassApplication
      ? []
      : [
          layers.applications.find((application) => application.id === applicationId) ||
            emptyApplicationOf({ id: applicationId, name: applicationName }),
        ]
    : layers.applications;
  const applicationNames = React.useMemo(
    () => Object.fromEntries(layers.applications.map((application) => [application.id, application.name])),
    [layers.applications],
  );
  const peopleIds = React.useMemo(
    () => [
      ...layers.veripass.flatMap((role) => role.people),
      ...layers.applications.flatMap((application) => application.roles.flatMap((role) => role.people)),
      ...review.people.map((person) => person.userId),
    ],
    [layers, review.people],
  );
  const names = usePeopleNames({ services: roles.services, ids: peopleIds, scope: organizationId });
  const done = doneTextOf(roles.lastChange, texts);
  const shownVeripass = isShowingAll ? layers.veripass : layers.veripass.slice(0, VERIPASS_ROLES_SHOWN);
  const roleApplication = roleTarget
    ? layers.applications.find((application) => application.id === roleTarget.applicationId)
    : null;
  const permissionsApplication = layers.applications.find((application) => application.id === permissionsOf) || null;
  const reviewCount = review.people.length;
  const values = { organization: organizationName || '', count: reviewCount };

  if (roles.hasFailed) {
    return (
      <PeopleEmpty
        icon={CloudOffOutlinedIcon}
        title={texts.panel.failedTitle}
        text={texts.panel.failedText}
        colors={colors}
        action={
          <SecurityButton colors={colors} kind="main" onClick={roles.reload}>
            {copy.common.retry}
          </SecurityButton>
        }
      />
    );
  }

  if (roles.isLoading) {
    return <SecurityLoading label={copy.common.loading} colors={colors} rows={6} />;
  }

  if (!roles.canSee) {
    return <PeopleEmpty icon={AdminPanelSettingsOutlinedIcon} text={texts.panel.forbidden} colors={colors} tone="block" />;
  }

  const veripassColumn = (!applicationId || isVeripassApplication) && (
    <AccessStack gap={10}>
      {isVeripassApplication ? (
        <AccessNotice tone="info">
          <strong>{titleStopOf(texts.veripassApplication.rolesTitle)}</strong> {texts.veripassApplication.roles}
        </AccessNotice>
      ) : (
        <ColumnHeading title={texts.veripass.title} lead={texts.veripass.lead} colors={colors} />
      )}
      <Box component="ul" sx={listSx}>
        {shownVeripass.map((role) => (
          <RoleCard
            key={role.id}
            icon={LockOutlinedIcon}
            name={texts.veripass.names[role.slug] || role.name}
            summary={texts.veripass.summaries[role.slug] || ''}
            people={role.people}
            actionLabel={copy.common.view}
            onOpen={() => setVeripassRole(role)}
            texts={texts}
            colors={colors}
          />
        ))}
      </Box>
      {layers.veripass.length > VERIPASS_ROLES_SHOWN && (
        <Box>
          <SecurityButton
            colors={colors}
            kind="quiet"
            onClick={() => setShowingAll((shown) => !shown)}
            aria-expanded={isShowingAll}
          >
            {isShowingAll ? texts.veripass.showFewer : fill(texts.veripass.showAll, { count: layers.veripass.length })}
          </SecurityButton>
        </Box>
      )}
    </AccessStack>
  );

  const applicationsColumn = !isVeripassApplication && (
    <AccessStack gap={10}>
      {!applicationId && <ColumnHeading title={texts.applications.title} lead={texts.applications.lead} colors={colors} />}
      {applications.length === 0 && <AccessNotice tone="info">{texts.applications.empty}</AccessNotice>}
      {applications.map((application) => {
        const appName = application.name || applicationName || texts.applications.unnamed;
        const ownCount = application.permissions.length;

        return (
          <Box key={application.id} component="section" aria-label={appName} sx={{ display: 'grid', gap: '8px' }}>
            <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '8px' }}>
              <AppsOutlinedIcon sx={{ fontSize: 16, color: colors.soft }} aria-hidden="true" />
              <Box component="h3" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', fontWeight: 700, color: colors.ink }}>
                {sentenceOf(appName)}
              </Box>
              <Box component="span" sx={{ fontSize: 13, color: colors.soft, flex: 1 }}>
                {ownCount === 1
                  ? texts.applications.permissionsOne
                  : ownCount
                    ? fill(texts.applications.permissionsMany, { count: ownCount })
                    : texts.applications.permissionsNone}
              </Box>
              <SecurityButton
                colors={colors}
                kind="quiet"
                lead={<KeyOutlinedIcon sx={{ fontSize: 16 }} />}
                onClick={() => setPermissionsOf(application.id)}
                aria-label={`${texts.applications.permissions}: ${appName}`}
              >
                {texts.applications.permissions}
              </SecurityButton>
              {canManage && (
                <SecurityButton
                  colors={colors}
                  lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
                  onClick={() => setRoleTarget({ applicationId: application.id, role: null })}
                  aria-label={`${texts.applications.newRole}: ${appName}`}
                >
                  {texts.applications.newRole}
                </SecurityButton>
              )}
            </Box>
            {application.roles.length ? (
              <Box component="ul" sx={listSx}>
                {application.roles.map((role) => (
                  <RoleCard
                    key={role.id}
                    name={role.name}
                    summary={
                      role.permissions.length
                        ? role.permissions.map((permission) => permission.name).join(', ')
                        : texts.applications.noPermissionsInRole
                    }
                    people={role.people}
                    actionLabel={canManage ? copy.common.open : copy.common.view}
                    onOpen={() => setRoleTarget({ applicationId: application.id, role })}
                    texts={texts}
                    colors={colors}
                  />
                ))}
              </Box>
            ) : (
              <Box component="p" sx={{ margin: 0, fontSize: 13, color: colors.soft }}>
                {sentenceOf(fill(texts.applications.noRoles, { application: appName }))}
              </Box>
            )}
          </Box>
        );
      })}
    </AccessStack>
  );

  return (
    <>
      {done && <AccessNotice tone="done">{done}</AccessNotice>}
      {isReadOnly && (
        <AccessNotice tone="info">
          <strong>{titleStopOf(texts.panel.readOnlyTitle)}</strong> {texts.panel.readOnly}
        </AccessNotice>
      )}
      {reviewCount > 0 && !applicationId && (
        <AccessNotice tone="warn">
          <Box component="span" sx={{ display: 'block', fontWeight: 600, [PEOPLE_NARROW]: { display: 'none' } }}>
            {fill(reviewCount === 1 ? texts.panel.reviewTitleOne : texts.panel.reviewTitleMany, values)}
          </Box>
          <Box component="span" sx={{ display: 'none', fontWeight: 600, [PEOPLE_NARROW]: { display: 'block' } }}>
            {fill(reviewCount === 1 ? texts.panel.reviewTitleShortOne : texts.panel.reviewTitleShortMany, values)}
          </Box>
          <Box component="span" sx={{ display: 'block', [PEOPLE_NARROW]: { display: 'none' } }}>
            {texts.panel.reviewText}
          </Box>
          <Box component="span" sx={{ display: 'none', [PEOPLE_NARROW]: { display: 'block' } }}>
            {texts.panel.reviewTextShort}
          </Box>
          {canManage && (
            <Box component="span" sx={{ display: 'block', marginTop: '8px' }}>
              <SecurityButton colors={colors} onClick={() => setReviewing(true)}>
                {texts.panel.review}
              </SecurityButton>
            </Box>
          )}
        </AccessNotice>
      )}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: applicationId ? '1fr' : 'minmax(0, 1fr) minmax(0, 1.25fr)',
          gap: '20px',
          alignItems: 'start',
          [PEOPLE_NARROW]: { gridTemplateColumns: '1fr', gap: '16px' },
        }}
      >
        {veripassColumn}
        {applicationsColumn}
      </Box>
      <VeripassRoleDialog
        role={veripassRole}
        catalog={catalog}
        names={names}
        organizationName={organizationName}
        onClose={() => setVeripassRole(null)}
        onGiveRole={canManage && onGiveRole ? onGiveRole : null}
        look={look}
      />
      <VeripassApplicationRoleDialog
        target={roleTarget}
        application={roleApplication}
        names={names}
        organizationName={organizationName}
        isReadOnly={!canManage}
        onSave={roles.saveRole}
        onDelete={roles.deleteRole}
        onClose={() => setRoleTarget(null)}
        look={look}
      />
      <VeripassRoleReviewDialog
        isOpen={isReviewing}
        review={review}
        names={names}
        applicationNames={applicationNames}
        organizationName={organizationName}
        onGive={roles.giveVeripassAdministrator}
        onKeep={roles.keepToApplication}
        onClose={() => setReviewing(false)}
        look={look}
      />
      <PeopleDialog
        isOpen={Boolean(permissionsApplication)}
        title={fill(texts.permissions.title, { application: permissionsApplication?.name || texts.applications.unnamed })}
        icon={KeyOutlinedIcon}
        width={640}
        onClose={() => setPermissionsOf('')}
        colors={colors}
        copy={copy}
        actions={
          <SecurityButton colors={colors} onClick={() => setPermissionsOf('')}>
            {copy.common.close}
          </SecurityButton>
        }
      >
        {permissionsApplication && (
          <ApplicationPermissionsList
            application={permissionsApplication}
            catalog={catalog}
            canManage={canManage}
            onCreate={roles.createPermission}
            onChange={roles.changePermission}
            look={look}
          />
        )}
      </PeopleDialog>
      <VeripassSecurityProof proof={roles.proofDialog} copy={copy} colors={colors} />
    </>
  );
};

/** The organization the panel shows: the one named, or the active one of the session. */
function useShownOrganization({ organizationId, organizationName }) {
  const auth = useAuth();
  const own = React.useMemo(() => {
    const id = auth?.user?.memberships?.active?.organization_id || '';
    const found = organizationsOf(auth?.user, { defaultName: '', defaultRole: '' }).find((entry) => entry.id === id);

    return { id, name: found?.name || '' };
  }, [auth?.user]);
  const id = organizationId || own.id;

  return { id, name: organizationName || (id === own.id ? own.name : '') };
}

/**
 * The roles and permissions of an organization in its two layers (decision 0041 of the service).
 * On the left, the roles of Veripass: they come with Veripass, administer the organization and
 * never change. On the right, each application with its own permissions and roles, which the
 * organization creates and only that application receives. Above them, who still administers the
 * organization only through the role of a product, with a way to review it.
 *
 * A person who may only read sees everything and changes nothing. Every change asks the person
 * to confirm it is them when the service requires it.
 *
 * @component
 * @param {Object} props
 * @param {string} [props.organizationId] The organization. By default the active one of the session.
 * @param {string} [props.organizationName] Its name, for the sentences.
 * @param {string} [props.applicationId] Shows only the roles of this application (its Roles tab).
 * @param {string} [props.applicationName] Name of that application, when the organization does not list it.
 * @param {Function} [props.onGiveRole] Called with `{ role }` from a role of Veripass: the host opens where roles are given.
 * @param {Object} [props.ui] `{ theme, copy }`; texts are replaced through `copy.roles`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {boolean} [props.isFramed=true] Draws the page behind the panel.
 * @param {boolean} [props.hasHeading=true] Draws the title and its sentence.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onChanged] Called with `{ change, name }` after every change.
 */
export const VeripassOrganizationRoles = ({
  organizationId = '',
  organizationName = '',
  applicationId = '',
  applicationName = '',
  onGiveRole = null,
  ui = null,
  locale = 'en',
  isFramed = true,
  hasHeading = true,
  services = null,
  apiKey = '',
  environment = undefined,
  onChanged = null,
}) => {
  const copy = React.useMemo(() => organizationRolesCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = React.useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const look = { copy, colors, locale };
  const texts = copy.roles.panel;
  const shown = useShownOrganization({ organizationId, organizationName });

  return (
    <SecurityRoot colors={colors} padded={isFramed} sx={{ maxWidth: PANEL_WIDTH }}>
      <AccessStack gap={16}>
        {hasHeading && (
          <SecurityHeading
            title={texts.title}
            lead={shown.name ? fill(texts.lead, { organization: shown.name }) : texts.leadNoName}
            leadShort={shown.name ? fill(texts.leadShort, { organization: shown.name }) : ''}
            colors={colors}
          />
        )}
        {shown.id ? (
          <Panel
            key={shown.id}
            organizationId={shown.id}
            organizationName={shown.name}
            applicationId={applicationId}
            applicationName={applicationName}
            look={look}
            onGiveRole={onGiveRole}
            services={services}
            apiKey={apiKey}
            environment={environment}
            onChanged={onChanged}
          />
        ) : (
          <AccessNotice tone="info">{texts.noOrganization}</AccessNotice>
        )}
      </AccessStack>
    </SecurityRoot>
  );
};

/**
 * The own permissions of one application (boards 464 to 467), for its Permissions tab: what each
 * one is called, what the application reads, and how many roles hold it.
 *
 * @component
 * @param {Object} props
 * @param {string} props.applicationId The application.
 * @param {string} [props.applicationName] Its name, when the organization does not list it.
 * @param {string} [props.organizationId] The organization. By default the active one of the session.
 * @param {string} [props.organizationName] Its name.
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {boolean} [props.isFramed=false] Draws the page behind the list.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onChanged] Called with `{ change, name }` after every change.
 */
export const VeripassApplicationPermissions = ({
  applicationId,
  applicationName = '',
  organizationId = '',
  organizationName = '',
  ui = null,
  locale = 'en',
  isFramed = false,
  services = null,
  apiKey = '',
  environment = undefined,
  onChanged = null,
}) => {
  const copy = React.useMemo(() => organizationRolesCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = React.useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const look = { copy, colors, locale };
  const shown = useShownOrganization({ organizationId, organizationName });

  return (
    <SecurityRoot colors={colors} padded={isFramed} sx={{ maxWidth: 880 }}>
      {shown.id ? (
        <PermissionsPanel
          key={shown.id}
          organizationId={shown.id}
          applicationId={applicationId}
          applicationName={applicationName}
          look={look}
          services={services}
          apiKey={apiKey}
          environment={environment}
          onChanged={onChanged}
        />
      ) : (
        <AccessNotice tone="info">{copy.roles.panel.noOrganization}</AccessNotice>
      )}
    </SecurityRoot>
  );
};

const PermissionsPanel = ({ organizationId, applicationId, applicationName, look, onChanged, ...args }) => {
  const { copy, colors, locale } = look;
  const texts = copy.roles;
  const roles = useOrganizationRoles({ organizationId, locale, onChanged, ...args });
  const application = roles.layers.applications.find((entry) => entry.id === applicationId) || null;
  const done = doneTextOf(roles.lastChange, texts);

  if (roles.hasFailed) {
    return (
      <PeopleEmpty
        icon={CloudOffOutlinedIcon}
        title={texts.panel.failedTitle}
        text={texts.panel.failedText}
        colors={colors}
        action={
          <SecurityButton colors={colors} kind="main" onClick={roles.reload}>
            {copy.common.retry}
          </SecurityButton>
        }
      />
    );
  }

  if (roles.isLoading) {
    return <SecurityLoading label={copy.common.loading} colors={colors} rows={4} />;
  }

  if (!roles.canSee) {
    return <PeopleEmpty icon={AdminPanelSettingsOutlinedIcon} text={texts.panel.forbidden} colors={colors} tone="block" />;
  }

  return (
    <AccessStack gap={12}>
      {done && <AccessNotice tone="done">{done}</AccessNotice>}
      {roles.isReadOnly && (
        <AccessNotice tone="info">
          <strong>{titleStopOf(texts.panel.readOnlyTitle)}</strong> {texts.panel.readOnly}
        </AccessNotice>
      )}
      {roles.layers.veripassApplicationIds.includes(applicationId) ? (
        <AccessNotice tone="info">
          <strong>{texts.veripassApplication.permissionsTitle}.</strong> {texts.veripassApplication.permissions}
        </AccessNotice>
      ) : (
        <ApplicationPermissionsList
          application={
            application
              ? { ...application, name: application.name || applicationName }
              : emptyApplicationOf({ id: applicationId, name: applicationName })
          }
          catalog={roles.catalog}
          canManage={roles.access.canManage}
          onCreate={roles.createPermission}
          onChange={roles.changePermission}
          look={look}
        />
      )}
      <VeripassSecurityProof proof={roles.proofDialog} copy={copy} colors={colors} />
    </AccessStack>
  );
};
