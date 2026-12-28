import React from 'react';
import styled from 'styled-components';
import {
  VerifiedUser as VerifiedUserIcon,
  ErrorOutline as ErrorOutlineIcon,
  StorefrontOutlined as StorefrontOutlinedIcon,
} from '@mui/icons-material';
import { Button } from '@mui/material';
import { THEME_COLORS } from '@constants/theme';
import { SectionCard, ACTIONS, NAMESPACE } from '../VeripassOrganizationCorporateIdentity.styles';
import { corporateIdentityCopyOf } from '../corporate-identity.copy';

import '@styles/fonts.css';
import '@styles/styles.css';

const StatusContainer = styled.div.attrs({ className: 'veripass-h-100 veripass-d-flex veripass-flex-column' })`
  padding: 1.5rem;
  background-color: ${(props) => props.$bg};
  border-radius: inherit;
`;

const IconTile = styled.div.attrs({
  className: 'veripass-d-flex veripass-align-items-center veripass-justify-content-center veripass-flex-shrink-0',
})`
  width: 42px;
  height: 42px;
  border-radius: 8px;
  background-color: ${(props) => props.$bg};
`;

/** The organization's verification level: `verification_level` (string or `{ name }`), else `is_verified`. */
export const verificationLevelOf = (organization) => {
  const profile = organization?.organization_profile || organization?.profile || {};
  const level = typeof profile.verification_level === 'string' ? profile.verification_level : profile.verification_level?.name;

  if (level === 'verified' || profile.is_verified === true) {
    return 'verified';
  }

  return level === 'basic' ? 'basic' : 'unverified';
};

const VISUALS = {
  verified: {
    bg: 'var(--veripass-ui-done-bg, #f0fdfa)',
    color: 'var(--veripass-ui-done-fg, #299E9C)',
    tile: THEME_COLORS.successDark,
    iconColor: '#ffffff',
    Icon: VerifiedUserIcon,
  },
  basic: {
    bg: 'var(--veripass-ui-warn-bg, #fffbeb)',
    color: 'var(--veripass-ui-warn-fg, #92400E)',
    tile: `${THEME_COLORS.warning}30`,
    iconColor: THEME_COLORS.warning,
    Icon: StorefrontOutlinedIcon,
  },
  unverified: {
    bg: 'var(--veripass-ui-warn-bg, #fffbeb)',
    color: 'var(--veripass-ui-warn-fg, #92400E)',
    tile: `${THEME_COLORS.warning}30`,
    iconColor: THEME_COLORS.warning,
    Icon: ErrorOutlineIcon,
  },
};

export const VeripassOrganizationVerificationStatus = ({
  ui = { showShell: false, showLogo: false },
  organization = {},
  mode = 'viewer',
  onVerify,
  itemOnAction = () => {},
  locale = 'en',
  ...props
}) => {
  // Models
  const copy = corporateIdentityCopyOf({ locale, section: 'verificationStatus', copy: ui?.copy });
  const level = verificationLevelOf(organization);
  const visual = VISUALS[level];
  const Icon = visual.Icon;
  const canVerify = typeof onVerify === 'function' && level !== 'verified';
  const body = level === 'unverified' && !canVerify ? copy.unverifiedNoActionBody : copy[`${level}Body`];

  const handleVerify = () => {
    itemOnAction({ action: ACTIONS.VERIFICATION_REQUEST, namespace: NAMESPACE, payload: { organization, level } });
    onVerify({ organization, level });
  };

  return (
    <SectionCard $showShell={ui?.showShell} className="veripass-h-100" {...props}>
      <StatusContainer $bg={visual.bg}>
        <h5 className="veripass-fw-bold veripass-mb-3" style={{ color: visual.color }}>
          {copy[`${level}Title`]}
        </h5>

        <header className="veripass-d-flex veripass-align-items-center veripass-gap-2 veripass-mb-3">
          <IconTile $bg={visual.tile}>
            <Icon sx={{ fontSize: 20, color: visual.iconColor }} />
          </IconTile>
          <span className="veripass-fw-semibold" style={{ fontSize: '0.85rem', color: visual.color }}>
            {copy[`${level}Label`]}
          </span>
        </header>

        <p className="veripass-mb-3" style={{ fontSize: '0.8rem', color: visual.color, lineHeight: 1.6, opacity: 0.85 }}>
          {body}
        </p>

        {level === 'verified' && (
          <div
            className="veripass-text-center veripass-mt-auto"
            style={{ backgroundColor: 'rgba(0,0,0,0.06)', borderRadius: 10, padding: '0.5rem 0.75rem' }}
          >
            <small className="veripass-fw-semibold" style={{ fontSize: '0.75rem', color: visual.color }}>
              {copy.verifiedFooter}
            </small>
          </div>
        )}

        {canVerify && (
          <div className="veripass-mt-auto">
            <Button
              variant="contained"
              disableElevation
              onClick={handleVerify}
              sx={{
                textTransform: 'none',
                fontWeight: 700,
                borderRadius: '8px',
                backgroundColor: `var(--veripass-ui-accent, ${ui?.theme?.brandPrimary || THEME_COLORS.brandPrimary})`,
                color: `var(--veripass-ui-accent-fg, ${ui?.theme?.brandPrimaryForeground || '#ffffff'})`,
                '&:hover': {
                  backgroundColor: `var(--veripass-ui-accent, ${ui?.theme?.brandPrimary || THEME_COLORS.brandPrimary}cc)`,
                },
              }}
            >
              {level === 'basic' ? copy.basicAction : copy.unverifiedAction}
            </Button>
          </div>
        )}
      </StatusContainer>
    </SectionCard>
  );
};
