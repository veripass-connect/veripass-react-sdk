import React from 'react';
import { Box } from '@mui/material';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import OpenInNewOutlinedIcon from '@mui/icons-material/OpenInNewOutlined';

import { PANEL_TITLE_SX } from '@constants/theme';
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
  PeopleSmallTitle,
  PeopleVerificationMark,
} from '../../shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES, SAVE_OUTCOMES } from '../../shared/people-flow';
import { NAVIGATION_TARGETS, SECTION_GROUPS, SECTION_KEYS } from '../user-manager-flow';

const PAGE_WIDTH = 1076;
const NAVIGATION_WIDTH = 190;
const AVATAR_SIZE = 40;

const groupOf = (section) => SECTION_GROUPS.find((group) => group.sections.includes(section));

const Header = ({ account, look, personalPortalUrl }) => {
  const { copy, colors } = look;
  const name = account.name || copy.shell.nameless;

  return (
    <PeopleCard
      colors={colors}
      component="header"
      sx={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: '12px',
        padding: '12px 14px',
        [PEOPLE_NARROW]: { flexWrap: 'wrap', padding: '10px 12px' },
      }}
    >
      <PeopleAvatar
        name={name}
        id={account.account.id}
        src={account.account.profile?.profile_ui_settings?.profile_picture_url || ''}
        size={AVATAR_SIZE}
        colors={colors}
      />
      <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
        <Box component="h2" sx={PANEL_TITLE_SX}>
          {name}
        </Box>
        <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft, overflowWrap: 'anywhere' }}>
          {account.account.profile?.primary_email_address}
        </Box>
      </Box>
      <Box sx={{ flex: 'none', [PEOPLE_NARROW]: { display: 'none' } }}>
        <PeopleVerificationMark level={account.level} copy={copy} colors={colors} />
      </Box>
      {personalPortalUrl && (
        <PeopleButton
          colors={colors}
          component="a"
          href={personalPortalUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={copy.shell.personalPortalLabel}
          lead={<OpenInNewOutlinedIcon sx={{ fontSize: 16 }} />}
          sx={{ flex: 'none', [PEOPLE_NARROW]: { width: '100%' } }}
        >
          {copy.shell.personalPortal}
        </PeopleButton>
      )}
    </PeopleCard>
  );
};

const Navigation = ({ section, onSection, look }) => {
  const { copy, colors } = look;

  return (
    <Box
      component="nav"
      aria-label={copy.shell.navigation}
      className="veripass-flex-column"
      sx={{
        // Not the `veripass-d-flex` class: it is `!important` and would keep the list on a narrow screen.
        display: 'flex',
        width: NAVIGATION_WIDTH,
        flex: 'none',
        gap: '12px',
        [PEOPLE_NARROW]: { display: 'none' },
      }}
    >
      {SECTION_GROUPS.map((group) => (
        <Box key={group.key} className="veripass-d-flex veripass-flex-column" sx={{ gap: '2px' }}>
          <Box sx={{ padding: '0 10px 4px' }}>
            <PeopleSmallTitle colors={colors} as="h2">
              {copy.groups[group.key]}
            </PeopleSmallTitle>
          </Box>
          {group.sections.map((key) => {
            const isCurrent = key === section;

            return (
              <Box
                key={key}
                component="a"
                href={`#${key}`}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  onSection(key);
                }}
                sx={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  textDecoration: 'none',
                  backgroundColor: isCurrent ? 'var(--veripass-ui-bg-selected, #e6eaf1)' : 'transparent',
                  fontFamily: 'inherit',
                  fontSize: 13,
                  lineHeight: '18px',
                  fontWeight: isCurrent ? 700 : 500,
                  color: colors.ink,
                  '&:hover': {
                    backgroundColor: isCurrent ? 'var(--veripass-ui-bg-selected, #e6eaf1)' : colors.tint,
                    color: colors.ink,
                  },
                  '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 2 },
                }}
              >
                {copy.sections[key]}
              </Box>
            );
          })}
        </Box>
      ))}
    </Box>
  );
};

const SectionPicker = ({ section, onSection, look }) => {
  const { copy, colors } = look;

  return (
    <Box sx={{ display: 'none', [PEOPLE_NARROW]: { display: 'block' } }}>
      <PeopleAutocomplete
        disableClearable
        label={copy.shell.sectionPicker}
        options={SECTION_KEYS}
        value={section}
        colors={colors}
        copy={copy}
        groupBy={(key) => copy.groups[groupOf(key).key]}
        getOptionLabel={(key) => copy.sections[key]}
        onChange={(event, key) => onSection(key)}
      />
    </Box>
  );
};

/**
 * The frame every section of an account is drawn in: who the account belongs to, the sections to
 * go to (a list at the left; a field to pick from when narrow) and the section itself. Before the
 * account arrives it says so; an account the person cannot see says that and nothing else.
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
  personalPortalUrl = '',
  children,
}) => {
  const { copy, colors } = look;
  const isHidden = [LOAD_STATES.missing, LOAD_STATES.refused].includes(account.state);

  return (
    <SecurityRoot colors={colors} padded={isFramed}>
      <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '14px', maxWidth: PAGE_WIDTH }}>
        {account.state === LOAD_STATES.loading && <SecurityLoading label={copy.shell.loading} colors={colors} rows={4} />}
        {account.state === LOAD_STATES.failed && (
          <SecurityFailure message={copy.shell.failed} retryLabel={copy.common.retry} onRetry={account.reload} colors={colors} />
        )}
        {isHidden && (
          <PeopleCard colors={colors}>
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
          </PeopleCard>
        )}
        {account.state === LOAD_STATES.ready && (
          <>
            <Header account={account} look={look} personalPortalUrl={personalPortalUrl} />
            <Box
              className="veripass-d-flex"
              sx={{
                gap: '20px',
                alignItems: 'flex-start',
                [PEOPLE_NARROW]: { flexDirection: 'column', gap: '12px', alignItems: 'stretch' },
              }}
            >
              <Navigation section={section} onSection={onSection} look={look} />
              <SectionPicker section={section} onSection={onSection} look={look} />
              <Box
                component="main"
                aria-label={copy.sections[section]}
                className="veripass-d-flex veripass-flex-column"
                sx={{ flex: 1, minWidth: 0, gap: '10px' }}
              >
                {children}
              </Box>
            </Box>
          </>
        )}
      </Box>
    </SecurityRoot>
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
