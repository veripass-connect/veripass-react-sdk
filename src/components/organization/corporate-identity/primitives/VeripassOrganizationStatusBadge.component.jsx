import React from 'react';
import { VerifiedUser as VerifiedUserIcon, Schedule as ScheduleIcon } from '@mui/icons-material';
import { THEME_COLORS } from '@constants/theme';
import { corporateIdentityCopyOf } from '../corporate-identity.copy';

import '@styles/fonts.css';
import '@styles/styles.css';

const STATUS_CONFIG = {
  verified: { bg: `${THEME_COLORS.success}20`, color: 'var(--veripass-ui-done-fg, #299E9C)', icon: VerifiedUserIcon },
  pending: { bg: `${THEME_COLORS.warning}20`, color: 'var(--veripass-ui-warn-fg, #92400E)', icon: ScheduleIcon },
  not_verified: { bg: THEME_COLORS.surfaceSecondary, color: THEME_COLORS.textSecondary, icon: null },
  active: { bg: `${THEME_COLORS.success}20`, color: THEME_COLORS.success, icon: null },
  administrator: { bg: THEME_COLORS.brandPrimary, color: '#ffffff', icon: null },
};

export const VeripassOrganizationStatusBadge = ({ status = 'pending', size = 'small', label = '', locale = 'en', ...props }) => {
  const knownStatus = STATUS_CONFIG[status] ? status : 'pending';
  const config = STATUS_CONFIG[knownStatus];
  const displayLabel = label || corporateIdentityCopyOf({ locale, section: 'statusBadge' })[knownStatus];
  const IconComponent = config.icon;
  const isSmall = size === 'small';

  return (
    <span
      className="veripass-d-inline-flex veripass-align-items-center veripass-gap-1 veripass-rounded-pill veripass-fw-semibold veripass-text-nowrap"
      style={{
        padding: isSmall ? '2px 10px' : '4px 14px',
        fontSize: isSmall ? '0.7rem' : '0.8rem',
        backgroundColor: config.bg,
        color: config.color,
        letterSpacing: '0.02em',
      }}
      {...props}
    >
      {IconComponent && <IconComponent sx={{ fontSize: isSmall ? 12 : 14 }} />}
      {displayLabel}
    </span>
  );
};
