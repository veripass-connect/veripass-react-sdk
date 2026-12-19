import React, { useState } from 'react';
import { Box } from '@mui/material';
import ChevronRightOutlinedIcon from '@mui/icons-material/ChevronRightOutlined';
import CloudOffOutlinedIcon from '@mui/icons-material/CloudOffOutlined';
import FilterListOutlinedIcon from '@mui/icons-material/FilterListOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { SecurityButton, SecurityHint } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { LIST_STATES } from '@components/security/account/shared/security-flow';
import {
  PEOPLE_NARROW,
  PeopleAutocomplete,
  PeopleCard,
  PeopleEmpty,
  PeopleField,
  PeopleSkeleton,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { AuditTableHead, AuditTableRow } from '../shared/elements/VeripassAuditElements.component';
import {
  AUDIT_ACTIONS,
  AUDIT_OUTCOMES,
  AUDIT_PERIODS,
  ORGANIZATION_ACTIONS,
  countOf,
  hasFilters,
  toneOf,
} from '../shared/organization-audit-flow';
import { outcomeTextOf, rowMomentTextOf, whatTextOf, whereTextOf, whoTextOf } from '../shared/organization-audit-telling';

const COLUMNS = '124px minmax(0, 1.75fr) minmax(0, 1fr) 190px 146px 18px';
const OUTCOMES = [AUDIT_OUTCOMES.success, AUDIT_OUTCOMES.denied, AUDIT_OUTCOMES.challenged, AUDIT_OUTCOMES.failure];

const Picker = ({ label, options, value, onChange, look }) => (
  <PeopleAutocomplete
    label={label}
    colors={look.colors}
    copy={look.copy}
    options={options}
    value={options.find((option) => option.value === value) || options[0]}
    onChange={(event, chosen) => chosen && onChange(chosen.value)}
    getOptionLabel={(option) => option?.label || ''}
    isOptionEqualToValue={(option, chosen) => option.value === chosen.value}
    disableClearable
    openOnFocus
  />
);

function optionsOf({ texts, catalog, actors, names, filters }) {
  const known = catalog.actions.length
    ? ORGANIZATION_ACTIONS.filter((key) => catalog.actions.includes(AUDIT_ACTIONS[key]))
    : ORGANIZATION_ACTIONS;
  const people = [...new Set([...actors, filters.actor].filter(Boolean))]
    .map((id) => ({ value: id, label: names[id] || '' }))
    .filter((option) => option.label)
    .sort((one, other) => one.label.localeCompare(other.label));

  return {
    what: [
      { value: '', label: texts.activity.anything },
      ...known.map((key) => ({ value: AUDIT_ACTIONS[key], label: texts.what[key] })),
    ],
    outcome: [
      { value: '', label: texts.activity.anyOutcome },
      ...OUTCOMES.map((outcome) => ({ value: outcome, label: texts.outcomes[outcome] })),
    ],
    who: [{ value: '', label: texts.activity.anyone }, ...people],
    when: Object.values(AUDIT_PERIODS).map((period) => ({ value: period, label: texts.periods[period] })),
  };
}

const Filters = ({ activity, options, isShown, look }) => {
  const texts = look.copy.audit.activity;
  const { filters, setFilter } = activity;
  const isBetween = filters.period === AUDIT_PERIODS.between;

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
        gap: '12px',
        [PEOPLE_NARROW]: { display: isShown ? 'grid' : 'none', gridTemplateColumns: '1fr' },
      }}
    >
      <Picker
        label={texts.what}
        options={options.what}
        value={filters.action}
        onChange={(value) => setFilter('action', value)}
        look={look}
      />
      <Picker
        label={texts.outcome}
        options={options.outcome}
        value={filters.outcome}
        onChange={(value) => setFilter('outcome', value)}
        look={look}
      />
      <Picker
        label={texts.who}
        options={options.who}
        value={filters.actor}
        onChange={(value) => setFilter('actor', value)}
        look={look}
      />
      <Picker
        label={texts.when}
        options={options.when}
        value={filters.period}
        onChange={(value) => setFilter('period', value)}
        look={look}
      />
      {isBetween && (
        <>
          <PeopleField
            label={texts.from}
            type="date"
            value={filters.from}
            onChange={(event) => setFilter('from', event.target.value)}
            colors={look.colors}
            sx={{ gridColumn: 3, [PEOPLE_NARROW]: { gridColumn: 'auto' } }}
          />
          <PeopleField
            label={texts.to}
            type="date"
            value={filters.to}
            error={activity.isBackwards ? texts.backwards : ''}
            onChange={(event) => setFilter('to', event.target.value)}
            colors={look.colors}
            sx={{ gridColumn: 4, [PEOPLE_NARROW]: { gridColumn: 'auto' } }}
          />
        </>
      )}
    </Box>
  );
};

function countTextOf({ activity, texts, locale }) {
  const { entries, total, hasMore, filters } = activity;
  const one = (many, single) => (total === 1 ? single : fill(many, { total: countOf(total, locale) }));

  if (hasMore) {
    return fill(texts.showing, { shown: countOf(entries.length, locale), total: countOf(total, locale) });
  }

  if (hasFilters(filters)) {
    return one(texts.matching, texts.matchingOne);
  }

  return entries[entries.length - 1]?.sequence === 1 ? one(texts.all, texts.allOne) : one(texts.inPeriod, texts.inPeriodOne);
}

/**
 * The activity of the log: the filters, the entries the newest first and the way to the older
 * ones. Each entry is a button that opens it.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.activity What `useAuditActivity` returns.
 * @param {Object} props.words `{ catalog, titles, names, clientNames, actors }`: what the entries are told with.
 * @param {Object} props.look `{ copy, colors, locale }`.
 */
export const VeripassAuditActivity = ({ activity, words, look }) => {
  const { copy, colors, locale } = look;
  const texts = copy.audit;
  const [hasFiltersShown, setFiltersShown] = useState(false);
  const { entries, filters } = activity;
  const options = optionsOf({ texts, catalog: words.catalog, actors: words.actors, names: words.names, filters });
  const isFiltered = hasFilters(filters);
  const isFirstLoad = activity.state === LIST_STATES.loading && !entries.length;
  const now = Date.now();
  const rows = entries.map((entry) => {
    const who = whoTextOf(entry, texts, words);
    const when = rowMomentTextOf(entry, texts, { now, locale });

    return {
      id: entry.id,
      entry,
      when,
      what: whatTextOf(entry, texts, words),
      who,
      where: whereTextOf(entry, texts, { locale }),
      outcome: outcomeTextOf(entry, texts),
      tone: toneOf(entry),
      whoAndWhen: `${who}. ${when}`,
    };
  });

  return (
    <PeopleCard colors={colors} aria-label={texts.activity.table}>
      <Box className="veripass-align-items-center" sx={{ display: 'none', gap: '12px', [PEOPLE_NARROW]: { display: 'flex' } }}>
        <SecurityButton
          colors={colors}
          onClick={() => setFiltersShown((current) => !current)}
          aria-expanded={hasFiltersShown}
          lead={<FilterListOutlinedIcon sx={{ fontSize: 16 }} />}
        >
          {hasFiltersShown ? texts.activity.hideFilters : texts.activity.filter}
        </SecurityButton>
        <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
          {texts.periods[filters.period]}
        </Box>
      </Box>
      <Filters activity={activity} options={options} isShown={hasFiltersShown} look={look} />
      {activity.state === LIST_STATES.failed && (
        <PeopleEmpty
          icon={CloudOffOutlinedIcon}
          title={texts.panel.failedTitle}
          text={texts.panel.failedText}
          colors={colors}
          action={
            <SecurityButton colors={colors} kind="main" onClick={activity.reload}>
              {texts.panel.retry}
            </SecurityButton>
          }
        />
      )}
      {isFirstLoad && <PeopleSkeleton label={copy.common.loading} rows={6} height={36} colors={colors} />}
      {activity.state !== LIST_STATES.failed && !isFirstLoad && !rows.length && (
        <Box
          className="veripass-d-flex veripass-flex-column veripass-align-items-center"
          sx={{ gap: '12px', padding: '28px 16px' }}
        >
          <Box component="p" sx={{ margin: 0, fontSize: 14, lineHeight: '20px', color: colors.soft, textAlign: 'center' }}>
            {isFiltered ? texts.activity.none : texts.activity.nothing}
          </Box>
          {isFiltered && (
            <SecurityButton colors={colors} onClick={activity.clear}>
              {texts.activity.clear}
            </SecurityButton>
          )}
        </Box>
      )}
      {activity.state !== LIST_STATES.failed && rows.length > 0 && (
        <>
          <Box
            sx={{ opacity: activity.state === LIST_STATES.loading ? 0.55 : 1 }}
            aria-busy={activity.state === LIST_STATES.loading}
          >
            <AuditTableHead
              columns={[
                texts.activity.when,
                texts.activity.what,
                texts.activity.who,
                texts.activity.where,
                texts.activity.outcome,
              ]}
              template={COLUMNS}
              colors={colors}
            />
            <Box component="ul" sx={{ margin: 0, padding: '4px 0 0', listStyle: 'none' }}>
              {rows.map((row) => (
                <AuditTableRow
                  key={row.id}
                  row={row}
                  template={COLUMNS}
                  chevron={ChevronRightOutlinedIcon}
                  onOpen={() => activity.open(row.entry)}
                  colors={colors}
                />
              ))}
            </Box>
          </Box>
          <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '10px 14px' }}>
            {activity.hasMore && (
              <SecurityButton colors={colors} onClick={activity.loadMore} isBusy={activity.isLoadingMore}>
                {texts.activity.older}
              </SecurityButton>
            )}
            {isFiltered && (
              <SecurityButton colors={colors} onClick={activity.clear}>
                {texts.activity.clear}
              </SecurityButton>
            )}
            <SecurityHint colors={colors} role="status">
              {activity.hasMoreFailed ? texts.activity.moreFailed : countTextOf({ activity, texts: texts.activity, locale })}
            </SecurityHint>
          </Box>
        </>
      )}
    </PeopleCard>
  );
};
