import React, { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import MailOutlinedIcon from '@mui/icons-material/MailOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VerificationSeal } from '@components/identity/person-verification/shared/elements/VeripassVerificationElements.component';
import { SecurityButton, SecurityHint } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { PeopleDialog, PeoplePerson } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { ASK_OUTCOMES, askAllTextsOf } from '../shared/organization-verification-flow';

const DIALOG_WIDTH = 760;

/** A soft block of the dialog: who is asked, or how many. */
const Block = ({ colors, children }) => (
  <Box
    className="veripass-d-flex veripass-align-items-center"
    sx={{ gap: '12px', padding: '12px 14px', borderRadius: '10px', backgroundColor: colors.subtle }}
  >
    {children}
  </Box>
);

/** What happens when a person is asked, said before asking. */
const Told = ({ title, lines, colors }) => (
  <Box
    component="section"
    aria-label={title}
    className="veripass-d-flex veripass-flex-column"
    sx={{ gap: '8px', padding: '14px', borderRadius: '10px', backgroundColor: colors.subtle }}
  >
    <Box
      component="h2"
      sx={{
        margin: 0,
        fontSize: 12,
        lineHeight: '16px',
        fontWeight: 600,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color: colors.soft,
      }}
    >
      {title}
    </Box>
    <Box
      component="ul"
      className="veripass-d-flex veripass-flex-column"
      sx={{ margin: 0, padding: 0, listStyle: 'none', gap: '6px' }}
    >
      {lines.map((line) => (
        <Box
          component="li"
          key={line}
          className="veripass-d-flex veripass-align-items-center"
          sx={{ gap: '10px', fontSize: 14, lineHeight: '20px', color: colors.ink }}
        >
          <CheckOutlinedIcon aria-hidden="true" sx={{ fontSize: 15, color: colors.soft, flex: 'none' }} />
          {line}
        </Box>
      ))}
    </Box>
  </Box>
);

/**
 * The dialog that asks a person, or everybody who is missing, to verify their identity. It says what
 * happens before asking; a request that failed stays open and can be tried again.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.person] The person to ask. Without one, everybody who is missing is asked.
 * @param {boolean} props.isOpen Whether it is open.
 * @param {Object} props.people What `useVerificationPeople` returns.
 * @param {string} [props.organizationName] The organization that asks.
 * @param {Function} props.onDone Called with what asking answered and the person, once it was asked.
 * @param {Function} props.onClose Closes it without asking.
 * @param {Object} props.look `{ copy, colors, locale }`.
 */
export const VeripassVerificationAskDialog = ({
  person = null,
  isOpen,
  people,
  organizationName = '',
  onDone,
  onClose,
  look,
}) => {
  const { copy, colors, locale } = look;
  const texts = copy.organizationVerification;
  const words = texts.people.ask;
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    if (isOpen) {
      setProblem('');
    }
  }, [isOpen, person?.id]);

  if (!isOpen) {
    return null;
  }

  const all = person ? null : askAllTextsOf({ asking: people.asking, reminderDays: people.reminderDays, texts, locale });
  const lines = person
    ? [words.whatMail, words.whatDecides, words.whatSees, words.whatLog]
    : [words.whatMailAll, words.whatDecidesAll, words.whatSees, words.whatLog];
  const problemText = {
    [ASK_OUTCOMES.refused]: words.refused,
    [ASK_OUTCOMES.failed]: person ? words.failed : words.failedAll,
  }[problem];

  const submit = async () => {
    setIsBusy(true);
    setProblem('');

    const read = person ? await people.ask(person) : await people.askAll();

    setIsBusy(false);

    if (read.outcome !== ASK_OUTCOMES.done) {
      setProblem(read.outcome);
      return;
    }

    onDone(read, person);
  };

  return (
    <PeopleDialog
      isOpen
      title={person ? fill(words.title, { person: person.name || person.email }) : words.titleAll}
      lead={organizationName ? fill(words.lead, { organization: organizationName }) : words.leadNoName}
      icon={MailOutlinedIcon}
      width={DIALOG_WIDTH}
      colors={colors}
      copy={copy}
      canClose={!isBusy}
      onClose={onClose}
      actions={
        <>
          <SecurityButton colors={colors} onClick={onClose} disabled={isBusy}>
            {words.cancel}
          </SecurityButton>
          <SecurityButton colors={colors} kind="main" isBusy={isBusy} onClick={submit}>
            {problem === ASK_OUTCOMES.failed ? words.retry : all?.confirm || words.confirm}
          </SecurityButton>
        </>
      }
    >
      {person && (
        <Block colors={colors}>
          <PeoplePerson person={person} fallbackName={person.email} colors={colors} />
          <VerificationSeal level={person.level} label={texts.levels[person.level]} copy={copy} colors={colors} />
        </Block>
      )}
      {all && (
        <Block colors={colors}>
          <Box
            component="span"
            aria-hidden="true"
            className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
            sx={{ width: 40, height: 40, borderRadius: '8px', backgroundColor: colors.tint, color: colors.accent, flex: 'none' }}
          >
            <GroupOutlinedIcon sx={{ fontSize: 20 }} />
          </Box>
          <Box className="veripass-d-flex veripass-flex-column" sx={{ minWidth: 0 }}>
            <Box component="span" sx={{ fontSize: 15, lineHeight: '20px', fontWeight: 600, color: colors.ink }}>
              {all.total}
            </Box>
            <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
              {all.parts}
            </Box>
          </Box>
        </Block>
      )}
      {problemText ? (
        <AccessNotice tone="error">{problemText}</AccessNotice>
      ) : (
        <Told title={words.what} lines={lines} colors={colors} />
      )}
      {all && !problemText && <SecurityHint colors={colors}>{all.skip}</SecurityHint>}
    </PeopleDialog>
  );
};
