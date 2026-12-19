import React from 'react';
import { IconButton, Tooltip } from '@mui/material';
import { EditOutlined as EditOutlinedIcon, Close as CloseIcon } from '@mui/icons-material';
import { THEME_COLORS } from '@constants/theme';

import '@styles/fonts.css';
import '@styles/styles.css';

export const VeripassOrganizationSectionHeader = ({
  title = '',
  subtitle = '',
  icon = null,
  isEditable = false,
  isEditing = false,
  editDisabled = false,
  onEditClick = () => {},
  onCancelClick = () => {},
  ...props
}) => {
  return (
    <header className="veripass-d-flex veripass-align-items-center veripass-justify-content-between veripass-pb-2 veripass-mb-3 veripass-border-bottom" {...props}>
      <div className="veripass-d-flex veripass-align-items-center veripass-gap-2">
        {icon && <span className="veripass-d-flex" style={{ color: THEME_COLORS.textSecondary }}>{icon}</span>}
        <h5 className="veripass-fw-bold veripass-mb-0" style={{ color: THEME_COLORS.textPrimary }}>{title}</h5>
        {subtitle && <small className="veripass-text-muted">{subtitle}</small>}
      </div>

      <div className="veripass-d-flex veripass-align-items-center veripass-gap-2">
        {isEditing && (
          <>
            <span
              className="veripass-d-inline-flex veripass-align-items-center veripass-gap-1 veripass-px-2 veripass-py-1 veripass-rounded-pill veripass-fw-semibold"
              style={{ fontSize: '0.65rem', backgroundColor: THEME_COLORS.verifiedBg, color: THEME_COLORS.successDark, border: `1px solid ${THEME_COLORS.success}40` }}
            >
              <EditOutlinedIcon sx={{ fontSize: 11 }} />
              Editing Mode
            </span>
            <Tooltip title="Cancel editing" arrow>
              <IconButton size="small" onClick={onCancelClick} sx={{ color: THEME_COLORS.textSecondary }}>
                <CloseIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          </>
        )}

        {isEditable && !isEditing && (
          <Tooltip title={editDisabled ? 'Save or cancel current edits first' : 'Edit'} arrow>
            <span>
              <IconButton
                size="small"
                onClick={onEditClick}
                disabled={editDisabled}
                sx={{ color: THEME_COLORS.textSecondary, opacity: editDisabled ? 0.4 : 1 }}
              >
                <EditOutlinedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </span>
          </Tooltip>
        )}
      </div>
    </header>
  );
};
