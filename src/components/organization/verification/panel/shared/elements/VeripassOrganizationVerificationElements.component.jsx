import React from 'react';
import { Box } from '@mui/material';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';

import { VERIFICATION_TONES } from '@components/identity/person-verification/shared/elements/VeripassVerificationElements.component';
import { PEOPLE_NARROW, visuallyHidden } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { STEP_STATES } from '../organization-verification-flow';

const MARK_LOOKS = Object.freeze({
  [STEP_STATES.done]: { icon: CheckOutlinedIcon, color: VERIFICATION_TONES.good },
  [STEP_STATES.todo]: { icon: ScheduleOutlinedIcon, color: VERIFICATION_TONES.warn },
  [STEP_STATES.later]: { icon: ScheduleOutlinedIcon, color: null },
  [STEP_STATES.bad]: { icon: WarningAmberOutlinedIcon, color: VERIFICATION_TONES.bad },
  [STEP_STATES.none]: { icon: BlockOutlinedIcon, color: null },
});

/** Where a step or a check stands: an icon and two or three words, without a background. */
export const VerificationMark = ({ state, children, colors }) => {
  const look = MARK_LOOKS[state] || MARK_LOOKS[STEP_STATES.todo];
  const Icon = look.icon;

  return (
    <Box
      component="span"
      className="veripass-d-flex veripass-align-items-center"
      sx={{
        gap: '4px',
        flex: 'none',
        fontSize: 12,
        lineHeight: '16px',
        fontWeight: 700,
        whiteSpace: 'nowrap',
        color: look.color || colors.soft,
      }}
    >
      <Icon aria-hidden="true" sx={{ fontSize: 14 }} />
      {children}
    </Box>
  );
};

/** The big mark at the head of the card of the company, in the tone of where it stands. */
export const VerificationHeadMark = ({ icon: Icon, tone, colors }) => {
  const looks = {
    good: { backgroundColor: 'var(--veripass-ui-done-bg, #ecfdf5)', color: VERIFICATION_TONES.good },
    warn: { backgroundColor: 'var(--veripass-ui-warn-bg, #fffbeb)', color: VERIFICATION_TONES.warn },
    bad: { backgroundColor: 'var(--veripass-ui-error-bg, #fff1f2)', color: VERIFICATION_TONES.bad },
    plain: { backgroundColor: colors.tint, color: colors.soft },
  };

  return (
    <Box
      component="span"
      aria-hidden="true"
      className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
      sx={{ width: 40, height: 40, flex: 'none', borderRadius: '10px', ...(looks[tone] || looks.plain) }}
    >
      <Icon sx={{ fontSize: 20 }} />
    </Box>
  );
};

/** One step of the company: its icon, its name, what it says and where it stands. Narrow, only its name and where it stands. */
export const VerificationStep = ({ icon: Icon, title, summary, state, mark, colors }) => (
  <Box
    component="li"
    className="veripass-d-flex veripass-align-items-center"
    sx={{
      gap: '10px',
      padding: '6px 10px',
      borderRadius: '6px',
      backgroundColor: colors.subtle,
      minWidth: 0,
      [PEOPLE_NARROW]: { gap: '8px', padding: '6px 8px' },
    }}
  >
    <Box
      component="span"
      aria-hidden="true"
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 30,
        height: 30,
        flex: 'none',
        borderRadius: '6px',
        backgroundColor: colors.tint,
        color: colors.accent,
        [PEOPLE_NARROW]: { display: 'none' },
      }}
    >
      <Icon sx={{ fontSize: 16 }} />
    </Box>
    <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
      <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', fontWeight: 600, color: colors.ink }}>
        {title}
      </Box>
      <Box
        component="span"
        sx={{ fontSize: 12, lineHeight: '16px', color: colors.soft, overflowWrap: 'anywhere', [PEOPLE_NARROW]: visuallyHidden }}
      >
        {summary}
      </Box>
    </Box>
    <VerificationMark state={state} colors={colors}>
      {mark}
    </VerificationMark>
  </Box>
);

const Bar = ({ width, height = 12 }) => (
  <Box sx={{ width, height, borderRadius: '6px', backgroundColor: 'var(--veripass-ui-bg-selected, #e2e8f0)' }} />
);

/** The card of the company while it loads. Readers hear one sentence. */
export const VerificationCompanySkeleton = ({ label, colors }) => (
  <Box
    role="status"
    className="veripass-d-flex veripass-flex-column"
    sx={{
      gap: '10px',
      padding: '14px',
      border: `1px solid ${colors.hair}`,
      borderRadius: '10px',
      backgroundColor: colors.surface,
    }}
  >
    <Box component="span" sx={visuallyHidden}>
      {label}
    </Box>
    <Box aria-hidden="true" className="veripass-d-flex veripass-align-items-center" sx={{ gap: '12px' }}>
      <Box
        sx={{
          width: 40,
          height: 40,
          flex: 'none',
          borderRadius: '10px',
          backgroundColor: 'var(--veripass-ui-bg-selected, #e2e8f0)',
        }}
      />
      <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, gap: '8px' }}>
        <Bar width="24%" height={14} />
        <Bar width="46%" height={10} />
      </Box>
    </Box>
    <Box
      aria-hidden="true"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: '6px',
        [PEOPLE_NARROW]: { gridTemplateColumns: '1fr' },
      }}
    >
      {Array.from({ length: 6 }, (unused, index) => (
        <Box
          key={index}
          className="veripass-d-flex veripass-align-items-center"
          sx={{ gap: '10px', padding: '6px 10px', borderRadius: '6px', backgroundColor: colors.subtle }}
        >
          <Box
            sx={{
              width: 30,
              height: 30,
              flex: 'none',
              borderRadius: '6px',
              backgroundColor: 'var(--veripass-ui-bg-selected, #e2e8f0)',
            }}
          />
          <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, gap: '6px' }}>
            <Bar width="38%" height={10} />
            <Bar width="64%" height={10} />
          </Box>
        </Box>
      ))}
    </Box>
  </Box>
);

/** A group of checks of the detail, on its own ground. */
export const VerificationChecks = ({ title, lines, colors }) => (
  <Box
    component="section"
    className="veripass-d-flex veripass-flex-column"
    sx={{ gap: '6px', padding: '10px 12px', borderRadius: '8px', backgroundColor: colors.subtle }}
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
          key={line.key}
          component="li"
          className="veripass-d-flex veripass-align-items-center veripass-flex-wrap"
          sx={{ gap: '4px 10px', fontSize: 13, lineHeight: '18px', color: colors.ink }}
        >
          <Box component="span" sx={{ flex: 1, minWidth: 180, overflowWrap: 'anywhere' }}>
            {line.text}
          </Box>
          <VerificationMark state={line.state} colors={colors}>
            {line.label}
          </VerificationMark>
        </Box>
      ))}
    </Box>
  </Box>
);
