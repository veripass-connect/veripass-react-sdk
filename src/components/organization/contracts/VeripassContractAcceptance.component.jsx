import React, { useState } from 'react';
import { Button, Checkbox, FormControlLabel } from '@mui/material';
import { Gavel as GavelIcon, CheckCircle as AcceptedIcon } from '@mui/icons-material';
import { THEME_COLORS } from '@constants/theme';
import { VeripassContractViewer } from './VeripassContractViewer.component';
import { contractsCopyOf, fillContractsCopy } from './contracts.copy';

import '@styles/fonts.css';
import '@styles/styles.css';

const NAMESPACE = 'veripass-contract-acceptance';

const ACTIONS = {
  ACCEPT_ALL: `${NAMESPACE}::accept-all`,
  CONTRACT_READ: `${NAMESPACE}::contract-read`,
};

export const VeripassContractAcceptance = ({
  ui = { showShell: false },
  pendingContracts = [],
  itemOnAction = () => {},
  isAccepting = false,
  environment = 'production',
  apiKey = '',
  locale = 'en',
  ...props
}) => {
  const copy = contractsCopyOf({ locale, copy: ui?.copy });
  // UI States
  const [checkedContracts, setCheckedContracts] = useState({});
  const [viewerContract, setViewerContract] = useState(null);
  const [viewerOpen, setViewerOpen] = useState(false);

  // Configs
  const allChecked = pendingContracts.length > 0 && pendingContracts.every((contract) => checkedContracts[contract.id]);

  // Functions
  const handleToggle = (contractId) => {
    setCheckedContracts((prev) => ({ ...prev, [contractId]: !prev[contractId] }));
  };

  const handleAcceptAll = () => {
    const allIds = pendingContracts.map((contract) => contract.id);
    itemOnAction({ action: ACTIONS.ACCEPT_ALL, namespace: NAMESPACE, payload: { contractIds: allIds } });
  };

  const handleReadContract = (contract) => {
    setViewerContract(contract);
    setViewerOpen(true);
    itemOnAction({ action: ACTIONS.CONTRACT_READ, namespace: NAMESPACE, payload: { contract } });
  };

  const handleViewerAction = ({ action, namespace, payload }) => {
    if (action === 'veripass-contract-viewer::viewer-close') {
      setViewerOpen(false);
      setViewerContract(null);
    }
    itemOnAction({ action, namespace, payload });
  };

  if (!pendingContracts || pendingContracts.length === 0) {
    return (
      <div className="veripass-d-flex veripass-flex-column veripass-align-items-center veripass-text-center veripass-py-4" {...props}>
        <AcceptedIcon sx={{ fontSize: 48, color: THEME_COLORS.success, mb: 1 }} />
        <h6 className="veripass-fw-bold veripass-mb-1" style={{ color: THEME_COLORS.textPrimary }}>{copy.allAccepted}</h6>
        <p className="veripass-text-muted veripass-mb-0" style={{ fontSize: '0.8rem' }}>{copy.allAcceptedBody}</p>
      </div>
    );
  }

  return (
    <div className="veripass-d-flex veripass-flex-column" {...props}>
      <div className="veripass-d-flex veripass-align-items-center veripass-gap-2 veripass-mb-3">
        <GavelIcon sx={{ fontSize: 20, color: THEME_COLORS.warning }} />
        <div>
          <h6 className="veripass-fw-bold veripass-mb-0" style={{ color: THEME_COLORS.textPrimary }}>
            {fillContractsCopy(pendingContracts.length > 1 ? copy.pendingMany : copy.pendingOne, { count: pendingContracts.length })}
          </h6>
          <small className="veripass-text-muted" style={{ fontSize: '0.75rem' }}>{copy.reviewBody}</small>
        </div>
      </div>

      <div className="veripass-d-flex veripass-flex-column veripass-gap-2 veripass-mb-3">
        {pendingContracts.map((contract) => (
          <div key={contract.id} className="veripass-d-flex veripass-align-items-center veripass-justify-content-between veripass-p-2 veripass-rounded-3" style={{ backgroundColor: THEME_COLORS.surfaceLight }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={!!checkedContracts[contract.id]}
                  onChange={() => handleToggle(contract.id)}
                  size="small"
                  sx={{ color: THEME_COLORS.textMuted, '&.Mui-checked': { color: THEME_COLORS.success } }}
                />
              }
              label={
                <span style={{ fontSize: '0.8rem', color: THEME_COLORS.textPrimary }}>
                  {contract.name || copy.untitled}
                  <small className="veripass-text-muted veripass-ms-2" style={{ fontSize: '0.7rem' }}>v{contract.version || '1.0'}</small>
                </span>
              }
            />
            {(contract.url || contract.content) && (
              <Button
                size="small"
                onClick={(e) => { e.stopPropagation(); handleReadContract(contract); }}
                sx={{ textTransform: 'none', color: THEME_COLORS.textSecondary, fontSize: '0.7rem', minWidth: 'auto' }}
              >
                {copy.read}
              </Button>
            )}
          </div>
        ))}
      </div>

      <Button
        variant="contained"
        fullWidth
        disabled={!allChecked || isAccepting}
        onClick={handleAcceptAll}
        startIcon={isAccepting ? <span className="veripass-spinner-border veripass-spinner-border-sm" role="status" aria-hidden="true" /> : <GavelIcon />}
        sx={{
          backgroundColor: THEME_COLORS.action,
          color: THEME_COLORS.actionForeground,
          textTransform: 'none',
          fontWeight: 600,
          '&:hover': { backgroundColor: THEME_COLORS.actionHover },
          '&.Mui-disabled': { backgroundColor: THEME_COLORS.surfaceSecondary },
        }}
      >
        {isAccepting ? copy.accepting : copy.acceptAll}
      </Button>

      <VeripassContractViewer
        contract={viewerContract}
        open={viewerOpen}
        isAccepted={false}
        itemOnAction={handleViewerAction}
        environment={environment}
        apiKey={apiKey}
        locale={locale}
        ui={{ copy: ui?.copy }}
      />
    </div>
  );
};
