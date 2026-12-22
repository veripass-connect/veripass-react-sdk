import React from 'react';
import styled from 'styled-components';
import { Token as GppGoodIcon } from '@mui/icons-material';
import { THEME_COLORS } from '@constants/theme';
import { SectionCard } from '../VeripassOrganizationCorporateIdentity.styles';
import { corporateIdentityCopyOf, fillCopy } from '../corporate-identity.copy';
import { intlLocaleOf } from '../../../../i18n/locale.js';

import '@styles/fonts.css';
import '@styles/styles.css';

const AuditCard = styled.div.attrs({ className: 'veripass-h-100 veripass-d-flex veripass-flex-column' })`
  background: linear-gradient(145deg, #1b2f3a 0%, #1b2f3a 50%, #1b2f3a 100%);
  color: #ffffff;
  padding: 1.5rem;
  border-radius: inherit;
`;

const ShieldTile = styled.div.attrs({ className: 'veripass-d-flex veripass-align-items-center veripass-justify-content-center veripass-flex-shrink-0' })`
  width: 42px;
  height: 42px;
  border-radius: 8px;
  background-color: rgba(48, 187, 183, 0.15);
`;

const AuditFooter = styled.div.attrs({ className: 'veripass-text-center' })`
  background-color: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  padding: 0.5rem 0.75rem;
  margin-top: auto;
`;

export const VeripassOrganizationSecurityAudit = ({
  ui = { showShell: false },
  organization = {},
  locale = 'en',
  ...props
}) => {
  const copy = corporateIdentityCopyOf({ locale, section: 'securityAudit', copy: ui?.copy });
  // Models
  const modified = organization?.modified;
  const lastAuditDate = modified?.timestamp
    ? new Date(parseInt(modified.timestamp)).toLocaleDateString(intlLocaleOf(locale), { year: 'numeric', month: 'short', day: 'numeric' })
    : null;

  return (
    <>
      <SectionCard $showShell={ui?.showShell} className="veripass-h-100" {...props}>
        <AuditCard>
          <h5 className="veripass-fw-bold veripass-mb-3" style={{ color: '#ffffff' }}>{copy.title}</h5>

          <header className="veripass-d-flex veripass-align-items-center veripass-gap-2 veripass-mb-3">
            <ShieldTile>
              <GppGoodIcon sx={{ fontSize: 20, color: THEME_COLORS.success }} />
            </ShieldTile>
            
            <div className="veripass-overflow-hidden">
              <span className="veripass-fw-semibold" style={{ fontSize: '0.85rem', color: '#ffffff' }}>{copy.standardActive}</span>
              <small className="veripass-fw-bold veripass-d-block" style={{ fontSize: '0.7rem' }}>&nbsp;</small>
            </div>
          </header>

          <p className="veripass-mb-3" style={{ fontSize: '0.8rem', lineHeight: 1.6, color: 'rgba(255, 255, 255, 0.7)' }}>
            {copy.body}
          </p>

          {lastAuditDate && (
            <AuditFooter>
              <small className="veripass-fw-semibold" style={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.8)' }}>{fillCopy(copy.lastAudit, { date: lastAuditDate })}</small>
            </AuditFooter>
          )}
        </AuditCard>
      </SectionCard>
    </>
  );
};
