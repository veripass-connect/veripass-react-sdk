import React, { useState } from 'react';
import { Chip } from '@mui/material';
import {
  Description as ContractIcon,
  CheckCircle as AcceptedIcon,
  Schedule as PendingIcon,
  OpenInNew as OpenIcon,
} from '@mui/icons-material';
import { THEME_COLORS } from '@constants/theme';
import { VeripassContractViewer } from './VeripassContractViewer.component';
import { contractsCopyOf, fillContractsCopy } from './contracts.copy';

import '@styles/fonts.css';
import '@styles/styles.css';

const NAMESPACE = 'veripass-contracts-list';

const STATUS_MAP = {
  signed: { labelKey: 'accepted', color: THEME_COLORS.success, icon: AcceptedIcon },
  pending: { labelKey: 'pending', color: THEME_COLORS.warning, icon: PendingIcon },
};

export const VeripassOrganizationContractsList = ({
  ui = { showShell: false },
  contracts = [],
  acceptedContractIds = [],
  itemOnAction = () => {},
  environment = 'production',
  apiKey = '',
  locale = 'en',
  ...props
}) => {
  const copy = contractsCopyOf({ locale, copy: ui?.copy });
  // UI States
  const [selectedContract, setSelectedContract] = useState(null);
  const [viewerOpen, setViewerOpen] = useState(false);

  // Functions
  const handleContractClick = (contract) => {
    setSelectedContract(contract);
    setViewerOpen(true);
    itemOnAction({ action: `${NAMESPACE}::contract-click`, namespace: NAMESPACE, payload: { contract } });
  };

  const handleViewerAction = ({ action, namespace, payload }) => {
    if (action === 'veripass-contract-viewer::viewer-close') {
      setViewerOpen(false);
      setSelectedContract(null);
    }
    itemOnAction({ action, namespace, payload });
  };

  if (!contracts || contracts.length === 0) {
    return (
      <div className="veripass-d-flex veripass-flex-column veripass-align-items-center veripass-justify-content-center veripass-text-center veripass-py-5" {...props}>
        <ContractIcon sx={{ fontSize: 48, color: THEME_COLORS.surfaceSecondary, mb: 1 }} />
        <p className="veripass-text-muted veripass-mb-0" style={{ fontSize: '0.85rem' }}>{copy.noContracts}</p>
      </div>
    );
  }

  return (
    <div className="veripass-d-flex veripass-flex-column veripass-gap-2" {...props}>
      {contracts.map((contract) => {
        const isAccepted = acceptedContractIds.includes(contract.id);
        const statusConfig = isAccepted ? STATUS_MAP.signed : STATUS_MAP.pending;
        const StatusIcon = statusConfig.icon;

        return (
          <div
            key={contract.id}
            className="veripass-d-flex veripass-align-items-center veripass-justify-content-between veripass-p-3 veripass-rounded-3 veripass-border"
            style={{ backgroundColor: isAccepted ? 'var(--veripass-ui-done-bg, #f8fffe)' : THEME_COLORS.surfaceLight, cursor: 'pointer', borderColor: THEME_COLORS.border }}
            onClick={() => handleContractClick(contract)}
            role="button"
            tabIndex={0}
          >
            <div className="veripass-d-flex veripass-align-items-center veripass-gap-3 veripass-overflow-hidden">
              <div className="veripass-d-flex veripass-align-items-center veripass-justify-content-center veripass-flex-shrink-0" style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: `${statusConfig.color}20` }}>
                <ContractIcon sx={{ fontSize: 20, color: statusConfig.color }} />
              </div>
              <div className="veripass-overflow-hidden">
                <strong className="veripass-d-block veripass-text-truncate" style={{ fontSize: '0.85rem', color: THEME_COLORS.textPrimary }}>
                  {contract.name || copy.untitled}
                </strong>
                <small className="veripass-text-muted" style={{ fontSize: '0.7rem' }}>
                  {fillContractsCopy(copy.version, { version: contract.version || '1.0' })}
                </small>
              </div>
            </div>

            <div className="veripass-d-flex veripass-align-items-center veripass-gap-2 veripass-flex-shrink-0">
              <Chip
                icon={<StatusIcon sx={{ fontSize: 14 }} />}
                label={copy[statusConfig.labelKey]}
                size="small"
                sx={{
                  backgroundColor: `${statusConfig.color}20`,
                  color: statusConfig.color,
                  fontWeight: 600,
                  fontSize: '0.7rem',
                  height: 24,
                }}
              />
              {(contract.url || contract.content) && (
                <OpenIcon sx={{ fontSize: 16, color: THEME_COLORS.textMuted }} />
              )}
            </div>
          </div>
        );
      })}

      <VeripassContractViewer
        contract={selectedContract}
        open={viewerOpen}
        isAccepted={selectedContract ? acceptedContractIds.includes(selectedContract.id) : false}
        itemOnAction={handleViewerAction}
        environment={environment}
        apiKey={apiKey}
        locale={locale}
        ui={{ copy: ui?.copy }}
      />
    </div>
  );
};
