import React, { useState } from 'react';
import { IconButton, Tooltip } from '@mui/material';
import { ContentCopy as ContentCopyIcon, Check as CheckIcon } from '@mui/icons-material';
import { THEME_COLORS } from '@constants/theme';
import { VeripassOrganizationEmptyState } from './VeripassOrganizationEmptyState.component';
import { corporateIdentityCopyOf } from '../corporate-identity.copy';

import '@styles/fonts.css';
import '@styles/styles.css';

export const VeripassOrganizationMetadataItem = ({
  label = '',
  value = '',
  icon = null,
  emptyText = '',
  copyable = false,
  onCopy = () => {},
  locale = 'en',
  ...props
}) => {
  const copy = corporateIdentityCopyOf({ locale });
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) {
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopy(value);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('[VeripassOrganizationMetadataItem] Copy failed', error);
    }
  };

  const hasValue = value !== null && value !== undefined && value !== '';

  return (
    <article className="veripass-d-flex veripass-flex-column veripass-mb-2 veripass-overflow-hidden" {...props}>
      {label && (
        <small className="veripass-text-uppercase veripass-text-muted veripass-fw-semibold veripass-mb-0" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>
          {label}
        </small>
      )}
      <div className="veripass-d-flex veripass-align-items-center veripass-gap-1 veripass-overflow-hidden">
        {icon && <span className="veripass-d-flex veripass-text-muted veripass-flex-shrink-0">{icon}</span>}
        {hasValue ? (
          <p className="veripass-fw-semibold veripass-text-truncate veripass-mb-0" style={{ fontSize: '0.8rem', color: THEME_COLORS.textPrimary }}>
            {value}
          </p>
        ) : (
          <VeripassOrganizationEmptyState message={emptyText} variant="inline" locale={locale} />
        )}
        {copyable && hasValue && (
          <Tooltip title={copied ? copy.copied : copy.copy} arrow placement="top">
            <IconButton size="small" onClick={handleCopy} className="veripass-flex-shrink-0" sx={{ padding: '2px', color: THEME_COLORS.textMuted }}>
              {copied ? <CheckIcon sx={{ fontSize: 14, color: THEME_COLORS.success }} /> : <ContentCopyIcon sx={{ fontSize: 14 }} />}
            </IconButton>
          </Tooltip>
        )}
      </div>
    </article>
  );
};
