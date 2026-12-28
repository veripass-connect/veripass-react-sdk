import React, { useId } from 'react';
import { Box } from '@mui/material';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import ArrowOutwardOutlinedIcon from '@mui/icons-material/ArrowOutwardOutlined';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import DataObjectOutlinedIcon from '@mui/icons-material/DataObjectOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';

import { PANEL_CONTAINER, PANEL_SECTION_TITLE_SX } from '@constants/theme';
import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityFailure,
  SecurityLoading,
  SecurityRoot,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import {
  PEOPLE_NARROW,
  PeopleAutocomplete,
  PeopleAvatar,
  PeopleButton,
  PeopleCard,
  PeopleCardHeading,
  PeopleEmpty,
  PeopleFormActions,
} from '../../shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES, SAVE_OUTCOMES, VERIFICATION_LEVELS } from '../../shared/people-flow';
import { STEP_STATES, useUserVerification } from '../sections/verification/useUserVerification.hook';
import { NAVIGATION_TARGETS, SECTION_GROUPS, SECTION_KEYS, USER_SECTIONS } from '../user-manager-flow';
import { PANEL_TONES } from './VeripassUserPanelElements.component';
import { panelStyleOf } from './panel-style';
import { COMPACT_LOOK, TYPE_WEIGHTS, CompactLookProvider, lookOf } from '@constants/compact-look';

const PAGE_WIDTH = 1120;
const NAVIGATION_WIDTH = 212;
const RING_SIZE = 68;
const RING_RADIUS = 32;
// Three arcs with a gap between them: the length of one and of the whole ring.
const RING_DASH = '57 144';
const RING_TURNS = [-84, 36, 156];
const STATE_SX = { padding: '32px', [PEOPLE_NARROW]: { padding: '16px' } };
/** Under this measure the menu becomes a field to pick the section from. */
const SHELL_NARROW = '@container veripass-security (max-width: 720px)';

const SECTION_ICONS = Object.freeze({
  [USER_SECTIONS.overview]: HomeOutlinedIcon,
  [USER_SECTIONS.profile]: PersonOutlineOutlinedIcon,
  [USER_SECTIONS.identity]: BadgeOutlinedIcon,
  [USER_SECTIONS.information]: ArticleOutlinedIcon,
  [USER_SECTIONS.accessMap]: ApartmentOutlinedIcon,
  [USER_SECTIONS.security]: LockOutlinedIcon,
  [USER_SECTIONS.biometrics]: VerifiedUserOutlinedIcon,
  [USER_SECTIONS.contracts]: DescriptionOutlinedIcon,
  [USER_SECTIONS.sensitive]: VisibilityOffOutlinedIcon,
  [USER_SECTIONS.logs]: ScheduleOutlinedIcon,
  [USER_SECTIONS.metadata]: DataObjectOutlinedIcon,
  [USER_SECTIONS.settings]: TuneOutlinedIcon,
});

const LEVEL_LOOKS = Object.freeze({
  [VERIFICATION_LEVELS.verified]: { text: 'verified', tone: 'done' },
  [VERIFICATION_LEVELS.identified]: { text: 'identified', tone: 'warn' },
  [VERIFICATION_LEVELS.none]: { text: 'none', tone: '' },
});

const ringColorOf = (step, colors) => {
  if (step.state === STEP_STATES.ready) {
    return PANEL_TONES.done;
  }

  return step.detail === 'documentRecorded' ? PANEL_TONES.warn : colors.line;
};

/** The person inside a ring of three arcs: their data, their document and their face, each in the colour of its state. */
const VerificationRing = ({ account, name, look }) => {
  const { copy, colors } = look;
  const { steps } = useUserVerification({ account });
  const done = steps.filter((step) => step.state === STEP_STATES.ready).length;
  const center = RING_SIZE / 2;

  return (
    <Box sx={{ position: 'relative', width: RING_SIZE, height: RING_SIZE, flex: 'none' }}>
      <svg
        role="img"
        aria-label={fill(copy.shell.ring, { done, total: steps.length })}
        width={RING_SIZE}
        height={RING_SIZE}
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
      >
        {steps.map((step, index) => (
          <circle
            key={step.key}
            cx={center}
            cy={center}
            r={RING_RADIUS}
            strokeDasharray={RING_DASH}
            transform={`rotate(${RING_TURNS[index]} ${center} ${center})`}
            style={{ stroke: ringColorOf(step, colors) }}
          />
        ))}
      </svg>
      <Box sx={{ position: 'absolute', inset: '7px' }}>
        <PeopleAvatar
          name={name}
          id={account.account.id}
          src={account.account.profile?.profile_ui_settings?.profile_picture_url || ''}
          size={RING_SIZE - 14}
          colors={colors}
        />
      </Box>
    </Box>
  );
};

const Header = ({ account, look, personalPortalUrl }) => {
  const { copy, colors } = look;
  const name = account.name || copy.shell.nameless;
  const level = LEVEL_LOOKS[account.level];

  return (
    <Box
      component="header"
      className="veripass-d-flex veripass-align-items-center"
      sx={{
        gap: '16px',
        padding: '20px 28px',
        borderBottom: `1px solid ${colors.hair}`,
        [SHELL_NARROW]: { flexWrap: 'wrap', gap: '16px', padding: '20px 16px' },
      }}
    >
      <VerificationRing account={account} name={name} look={look} />
      <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 180, gap: '3px' }}>
        <Box
          component="h2"
          sx={{
            ...PANEL_SECTION_TITLE_SX,
            fontSize: 18,
            lineHeight: '24px',
            letterSpacing: '-0.01em',
            color: colors.ink,
            overflowWrap: 'anywhere',
          }}
        >
          {name}
        </Box>
        <Box
          component="span"
          sx={{
            fontSize: 13,
            lineHeight: '18px',
            color: colors.soft,
            overflowWrap: 'anywhere',
          }}
        >
          {account.account.profile?.primary_email_address}
        </Box>
        <Box
          component="span"
          sx={{
            fontSize: 13,
            lineHeight: '18px',
            fontWeight: TYPE_WEIGHTS.strong,
            color: PANEL_TONES[level?.tone] || colors.soft,
          }}
        >
          {copy.verification[level?.text]}
        </Box>
      </Box>
      {personalPortalUrl && (
        <PeopleButton
          colors={colors}
          component="a"
          href={personalPortalUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={copy.shell.personalPortalLabel}
          sx={{ [SHELL_NARROW]: { width: '100%' } }}
        >
          {copy.shell.personalPortal}
          <ArrowOutwardOutlinedIcon aria-hidden="true" sx={{ fontSize: 14 }} />
        </PeopleButton>
      )}
    </Box>
  );
};

const NavigationItem = ({ section, isCurrent, onSection, look }) => {
  const { copy, colors } = look;
  const Icon = SECTION_ICONS[section];
  const selected = 'var(--veripass-ui-bg-selected, #e6e9f2)';

  return (
    <Box
      component="a"
      href={`#${section}`}
      aria-current={isCurrent ? 'page' : undefined}
      className="veripass-d-flex veripass-align-items-center"
      onClick={(event) => {
        event.preventDefault();
        onSection(section);
      }}
      sx={{
        gap: '11px',
        minHeight: lookOf('menu', '32px'),
        padding: '5px 11px',
        borderRadius: '8px',
        textDecoration: 'none',
        backgroundColor: isCurrent ? selected : 'transparent',
        fontFamily: 'inherit',
        fontSize: 13,
        lineHeight: '18px',
        fontWeight: isCurrent ? TYPE_WEIGHTS.strong : 400,
        color: isCurrent ? colors.ink : colors.soft,
        '&:hover': {
          backgroundColor: isCurrent ? selected : 'var(--veripass-ui-bg-hover, #eff1f6)',
          color: colors.ink,
        },
        '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 2 },
      }}
    >
      <Icon aria-hidden="true" sx={{ flex: 'none', fontSize: 17 }} />
      <span>{copy.sections[section]}</span>
    </Box>
  );
};

const Navigation = ({ section, onSection, look }) => {
  const { copy, colors } = look;
  const groupId = useId();

  return (
    <Box
      component="nav"
      aria-label={copy.shell.navigation}
      sx={{
        // Not the `veripass-d-flex` class: it is `!important` and would keep the list on a narrow screen.
        display: 'flex',
        flexDirection: 'column',
        gap: '18px',
        width: NAVIGATION_WIDTH,
        flex: 'none',
        padding: '20px 12px 28px',
        borderRight: `1px solid ${colors.hair}`,
        backgroundColor: `var(--veripass-panel-menu, ${colors.subtle})`,
        [SHELL_NARROW]: { display: 'none' },
      }}
    >
      {SECTION_GROUPS.map((group) => (
        <Box
          key={group.key}
          role="group"
          aria-labelledby={`${groupId}-${group.key}`}
          className="veripass-d-flex veripass-flex-column"
          sx={{ gap: '2px' }}
        >
          <Box
            component="span"
            id={`${groupId}-${group.key}`}
            sx={{
              padding: '0 11px 4px',
              fontSize: 11,
              lineHeight: '16px',
              fontWeight: TYPE_WEIGHTS.strong,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: colors.soft,
            }}
          >
            {copy.groups[group.key]}
          </Box>
          {group.sections.map((key) => (
            <NavigationItem key={key} section={key} isCurrent={key === section} onSection={onSection} look={look} />
          ))}
        </Box>
      ))}
    </Box>
  );
};

const SectionPicker = ({ section, onSection, look }) => {
  const { copy, colors } = look;

  return (
    <Box sx={{ display: 'none', padding: '20px 16px 0', [SHELL_NARROW]: { display: 'block' } }}>
      <PeopleAutocomplete
        isDense
        disableClearable
        label={copy.shell.sectionPicker}
        options={SECTION_KEYS}
        value={section}
        colors={colors}
        copy={copy}
        getOptionLabel={(key) => copy.sections[key]}
        onChange={(event, key) => onSection(key)}
      />
    </Box>
  );
};

/**
 * The panel an account is drawn in, one surface: who the account belongs to, the sections to go to
 * (a menu at the left; a field to pick from when narrow) and the section itself. Before the account
 * arrives it says so; an account the person cannot see says that and nothing else.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {string} props.section The section shown: one of `USER_SECTIONS`.
 * @param {Function} props.onSection Called with the section to go to.
 * @param {{ copy: Object, colors: Object }} props.look
 * @param {boolean} props.isFramed Draws the page behind.
 * @param {Function} [props.onNavigate] The host's way to its own pages. Without it "Back to the list" is not drawn.
 * @param {string} props.userId
 * @param {Object} [props.card] The look the host gives the panel: see `panelStyleOf`.
 * @param {string} [props.personalPortalUrl] The person's own portal, or '' when it is not offered.
 */
export const VeripassUserManagerShell = ({
  account,
  section,
  onSection,
  look,
  isFramed,
  onNavigate = null,
  userId,
  card = null,
  personalPortalUrl = '',
  children,
}) => {
  const { copy, colors } = look;
  const isHidden = [LOAD_STATES.missing, LOAD_STATES.refused].includes(account.state);

  return (
    <CompactLookProvider value={COMPACT_LOOK}>
      <SecurityRoot colors={colors} padded={isFramed} sx={COMPACT_LOOK}>
        <Box
          sx={{
            maxWidth: PAGE_WIDTH,
            margin: '0 auto',
            overflow: 'hidden',
            border: `1px solid ${colors.hair}`,
            backgroundColor: colors.surface,
            color: colors.ink,
            ...panelStyleOf(card),
          }}
        >
          {account.state === LOAD_STATES.loading && (
            <Box sx={STATE_SX}>
              <SecurityLoading label={copy.shell.loading} colors={colors} rows={4} />
            </Box>
          )}
          {account.state === LOAD_STATES.failed && (
            <Box sx={STATE_SX}>
              <SecurityFailure
                message={copy.shell.failed}
                retryLabel={copy.common.retry}
                onRetry={account.reload}
                colors={colors}
              />
            </Box>
          )}
          {isHidden && (
            <Box sx={STATE_SX}>
              <PeopleEmpty
                icon={BlockOutlinedIcon}
                tone="block"
                title={copy.shell.noAccessTitle}
                text={copy.shell.noAccessText}
                colors={colors}
                action={
                  onNavigate && (
                    <PeopleButton
                      colors={colors}
                      onClick={() => onNavigate(NAVIGATION_TARGETS.users, userId)}
                      sx={{ marginTop: '6px' }}
                    >
                      {copy.shell.back}
                    </PeopleButton>
                  )
                }
              />
            </Box>
          )}
          {account.state === LOAD_STATES.ready && (
            <>
              <Header account={account} look={look} personalPortalUrl={personalPortalUrl} />
              <Box sx={{ display: 'flex', alignItems: 'stretch', [SHELL_NARROW]: { flexDirection: 'column' } }}>
                <Navigation section={section} onSection={onSection} look={look} />
                <SectionPicker section={section} onSection={onSection} look={look} />
                <Box
                  component="main"
                  aria-label={copy.sections[section]}
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    minHeight: 560,
                    padding: '24px 28px 32px',
                    [SHELL_NARROW]: { padding: '20px 16px 28px' },
                  }}
                >
                  <Box
                    className="veripass-d-flex veripass-flex-column"
                    sx={{ gap: '24px', containerType: 'inline-size', containerName: PANEL_CONTAINER }}
                  >
                    {children}
                  </Box>
                </Box>
              </Box>
            </>
          )}
        </Box>
      </SecurityRoot>
    </CompactLookProvider>
  );
};

// A card read and edited in its place: its action sits beside the title, and under the data when narrow.
const CARD_GRID = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  gridTemplateAreas: '"heading action" "body body"',
  gap: '14px 12px',
  [PEOPLE_NARROW]: { gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateAreas: '"heading" "body" "action"' },
};

/** Why a card cannot be edited now, or '' when it can. */
export function editReasonOf({ account, editor, cardKey, copy }) {
  if (!account.canEdit) {
    return fill(copy.common.ownerOnly, { name: account.firstName || account.name || copy.shell.nameless });
  }

  return editor.key && editor.key !== cardKey ? copy.common.editingOther : '';
}

export const failureTextOf = (outcome, copy) => {
  if (!outcome) {
    return '';
  }

  return outcome === SAVE_OUTCOMES.refused ? copy.common.saveRefused : copy.common.actionFailed;
};

/**
 * A card whose data is read and edited in the same place: its title, the sentence under it and
 * "Edit"; editing, its fields with "Cancel" and "Save" at the bottom right.
 *
 * @component
 * @param {Object} props
 * @param {string} props.cardKey What this card is called by its editor.
 * @param {Object} props.editor What `useCardEditor` answers.
 * @param {string} props.editReason Why it cannot be edited, or ''.
 * @param {React.ReactNode} props.view The data, read.
 * @param {React.ReactNode} props.form The fields, while `editor.key` is this card.
 * @param {Function} props.onEdit Opens the card.
 * @param {Function} props.onSave Saves it.
 * @param {string} [props.saveReason] Why it cannot be saved, or ''.
 */
export const UserEditableCard = ({
  cardKey,
  title,
  lead = '',
  editLabel,
  editText = '',
  editor,
  editReason,
  look,
  view,
  form,
  onEdit,
  onSave,
  saveReason = '',
  formLead = null,
}) => {
  const { copy, colors } = look;
  const isEditing = editor.key === cardKey;
  const failure = isEditing ? failureTextOf(editor.failure, copy) : '';

  return (
    <PeopleCard colors={colors} aria-label={title}>
      <Box sx={CARD_GRID}>
        <Box sx={{ gridArea: 'heading', minWidth: 0 }}>
          <PeopleCardHeading title={title} lead={lead} colors={colors} />
        </Box>
        {!isEditing && (
          <Box sx={{ gridArea: 'action', justifySelf: 'start' }}>
            <PeopleButton
              colors={colors}
              aria-label={editLabel}
              reason={editReason}
              lead={<EditOutlinedIcon sx={{ fontSize: 16 }} />}
              onClick={onEdit}
            >
              {editText || copy.common.edit}
            </PeopleButton>
          </Box>
        )}
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gridArea: 'body', gap: '14px', minWidth: 0 }}>
          {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
          {isEditing ? (
            <Box
              component="form"
              noValidate
              className="veripass-d-flex veripass-flex-column"
              sx={{ gap: '14px' }}
              onSubmit={(event) => {
                event.preventDefault();

                if (!saveReason) {
                  onSave();
                }
              }}
            >
              {form}
              <PeopleFormActions lead={formLead}>
                <PeopleButton colors={colors} onClick={editor.cancel} disabled={editor.isSaving}>
                  {copy.common.cancel}
                </PeopleButton>
                <PeopleButton colors={colors} kind="main" type="submit" reason={saveReason} isBusy={editor.isSaving}>
                  {copy.common.save}
                </PeopleButton>
              </PeopleFormActions>
            </Box>
          ) : (
            view
          )}
        </Box>
      </Box>
    </PeopleCard>
  );
};
