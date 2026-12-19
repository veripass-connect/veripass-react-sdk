import React from 'react';
import { Box } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

import { GUIDED_PHONE } from '@components/shared/guided/VeripassGuidedDialog.component';

/** Fields side by side; one under another on a phone. */
export const KybGrid = ({ children, columns = 'minmax(0, 1fr) minmax(0, 1fr)' }) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: columns,
      gap: '18px 20px',
      [GUIDED_PHONE]: { gridTemplateColumns: 'minmax(0, 1fr)' },
    }}
  >
    {children}
  </Box>
);

/** Why a step asks what it asks: one line under its fields. */
export const KybWhy = ({ children, colors }) => (
  <Box
    component="p"
    className="veripass-d-flex"
    sx={{ margin: 0, gap: '8px', fontSize: 13, lineHeight: '18px', color: colors.soft }}
  >
    <InfoOutlinedIcon aria-hidden="true" sx={{ fontSize: 16, marginTop: '1px', flex: 'none' }} />
    <span>{children}</span>
  </Box>
);

/** A soft block that holds what belongs together: an owner, a document, a part of the review. */
export const KybBlock = React.forwardRef(({ children, colors, as = 'div', sx = null, ...props }, ref) => (
  <Box
    ref={ref}
    component={as}
    className="veripass-d-flex veripass-flex-column"
    sx={{ gap: '14px', padding: '12px 14px 16px', borderRadius: '10px', backgroundColor: colors.subtle, ...sx }}
    {...props}
  >
    {children}
  </Box>
));
KybBlock.displayName = 'KybBlock';

/** A line that says what is wrong, where a field has no helper of its own. */
export const KybError = ({ children, colors }) =>
  children ? (
    <Box component="p" role="alert" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.danger }}>
      {children}
    </Box>
  ) : null;
