import React from 'react';
import { Box } from '@mui/material';

import { fill } from '@components/auth/access/shared/access.copy';
import { IN_NARROW_PANEL, PANEL_BLOCK_TITLE_SX, PANEL_CONTAINER } from '@constants/theme';

import {
  PeopleAvatar,
  PeopleButton,
  PeopleLink,
  PeopleSkeleton,
} from '../../../shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES, VERIFICATION_LEVELS, documentEndOf, namesPhraseOf, pluralOf } from '../../../shared/people-flow';
import { PanelText } from '../../shell/VeripassUserPanelElements.component';
import { NAVIGATION_TARGETS, USER_SECTIONS } from '../../user-manager-flow';
import { roleTextOf } from '../access/VeripassUserAccessDialogs.component';
import { whenTextOf, whereTextOf } from '../activity/VeripassUserActivity.component';
import { useUserOverview } from './useUserOverview.hook';
import { TYPE_WEIGHTS } from '@constants/compact-look';

const ONE_COLUMN = `@container ${PANEL_CONTAINER} (max-width: 660px)`;
const TASKS_HEIGHT = 150;

/** What the person can still do to protect their own account, the most important first. */
const tasksOf = ({ account, security }) => {
  if (!account.isOwn) {
    return [];
  }

  const hasDocument = Boolean(documentEndOf(account.account.profile?.primary_national_id));
  const canTurnOnTwoStep =
    security.state === LOAD_STATES.ready && !security.value.isTwoStepOn && !security.value.isManagedByProvider;

  return [
    account.level !== VERIFICATION_LEVELS.verified && {
      key: hasDocument ? 'finish' : 'verify',
      action: 'verifyAction',
      section: USER_SECTIONS.biometrics,
    },
    canTurnOnTwoStep && { key: 'twoStep', action: 'twoStepAction', section: USER_SECTIONS.security },
  ].filter(Boolean);
};

const Tasks = ({ tasks, onSection, look }) => {
  const { copy, colors } = look;

  return (
    <Box
      component="section"
      sx={{ padding: '20px', borderRadius: '12px', backgroundColor: 'var(--veripass-ui-warn-bg, #fffbeb)', color: colors.ink }}
    >
      <Box component="h3" sx={{ ...PANEL_BLOCK_TITLE_SX, marginBottom: '14px', color: colors.ink }}>
        {tasks.length === 1 ? copy.overview.todoOne : copy.overview.todoTwo}
      </Box>
      <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '16px' }}>
        {tasks.map((task, index) => (
          <Box
            key={task.key}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              [IN_NARROW_PANEL]: { flexDirection: 'column', alignItems: 'stretch', gap: '10px' },
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box component="h4" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', fontWeight: TYPE_WEIGHTS.strong }}>
                {copy.overview[`${task.key}Title`]}
              </Box>
              <PanelText colors={colors}>{copy.overview[`${task.key}Text`]}</PanelText>
            </Box>
            <PeopleButton
              colors={colors}
              kind={index === 0 ? 'main' : 'plain'}
              onClick={() => onSection(task.section)}
              sx={{ minWidth: 128 }}
            >
              {copy.overview[task.action]}
            </PeopleButton>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

/** A part of the overview: its title, the way to its section and what it says. */
const Block = ({ title, link = '', section, onSection, look, children }) => {
  const { copy, colors } = look;

  return (
    <Box
      component="section"
      aria-label={title}
      className="veripass-d-flex veripass-flex-column"
      sx={{ gap: '10px', minWidth: 0 }}
    >
      <Box className="veripass-d-flex" sx={{ alignItems: 'baseline', justifyContent: 'space-between', gap: '12px' }}>
        <Box component="h3" sx={{ ...PANEL_BLOCK_TITLE_SX, color: colors.ink }}>
          {title}
        </Box>
        {link && (
          <PeopleLink
            colors={colors}
            href={`#${section}`}
            aria-label={fill(copy.overview.viewLabel, { section: copy.sections[section] })}
            onClick={() => onSection(section)}
            style={{ flex: 'none' }}
          >
            {link}
          </PeopleLink>
        )}
      </Box>
      {children}
    </Box>
  );
};

/** What a block read; meanwhile, that it is reading, and that it could not when it failed. */
const Read = ({ read, look, refused = '', height = 44, children }) => {
  const { copy, colors } = look;

  if (read.state === LOAD_STATES.loading) {
    return <PeopleSkeleton label={copy.overview.loading} rows={1} height={height} colors={colors} />;
  }

  if (read.state !== LOAD_STATES.ready) {
    return (
      <PanelText colors={colors}>{read.state === LOAD_STATES.refused && refused ? refused : copy.overview.unavailable}</PanelText>
    );
  }

  return children(read.value);
};

const Teams = ({ teams, account, look }) => {
  const { copy, colors, locale } = look;

  // Who may not see the teams is not told so here: the overview only says what it knows.
  if ([LOAD_STATES.loading, LOAD_STATES.refused].includes(teams.state)) {
    return null;
  }

  if (teams.state === LOAD_STATES.failed) {
    return <PanelText colors={colors}>{copy.overview.teamsUnavailable}</PanelText>;
  }

  return (
    <PanelText colors={colors}>
      {teams.value.names.length
        ? fill(copy.overview.teams, { teams: namesPhraseOf(teams.value.names, locale) })
        : copy.overview[account.isOwn ? 'teamsNone' : 'teamsNoneOther']}
    </PanelText>
  );
};

const Organizations = ({ access, teams, account, look }) => {
  const { copy, colors, locale } = look;
  const { shown, count } = access;

  if (!shown) {
    return <PanelText colors={colors}>{copy.overview[account.isOwn ? 'organizationsNone' : 'organizationsNoneOther']}</PanelText>;
  }

  const name = shown.name || copy.access.nameless;
  const roles = [...new Set(shown.roles.map((role) => roleTextOf(role, null, copy)).filter(Boolean))];
  const others = count - 1;

  return (
    <Box className="veripass-d-flex" sx={{ gap: '14px' }}>
      <PeopleAvatar name={name} id={shown.id} src={shown.logoSrc} size={36} isSquare colors={colors} />
      <Box className="veripass-d-flex veripass-flex-column" sx={{ minWidth: 0, gap: '6px' }}>
        <Box>
          <Box
            sx={{
              fontSize: 13,
              lineHeight: '18px',
              fontWeight: TYPE_WEIGHTS.strong,
              color: colors.ink,
              overflowWrap: 'anywhere',
            }}
          >
            {name}
          </Box>
          {roles.length > 0 && <PanelText colors={colors}>{namesPhraseOf(roles, locale)}</PanelText>}
        </Box>
        <Teams teams={teams} account={account} look={look} />
        {others > 0 && (
          <PanelText colors={colors}>
            {others === 1 ? copy.overview.moreOne : fill(copy.overview.moreMany, { count: others })}
          </PanelText>
        )}
      </Box>
    </Box>
  );
};

const securityTextOf = (value, copy) => {
  if (value.isManagedByProvider && !value.isTwoStepOn) {
    return copy.overview.securityProvider;
  }

  const passkeys = pluralOf(value.passkeyCount, {
    none: copy.overview.passkeysNone,
    one: copy.overview.passkeysOne,
    many: fill(copy.overview.passkeysMany, { count: value.passkeyCount }),
  });

  return `${copy.overview.twoStepOn} ${passkeys}`;
};

const contractsTextOf = (value, copy) =>
  pluralOf(value.pendingCount, {
    none: copy.overview.contractsNone,
    one: copy.overview.contractsPendingOne,
    many: fill(copy.overview.contractsPendingMany, { count: value.pendingCount }),
  });

const Recent = ({ events, look }) => {
  const { copy, colors } = look;

  if (!events.length) {
    return <PanelText colors={colors}>{copy.overview.activityNone}</PanelText>;
  }

  return (
    <Box
      component="ul"
      className="veripass-d-flex veripass-flex-column"
      sx={{ gap: '12px', margin: 0, padding: 0, listStyle: 'none' }}
    >
      {events.map((event, index) => (
        <Box
          key={event.id || index}
          component="li"
          className="veripass-d-flex"
          sx={{ justifyContent: 'space-between', gap: '16px' }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Box
              sx={{
                fontSize: 13,
                lineHeight: '18px',
                fontWeight: TYPE_WEIGHTS.strong,
                color: colors.ink,
                overflowWrap: 'anywhere',
              }}
            >
              {event.what || copy.activity.unnamed}
            </Box>
            <PanelText colors={colors}>{whereTextOf(event, copy)}</PanelText>
          </Box>
          <Box component="span" sx={{ flex: 'none', fontSize: 12, lineHeight: '18px', color: colors.soft }}>
            {whenTextOf(event.at, look)}
          </Box>
        </Box>
      ))}
    </Box>
  );
};

/**
 * Section "Overview" of an account: what its owner can still do to protect it, where the person
 * works, their documents and the latest that happened, each with the way to its section. Nothing
 * is changed here. What the person who looks may not see is left out. The pages of the host are
 * offered only when the host gave a way to open them.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {Object} props.services What `usePeopleServices` answers.
 * @param {Object} props.host What the host handed the manager.
 * @param {{ organization: { id: string } }} props.session Who looks and from which organization.
 * @param {Function} props.onSection Called with the section to go to.
 * @param {Function} [props.onNavigate] The host's way to its own pages.
 * @param {string} props.userId
 */
export const VeripassUserOverview = ({ account, services, host, session, look, onSection, onNavigate = null, userId }) => {
  const { copy, colors, locale } = look;
  const { isOwn } = account;
  const { access, teams, security, contracts, activity } = useUserOverview({
    services,
    account,
    host,
    locale,
    organizationId: session.organization.id,
  });
  const tasks = tasksOf({ account, security });
  const isReadingTasks = isOwn && security.state === LOAD_STATES.loading;
  const isRecentShown = activity.state !== LOAD_STATES.refused;
  // While two-step verification is one of the tasks, a block about it would say the same twice.
  const isSecurityShown = !isReadingTasks && !tasks.some((task) => task.section === USER_SECTIONS.security);
  const shared = { onSection, look };

  const where = (
    <Block
      {...shared}
      title={isOwn ? copy.overview.whereTitle : copy.overview.whereTitleOther}
      link={copy.overview.viewRoles}
      section={USER_SECTIONS.accessMap}
    >
      <Read read={access} refused={copy.access.refused} height={64} look={look}>
        {(value) => <Organizations access={value} teams={teams} account={account} look={look} />}
      </Read>
    </Block>
  );
  const rest = (
    <>
      {isSecurityShown && (
        <Block {...shared} title={copy.sections.security} link={copy.overview.viewSecurity} section={USER_SECTIONS.security}>
          <Read read={security} look={look}>
            {(value) => (
              <PanelText colors={colors}>
                {isOwn
                  ? securityTextOf(value, copy)
                  : fill(copy.overview.securityOther, { name: account.firstName || account.name || copy.shell.nameless })}
              </PanelText>
            )}
          </Read>
        </Block>
      )}
      <Block
        {...shared}
        title={copy.overview.documentsTitle}
        link={isOwn ? copy.overview.viewContracts : ''}
        section={USER_SECTIONS.contracts}
      >
        <Read read={contracts} height={20} look={look}>
          {(value) => (
            <PanelText colors={colors}>{isOwn ? contractsTextOf(value, copy) : copy.overview.contractsOther}</PanelText>
          )}
        </Read>
      </Block>
    </>
  );

  return (
    <>
      {isReadingTasks && <PeopleSkeleton label={copy.overview.loading} rows={1} height={TASKS_HEIGHT} colors={colors} />}
      {!isReadingTasks && tasks.length > 0 && <Tasks tasks={tasks} {...shared} />}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          alignItems: 'start',
          gap: '24px 40px',
          [ONE_COLUMN]: { gridTemplateColumns: 'minmax(0, 1fr)' },
        }}
      >
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '24px', minWidth: 0 }}>
          {where}
          {isRecentShown && rest}
        </Box>
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '24px', minWidth: 0 }}>
          {isRecentShown ? (
            <Block
              {...shared}
              title={isOwn ? copy.overview.recentTitle : copy.overview.recentTitleOther}
              link={copy.overview.viewActivity}
              section={USER_SECTIONS.logs}
            >
              <Read read={activity} height={150} look={look}>
                {(events) => <Recent events={events} look={look} />}
              </Read>
            </Block>
          ) : (
            rest
          )}
        </Box>
      </Box>
      {onNavigate && (
        <Block {...shared} title={copy.overview.hostTitle}>
          <Box className="veripass-d-flex veripass-flex-wrap" sx={{ gap: '10px' }}>
            <PeopleButton colors={colors} onClick={() => onNavigate(NAVIGATION_TARGETS.organizations, userId)}>
              {copy.overview.organizations}
            </PeopleButton>
            <PeopleButton colors={colors} onClick={() => onNavigate(NAVIGATION_TARGETS.devices, userId)}>
              {copy.overview.devices}
            </PeopleButton>
          </Box>
        </Block>
      )}
    </>
  );
};
