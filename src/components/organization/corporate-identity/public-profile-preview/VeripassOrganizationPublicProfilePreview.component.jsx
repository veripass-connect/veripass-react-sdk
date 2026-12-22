import React, { useState } from 'react';
import styled from 'styled-components';
import { IconButton, Tooltip } from '@mui/material';
import { ContentCopy as ContentCopyIcon, Check as CheckIcon } from '@mui/icons-material';
import { THEME_COLORS } from '@constants/theme';
import { VeripassOrganizationMonogram } from '../primitives/VeripassOrganizationMonogram.component';
import { SectionCard } from '../VeripassOrganizationCorporateIdentity.styles';
import { corporateIdentityCopyOf } from '../corporate-identity.copy';

import '@styles/fonts.css';
import '@styles/styles.css';

const PreviewContainer = styled.div.attrs({ className: 'veripass-h-100 veripass-d-flex veripass-flex-column' })`
  padding: 1.5rem;
  background-color: var(--veripass-ui-bg-muted, #f8fafc);
  border-radius: inherit;
`;

const PreviewFooter = styled.div.attrs({ className: 'veripass-text-center veripass-d-flex veripass-align-items-center veripass-justify-content-center veripass-gap-1' })`
  background-color: rgba(0, 0, 0, 0.04);
  border-radius: 10px;
  padding: 0.5rem 0.75rem;
  margin-top: auto;
`;

export const VeripassOrganizationPublicProfilePreview = ({
  ui = { showShell: false, showLogo: false },
  organization = {},
  locale = 'en',
  ...props
}) => {
  const copy = corporateIdentityCopyOf({ locale, section: 'publicProfilePreview', copy: ui?.copy });
  // Models
  const profile = organization?.organization_profile || organization?.profile || {};
  const displayName = profile?.display_name || '';
  const slug = profile?.slug || '';
  const isVerified = profile?.is_verified === true;
  const logoUrl = profile?.logo_url || profile?.profile_ui_settings?.profile_picture_url || '';

  // UI States
  const [copied, setCopied] = useState(false);

  // Configs
  const publicUrl = slug ? `me.veripass.com.co/${slug}` : '';
  const fullUrl = slug ? `https://me.veripass.com.co/${slug}` : '';

  // Functions
  const handleCopy = () => {
    if (!fullUrl) return;
    try { navigator.clipboard.writeText(fullUrl); } catch (e) { /* silent */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <SectionCard $showShell={ui?.showShell} className="veripass-h-100" {...props}>
        <PreviewContainer>
          <h5 className="veripass-fw-bold veripass-mb-3" style={{ color: THEME_COLORS.textPrimary }}>{copy.title}</h5>

          <header className="veripass-d-flex veripass-align-items-center veripass-gap-2 veripass-mb-3">
            {logoUrl ? (
              <img src={logoUrl} alt={displayName} className="veripass-flex-shrink-0" style={{ width: 42, height: 42, objectFit: 'cover', borderRadius: 8 }} />
            ) : (
              <VeripassOrganizationMonogram name={displayName} size={42} fontSize="1rem" />
            )}
            <div className="veripass-overflow-hidden">
              <strong className="veripass-d-block veripass-text-truncate" style={{ fontSize: '0.85rem', color: THEME_COLORS.textPrimary }}>
                {displayName || copy.organization}
              </strong>
              {isVerified && <small className="veripass-fw-bold" style={{ fontSize: '0.7rem', color: THEME_COLORS.success }}>{copy.verified}</small>}
              {!isVerified && <small className="veripass-fw-bold" style={{ fontSize: '0.7rem', color: THEME_COLORS.warning }}>{copy.pending}</small>}
            </div>
          </header>

          <p className="veripass-mb-3" style={{ fontSize: '0.8rem', color: THEME_COLORS.textSecondary, lineHeight: 1.6 }}>
            {isVerified ? copy.verifiedBody : copy.pendingBody}
          </p>

          {publicUrl && (
            <PreviewFooter>
              <a href={fullUrl} target="_blank" rel="noopener noreferrer" className="veripass-text-truncate veripass-text-decoration-none veripass-fw-semibold" style={{ fontSize: '0.75rem', color: THEME_COLORS.textMuted }}>
                {publicUrl}
              </a>
              <Tooltip title={copied ? copy.copied : copy.copy} arrow>
                <IconButton size="small" onClick={handleCopy} sx={{ padding: '2px', color: copied ? THEME_COLORS.success : THEME_COLORS.textMuted }}>
                  {copied ? <CheckIcon sx={{ fontSize: 12 }} /> : <ContentCopyIcon sx={{ fontSize: 12 }} />}
                </IconButton>
              </Tooltip>
            </PreviewFooter>
          )}
        </PreviewContainer>
      </SectionCard>
    </>
  );
};
