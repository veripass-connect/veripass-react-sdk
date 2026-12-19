import React, { useId } from 'react';
import { Box, InputAdornment } from '@mui/material';
import CloudOffOutlinedIcon from '@mui/icons-material/CloudOffOutlined';
import LaptopOutlinedIcon from '@mui/icons-material/LaptopOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import SmartphoneOutlinedIcon from '@mui/icons-material/SmartphoneOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { deviceNameOf, whenTextOf } from '@components/security/account/sessions/VeripassSecuritySessions.component';
import {
  SecurityActions,
  SecurityButton,
  SecurityEntry,
  SecurityHint,
  SecurityRow,
  SecurityToggle,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { LIST_STATES, countryOf, deviceOf, phraseOf, sentencesOf } from '@components/security/account/shared/security-flow';
import {
  PEOPLE_NARROW,
  PeopleButton,
  PeopleDialog,
  PeopleEmpty,
  PeopleField,
  PeoplePerson,
  PeopleSkeleton,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { firstNameOfPerson } from '../shared/organization-security-flow';

const RECORD_WIDTH = 'min(760px, 94vw)';
const RECORD_HEIGHT = 520;
const CONFIRM_WIDTH = 460;
const SEARCH_WIDTH = 320;
const PHONES = ['iPhone', 'Android'];

const sessionsTextOf = (count, texts) => (count === 1 ? texts.sessionsOne : fill(texts.sessionsMany, { count }));
const peopleTextOf = (count, texts) => (count === 1 ? texts.peopleOne : fill(texts.peopleMany, { count }));
const countTextOf = ({ sessions, people }, texts) =>
  fill(texts.summaryPlain, { sessions: sessionsTextOf(sessions, texts), people: peopleTextOf(people, texts) });
const usedTextOf = ({ isActiveNow, lastSeenAt }, { texts, copy, locale }) =>
  isActiveNow ? texts.activeNow : fill(texts.lastUsed, { when: whenTextOf(lastSeenAt, { copy, locale }) });

function summaryOf({ state, isOpen, canRead, texts, copy, locale }) {
  if (!canRead) {
    return texts.forbidden;
  }

  if (isOpen) {
    return texts.opened;
  }

  if (state.state !== LIST_STATES.ready || state.text) {
    return '';
  }

  if (!state.sessions) {
    return texts.summaryNone;
  }

  const count = { sessions: sessionsTextOf(state.sessions, texts), people: peopleTextOf(state.peopleCount, texts) };
  const when = whenTextOf(state.oldestAt, { copy, locale });

  return when ? fill(texts.summary, { ...count, when }) : fill(texts.summaryPlain, count);
}

function footTextOf({ state, texts }) {
  const people = peopleTextOf(state.peopleCount, texts);

  if (state.hasMore) {
    return fill(texts.showing, { shown: state.people.length, people });
  }

  if (!state.text && state.people.length === 1 && state.people[0].isMe) {
    return texts.onlyYou;
  }

  return fill(texts.noMore, { people });
}

const Tile = ({ icon: Icon, colors }) => (
  <Box
    component="span"
    aria-hidden="true"
    className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
    sx={{ width: 36, height: 36, borderRadius: '8px', backgroundColor: colors.tint, color: colors.accent, flex: 'none' }}
  >
    <Icon sx={{ fontSize: 18 }} />
  </Box>
);

const PersonLine = ({ person, onSee, texts, copy, colors, locale }) => (
  <Box
    component="li"
    className="veripass-d-flex veripass-align-items-center"
    sx={{
      gap: '12px',
      padding: '8px 12px',
      borderRadius: '8px',
      backgroundColor: colors.subtle,
      listStyle: 'none',
      [PEOPLE_NARROW]: { flexWrap: 'wrap' },
    }}
  >
    <Box component="span" className="veripass-d-flex veripass-align-items-center" sx={{ flex: 1, minWidth: 0, gap: '10px' }}>
      <PeoplePerson person={person} fallbackName={person.email} colors={colors} />
      {person.isMe && (
        <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', fontWeight: 600, color: colors.accent, flex: 'none' }}>
          {texts.you}
        </Box>
      )}
    </Box>
    <Box
      component="span"
      className="veripass-d-flex veripass-flex-column"
      sx={{ width: 250, flex: 'none', [PEOPLE_NARROW]: { width: 'auto', flex: 1, order: 3, flexBasis: '100%' } }}
    >
      <Box component="span" sx={{ fontSize: 14, lineHeight: '20px', color: colors.ink }}>
        {sessionsTextOf(person.sessions, texts)}
      </Box>
      <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
        {usedTextOf(person, { texts, copy, locale })}
      </Box>
    </Box>
    <SecurityButton
      colors={colors}
      onClick={() => onSee(person)}
      aria-label={fill(texts.seeNamed, { name: person.name || person.email })}
    >
      {texts.see}
    </SecurityButton>
  </Box>
);

function sessionSummaryOf({ session, texts, copy, locale }) {
  const when = whenTextOf(session.openedAt, { copy, locale });
  const methods = session.methods.map((method) => texts.methodNames[method]).filter(Boolean);
  const opened =
    when &&
    (methods.length ? fill(texts.openedWith, { when, methods: phraseOf(methods, locale) }) : fill(texts.openedPlain, { when }));

  return sentencesOf([countryOf(session.country, locale), usedTextOf(session, { texts, copy, locale }), opened]);
}

/**
 * The sessions one person has open in an organization, in the record dialog, and the question
 * before closing all of them. `dialog` is what `useMemberSessionDialog` answers.
 */
export const OrganizationPersonSessionsDialog = ({ dialog, organizationName = '', copy, colors, locale }) => {
  const texts = copy.organization.sessions;
  const { person } = dialog;

  if (!person) {
    return null;
  }

  const name = person.name || person.email || copy.common.unknownDevice;
  const first = firstNameOfPerson(person.name) || name;
  const isReady = dialog.state === LIST_STATES.ready;
  const closable = dialog.sessions.filter((session) => !session.isCurrent);
  const closeReason = dialog.canClose ? '' : texts.readOnlyReason;
  const noticeText = { closedOne: fill(texts.closedOne, { name: first }), notClosed: texts.notClosed }[dialog.notice] || '';

  if (dialog.isConfirming) {
    const sessions = sessionsTextOf(closable.length, texts);

    return (
      <PeopleDialog
        isOpen
        title={fill(texts.confirmTitle, { name })}
        lead={
          organizationName
            ? fill(texts.confirmLead, { sessions, organization: organizationName })
            : fill(texts.confirmLeadNoName, { sessions })
        }
        width={CONFIRM_WIDTH}
        colors={colors}
        copy={copy}
        canClose={!dialog.isClosingAll}
        onClose={dialog.cancelCloseAll}
        actions={
          <>
            <SecurityButton colors={colors} onClick={dialog.cancelCloseAll} disabled={dialog.isClosingAll}>
              {copy.common.cancel}
            </SecurityButton>
            <SecurityButton colors={colors} kind="danger" onClick={dialog.closeAll} isBusy={dialog.isClosingAll}>
              {dialog.isMe ? texts.closeOthers : texts.closeAll}
            </SecurityButton>
          </>
        }
      />
    );
  }

  return (
    <PeopleDialog
      isOpen
      title={dialog.isMe ? texts.personTitleMine : fill(texts.personTitle, { name })}
      lead={organizationName ? fill(texts.personLead, { organization: organizationName }) : texts.personLeadNoName}
      icon={LaptopOutlinedIcon}
      width={RECORD_WIDTH}
      bodyHeight={RECORD_HEIGHT}
      colors={colors}
      copy={copy}
      onClose={dialog.close}
      actions={
        <SecurityButton colors={colors} onClick={dialog.close}>
          {copy.common.close}
        </SecurityButton>
      }
    >
      {dialog.state === LIST_STATES.loading && <PeopleSkeleton label={texts.loading} rows={3} height={58} colors={colors} />}
      {dialog.state === LIST_STATES.failed && (
        <PeopleEmpty
          icon={CloudOffOutlinedIcon}
          title={texts.personFailedTitle}
          text={texts.personFailedText}
          colors={colors}
          action={
            <SecurityButton colors={colors} kind="main" onClick={dialog.reload}>
              {copy.common.retry}
            </SecurityButton>
          }
        />
      )}
      {isReady && (
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '14px' }}>
          {noticeText && <AccessNotice tone={dialog.notice === 'notClosed' ? 'error' : 'done'}>{noticeText}</AccessNotice>}
          {!dialog.sessions.length && <SecurityHint colors={colors}>{texts.personNone}</SecurityHint>}
          <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
            {dialog.sessions.map((session) => {
              const device = deviceNameOf(deviceOf(session.userAgent), copy);
              const isPhone = PHONES.includes(deviceOf(session.userAgent).system);

              return (
                <SecurityEntry
                  key={session.id}
                  lead={<Tile icon={isPhone ? SmartphoneOutlinedIcon : LaptopOutlinedIcon} colors={colors} />}
                  title={device}
                  summary={sessionSummaryOf({ session, texts, copy, locale })}
                  strong={session.isCurrent ? texts.yours : ''}
                  colors={colors}
                  action={
                    <PeopleButton
                      colors={colors}
                      reason={session.isCurrent ? texts.yoursReason : closeReason}
                      isBusy={dialog.busyId === session.id}
                      onClick={() => dialog.closeOne(session)}
                      aria-label={fill(texts.closeNamed, { device })}
                    >
                      {texts.close}
                    </PeopleButton>
                  }
                />
              );
            })}
          </Box>
          {!dialog.canClose && <SecurityHint colors={colors}>{texts.readOnly}</SecurityHint>}
          {dialog.canClose && closable.length > 0 && (
            <SecurityActions>
              <SecurityButton
                colors={colors}
                kind="danger"
                lead={<LogoutOutlinedIcon sx={{ fontSize: 16 }} />}
                onClick={dialog.askCloseAll}
              >
                {dialog.isMe ? texts.closeOthers : texts.closeAll}
              </SecurityButton>
              <SecurityHint colors={colors}>
                {dialog.isMe ? texts.yoursReason : fill(texts.closeAllHint, { name: first })}
              </SecurityHint>
            </SecurityActions>
          )}
          {dialog.canClose && dialog.sessions.length > 0 && <SecurityHint colors={colors}>{texts.logged}</SecurityHint>}
        </Box>
      )}
    </PeopleDialog>
  );
};

/**
 * The row of who has the organization open, opened in its place: the people, a search, and the
 * dialog with the sessions of one of them. `state` is what `useOrganizationMemberSessions` answers.
 */
export const OrganizationSessionsRow = ({ state, open, canRead, organizationName = '', copy, colors, locale, as = 'div' }) => {
  const regionId = useId();
  const texts = copy.organization.sessions;
  const isReady = state.state === LIST_STATES.ready;
  const isFirstLoad = state.state === LIST_STATES.loading && !state.people.length;
  const closed = state.lastClosed;
  const closedText =
    closed &&
    fill(closed.closed === 1 ? texts.closedAllOne : texts.closedAll, {
      sessions: sessionsTextOf(closed.closed, texts),
      name: closed.person.name || closed.person.email,
    });

  return (
    <>
      <SecurityRow
        as={as}
        icon={LaptopOutlinedIcon}
        title={texts.title}
        summary={summaryOf({ state, isOpen: open.isOpen && canRead, canRead, texts, copy, locale })}
        isOpen={open.isOpen && canRead}
        regionId={regionId}
        colors={colors}
        action={
          canRead ? (
            <SecurityToggle
              isOpen={open.isOpen}
              onToggle={open.toggle}
              controls={regionId}
              copy={copy}
              colors={colors}
              label={texts.title}
            />
          ) : (
            <PeopleButton colors={colors} reason={texts.forbidden}>
              {copy.common.manage}
            </PeopleButton>
          )
        }
      >
        {closedText && <AccessNotice tone="done">{closedText}</AccessNotice>}
        {state.state !== LIST_STATES.failed && (
          <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '12px' }}>
            <PeopleField
              isDense
              placeholder={texts.search}
              value={state.typed}
              colors={colors}
              inputProps={{ 'aria-label': texts.search }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon sx={{ fontSize: 18, color: colors.soft }} />
                  </InputAdornment>
                ),
              }}
              onChange={(event) => state.setTyped(event.target.value)}
              sx={{ maxWidth: SEARCH_WIDTH }}
            />
            {isReady && state.people.length > 0 && (
              <Box component="span" role="status" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
                {countTextOf({ sessions: state.sessions, people: state.peopleCount }, texts)}
              </Box>
            )}
          </Box>
        )}
        {isFirstLoad && <PeopleSkeleton label={texts.loading} rows={4} height={56} colors={colors} />}
        {state.state === LIST_STATES.failed && (
          <PeopleEmpty
            icon={CloudOffOutlinedIcon}
            title={texts.failedTitle}
            text={texts.failedText}
            colors={colors}
            action={
              <SecurityButton colors={colors} kind="main" onClick={state.reload}>
                {copy.common.retry}
              </SecurityButton>
            }
          />
        )}
        {isReady && !state.people.length && state.text && (
          <PeopleEmpty
            icon={SearchOutlinedIcon}
            title={texts.noneTitle}
            text={texts.noneText}
            colors={colors}
            action={
              <SecurityButton colors={colors} onClick={state.clear}>
                {texts.clear}
              </SecurityButton>
            }
          />
        )}
        {isReady && !state.people.length && !state.text && <SecurityHint colors={colors}>{texts.summaryNone}</SecurityHint>}
        {state.people.length > 0 && state.state !== LIST_STATES.failed && (
          <>
            <Box
              component="ul"
              aria-label={texts.title}
              className="veripass-d-flex veripass-flex-column"
              sx={{ gap: '4px', margin: 0, padding: 0, opacity: state.isSearching ? 0.55 : 1 }}
            >
              {state.people.map((person) => (
                <PersonLine
                  key={person.id}
                  person={person}
                  onSee={state.dialog.open}
                  texts={texts}
                  copy={copy}
                  colors={colors}
                  locale={locale}
                />
              ))}
            </Box>
            <Box
              className="veripass-d-flex veripass-align-items-center veripass-flex-wrap"
              sx={{ gap: '12px', paddingTop: '4px' }}
            >
              {state.hasMore && (
                <SecurityButton colors={colors} onClick={state.more} isBusy={Boolean(state.isLoadingMore)}>
                  {texts.more}
                </SecurityButton>
              )}
              <SecurityHint colors={colors}>{footTextOf({ state, texts })}</SecurityHint>
            </Box>
            {state.moreFailed && <AccessNotice tone="error">{copy.common.loadFailed}</AccessNotice>}
            {state.isComplete === false && <AccessNotice tone="info">{texts.incomplete}</AccessNotice>}
          </>
        )}
        {state.state !== LIST_STATES.failed && (
          <SecurityHint colors={colors}>
            {organizationName ? fill(texts.how, { organization: organizationName }) : texts.howNoName}
          </SecurityHint>
        )}
      </SecurityRow>
      <OrganizationPersonSessionsDialog
        dialog={state.dialog}
        organizationName={organizationName}
        copy={copy}
        colors={colors}
        locale={locale}
      />
    </>
  );
};
