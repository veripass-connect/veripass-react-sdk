import React from 'react';
import { Box } from '@mui/material';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { SecurityFailure } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import { PeopleButton, PeopleCard, PeopleEmpty, PeopleSkeleton } from '../../../shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES, momentTextOf } from '../../../shared/people-flow';
import { PanelRow, PanelRows, PanelSectionHeading } from '../../shell/VeripassUserPanelElements.component';
import { USER_SECTIONS } from '../../user-manager-flow';
import { useUserActivity } from './useUserActivity.hook';

/** When something happened, as a table says it: "Today, 14:32" or "18 Dec 2026, 14:32". */
export const whenTextOf = (moment, { copy, locale }) => {
  if (!moment) {
    return copy.common.empty;
  }

  const { isToday, hour, day } = momentTextOf(moment, { locale });

  return isToday ? fill(copy.activity.today, { hour }) : fill(copy.activity.dayAt, { day, hour });
};

/** Where it happened: the browser, its system and the country. */
export const whereTextOf = (event, copy) => {
  const device =
    event.browser && event.system ? fill(copy.activity.device, { browser: event.browser, system: event.system }) : '';

  return [device || event.browser || event.system, event.country].filter(Boolean).join(', ') || copy.activity.unknownPlace;
};

/**
 * Section "Activity" of an account: what the server recorded for this person, the most recent first.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {Object} props.services What `usePeopleServices` answers.
 * @param {{ copy: Object, colors: Object, locale: string }} props.look
 */
export const VeripassUserActivity = ({ account, services, look }) => {
  const { copy, colors, locale } = look;
  const activity = useUserActivity({ services, account, locale });

  return (
    <>
      <PanelSectionHeading section={USER_SECTIONS.logs} account={account} look={look} />
      <PeopleCard colors={colors} aria-label={copy.activity.title}>
        {activity.state === LOAD_STATES.refused && (
          <PeopleEmpty
            icon={BlockOutlinedIcon}
            tone="block"
            title={copy.activity.refusedTitle}
            text={copy.activity.refusedText}
            colors={colors}
          />
        )}
        {activity.state === LOAD_STATES.loading && <PeopleSkeleton label={copy.activity.loading} height={60} colors={colors} />}
        {activity.state === LOAD_STATES.failed && (
          <SecurityFailure
            message={copy.common.loadFailed}
            retryLabel={copy.common.retry}
            onRetry={activity.reload}
            colors={colors}
          />
        )}
        {activity.state === LOAD_STATES.ready && !activity.events.length && (
          <PeopleEmpty icon={HistoryOutlinedIcon} text={copy.activity.empty} colors={colors} />
        )}
        {activity.state === LOAD_STATES.ready && activity.events.length > 0 && (
          <PanelRows label={copy.activity.table}>
            {activity.events.map((event, index) => (
              <PanelRow
                key={event.id || index}
                icon={HistoryOutlinedIcon}
                title={event.what || copy.activity.unnamed}
                titleAs="h3"
                summary={whereTextOf(event, copy)}
                state={whenTextOf(event.at, look)}
                colors={colors}
              />
            ))}
          </PanelRows>
        )}
        {activity.hasMore && (
          <Box className="veripass-d-flex veripass-justify-content-center">
            <PeopleButton colors={colors} onClick={activity.showMore}>
              {copy.activity.more}
            </PeopleButton>
          </Box>
        )}
      </PeopleCard>
    </>
  );
};
