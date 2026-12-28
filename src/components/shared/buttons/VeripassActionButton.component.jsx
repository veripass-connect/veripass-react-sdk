import { Button } from '@mui/material';
import { styled } from '@mui/material/styles';

export const VeripassActionButton = styled(Button, {
  shouldForwardProp: (prop) => prop !== 'customTheme',
})(({ theme, customTheme }) => ({
  backgroundColor: `var(--veripass-ui-accent, ${customTheme?.brandPrimary || '#000000'})`,
  color: `var(--veripass-ui-accent-fg, ${customTheme?.brandPrimaryForeground || '#ffffff'})`,
  textTransform: 'none',
  fontWeight: 'bold',
  fontSize: '1rem',
  borderRadius: '8px',
  '&:hover': {
    backgroundColor: `var(--veripass-ui-accent, ${customTheme?.brandPrimary ? `${customTheme.brandPrimary}CC` : '#333333'})`,
  },
  '&.Mui-disabled': {
    backgroundColor: 'var(--veripass-ui-bg-muted, #f1f5f9)',
    color: 'var(--veripass-ui-text-disabled, #94a3b8)',
  },
}));
