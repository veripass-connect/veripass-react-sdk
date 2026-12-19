import React from 'react';
import { Box } from '@mui/material';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';

import { ACCESS_TONES } from '@components/auth/access/shared/access-theme';
import { AccessHeading, AccessStack } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { OrganizationAvatar } from '@components/organization/start/shared/elements/VeripassOrganizationElements.component';

/**
 * The application that asks: its letters, and the title and sentence of the screen. The letters sit
 * on a neutral colour, never on the one of the host: the application is somebody else. A title
 * that changes with the organization is said again to a screen reader.
 */
export const ConsentApplicationHead = ({ application, title, lead = '', colors, headingRef = null }) => (
  <AccessStack gap={14} aria-live="polite" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
    <OrganizationAvatar
      name={application}
      size={48}
      radius={12}
      colors={{ ...colors, accent: ACCESS_TONES.info.foreground, accentForeground: colors.surface }}
    />
    <AccessHeading title={title} lead={lead} colors={colors} headingRef={headingRef} />
  </AccessStack>
);

/** What the application will be able to do, one line per thing. Every line is plain text. */
export const ConsentCanList = ({ label, lines, colors }) => (
  <Box
    component="ul"
    role="list"
    aria-label={label}
    className="veripass-d-flex veripass-flex-column"
    sx={{
      margin: 0,
      padding: '12px 14px',
      listStyle: 'none',
      gap: '8px',
      border: `1px solid ${colors.hair}`,
      borderRadius: '10px',
    }}
  >
    {lines.map((line) => (
      <Box
        component="li"
        key={line.key}
        className="veripass-d-flex veripass-align-items-start"
        sx={{ gap: '10px', fontSize: 14, lineHeight: '20px', color: colors.ink }}
      >
        <CheckOutlinedIcon
          aria-hidden="true"
          sx={{ fontSize: 16, marginTop: '2px', flex: 'none', color: ACCESS_TONES.done.foreground }}
        />
        <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          {line.text}
        </Box>
      </Box>
    ))}
  </Box>
);
