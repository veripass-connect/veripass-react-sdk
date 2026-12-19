import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Popover, Tooltip } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import FormatListBulletedOutlinedIcon from '@mui/icons-material/FormatListBulletedOutlined';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';

import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';
import { useAuth, useAdminContext } from '@hooks/useAuth.hook';
import { useOrganizationSwitch } from '@hooks/useOrganizationSwitch.hook';
import OrganizationApplicationService from '@services/organization/relationships/organization-application/organization-application.service';
import { fill } from '@components/auth/access/shared/access.copy';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import { AccessNotice, leaveTo } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  OrganizationChoice,
  OrganizationChoices,
} from '@components/organization/start/shared/elements/VeripassOrganizationElements.component';
import { VeripassOrganizationCreateDialog } from '@components/organization/OrganizationCreate/VeripassOrganizationCreateDialog.component';
import { ORGANIZATION_EVENTS, dispatchOrganizationEvent } from '@components/organization/shared/organization-context.events';
import { switcherCopyOf } from './switcher.copy';
import {
  SEARCH_INDEX,
  SECTIONS,
  activeOrganizationOf,
  adminOrganizationsOf,
  nextOptionOf,
  organizationsOf,
  pendingOf,
  placementOf,
  roleLabelOf,
  sectionsOf,
  sentenceOf,
} from './switcher-flow';
import { readRecentOrganizationIds, rememberRecentOrganization } from './switcher-recents';
import {
  SwitcherAction,
  SwitcherAvatar,
  SwitcherEmpty,
  SwitcherFooter,
  SwitcherLabel,
  SwitcherList,
  SwitcherLoading,
  SwitcherManage,
  SwitcherNote,
  SwitcherPendingCount,
  SwitcherPendingDot,
  SwitcherRow,
  SwitcherSearch,
  SwitcherTrigger,
} from './VeripassOrganizationSwitcherElements.component';

const FONT_FAMILY = 'Karla, system-ui, sans-serif';
const POPOVER_SHADOW = '0 12px 32px rgba(15, 23, 42, 0.16)';
const ADMIN_MODES = Object.freeze({ global: 'global', fixed: 'fixed' });
const ORGANIZATIONS_TARGET = 'organizations';

const rectOf = (node) => {
  const { top, bottom, left, right } = node.getBoundingClientRect();

  return { top, bottom, left, right };
};
const viewportOf = () => ({ width: document.documentElement.clientWidth, height: document.documentElement.clientHeight });

/**
 * Organization switcher: a button that shows the organization the person is in and opens the list
 * of the ones they can change to. Works with no props: it reads the session, changes it through
 * `useOrganizationSwitch` and opens its own "Create an organization" dialog. A host administrator
 * chooses between Global and a fixed context instead. Hosts can listen to
 * `veripass::organization-switched` and `veripass::organization-created` on `window`.
 *
 * @component
 * @param {Object} props
 * @param {boolean} [props.isCondensed=false] The avatar alone, for a narrow sidebar. The list opens to the side.
 * @param {boolean} [props.isLoading=false] The host is still loading the session: the list shows that it loads.
 * @param {Object} [props.ui] `theme`, `copy`, `style`, `organizationsUrl`, `createOrganization` (the `ui` of the dialog).
 * @param {string} [props.locale='en']
 * @param {Object<string, number>} [props.badges] What is pending in each organization, by its id: a count on
 *   its row, and a dot on the trigger while another organization has something.
 * @param {function(): void} [props.onCreateOrganizationClick] Called instead of opening the dialog.
 * @param {function({ id: string, displayName: string, roleName: string }): void} [props.onManageClick] Draws
 *   "Manage" on the active row.
 * @param {function(string, Event): void} [props.onNavigate] Called with `organizations` by "See all my
 *   organizations". Without it, and without `ui.organizationsUrl`, that action is not drawn.
 * @param {Object} [props.services] Stand-ins: `authService`, `organizationApplicationService`, and those of the dialog.
 * @param {string} [props.apiKey]
 * @param {string} [props.environment]
 */
export const VeripassOrganizationSwitcher = ({
  isCondensed = false,
  isLoading = false,
  ui = {},
  locale = 'en',
  onCreateOrganizationClick,
  onManageClick,
  onNavigate = null,
  apiKey = '',
  environment,
  badges = {},
  services = null,
}) => {
  const { user } = useAuth();
  const { isAdmin, adminContext, setAdminContext, clearAdminContext } = useAdminContext();
  const copy = useMemo(() => switcherCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const personId = user?.identity || user?.id || '';

  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [placement, setPlacement] = useState(null);
  const [search, setSearch] = useState('');
  const [changing, setChanging] = useState(null);
  const [failedName, setFailedName] = useState('');
  const [recentIds, setRecentIds] = useState(() => readRecentOrganizationIds(personId));
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [adminMode, setAdminMode] = useState(adminContext ? ADMIN_MODES.fixed : ADMIN_MODES.global);
  const [adminOrganizations, setAdminOrganizations] = useState(null);
  const [hasLoadFailed, setHasLoadFailed] = useState(false);

  const { switchOrganization } = useOrganizationSwitch({ apiKey, environment, authService: services?.authService });
  const organizationApplicationService = useMemo(
    () => services?.organizationApplicationService || new OrganizationApplicationService({ apiKey, settings: { environment } }),
    [services, apiKey, environment],
  );

  const hostOrganization = user?.host_organization;
  const activeOrganizationId = user?.memberships?.active?.organization_id;
  const memberOrganizations = useMemo(
    () => organizationsOf(user, { defaultName: copy.defaultOrganization, defaultRole: copy.defaultRole }),
    [user, copy],
  );
  const active = useMemo(
    () => activeOrganizationOf({ user, organizations: memberOrganizations, isAdmin, adminContext, copy }),
    [user, memberOrganizations, isAdmin, adminContext, copy],
  );
  const isFixedMode = isAdmin && adminMode === ADMIN_MODES.fixed;
  const showsList = !isAdmin || isFixedMode;
  const isListLoading = isAdmin ? isFixedMode && adminOrganizations === null : isLoading;

  const rows = useMemo(() => {
    if (isAdmin) {
      return (adminOrganizations || []).map((organization) => ({
        id: organization.organization_id,
        name: organization.display_name,
        slug: organization.slug,
        caption: organization.slug || '',
        logoSrc: '',
        adminOrganization: organization,
      }));
    }

    const isActiveListed = memberOrganizations.some((organization) => organization.id === active.id);

    return (isActiveListed ? memberOrganizations : [active, ...memberOrganizations]).map((organization) => ({
      ...organization,
      caption: roleLabelOf(organization.roleName, [copy.defaultRole]),
    }));
  }, [isAdmin, adminOrganizations, memberOrganizations, active, copy]);

  const list = sectionsOf({
    organizations: rows,
    activeId: isAdmin ? (adminContext?.organization_id ?? null) : active.id,
    recentIds: isAdmin ? [] : recentIds,
    search,
    locale,
  });
  const firstRow = list.sections[0]?.items[0];
  const hasPendingElsewhere = memberOrganizations.some(
    (organization) => organization.id !== activeOrganizationId && pendingOf(badges, organization.id) > 0,
  );
  const avatarTint = { background: ui?.theme?.avatarBackground, foreground: ui?.theme?.avatarForeground };
  const pendingBackground = ui?.theme?.pendingBackground || colors.ink;
  const pendingForeground = ui?.theme?.pendingForeground || colors.surface;

  const place = useCallback(() => {
    if (!triggerRef.current) {
      return;
    }

    setPlacement(placementOf({ trigger: rectOf(triggerRef.current), viewport: viewportOf(), isCondensed }));
  }, [isCondensed]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    window.addEventListener('resize', place);
    window.addEventListener('scroll', place);

    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place);
    };
  }, [isOpen, place]);

  // The session announces every change, also one a host started with `useOrganizationSwitch`. An
  // administrator who fixes a context changes no session, and nothing of that is remembered.
  useEffect(() => {
    const remember = (event) => {
      const organizationId = event.detail?.organization?.id;

      if (!event.detail?.session || !organizationId) {
        return;
      }

      setRecentIds(rememberRecentOrganization(personId, organizationId));
    };

    window.addEventListener(ORGANIZATION_EVENTS.switched, remember);

    return () => window.removeEventListener(ORGANIZATION_EVENTS.switched, remember);
  }, [personId]);

  useEffect(() => {
    if (!isOpen || !isFixedMode || adminOrganizations !== null) {
      return undefined;
    }

    let isCurrent = true;

    organizationApplicationService
      .getByParameters({ queryselector: 'app-id', search: user?.payload?.app_id }, { session: true })
      .catch(() => null)
      .then((answer) => {
        if (!isCurrent) {
          return;
        }

        const organizations = adminOrganizationsOf(answer, {
          hostOrganizationId: hostOrganization?.id,
          defaultName: copy.defaultOrganization,
        });

        setHasLoadFailed(!organizations);
        setAdminOrganizations(organizations || []);
      });

    return () => {
      isCurrent = false;
    };
  }, [isOpen, isFixedMode, adminOrganizations]);

  const openPopover = () => {
    // The trigger takes the focus even where a click gives it none, so closing can return it there.
    triggerRef.current?.focus();
    place();
    setRecentIds(readRecentOrganizationIds(personId));
    setSearch('');

    // A list that did not load is asked again the next time the person opens.
    if (hasLoadFailed) {
      setHasLoadFailed(false);
      setAdminOrganizations(null);
    }

    setIsOpen(true);
  };

  // A change that fails after the person closed is still told the next time they open.
  const closePopover = () => {
    setIsOpen(false);
    setFailedName('');
  };

  const handleSelectGlobal = () => {
    closePopover();
    setAdminMode(ADMIN_MODES.global);
    clearAdminContext();
    dispatchOrganizationEvent(ORGANIZATION_EVENTS.switched, { organization: null, session: null });
  };

  const handleMode = (mode) => {
    if (mode === ADMIN_MODES.global) {
      handleSelectGlobal();
      return;
    }

    setAdminMode(ADMIN_MODES.fixed);
  };

  const handleSelectFixedContext = (organization) => {
    closePopover();
    setAdminContext(organization);
    dispatchOrganizationEvent(ORGANIZATION_EVENTS.switched, {
      organization: { id: organization.organization_id, display_name: organization.display_name },
      session: null,
    });
  };

  const handleSwitch = async (row) => {
    if (changing) {
      return;
    }

    setFailedName('');
    setChanging({ id: row.id, name: row.name });

    const outcome = await switchOrganization({ id: row.id, displayName: row.name });

    setChanging(null);

    if (!outcome.ok) {
      setFailedName(row.name);
      return;
    }

    closePopover();
  };

  const handleChoose = (row) => {
    if (row.adminOrganization) {
      handleSelectFixedContext(row.adminOrganization);
      return;
    }

    handleSwitch(row);
  };

  const handleManage = () => {
    closePopover();
    onManageClick({ id: activeOrganizationId, displayName: active.name, roleName: active.roleName });
  };

  const handleCreateClick = () => {
    closePopover();

    if (onCreateOrganizationClick) {
      onCreateOrganizationClick();
      return;
    }

    setIsCreateOpen(true);
  };

  const leaveToOrganizations = leaveTo({ target: ORGANIZATIONS_TARGET, onNavigate });
  const handleSeeAll = leaveToOrganizations
    ? (event) => {
        closePopover();
        leaveToOrganizations(event);
      }
    : null;
  const hasSeeAll = Boolean(handleSeeAll || ui?.organizationsUrl);

  // The arrows move between the search and the options; everything else keeps its own keys.
  const handleKeyDown = (event) => {
    const options = [...(listRef.current?.querySelectorAll('[role="option"]') || [])];
    const index = options.indexOf(event.target);

    if (index === SEARCH_INDEX && event.target !== searchRef.current) {
      return;
    }

    const next = nextOptionOf({ key: event.key, index, count: options.length });

    if (next === null) {
      return;
    }

    event.preventDefault();
    (next === SEARCH_INDEX ? searchRef.current : options[next])?.focus();
  };

  const labelOf = (section) => {
    if (section.kind === SECTIONS.all) {
      return section.count ? fill(copy.allCount, { count: section.count }) : copy.all;
    }

    return copy[section.kind];
  };

  const renderRow = (row) => {
    const isActiveRow = !isAdmin ? row.id === active.id : row.id === adminContext?.organization_id;
    const isChangingRow = Boolean(changing) && changing.id === row.id;
    const pending = pendingOf(badges, row.id);

    return (
      <SwitcherRow
        key={row.id ?? 'active'}
        name={row.name}
        caption={row.caption}
        isActive={isActiveRow}
        isTabStop={row === firstRow}
        isDisabled={Boolean(changing)}
        changingLabel={isChangingRow ? fill(copy.changing, { organization: row.name }) : ''}
        onChoose={() => handleChoose(row)}
        avatar={<SwitcherAvatar organization={row} colors={colors} tint={avatarTint} />}
        trailing={
          <>
            {pending > 0 && (
              <SwitcherPendingCount
                count={pending}
                label={fill(copy.pendingIn, { count: pending })}
                background={pendingBackground}
                foreground={pendingForeground}
              />
            )}
            {isActiveRow && !isAdmin && !changing && onManageClick && (
              <SwitcherManage onClick={handleManage} colors={colors}>
                {copy.manage}
              </SwitcherManage>
            )}
          </>
        }
        colors={colors}
      />
    );
  };

  const notice = failedName ? sentenceOf(fill(copy.switchFailed, { organization: failedName, active: active.name })) : '';
  const paperPlace = placement
    ? { ...placement.position, width: `${placement.width}px`, maxHeight: `${placement.maxHeight}px` }
    : {};
  const hasNoRows = !isListLoading && list.sections.length === 0;

  return (
    <Box
      component="section"
      className="veripass veripass-d-flex"
      style={ui?.style}
      sx={{
        width: '100%',
        justifyContent: isCondensed ? 'center' : 'stretch',
        '--veripass-font': FONT_FAMILY,
        fontFamily: FONT_FAMILY,
        color: colors.ink,
      }}
    >
      <Tooltip title={isCondensed && !isOpen ? active.name : ''} placement="right">
        <SwitcherTrigger
          ref={triggerRef}
          name={active.name}
          aria-label={isCondensed ? sentenceOf(fill(copy.triggerCondensed, { organization: active.name })) : undefined}
          isOpen={isOpen}
          isCondensed={isCondensed}
          colors={colors}
          onClick={openPopover}
        >
          <SwitcherAvatar organization={active} colors={colors} tint={avatarTint}>
            {hasPendingElsewhere && <SwitcherPendingDot background={pendingBackground} colors={colors} />}
          </SwitcherAvatar>
        </SwitcherTrigger>
      </Tooltip>

      <Popover
        open={isOpen && Boolean(placement)}
        onClose={closePopover}
        anchorReference="none"
        disableScrollLock
        transformOrigin={{ vertical: paperPlace.top === undefined ? 'bottom' : 'top', horizontal: 'left' }}
        slotProps={{
          transition: { onEnter: () => searchRef.current?.focus({ preventScroll: true }) },
          paper: {
            role: 'dialog',
            'aria-label': copy.switchOrganization,
            className: 'veripass veripass-d-flex veripass-flex-column',
            onKeyDown: handleKeyDown,
            sx: {
              ...paperPlace,
              boxSizing: 'border-box',
              maxWidth: 'none',
              padding: '10px',
              gap: '8px',
              border: `1px solid ${colors.hair}`,
              borderRadius: '12px',
              backgroundColor: colors.surface,
              boxShadow: POPOVER_SHADOW,
              color: colors.ink,
              '--veripass-font': FONT_FAMILY,
              fontFamily: FONT_FAMILY,
            },
          },
        }}
      >
        {isAdmin && (
          <OrganizationChoices label={copy.adminModes} value={adminMode} onChange={handleMode}>
            <OrganizationChoice
              value={ADMIN_MODES.global}
              icon={PublicOutlinedIcon}
              title={copy.globalMode}
              hint={copy.globalModeDescription}
              colors={colors}
            />
            <OrganizationChoice
              value={ADMIN_MODES.fixed}
              icon={PushPinOutlinedIcon}
              title={copy.fixedMode}
              hint={copy.fixedModeDescription}
              colors={colors}
            />
          </OrganizationChoices>
        )}

        {showsList && (
          <SwitcherSearch ref={searchRef} label={copy.searchOrganizations} value={search} onChange={setSearch} colors={colors} />
        )}

        {showsList && (
          <SwitcherList ref={listRef} label={copy.organizations}>
            {(notice || hasLoadFailed) && (
              <SwitcherNote>
                <AccessNotice tone="error">{notice || copy.loadFailed}</AccessNotice>
              </SwitcherNote>
            )}
            {isListLoading && <SwitcherLoading label={copy.loading} colors={colors} />}
            {hasNoRows && !hasLoadFailed && (
              <SwitcherEmpty colors={colors}>{list.isSearching ? copy.noOrganizations : copy.noneYet}</SwitcherEmpty>
            )}
            {!isListLoading &&
              list.sections.map((section) => (
                <React.Fragment key={section.kind}>
                  {section.kind !== SECTIONS.results && <SwitcherLabel colors={colors}>{labelOf(section)}</SwitcherLabel>}
                  {section.items.map(renderRow)}
                </React.Fragment>
              ))}
          </SwitcherList>
        )}

        {!isListLoading && (
          <SwitcherFooter colors={colors}>
            <SwitcherAction icon={AddOutlinedIcon} onClick={handleCreateClick} colors={colors}>
              {copy.createOrganization}
            </SwitcherAction>
            {hasSeeAll && (
              <SwitcherAction
                icon={FormatListBulletedOutlinedIcon}
                href={ui?.organizationsUrl || null}
                onClick={handleSeeAll}
                colors={colors}
              >
                {copy.seeAll}
              </SwitcherAction>
            )}
          </SwitcherFooter>
        )}
      </Popover>

      <VeripassOrganizationCreateDialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={() => setAdminOrganizations(null)}
        apiKey={apiKey}
        environment={environment}
        locale={locale}
        services={services}
        ui={ui?.createOrganization}
      />
    </Box>
  );
};
