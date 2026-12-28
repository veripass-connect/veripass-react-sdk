import React, { useId } from 'react';
import { Box } from '@mui/material';
import ExpandLessOutlinedIcon from '@mui/icons-material/ExpandLessOutlined';
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined';

import {
  ROW_TOGGLE_CLASS,
  ROW_TOGGLE_IN_PANEL,
  rowInNarrowPanelOf,
  rowInPanelOf,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { IN_NARROW_PANEL, IN_PANEL, PANEL_SECTION_LEAD_SX, PANEL_SECTION_TITLE_SX } from '@constants/theme';

import { PeopleButton } from '../../shared/elements/VeripassPeopleElements.component';
import { TYPE_WEIGHTS } from '@constants/compact-look';

/** The colours of what a row says at its right. */
export const PANEL_TONES = Object.freeze({
  done: 'var(--veripass-ui-done-fg, #0f5f59)',
  warn: 'var(--veripass-ui-warn-fg, #854d0e)',
});

/** The title of a section, the sentence under it and its action at the right. */
export const PanelSectionHeading = ({ section, account, look, lead = '', action = null }) => {
  const { copy, colors } = look;
  const text = lead || (account.isOwn ? copy.leads : copy.leadsOther)[section];

  return (
    <Box
      component="header"
      // In `sx`, not as classes: they are `!important` and would win over the narrow rule.
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '16px',
        [IN_NARROW_PANEL]: { flexDirection: 'column', alignItems: 'stretch' },
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box component="h2" sx={{ ...PANEL_SECTION_TITLE_SX, color: colors.ink }}>
          {copy.sections[section]}
        </Box>
        {text && (
          <Box component="p" sx={{ ...PANEL_SECTION_LEAD_SX, color: colors.soft }}>
            {text}
          </Box>
        )}
      </Box>
      {action}
    </Box>
  );
};

/** A sentence of a section, in the quiet colour. */
export const PanelText = ({ children, colors, ...props }) => (
  <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft }} {...props}>
    {children}
  </Box>
);

/** Rows one under another, with nothing drawn between them. */
export const PanelRows = ({ children, label = undefined, as = 'ul' }) => (
  <Box
    component={as}
    aria-label={label}
    className="veripass-d-flex veripass-flex-column"
    sx={{ gap: '2px', margin: 0, padding: 0, listStyle: 'none' }}
  >
    {children}
  </Box>
);

/** The arrow that opens a row in its place: the whole row presses it. With a `reason` it cannot be used and says why. */
const RowToggle = ({ isOpen, label, reason = '', controls, onToggle, colors }) => (
  <PeopleButton
    colors={colors}
    className={ROW_TOGGLE_CLASS}
    aria-label={label}
    aria-expanded={isOpen}
    aria-controls={isOpen ? controls : undefined}
    reason={reason}
    onClick={onToggle}
    lead={isOpen ? <ExpandLessOutlinedIcon /> : <ExpandMoreOutlinedIcon />}
    sx={{ [IN_PANEL]: ROW_TOGGLE_IN_PANEL }}
  />
);

/**
 * A row of a section: an icon, what it is, a sentence, its state at the right and what can be done.
 *
 * @component
 * @param {Object} props
 * @param {React.ElementType} [props.icon]
 * @param {React.ReactNode} [props.mark] What is drawn in place of the icon (the picture of an organization).
 * @param {string} [props.state] What it says at its right, in the colour of `tone` (`PANEL_TONES`).
 * @param {React.ReactNode} [props.action] A button of the row.
 * @param {boolean} [props.isActionBeside=false] With little room the action stays at the right instead of going under the text.
 * @param {{ isOpen: boolean, label: string, reason: string, onToggle: Function }} [props.toggle] Opens the row in its place.
 * @param {React.ReactNode} [props.children] What the opened row holds.
 */
export const PanelRow = ({
  icon: Icon = null,
  mark = null,
  title,
  titleAs = 'h4',
  summary = '',
  state = '',
  tone = '',
  action = null,
  isActionBeside = false,
  toggle = null,
  children = null,
  colors,
  as = 'li',
}) => {
  const contentId = useId();
  const indent = (mark && 50) || (Icon && 34) || 0;

  return (
    <Box component={as} sx={{ minWidth: 0 }}>
      <Box
        className="veripass-d-flex veripass-align-items-center"
        sx={{ ...rowInPanelOf(colors), ...(isActionBeside ? {} : { [IN_NARROW_PANEL]: rowInNarrowPanelOf(indent) }) }}
      >
        {mark}
        {Icon && <Icon aria-hidden="true" sx={{ flex: 'none', width: 20, fontSize: 18, color: colors.soft }} />}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            component={titleAs}
            sx={{
              margin: 0,
              fontSize: 13,
              lineHeight: '18px',
              fontWeight: TYPE_WEIGHTS.strong,
              color: colors.ink,
              overflowWrap: 'anywhere',
            }}
          >
            {title}
          </Box>
          {summary && (
            <Box sx={{ fontSize: 13, lineHeight: '18px', fontWeight: 400, color: colors.soft, overflowWrap: 'anywhere' }}>
              {summary}
            </Box>
          )}
        </Box>
        {state && (
          <Box
            component="span"
            sx={{
              flex: 'none',
              fontSize: 13,
              lineHeight: '18px',
              fontWeight: tone ? TYPE_WEIGHTS.strong : 400,
              color: PANEL_TONES[tone] || colors.soft,
            }}
          >
            {state}
          </Box>
        )}
        {action && (
          <Box className="veripass-security-action veripass-d-flex veripass-align-items-center" sx={{ flex: 'none', gap: '8px' }}>
            {action}
          </Box>
        )}
        {toggle && <RowToggle {...toggle} controls={contentId} colors={colors} />}
      </Box>
      {children && (
        <Box id={contentId} sx={{ padding: `4px 0 16px ${indent}px`, [IN_NARROW_PANEL]: { paddingLeft: 0 } }}>
          {children}
        </Box>
      )}
    </Box>
  );
};
