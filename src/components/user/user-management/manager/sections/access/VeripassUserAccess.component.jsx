import React, { useState } from 'react';
import { Box, Menu, MenuItem } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined';

import { floatingPaperOf } from '@components/auth/access/shared/access-theme';
import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityFailure } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import {
  PEOPLE_NARROW,
  PeopleAvatar,
  PeopleButton,
  PeopleCard,
  PeopleLink,
  PeopleSkeleton,
} from '../../../shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES, longDayOf, pluralOf } from '../../../shared/people-flow';
import { PanelRow, PanelRows, PanelSectionHeading, PanelText } from '../../shell/VeripassUserPanelElements.component';
import { USER_SECTIONS } from '../../user-manager-flow';
import { accessLayersOf, accessSummaryOf, roleScopeOf, roleNameOf } from '../../user-access-map';
import { useUserAccess } from './useUserAccess.hook';
import {
  UserAddOrganizationDialog,
  UserAddRoleDialog,
  UserApplyProfileDialog,
  UserRemoveRoleDialog,
  UserRoleAllowsDialog,
  roleTextOf,
  scopeTextOf,
} from './VeripassUserAccessDialogs.component';
import { TYPE_WEIGHTS } from '@constants/compact-look';

const DIALOGS = Object.freeze({ addRole: 'addRole', applyProfile: 'applyProfile', addOrganization: 'addOrganization' });

const countTextOf = (count, one, many) => (count === 1 ? one : fill(many, { count }));

const summaryTextOf = ({ organization, detail, copy }) => {
  const { roleCount, applicationCount, onlyRole } = accessSummaryOf(organization);
  const teamCount = detail?.teamRoles.length || 0;

  // What comes through the teams is known once the organization is opened.
  if (teamCount) {
    const roles = countTextOf(roleCount + teamCount, copy.access.rolesOne, copy.access.rolesMany);

    return roleCount
      ? fill(copy.access.summaryMixed, {
          roles,
          own: countTextOf(roleCount, copy.access.ownOne, copy.access.ownMany),
          teams: countTextOf(teamCount, copy.access.teamsOne, copy.access.teamsMany),
        })
      : fill(copy.access.summaryOnlyTeams, { roles });
  }

  if (!roleCount) {
    return copy.access.summaryNone;
  }

  if (onlyRole) {
    return roleTextOf(onlyRole, detail, copy);
  }

  const roles = fill(copy.access.rolesMany, { count: roleCount });

  if (!applicationCount) {
    return roles;
  }

  return fill(copy.access.summaryMany, {
    roles,
    applications: pluralOf(applicationCount, {
      one: copy.access.applicationsOne,
      many: fill(copy.access.applicationsMany, { count: applicationCount }),
    }),
  });
};

const periodTextOf = ({ role, copy, locale }) =>
  [
    role.since ? fill(copy.access.since, { day: longDayOf(role.since, locale) }) : '',
    role.until ? fill(copy.access.until, { day: longDayOf(role.until, locale) }) : '',
  ]
    .filter(Boolean)
    .join(', ');

const RoleRow = ({ role, detail, manageReason, look, onAllows, onRemove }) => {
  const { copy, colors, locale } = look;
  const name = roleTextOf(role, detail, copy);
  const scope = roleScopeOf(role, detail);
  const period = periodTextOf({ role, copy, locale });

  return (
    <PanelRow
      title={name}
      titleAs="h5"
      summary={[scopeTextOf(scope, copy), period].filter(Boolean).join('. ')}
      colors={colors}
      action={
        <>
          <PeopleLink
            colors={colors}
            aria-label={fill(copy.access.whatAllowsLabel, { role: name })}
            onClick={() =>
              onAllows({
                roleId: role.roleId,
                slug: role.roleSlug || detail?.rolesById.get(role.roleId)?.slug || '',
                name,
                scope,
              })
            }
          >
            {copy.access.whatAllows}
          </PeopleLink>
          <PeopleButton
            colors={colors}
            kind="quiet"
            aria-label={fill(copy.access.removeRoleLabel, { role: name })}
            reason={manageReason}
            onClick={() => onRemove({ id: role.id, name })}
          >
            {copy.common.remove}
          </PeopleButton>
        </>
      }
    />
  );
};

/** A role the person holds because a team gives it: it is not removed here, the team is opened instead. */
const TeamRoleRow = ({ role, detail, look, onAllows, onOpenTeam }) => {
  const { copy, colors } = look;
  const [anchor, setAnchor] = useState(null);
  const name = roleTextOf(role, detail, copy);
  const scope = roleScopeOf(role, detail);
  const [onlyTeam] = role.teams;
  const isSeveral = role.teams.length > 1;
  const teamNames = role.teams.map((team) => team.name);
  const through = isSeveral
    ? fill(copy.access.byTeams, {
        teams: `${teamNames.slice(0, -1).join(', ')} ${copy.access.and} ${teamNames[teamNames.length - 1]}`,
      })
    : fill(copy.access.byTeam, { team: onlyTeam.name });

  return (
    <PanelRow
      title={name}
      titleAs="h5"
      summary={`${scopeTextOf(scope, copy)}. ${through}`}
      colors={colors}
      action={
        <>
          <PeopleLink
            colors={colors}
            aria-label={fill(copy.access.whatAllowsLabel, { role: name })}
            onClick={() =>
              onAllows({
                roleId: role.roleId,
                slug: role.roleSlug || detail?.rolesById.get(role.roleId)?.slug || '',
                name,
                scope,
              })
            }
          >
            {copy.access.whatAllows}
          </PeopleLink>
          <PeopleButton
            colors={colors}
            aria-label={
              isSeveral
                ? fill(copy.access.openTeamsLabel, { role: name })
                : fill(copy.access.openTeamLabel, { team: onlyTeam.name })
            }
            aria-haspopup={isSeveral ? 'menu' : undefined}
            reason={onOpenTeam ? '' : copy.access.openTeamReason}
            lead={isSeveral ? <ExpandMoreOutlinedIcon sx={{ fontSize: 16 }} /> : null}
            onClick={(event) => (isSeveral ? setAnchor(event.currentTarget) : onOpenTeam(onlyTeam.id))}
          >
            {copy.access.openTeam}
          </PeopleButton>
          <Menu
            anchorEl={anchor}
            open={Boolean(anchor)}
            onClose={() => setAnchor(null)}
            slotProps={{ paper: { sx: floatingPaperOf(colors) } }}
          >
            {role.teams.map((team) => (
              <MenuItem
                key={team.id}
                onClick={() => {
                  setAnchor(null);
                  onOpenTeam(team.id);
                }}
                sx={{ fontFamily: 'inherit', fontSize: 13 }}
              >
                {team.name}
              </MenuItem>
            ))}
          </Menu>
        </>
      }
    />
  );
};

const OrganizationDetail = ({
  organization,
  organizationName,
  access,
  manageReason,
  look,
  onAllows,
  onRemove,
  onDialog,
  onOpenTeam,
  onReviewRoles,
}) => {
  const { copy, colors } = look;
  const state = access.detail?.state || LOAD_STATES.loading;
  const detail = access.detail?.value || null;

  if (state === LOAD_STATES.loading) {
    return <PeopleSkeleton label={copy.access.detailLoading} rows={2} height={44} colors={colors} />;
  }

  if (state === LOAD_STATES.failed) {
    return (
      <SecurityFailure
        message={copy.access.detailFailed}
        retryLabel={copy.common.retry}
        onRetry={access.retryDetail}
        colors={colors}
      />
    );
  }

  const layers = accessLayersOf({ roles: organization.roles, teamRoles: detail.teamRoles, detail });
  const hasAnyRole = organization.roles.length > 0 || detail.teamRoles.length > 0;

  return (
    <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '16px' }}>
      {!hasAnyRole && <PanelText colors={colors}>{copy.access.noRoles}</PanelText>}
      {layers.throughProduct && (
        <AccessNotice tone="warn">
          <Box component="span" sx={{ display: 'block', fontWeight: TYPE_WEIGHTS.strong }}>
            {fill(copy.access.throughProductTitle, { organization: organizationName })}
          </Box>
          {fill(copy.access.throughProduct, {
            role: roleNameOf(layers.throughProduct.role, detail),
            application: layers.throughProduct.application || copy.access.nameless,
          })}
          {onReviewRoles && (
            <Box component="span" sx={{ display: 'block', marginTop: '6px' }}>
              <PeopleLink colors={colors} onClick={() => onReviewRoles(organization.id)}>
                {copy.access.review}
              </PeopleLink>
            </Box>
          )}
        </AccessNotice>
      )}
      {hasAnyRole &&
        [
          { key: 'veripass', title: copy.access.inVeripass, roles: layers.veripass, teamRoles: layers.teamVeripass },
          {
            key: 'applications',
            title: copy.access.inApplications,
            roles: layers.applications,
            teamRoles: layers.teamApplications,
          },
        ].map((group) => (
          <Box key={group.key} className="veripass-d-flex veripass-flex-column" sx={{ gap: '2px' }}>
            <Box
              component="h4"
              sx={{ margin: 0, fontSize: 13, lineHeight: '18px', fontWeight: TYPE_WEIGHTS.strong, color: colors.soft }}
            >
              {group.title}
            </Box>
            {!group.roles.length && !group.teamRoles.length && (
              <PanelText colors={colors}>
                {group.key === 'veripass' ? copy.access.noVeripassRole : copy.access.noApplicationRole}
              </PanelText>
            )}
            <PanelRows label={group.title}>
              {group.roles.map((role) => (
                <RoleRow
                  key={role.id}
                  role={role}
                  detail={detail}
                  manageReason={manageReason}
                  look={look}
                  onAllows={onAllows}
                  onRemove={onRemove}
                />
              ))}
              {group.teamRoles.map((role) => (
                <TeamRoleRow key={role.id} role={role} detail={detail} look={look} onAllows={onAllows} onOpenTeam={onOpenTeam} />
              ))}
            </PanelRows>
          </Box>
        ))}
      {detail.teamRoles.length > 0 && <PanelText colors={colors}>{copy.access.teamRolesNote}</PanelText>}
      <PanelText colors={colors}>
        {detail.teamNames.length ? fill(copy.access.teams, { teams: detail.teamNames.join(', ') }) : copy.access.noTeams}
      </PanelText>
      <Box className="veripass-d-flex veripass-flex-wrap" sx={{ gap: '10px', [PEOPLE_NARROW]: { flexDirection: 'column' } }}>
        <PeopleButton
          colors={colors}
          reason={manageReason}
          lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
          onClick={() => onDialog(DIALOGS.addRole)}
          sx={{ [PEOPLE_NARROW]: { width: '100%' } }}
        >
          {copy.access.addRole}
        </PeopleButton>
        <PeopleButton
          colors={colors}
          reason={manageReason}
          onClick={() => onDialog(DIALOGS.applyProfile)}
          sx={{ [PEOPLE_NARROW]: { width: '100%' } }}
        >
          {copy.access.applyProfile}
        </PeopleButton>
      </Box>
    </Box>
  );
};

/**
 * Section "Organizations and roles" of an account: one list of the organizations of the person,
 * each opened in its place to see and change the roles they hold there.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {Object} props.services What `usePeopleServices` answers.
 * @param {{ organization: { id: string, name: string } }} props.session Who looks and from which organization.
 * @param {boolean} [props.canManage=true] False when the host knows the person may not manage members.
 * @param {Function} [props.onOpenTeam] Called with `(organizationId, teamId)` to open the team that gives a role.
 *   Without it the action keeps its place and says where teams are opened.
 * @param {Function} [props.onReviewRoles] Called with `(organizationId)` to open the roles of the organization, where
 *   who administers it only through a product is reviewed. Without it the notice says so and offers nothing.
 * @param {{ copy: Object, colors: Object, locale: string }} props.look
 */
export const VeripassUserAccess = ({
  account,
  services,
  session,
  canManage = true,
  look,
  onOpenTeam = null,
  onReviewRoles = null,
}) => {
  const { copy, colors, locale } = look;
  const access = useUserAccess({ services, account, locale });
  const [dialog, setDialog] = useState(null);
  const [allows, setAllows] = useState(null);
  const [removing, setRemoving] = useState(null);
  const personName = account.name || copy.shell.nameless;
  const manageReason = canManage ? '' : copy.access.manageReason;
  const opened = access.organizations.find((organization) => organization.id === access.openId) || null;
  const openedName = opened?.name || copy.access.nameless;
  const offered = [session.organization].filter(
    (organization) => organization.id && !access.organizations.some((known) => known.id === organization.id),
  );
  const addOrganizationReason = manageReason || (offered.length ? '' : copy.access.addOrganizationReason);

  return (
    <>
      <PanelSectionHeading
        section={USER_SECTIONS.accessMap}
        account={account}
        look={look}
        action={
          <PeopleButton
            colors={colors}
            reason={access.state === LOAD_STATES.ready ? addOrganizationReason : copy.common.loading}
            lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={() => setDialog(DIALOGS.addOrganization)}
          >
            {copy.access.addOrganization}
          </PeopleButton>
        }
      />
      <PeopleCard colors={colors} aria-label={copy.sections['access-map']}>
        {access.state === LOAD_STATES.loading && (
          <PeopleSkeleton label={copy.access.loading} rows={3} height={60} colors={colors} />
        )}
        {access.state === LOAD_STATES.failed && (
          <SecurityFailure
            message={copy.common.loadFailed}
            retryLabel={copy.common.retry}
            onRetry={access.reload}
            colors={colors}
          />
        )}
        {access.state === LOAD_STATES.refused && <AccessNotice tone="info">{copy.access.refused}</AccessNotice>}
        {access.state === LOAD_STATES.ready && !access.organizations.length && (
          <PanelText colors={colors}>{copy.access.empty}</PanelText>
        )}
        {access.state === LOAD_STATES.ready && (
          <PanelRows>
            {access.organizations.map((organization) => {
              const isOpen = organization.id === access.openId;
              const name = organization.name || copy.access.nameless;

              return (
                <PanelRow
                  key={organization.id}
                  mark={
                    <PeopleAvatar
                      name={name}
                      id={organization.id}
                      src={organization.logoSrc}
                      size={36}
                      isSquare
                      colors={colors}
                    />
                  }
                  title={name}
                  titleAs="h3"
                  summary={summaryTextOf({ organization, detail: isOpen ? access.detail?.value : null, copy })}
                  toggle={{
                    isOpen,
                    label: fill(isOpen ? copy.access.collapseLabel : copy.access.manageLabel, { organization: name }),
                    onToggle: () => access.toggle(organization.id),
                  }}
                  colors={colors}
                >
                  {isOpen && (
                    <OrganizationDetail
                      organization={organization}
                      access={access}
                      manageReason={manageReason}
                      look={look}
                      onAllows={setAllows}
                      onRemove={setRemoving}
                      onDialog={setDialog}
                      onOpenTeam={onOpenTeam ? (teamId) => onOpenTeam(organization.id, teamId) : null}
                      organizationName={organization.name || copy.access.nameless}
                      onReviewRoles={onReviewRoles}
                    />
                  )}
                </PanelRow>
              );
            })}
          </PanelRows>
        )}
      </PeopleCard>
      <UserRoleAllowsDialog
        role={allows}
        organizationName={openedName}
        loadPermissions={access.loadPermissions}
        look={look}
        onClose={() => setAllows(null)}
      />
      <UserAddRoleDialog
        isOpen={dialog === DIALOGS.addRole}
        detail={access.detail?.value || null}
        personName={personName}
        organizationName={openedName}
        look={look}
        onClose={() => setDialog(null)}
        onSubmit={(role) => access.addRole({ organizationId: access.openId, ...role })}
      />
      <UserApplyProfileDialog
        isOpen={dialog === DIALOGS.applyProfile}
        detail={access.detail?.value || null}
        loadProfiles={() => access.loadProfiles(access.openId)}
        look={look}
        onClose={() => setDialog(null)}
        onSubmit={access.applyProfile}
      />
      <UserAddOrganizationDialog
        isOpen={dialog === DIALOGS.addOrganization}
        organizations={offered}
        look={look}
        onClose={() => setDialog(null)}
        onSubmit={access.addToOrganization}
      />
      <UserRemoveRoleDialog
        role={removing}
        personName={personName}
        organizationName={openedName}
        look={look}
        onClose={() => setRemoving(null)}
        onConfirm={access.removeRole}
      />
    </>
  );
};
