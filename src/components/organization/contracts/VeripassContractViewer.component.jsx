import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, IconButton, Chip, Typography } from '@mui/material';
import { Close as CloseIcon, CheckCircle as AcceptedIcon, Schedule as PendingIcon, Description as ContractIcon } from '@mui/icons-material';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import DocViewer, { DocViewerRenderers } from '@cyntler/react-doc-viewer';
import { floatingPaperOf } from '@components/auth/access/shared/access-theme';
import { THEME_COLORS } from '@constants/theme';
import { contractsCopyOf, fillContractsCopy } from './contracts.copy';

import '@styles/fonts.css';
import '@styles/styles.css';

const PAPER = floatingPaperOf({ surface: THEME_COLORS.surfacePrimary, ink: THEME_COLORS.textPrimary });

const NAMESPACE = 'veripass-contract-viewer';

const ACTIONS = {
  VIEWER_OPEN: `${NAMESPACE}::viewer-open`,
  VIEWER_CLOSE: `${NAMESPACE}::viewer-close`,
};

export { NAMESPACE as CONTRACT_VIEWER_NAMESPACE, ACTIONS as CONTRACT_VIEWER_ACTIONS };

export const VeripassContractViewer = ({
  ui = { showShell: false },
  contract = null,
  open = false,
  isAccepted = false,
  itemOnAction = () => {},
  environment = 'production',
  apiKey = '',
  locale = 'en',
  ...props
}) => {
  const copy = contractsCopyOf({ locale, copy: ui?.copy });

  if (!contract) {
    return null;
  }

  // Models
  const hasContent = contract.content && contract.content.trim().length > 0;
  const hasUrl = contract.url && contract.url.trim().length > 0;
  const statusConfig = isAccepted
    ? { label: copy.accepted, color: THEME_COLORS.success, icon: AcceptedIcon }
    : { label: copy.pending, color: THEME_COLORS.warning, icon: PendingIcon };
  const StatusIcon = statusConfig.icon;

  // Functions
  const handleClose = () => {
    itemOnAction({ action: ACTIONS.VIEWER_CLOSE, namespace: NAMESPACE, payload: { contract } });
  };

  // Configs
  const pdfDocuments = hasUrl ? [{ uri: contract.url }] : [];

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      scroll="paper"
      PaperProps={{ sx: { ...PAPER, borderRadius: '20px', minHeight: '60vh' } }}
      {...props}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <div className="veripass-d-flex veripass-align-items-center veripass-gap-2 veripass-overflow-hidden">
          <ContractIcon sx={{ fontSize: 22, color: THEME_COLORS.textSecondary }} />
          <div className="veripass-overflow-hidden">
            <Typography variant="h6" className="veripass-fw-bold veripass-text-truncate" sx={{ color: THEME_COLORS.textPrimary, fontSize: '1rem' }}>
              {contract.name || copy.contract}
            </Typography>
            <Typography variant="caption" sx={{ color: THEME_COLORS.textSecondary }}>
              {fillContractsCopy(copy.version, { version: contract.version || '1.0' })}
            </Typography>
          </div>
        </div>
        <IconButton onClick={handleClose} size="small" sx={{ color: THEME_COLORS.textSecondary }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3 }}>
        {hasContent && (
          <div className="contract-markdown-content" style={{ fontSize: '0.85rem', lineHeight: 1.7, color: THEME_COLORS.textPrimary }}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{contract.content}</ReactMarkdown>
          </div>
        )}

        {!hasContent && hasUrl && (
          <DocViewer
            documents={pdfDocuments}
            pluginRenderers={DocViewerRenderers}
            style={{ minHeight: 500 }}
            config={{
              header: { disableHeader: true },
            }}
          />
        )}

        {!hasContent && !hasUrl && (
          <div className="veripass-d-flex veripass-flex-column veripass-align-items-center veripass-justify-content-center veripass-text-center veripass-py-5">
            <ContractIcon sx={{ fontSize: 48, color: THEME_COLORS.surfaceSecondary, mb: 1 }} />
            <p className="veripass-text-muted veripass-mb-0" style={{ fontSize: '0.85rem' }}>{copy.noContent}</p>
          </div>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
        <Chip
          icon={<StatusIcon sx={{ fontSize: 14 }} />}
          label={statusConfig.label}
          size="small"
          sx={{
            backgroundColor: `${statusConfig.color}20`,
            color: statusConfig.color,
            fontWeight: 600,
            fontSize: '0.7rem',
          }}
        />
        <Typography variant="caption" sx={{ color: THEME_COLORS.textMuted }}>
          {contract.metadata?.header || ''}
        </Typography>
      </DialogActions>
    </Dialog>
  );
};
