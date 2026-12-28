import React from 'react';
import { Box, Typography } from '@mui/material';
import veripassLogo from '@assets/logos/veripass-logo-dark.svg';
import veripassLogoLight from '@assets/logos/veripass-logo-light.svg';

import { poweredByCopyOf } from './powered-by.copy';

/**
 * Powered by component that shows the Veripass logo.
 *
 * @component
 * @param {Object} props
 * @param {string} [props.locale='en'] Language of the text (`en`, `es`, `zh`).
 * @param {Object} [props.copy] `{ text, logo }` replacing the texts of the locale.
 */
export const PoweredBy = ({ align = 'end', position = 'bottom', locale = 'en', copy = null }) => {
  const texts = poweredByCopyOf({ locale, copy });

  return (
    <Box
      component="section"
      sx={{
        display: 'flex',
        justifyContent: align,
        mb: position === 'top' ? 2 : 0,
        mt: position === 'bottom' ? 2 : 0,
      }}
    >
      <Typography
        sx={{
          mr: 0.5,
          color: 'var(--veripass-ui-text-secondary, rgba(0, 0, 0, 0.6))',
          fontSize: '0.775rem',
          fontWeight: 400,
        }}
      >
        {texts.text}
      </Typography>
      <Box component="img" className="veripass-logo-on-light" src={veripassLogo} alt={texts.logo} sx={{ height: 15 }} />
      <Box component="img" className="veripass-logo-on-dark" src={veripassLogoLight} alt={texts.logo} sx={{ height: 15 }} />
    </Box>
  );
};
