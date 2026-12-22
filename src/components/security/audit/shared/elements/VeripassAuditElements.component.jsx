import React, { useId } from 'react';
import { Box } from '@mui/material';

import {
  PEOPLE_DIALOG_NARROW,
  PEOPLE_NARROW,
  visuallyHidden,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { ENTRY_TONES } from '../organization-audit-flow';

const MONOSPACE = 'ui-monospace, SFMono-Regular, Menlo, monospace';
const TONE_COLORS = {
  [ENTRY_TONES.bad]: 'var(--veripass-ui-danger, #9f1239)',
  [ENTRY_TONES.ask]: 'var(--veripass-ui-warn-fg, #854d0e)',
};

/** A part of the page under a small title. */
export const AuditSection = ({ title, children, colors }) => {
  const titleId = useId();

  return (
    <Box component="section" aria-labelledby={titleId} className="veripass-d-flex veripass-flex-column" sx={{ gap: '10px' }}>
      <Box
        component="h2"
        id={titleId}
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
      {children}
    </Box>
  );
};

/** How an entry ended: plain when it went well, in its colour when it was refused, failed or asked for more. */
export const AuditOutcome = ({ children, tone, colors }) => (
  <Box
    component="span"
    sx={{
      fontSize: 14,
      lineHeight: '20px',
      fontWeight: TONE_COLORS[tone] ? 600 : 400,
      color: TONE_COLORS[tone] || colors.ink,
    }}
  >
    {children}
  </Box>
);

/** The facts of a record, one under the other: the name at the left and what it holds at the right. */
export const AuditFacts = ({ facts, colors }) => (
  <Box component="dl" className="veripass-d-flex veripass-flex-column" sx={{ gap: '10px', margin: 0 }}>
    {facts.map((fact) => (
      <Box
        key={fact.key}
        sx={{
          display: 'grid',
          gridTemplateColumns: '150px minmax(0, 1fr)',
          gap: '2px 16px',
          [PEOPLE_DIALOG_NARROW]: { gridTemplateColumns: '1fr' },
        }}
      >
        <Box component="dt" sx={{ fontSize: 14, lineHeight: '20px', color: colors.soft }}>
          {fact.label}
        </Box>
        <Box
          component="dd"
          sx={{
            margin: 0,
            fontSize: fact.isCode ? 13 : 14,
            lineHeight: '20px',
            color: colors.ink,
            overflowWrap: 'anywhere',
            ...(fact.isCode ? { '--veripass-font': MONOSPACE, fontFamily: MONOSPACE } : {}),
          }}
        >
          {fact.value}
        </Box>
      </Box>
    ))}
  </Box>
);

/** A block of a dialog on the soft ground, under a small title: what proves a record. */
export const AuditProof = ({ title, children, colors }) => {
  const titleId = useId();

  return (
    <Box
      component="section"
      aria-labelledby={titleId}
      className="veripass-d-flex veripass-flex-column"
      sx={{ gap: '12px', padding: '14px 16px', borderRadius: '10px', backgroundColor: colors.subtle }}
    >
      <Box
        component="h2"
        id={titleId}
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
      {children}
    </Box>
  );
};

/** A sentence with its mark at the left and, at its right, what it leads to. */
export const AuditMarkedLine = ({ icon: Icon, children, action = null, colors }) => (
  <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '8px 10px' }}>
    <Icon aria-hidden="true" sx={{ fontSize: 18, color: colors.accent, flex: 'none' }} />
    <Box component="span" sx={{ flex: 1, minWidth: 200, fontSize: 14, lineHeight: '20px', color: colors.ink }}>
      {children}
    </Box>
    {action}
  </Box>
);

const cellSx = (colors) => ({ fontSize: 14, lineHeight: '20px', color: colors.ink, overflowWrap: 'anywhere', minWidth: 0 });

/** The names of the columns of the activity. A narrow panel has no columns and does not draw them. */
export const AuditTableHead = ({ columns, template, colors }) => (
  <Box
    aria-hidden="true"
    sx={{
      display: 'grid',
      gridTemplateColumns: template,
      gap: '14px',
      padding: '0 12px 8px',
      borderBottom: `1px solid ${colors.hair}`,
      [PEOPLE_NARROW]: { display: 'none' },
    }}
  >
    {columns.map((column) => (
      <Box key={column} component="span" sx={{ fontSize: 12, lineHeight: '16px', fontWeight: 600, color: colors.soft }}>
        {column}
      </Box>
    ))}
    <span />
  </Box>
);

/**
 * One entry of the activity. The whole row is a button that opens it. Wide, it is a line of
 * columns; narrow, what happened over who and when, and how it ended under them.
 */
export const AuditTableRow = ({ row, template, onOpen, chevron: Chevron, colors }) => (
  <Box component="li" sx={{ listStyle: 'none', [PEOPLE_NARROW]: { marginBottom: '6px' } }}>
    <Box
      component="button"
      type="button"
      onClick={onOpen}
      sx={{
        display: 'grid',
        gridTemplateColumns: template,
        alignItems: 'center',
        gap: '14px',
        width: '100%',
        minHeight: 44,
        padding: '8px 12px',
        border: 0,
        borderRadius: '8px',
        backgroundColor: 'transparent',
        fontFamily: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
        '&:hover': { backgroundColor: colors.subtle },
        '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: -2 },
        [PEOPLE_NARROW]: { gridTemplateColumns: 'minmax(0, 1fr)', padding: '10px 12px', backgroundColor: colors.subtle },
      }}
    >
      <Box component="span" sx={{ ...cellSx(colors), color: colors.soft, [PEOPLE_NARROW]: { display: 'none' } }}>
        {row.when}
      </Box>
      <Box component="span" sx={{ ...cellSx(colors), fontWeight: 600, [PEOPLE_NARROW]: { display: 'none' } }}>
        {row.what}
      </Box>
      <Box component="span" sx={{ ...cellSx(colors), [PEOPLE_NARROW]: { display: 'none' } }}>
        {row.who}
      </Box>
      <Box component="span" sx={{ ...cellSx(colors), [PEOPLE_NARROW]: { display: 'none' } }}>
        {row.where}
      </Box>
      <Box component="span" sx={{ minWidth: 0, [PEOPLE_NARROW]: { display: 'none' } }}>
        <AuditOutcome tone={row.tone} colors={colors}>
          {row.outcome}
        </AuditOutcome>
      </Box>
      <Box
        component="span"
        className="veripass-flex-column"
        sx={{ display: 'none', gap: '2px', minWidth: 0, [PEOPLE_NARROW]: { display: 'flex' } }}
      >
        <Box component="span" sx={{ ...cellSx(colors), fontSize: 15, fontWeight: 600 }}>
          {row.what}
        </Box>
        <Box component="span" sx={{ ...cellSx(colors), fontSize: 13, lineHeight: '18px', color: colors.soft }}>
          {row.whoAndWhen}
        </Box>
        <AuditOutcome tone={row.tone} colors={colors}>
          {row.outcome}
        </AuditOutcome>
      </Box>
      <Chevron aria-hidden="true" sx={{ fontSize: 18, color: colors.soft, [PEOPLE_NARROW]: { display: 'none' } }} />
    </Box>
  </Box>
);

/** Blocks that stand for the page while it loads: the rows of the chain, the filters and some entries. */
export const AuditSkeleton = ({ label, colors }) => (
  <Box role="status" className="veripass-d-flex veripass-flex-column" sx={{ gap: '24px' }}>
    <Box component="span" sx={visuallyHidden}>
      {label}
    </Box>
    <Box aria-hidden="true" className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px' }}>
      {[0, 1].map((row) => (
        <Box key={row} sx={{ height: 62, borderRadius: '10px', backgroundColor: colors.subtle }} />
      ))}
    </Box>
    <Box
      aria-hidden="true"
      className="veripass-d-flex veripass-flex-column"
      sx={{
        gap: '14px',
        padding: '16px',
        border: `1px solid ${colors.hair}`,
        borderRadius: '12px',
        backgroundColor: colors.surface,
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: '12px',
          [PEOPLE_NARROW]: { gridTemplateColumns: '1fr' },
        }}
      >
        {[0, 1, 2, 3].map((field) => (
          <Box key={field} sx={{ height: 44, borderRadius: '8px', backgroundColor: colors.subtle }} />
        ))}
      </Box>
      {[0, 1, 2, 3, 4, 5].map((line) => (
        <Box
          key={line}
          sx={{ height: 36, borderRadius: '8px', backgroundColor: line ? colors.subtle : 'var(--veripass-ui-bg-muted, #f4f6f9)' }}
        />
      ))}
    </Box>
  </Box>
);
