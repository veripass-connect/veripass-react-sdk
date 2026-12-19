import React from 'react';
import { Box } from '@mui/material';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { SecurityHint } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import {
  PEOPLE_DIALOG_NARROW,
  PEOPLE_NARROW,
  PeopleButton,
  PeopleDialog,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import {
  VerificationChecks,
  VerificationHeadMark,
  VerificationStep,
} from '../shared/elements/VeripassOrganizationVerificationElements.component';
import {
  COMPANY_ACTIONS,
  COMPANY_STATES,
  companyTextOf,
  detailFactsOf,
  detailGroupsOf,
} from '../shared/organization-verification-flow';

const DIALOG_WIDTH = 'min(760px, 94vw)';
const STEP_ICONS = Object.freeze({
  company: BusinessOutlinedIcon,
  location: ExploreOutlinedIcon,
  activity: GridViewOutlinedIcon,
  representative: PersonOutlineOutlinedIcon,
  owners: GroupOutlinedIcon,
  documents: BadgeOutlinedIcon,
});
const HEAD_LOOKS = Object.freeze({
  [COMPANY_STATES.verified]: { icon: VerifiedUserOutlinedIcon, tone: 'good' },
  [COMPANY_STATES.registered]: { icon: InfoOutlinedIcon, tone: 'warn' },
  [COMPANY_STATES.informal]: { icon: InfoOutlinedIcon, tone: 'warn' },
  [COMPANY_STATES.more]: { icon: WarningAmberOutlinedIcon, tone: 'bad' },
  [COMPANY_STATES.started]: { icon: BlockOutlinedIcon, tone: 'plain' },
  [COMPANY_STATES.empty]: { icon: BlockOutlinedIcon, tone: 'plain' },
  [COMPANY_STATES.country]: { icon: BlockOutlinedIcon, tone: 'plain' },
});
/** The actions that open the assistant: they take the permission to manage the verification. */
const CHANGES = Object.freeze([COMPANY_ACTIONS.continue, COMPANY_ACTIONS.start, COMPANY_ACTIONS.fix, COMPANY_ACTIONS.change]);
const MAIN = Object.freeze([COMPANY_ACTIONS.continue, COMPANY_ACTIONS.start, COMPANY_ACTIONS.fix]);

/**
 * The card of the company: where it stands, its six steps and what can be done from here. A
 * person who may see the verification but not manage it keeps every action in its place, off,
 * with the reason.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.company What `companyOf` returns.
 * @param {Function} props.onDetail Opens the detail of what was checked.
 * @param {Function} props.onChange Opens the assistant, with the action that asked for it.
 * @param {Object} props.look `{ copy, colors, locale }`.
 */
export const VeripassVerificationCompany = ({ company, onDetail, onChange, look }) => {
  const { copy, colors, locale } = look;
  const texts = copy.organizationVerification;
  const told = companyTextOf({ company, texts, locale });
  const head = HEAD_LOOKS[company.state] || HEAD_LOOKS[COMPANY_STATES.empty];

  return (
    <Box
      component="section"
      aria-label={told.title}
      sx={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) auto',
        gridTemplateAreas: '"head actions" "steps steps" "note note"',
        alignItems: 'center',
        gap: '14px 12px',
        padding: '18px',
        border: `1px solid ${colors.hair}`,
        borderRadius: '12px',
        backgroundColor: colors.surface,
        minWidth: 0,
        [PEOPLE_NARROW]: {
          gridTemplateColumns: 'minmax(0, 1fr)',
          gridTemplateAreas: '"head" "steps" "actions" "note"',
          gap: '12px',
          padding: '14px',
        },
      }}
    >
      <Box className="veripass-d-flex veripass-align-items-center" sx={{ gridArea: 'head', gap: '12px', minWidth: 0 }}>
        <VerificationHeadMark icon={head.icon} tone={head.tone} colors={colors} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box component="h3" sx={{ margin: 0, fontSize: 17, lineHeight: '22px', fontWeight: 700, color: colors.ink }}>
            {told.title}
          </Box>
          <Box component="p" sx={{ margin: '2px 0 0', fontSize: 13, lineHeight: '18px', color: colors.soft }}>
            {told.lead}
          </Box>
        </Box>
      </Box>
      <Box
        className="veripass-d-flex veripass-flex-wrap"
        sx={{ gridArea: 'actions', gap: '8px', [PEOPLE_NARROW]: { '& > *': { flex: '1 1 auto' } } }}
      >
        {company.actions.map((action) => {
          const isChange = CHANGES.includes(action);

          return (
            <PeopleButton
              key={action}
              colors={colors}
              kind={MAIN.includes(action) ? 'main' : 'plain'}
              reason={isChange && !company.canManage ? texts.company.noPermission : ''}
              onClick={() => (isChange ? onChange(action) : onDetail())}
            >
              {texts.company[action]}
            </PeopleButton>
          );
        })}
      </Box>
      <Box
        component="ul"
        sx={{
          gridArea: 'steps',
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '8px',
          margin: 0,
          padding: 0,
          listStyle: 'none',
          [PEOPLE_NARROW]: { gridTemplateColumns: 'minmax(0, 1fr)', gap: '6px' },
        }}
      >
        {company.steps.map((step) => (
          <VerificationStep
            key={step.key}
            icon={STEP_ICONS[step.key]}
            title={step.title}
            summary={step.summary}
            state={step.state}
            mark={texts.marks[step.state]}
            colors={colors}
          />
        ))}
      </Box>
      {told.note && (
        <Box sx={{ gridArea: 'note' }}>
          <SecurityHint colors={colors}>{told.note}</SecurityHint>
        </Box>
      )}
    </Box>
  );
};

/**
 * What Veripass checked of the company, step by step: the facts of the decision and each check
 * with whether it passed.
 *
 * @component
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {Object} props.company What `companyOf` returns.
 * @param {string} [props.organizationName] The name of the organization, for the title.
 * @param {Function} props.onFix Opens the assistant to fix what did not pass.
 * @param {Function} props.onClose
 * @param {Object} props.look `{ copy, colors, locale }`.
 */
export const VeripassVerificationDetailDialog = ({ isOpen, company, organizationName = '', onFix, onClose, look }) => {
  const { copy, colors, locale } = look;
  const texts = copy.organizationVerification;
  const words = texts.detail;
  const name = organizationName || company.name;
  const facts = detailFactsOf({ company, texts, locale });
  const groups = detailGroupsOf({ company, texts });
  const canFix = company.state === COMPANY_STATES.more;

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={name ? fill(words.title, { organization: name }) : words.titleNoName}
      lead={words.lead}
      width={DIALOG_WIDTH}
      onClose={onClose}
      colors={colors}
      copy={copy}
      actions={
        <>
          {canFix && (
            <PeopleButton
              colors={colors}
              kind="main"
              reason={company.canManage ? '' : texts.company.noPermission}
              onClick={onFix}
            >
              {texts.company.fix}
            </PeopleButton>
          )}
          <PeopleButton colors={colors} onClick={onClose}>
            {words.close}
          </PeopleButton>
        </>
      }
    >
      <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '14px', minHeight: 0, overflowY: 'auto' }}>
        <Box component="dl" className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px', margin: 0 }}>
          {facts.map((fact) => (
            <Box
              key={fact.key}
              sx={{
                display: 'grid',
                gridTemplateColumns: '190px minmax(0, 1fr)',
                gap: '14px',
                fontSize: 14,
                lineHeight: '20px',
                [PEOPLE_DIALOG_NARROW]: { gridTemplateColumns: 'minmax(0, 1fr)', gap: '0' },
              }}
            >
              <Box component="dt" sx={{ color: colors.soft }}>
                {fact.label}
              </Box>
              <Box component="dd" sx={{ margin: 0, color: fact.value ? colors.ink : colors.soft, overflowWrap: 'anywhere' }}>
                {fact.value || words.none}
              </Box>
            </Box>
          ))}
        </Box>
        {groups.map((group) => (
          <VerificationChecks key={group.key} title={group.title} lines={group.lines} colors={colors} />
        ))}
      </Box>
    </PeopleDialog>
  );
};
