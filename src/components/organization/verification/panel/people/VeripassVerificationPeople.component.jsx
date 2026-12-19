import React, { useState } from 'react';
import { Box, InputAdornment } from '@mui/material';
import CloudOffOutlinedIcon from '@mui/icons-material/CloudOffOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import MailOutlinedIcon from '@mui/icons-material/MailOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VerificationSeal } from '@components/identity/person-verification/shared/elements/VeripassVerificationElements.component';
import { SecurityButton, SecurityHint } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import {
  PEOPLE_NARROW,
  PeopleAutocomplete,
  PeopleButton,
  PeopleCard,
  PeopleEmpty,
  PeopleField,
  PeoplePerson,
  PeopleSkeleton,
  PeopleTable,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import {
  ASK_AUDIENCES,
  ASK_STATES,
  LEVEL_ORDER,
  LOAD_STATES,
  askAllReasonOf,
  askReasonOf,
  askStateOf,
  askedNoteOf,
  askedTextOf,
  countTextOf,
  footTextOf,
  hasFilters,
  missingKeyOf,
  noneTextOf,
} from '../shared/organization-verification-flow';
import { VeripassVerificationAskDialog } from './VeripassVerificationAsk.component';

const COLUMNS = 'minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1.25fr) 170px';
const NARROW_COLUMNS = 'minmax(0, 1fr)';
const SEARCH_WIDTH = 320;
const LEVEL_WIDTH = 240;
const CLOSED = Object.freeze({ isOpen: false, person: null });

/** A person of the list: wide, their name and email; narrow, their name and their level under it. */
const Person = ({ person, asked, look }) => {
  const { copy, colors } = look;

  return (
    <>
      <Box sx={{ display: 'flex', minWidth: 0, [PEOPLE_NARROW]: { display: 'none' } }}>
        <PeoplePerson person={person} fallbackName={person.email} colors={colors} />
      </Box>
      <Box sx={{ display: 'none', minWidth: 0, [PEOPLE_NARROW]: { display: 'flex' } }}>
        <PeoplePerson person={{ ...person, email: '' }} fallbackName={person.email} colors={colors} />
      </Box>
      <Box sx={{ display: 'none', [PEOPLE_NARROW]: { display: 'block', paddingLeft: '42px' } }}>
        <VerificationSeal
          level={person.level}
          label={copy.organizationVerification.levels[person.level]}
          copy={copy}
          colors={colors}
        />
        {asked && (
          <Box component="span" sx={{ display: 'block', fontSize: 13, lineHeight: '18px', color: colors.soft }}>
            {asked}
          </Box>
        )}
      </Box>
    </>
  );
};

/**
 * The people of the organization and how far each one was checked: how many there are in each
 * level, the search, the filter by level and the list by pages. Nobody is verified from here:
 * each person does it from their own account. Who manages the verification can ask a person, or
 * everybody who is missing, to do it.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.people What `useVerificationPeople` returns.
 * @param {string} [props.organizationName] The name of the organization, for the sentences.
 * @param {Function} [props.onOpenPerson] Called with the id of a person to open them in the host. Without it "Open" stays off.
 * @param {Function} [props.onAsked] Called with `{ audience, userIds }` once somebody was asked to verify.
 * @param {Object} props.look `{ copy, colors, locale }`.
 */
export const VeripassVerificationPeople = ({ people, organizationName = '', onOpenPerson = null, onAsked = null, look }) => {
  const { copy, colors, locale } = look;
  const texts = copy.organizationVerification;
  const words = texts.people;
  const { filters } = people;
  const isFirstLoad = people.state === LOAD_STATES.loading && !people.people.length;
  const levels = [{ value: '', label: words.any }, ...LEVEL_ORDER.map((level) => ({ value: level, label: texts.levels[level] }))];
  const countText = countTextOf({ counts: people.counts, texts, locale });
  const footText = footTextOf({ shown: people.people.length, total: people.total, filters, texts, locale });
  const [asking, setAsking] = useState(CLOSED);
  const [askedText, setAskedText] = useState('');
  const now = Date.now();
  const askAllReason =
    people.state === LOAD_STATES.ready
      ? askAllReasonOf({ canAsk: people.canAsk, asking: people.asking, reminderDays: people.reminderDays, texts, locale })
      : texts.panel.loadingPeople;
  const onDone = (read, person) => {
    setAsking(CLOSED);
    setAskedText(askedTextOf({ read, person, texts, locale }));

    if (read.asked.length) {
      onAsked?.({
        audience: person ? ASK_AUDIENCES.person : ASK_AUDIENCES.missing,
        userIds: read.asked.map((entry) => entry.id),
      });
    }
  };

  if (people.state === LOAD_STATES.forbidden) {
    return (
      <PeopleCard colors={colors}>
        <PeopleEmpty
          icon={LockOutlinedIcon}
          title={words.forbiddenTitle}
          text={organizationName ? fill(words.forbidden, { organization: organizationName }) : words.forbiddenNoName}
          colors={colors}
        />
      </PeopleCard>
    );
  }

  const rows = people.people.map((person) => {
    const name = person.name || person.email;
    const asked = askedNoteOf({ person, texts, locale, now });
    const isReminder = askStateOf({ person, canAsk: people.canAsk, now }) === ASK_STATES.remind;

    return {
      key: person.id,
      cells: [
        <Person key="person" person={person} asked={asked} look={look} />,
        <VerificationSeal key="level" level={person.level} label={texts.levels[person.level]} copy={copy} colors={colors} />,
        <Box key="missing" component="span" className="veripass-d-flex veripass-flex-column" sx={{ minWidth: 0 }}>
          <Box component="span" sx={{ color: colors.soft }}>
            {words[missingKeyOf(person.level)]}
          </Box>
          {asked && (
            <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.ink }}>
              {asked}
            </Box>
          )}
        </Box>,
        <Box
          key="action"
          className="veripass-d-flex"
          sx={{ gap: '8px', justifyContent: 'flex-end', [PEOPLE_NARROW]: { justifyContent: 'flex-start', paddingLeft: '42px' } }}
        >
          <PeopleButton
            colors={colors}
            reason={askReasonOf({ person, canAsk: people.canAsk, texts, locale, now })}
            aria-label={fill(isReminder ? words.remindOf : words.askOf, { person: name })}
            onClick={() => setAsking({ isOpen: true, person })}
          >
            {isReminder ? words.remindAction : words.askAction}
          </PeopleButton>
          <PeopleButton
            colors={colors}
            reason={onOpenPerson ? '' : words.noOpen}
            aria-label={fill(words.openOf, { person: name })}
            onClick={() => onOpenPerson(person.id)}
          >
            {words.open}
          </PeopleButton>
        </Box>,
      ],
    };
  });

  return (
    <PeopleCard colors={colors} aria-label={words.table}>
      {askedText && <AccessNotice tone="done">{askedText}</AccessNotice>}
      {countText && (
        <Box component="p" role="status" sx={{ margin: 0, fontSize: 14, lineHeight: '20px', color: colors.ink }}>
          {countText}
        </Box>
      )}
      <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '12px' }}>
        <PeopleField
          isDense
          placeholder={words.search}
          value={people.typed}
          colors={colors}
          inputProps={{ 'aria-label': words.search }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchOutlinedIcon sx={{ fontSize: 18, color: colors.soft }} />
              </InputAdornment>
            ),
          }}
          onChange={(event) => people.setTyped(event.target.value)}
          sx={{ maxWidth: SEARCH_WIDTH, [PEOPLE_NARROW]: { display: 'none' } }}
        />
        <Box sx={{ width: LEVEL_WIDTH, marginLeft: 'auto', [PEOPLE_NARROW]: { width: '100%', marginLeft: 0 } }}>
          <PeopleAutocomplete
            label={words.level}
            colors={colors}
            copy={copy}
            options={levels}
            value={levels.find((option) => option.value === filters.level) || levels[0]}
            onChange={(event, chosen) => chosen && people.setLevel(chosen.value)}
            getOptionLabel={(option) => option?.label || ''}
            isOptionEqualToValue={(option, chosen) => option.value === chosen.value}
            disableClearable
            openOnFocus
          />
        </Box>
        <PeopleButton
          colors={colors}
          reason={askAllReason}
          lead={<MailOutlinedIcon sx={{ fontSize: 16 }} />}
          onClick={() => setAsking({ isOpen: true, person: null })}
          sx={{ [PEOPLE_NARROW]: { width: '100%' } }}
        >
          {words.askAll}
        </PeopleButton>
      </Box>
      {people.state === LOAD_STATES.failed && (
        <PeopleEmpty
          icon={CloudOffOutlinedIcon}
          title={words.failedTitle}
          text={words.failedText}
          colors={colors}
          action={
            <SecurityButton colors={colors} kind="main" onClick={people.reload}>
              {texts.panel.retry}
            </SecurityButton>
          }
        />
      )}
      {isFirstLoad && <PeopleSkeleton label={texts.panel.loadingPeople} rows={5} height={44} colors={colors} />}
      {people.state === LOAD_STATES.ready && !rows.length && hasFilters(filters) && (
        <PeopleEmpty
          icon={SearchOutlinedIcon}
          title={words.noneTitle}
          text={noneTextOf({ filters, texts })}
          colors={colors}
          action={
            <SecurityButton colors={colors} onClick={people.clear}>
              {words.clear}
            </SecurityButton>
          }
        />
      )}
      {people.state === LOAD_STATES.ready && !rows.length && !hasFilters(filters) && (
        <PeopleEmpty icon={GroupOutlinedIcon} title={words.emptyTitle} text={words.emptyText} colors={colors} />
      )}
      {people.state !== LOAD_STATES.failed && rows.length > 0 && (
        <>
          <Box sx={{ opacity: people.state === LOAD_STATES.loading ? 0.55 : 1 }}>
            <PeopleTable
              label={words.table}
              template={COLUMNS}
              narrowTemplate={NARROW_COLUMNS}
              isBusy={people.state === LOAD_STATES.loading}
              colors={colors}
              columns={[
                { key: 'person', title: words.person },
                { key: 'level', title: words.level, isHiddenNarrow: true },
                { key: 'missing', title: words.missing, isHiddenNarrow: true },
                { key: 'action', title: '', hiddenTitle: words.action },
              ]}
              rows={rows}
            />
          </Box>
          <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '12px' }}>
            {people.hasMore && (
              <SecurityButton colors={colors} isBusy={people.isMoreBusy} onClick={people.loadMore}>
                {words.more}
              </SecurityButton>
            )}
            <Box
              component="span"
              role="status"
              sx={{ fontSize: 13, lineHeight: '18px', color: people.hasMoreFailed ? colors.danger : colors.soft }}
            >
              {people.hasMoreFailed ? words.moreFailed : footText}
            </Box>
          </Box>
        </>
      )}
      <SecurityHint colors={colors}>{people.canAsk ? words.hintAsk : words.hintReadOnly}</SecurityHint>
      <VeripassVerificationAskDialog
        isOpen={asking.isOpen}
        person={asking.person}
        people={people}
        organizationName={organizationName}
        onDone={onDone}
        onClose={() => setAsking(CLOSED)}
        look={look}
      />
    </PeopleCard>
  );
};
