import React from 'react';
import { InfoOutlined as InfoOutlinedIcon } from '@mui/icons-material';
import { corporateIdentityCopyOf } from '../corporate-identity.copy';

import '@styles/fonts.css';
import '@styles/styles.css';

export const VeripassOrganizationEmptyState = ({ message = '', icon = null, variant = 'inline', locale = 'en', ...props }) => {
  const text = message || corporateIdentityCopyOf({ locale }).notPublished;

  if (variant === 'block') {
    return (
      <section className="veripass-d-flex veripass-flex-column veripass-align-items-center veripass-justify-content-center veripass-text-center veripass-py-5 veripass-px-3" {...props}>
        {icon || <InfoOutlinedIcon sx={{ fontSize: 40, color: 'var(--veripass-ui-text-disabled, #cbd5e1)', marginBottom: '0.75rem' }} />}
        <p className="veripass-text-muted veripass-mb-0 veripass-mt-2" style={{ fontSize: '0.75rem', maxWidth: 360 }}>{text}</p>
      </section>
    );
  }

  return (
    <span className="veripass-text-muted veripass-fst-italic" style={{ fontSize: '0.75rem' }} {...props}>
      {text}
    </span>
  );
};
