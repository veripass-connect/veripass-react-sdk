import React from 'react';
import { InfoOutlined as InfoOutlinedIcon } from '@mui/icons-material';

import '@styles/fonts.css';
import '@styles/styles.css';

export const VeripassOrganizationEmptyState = ({ message = 'Not published yet', icon = null, variant = 'inline', ...props }) => {
  if (variant === 'block') {
    return (
      <section className="veripass-d-flex veripass-flex-column veripass-align-items-center veripass-justify-content-center veripass-text-center veripass-py-5 veripass-px-3" {...props}>
        {icon || <InfoOutlinedIcon sx={{ fontSize: 40, color: '#cbd5e1', marginBottom: '0.75rem' }} />}
        <p className="veripass-text-muted veripass-mb-0 veripass-mt-2" style={{ fontSize: '0.75rem', maxWidth: 360 }}>{message}</p>
      </section>
    );
  }

  return (
    <span className="veripass-text-muted veripass-fst-italic" style={{ fontSize: '0.75rem' }} {...props}>
      {message}
    </span>
  );
};
