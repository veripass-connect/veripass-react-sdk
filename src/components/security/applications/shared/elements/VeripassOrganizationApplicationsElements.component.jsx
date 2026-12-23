import React from 'react';
import { Box } from '@mui/material';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';

import { ACCESS_TONES } from '@components/auth/access/shared/access-theme';

/**
 * A value that is kept and never shown again, with what can be done to it: its name, a sentence
 * with an icon and the action. The sentence is all a reader gets: there is no value underneath.
 */
export const ApplicationSealed = ({ label, icon: Icon, text, action = null, colors }) => (
  <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '4px' }}>
    <Box component="span" sx={{ fontSize: 12, lineHeight: '16px', fontWeight: 600, color: colors.soft }}>
      {label}
    </Box>
    <Box
      className="veripass-d-flex veripass-align-items-center veripass-flex-wrap"
      sx={{
        gap: '8px',
        padding: '4px 6px 4px 10px',
        border: `1px solid ${colors.hair}`,
        borderRadius: '6px',
        backgroundColor: colors.subtle,
      }}
    >
      <Icon aria-hidden="true" sx={{ fontSize: 16, color: colors.soft, flex: 'none' }} />
      <Box component="span" sx={{ flex: 1, minWidth: 0, fontSize: 13, lineHeight: '18px', color: colors.soft }}>
        {text}
      </Box>
      {action}
    </Box>
  </Box>
);

/** What somebody may do, one line each, with a mark in front. */
export const ApplicationCanList = ({ label, lines, colors }) => (
  <Box
    component="ul"
    aria-label={label}
    className="veripass-d-flex veripass-flex-column"
    sx={{
      gap: '6px',
      margin: 0,
      padding: '8px 10px',
      listStyle: 'none',
      border: `1px solid ${colors.hair}`,
      borderRadius: '6px',
    }}
  >
    {lines.map((line) => (
      <Box
        component="li"
        key={line}
        className="veripass-d-flex"
        sx={{ alignItems: 'flex-start', gap: '8px', fontSize: 13, lineHeight: '18px', color: colors.ink }}
      >
        <CheckOutlinedIcon
          aria-hidden="true"
          sx={{ fontSize: 16, color: ACCESS_TONES.done.foreground, flex: 'none', marginTop: '1px' }}
        />
        <span>{line}</span>
      </Box>
    ))}
  </Box>
);

/** The texts of the panel with "View" where a row would say "Manage", for a person who may only read. */
export const viewCopyOf = (copy) => ({ ...copy, common: { ...copy.common, manage: copy.common.view } });
