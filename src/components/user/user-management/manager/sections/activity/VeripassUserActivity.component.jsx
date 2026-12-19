import React from 'react';
import { Box } from '@mui/material';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { SecurityFailure } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import {
  PeopleButton,
  PeopleCard,
  PeopleCardHeading,
  PeopleEmpty,
  PeopleSkeleton,
  PeopleTable,
} from '../../../shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES, momentTextOf } from '../../../shared/people-flow';
import { useUserActivity } from './useUserActivity.hook';

const COLUMNS = ['columnWhat', 'columnWhere', 'columnWhen'];

/** When something happened, as a table says it: "Today, 14:32" or "18 Dec 2026, 14:32". */
export const whenTextOf = (moment, { copy, locale }) => {
  if (!moment) {
    return copy.common.empty;
  }

  const { isToday, hour, day } = momentTextOf(moment, { locale });

  return isToday ? fill(copy.activity.today, { hour }) : fill(copy.activity.dayAt, { day, hour });
};

const whereTextOf = (event, copy) => {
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

  if (activity.state === LOAD_STATES.refused) {
    return (
      <PeopleCard colors={colors} aria-label={copy.activity.title}>
        <PeopleEmpty
          icon={BlockOutlinedIcon}
          tone="block"
          title={copy.activity.refusedTitle}
          text={copy.activity.refusedText}
          colors={colors}
        />
      </PeopleCard>
    );
  }

  return (
    <PeopleCard colors={colors} aria-label={copy.activity.title}>
      <PeopleCardHeading title={copy.activity.title} lead={copy.activity.lead} colors={colors} />
      {activity.state === LOAD_STATES.loading && <PeopleSkeleton label={copy.activity.loading} colors={colors} />}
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
        <PeopleTable
          label={copy.activity.table}
          colors={colors}
          template="1.4fr 1.2fr 0.8fr"
          columns={COLUMNS.map((key) => ({ key, title: copy.activity[key] }))}
          rows={activity.events.map((event, index) => ({
            key: event.id || index,
            cells: [
              <Box component="span" sx={{ fontWeight: 600 }}>
                {event.what || copy.activity.unnamed}
              </Box>,
              whereTextOf(event, copy),
              whenTextOf(event.at, look),
            ],
          }))}
        />
      )}
      {activity.hasMore && (
        <Box className="veripass-d-flex veripass-justify-content-center">
          <PeopleButton colors={colors} onClick={activity.showMore}>
            {copy.activity.more}
          </PeopleButton>
        </Box>
      )}
    </PeopleCard>
  );
};
