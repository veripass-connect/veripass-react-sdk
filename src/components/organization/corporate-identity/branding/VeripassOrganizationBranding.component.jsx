import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { IconButton, Tooltip, TextField, Button } from '@mui/material';
import { EditOutlined as EditOutlinedIcon, Close as CloseIcon } from '@mui/icons-material';
import { THEME_COLORS } from '@constants/theme';
import { VeripassOrganizationMonogram } from '../primitives/VeripassOrganizationMonogram.component';
import { SectionCard, NAMESPACE, ACTIONS } from '../VeripassOrganizationCorporateIdentity.styles';
import { ORGANIZATION_BRANDING_COPY, organizationBrandingCopyOf } from './organization-branding.copy';

import '@styles/fonts.css';
import '@styles/styles.css';

const ColorInput = styled.input.attrs({ type: 'color' })`
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  padding: 0;
  outline: none;
  appearance: none;
  -webkit-appearance: none;

  &::-webkit-color-swatch-wrapper {
    padding: 0;
  }

  &::-webkit-color-swatch {
    border: none;
    border-radius: 8px;
  }

  &::-moz-color-swatch {
    border: none;
    border-radius: 8px;
  }
`;

const SECTION_KEY = 'branding';


/** The English texts, kept for hosts that read them. The texts of each locale live in `organization-branding.copy.js`. */
export const DEFAULT_BRANDING_LABELS = ORGANIZATION_BRANDING_COPY.en;

/**
 * The palette, logo and cover of an organization, and editing them in admin mode.
 *
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.labels] Any of the texts, by the keys of `organization-branding.copy.js`, on top of those of the locale.
 */
export const VeripassOrganizationBranding = ({
  ui = {
    showShell: false,
    showLogo: false,
    inputSize: 'small',
    theme: { brandPrimary: THEME_COLORS.brandPrimary, brandPrimaryForeground: '#ffffff' },
  },
  organization = {},
  mode = 'viewer',
  editingSection = null,
  itemOnAction = () => {},
  updateOnAction = () => {},
  environment = 'production',
  apiKey = '',
  locale = 'en',
  labels: labelOverrides = null,
  ...props
}) => {
  const labels = organizationBrandingCopyOf({ locale, labels: labelOverrides });
  // Models
  const profile = organization?.organization_profile || organization?.profile || {};
  const displayName = profile?.display_name || '';
  const logoUrl = profile?.logo_url || profile?.profile_ui_settings?.profile_picture_url || '';
  const coverUrl = profile?.profile_ui_settings?.cover_picture_url || '';
  const brandColors = profile?.profile_ui_settings?.brand_colors || {};
  const brandPrimary = ui?.theme?.brandPrimary || THEME_COLORS.brandPrimary;
  const isEditing = editingSection === SECTION_KEY;
  const editDisabled = editingSection !== null && editingSection !== SECTION_KEY;

  // UI States
  const [formData, setFormData] = useState({ logo_url: '', cover_picture_url: '', brand_colors: { primary: '', accent: '', surface: '' } });
  const [isSaving, setIsSaving] = useState(false);

  // Configs
  const paletteColors = brandColors?.primary
    ? [
        { label: labels.primary, color: brandColors.primary },
        { label: labels.accent, color: brandColors.accent || THEME_COLORS.success },
        { label: labels.surface, color: brandColors.surface || '#E5E7EB' },
      ]
    : [
        { label: labels.deepPurple, color: brandPrimary },
        { label: labels.mutedTeal, color: THEME_COLORS.success },
        { label: labels.lightGray, color: '#E5E7EB' },
      ];

  // Functions
  const handleEditStart = () => {
    itemOnAction({ action: ACTIONS.SECTION_EDIT_START, namespace: NAMESPACE, payload: { sectionKey: SECTION_KEY } });
  };

  const handleEditCancel = () => {
    itemOnAction({ action: ACTIONS.SECTION_EDIT_CANCEL, namespace: NAMESPACE, payload: { sectionKey: SECTION_KEY } });
  };

  const handleSave = () => {
    setIsSaving(true);
    itemOnAction({ action: ACTIONS.SECTION_SAVE, namespace: NAMESPACE, payload: { sectionKey: SECTION_KEY, data: formData } });
  };

  // Lifecycle
  useEffect(() => {
    if (isEditing) {
      setFormData({
        logo_url: logoUrl || '',
        cover_picture_url: coverUrl || '',
        brand_colors: {
          primary: brandColors?.primary || brandPrimary,
          accent: brandColors?.accent || THEME_COLORS.success,
          surface: brandColors?.surface || '#E5E7EB',
        },
      });
    }
  }, [isEditing]);

  useEffect(() => {
    if (!isEditing) setIsSaving(false);
  }, [isEditing]);

  return (
    <>
      <SectionCard className="veripass-fields" $showShell={ui?.showShell} {...props}>
        <div className="veripass-d-flex veripass-align-items-center veripass-justify-content-between veripass-mb-3">
          <h5 className="veripass-fw-bold veripass-mb-0" style={{ color: THEME_COLORS.textPrimary }}>{labels.title}</h5>
          <div className="veripass-d-flex veripass-align-items-center veripass-gap-2">
            {isEditing && (
              <>
                <span className="veripass-d-inline-flex veripass-align-items-center veripass-gap-1 veripass-px-2 veripass-py-1 veripass-rounded-pill veripass-fw-semibold" style={{ fontSize: '0.65rem', backgroundColor: 'var(--veripass-ui-done-bg, #f0fdfa)', color: 'var(--veripass-ui-done-fg, #299E9C)', border: `1px solid ${THEME_COLORS.success}40` }}>
                  <EditOutlinedIcon sx={{ fontSize: 11 }} /> {labels.editingMode}
                </span>
                <Tooltip title={labels.cancelEditing} arrow>
                  <IconButton size="small" onClick={handleEditCancel} sx={{ color: THEME_COLORS.textSecondary }}>
                    <CloseIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              </>
            )}
            {mode === 'admin' && !isEditing && (
              <Tooltip title={editDisabled ? labels.finishEditsFirst : labels.editBranding} arrow>
                <span>
                  <IconButton size="small" disabled={editDisabled} onClick={handleEditStart} sx={{ color: THEME_COLORS.textSecondary, opacity: editDisabled ? 0.4 : 1 }}>
                    <EditOutlinedIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </span>
              </Tooltip>
            )}
          </div>
        </div>

        {!isEditing && (
          <div className="veripass-row">
            <div className="veripass-col-12 veripass-col-sm-4 veripass-col-md-4 veripass-mb-3 veripass-mb-sm-0">
              <div className="veripass-h-100 veripass-p-3 veripass-bg-muted" style={{ borderRadius: 20 }}>
                <small className="veripass-text-uppercase veripass-text-muted veripass-fw-semibold veripass-d-block veripass-mb-3" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>{labels.officialPalette}</small>
                <div className="veripass-d-flex veripass-gap-3 veripass-flex-wrap">
                  {paletteColors.map((swatch) => (
                    <div key={swatch.label} className="veripass-d-flex veripass-flex-column veripass-align-items-center veripass-gap-1">
                      <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: swatch.color }} />
                      <small className="veripass-text-muted veripass-text-center" style={{ fontSize: '0.6rem' }}>{swatch.label}</small>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="veripass-col-12 veripass-col-sm-8 veripass-col-md-8">
              <div className="veripass-h-100 veripass-p-3 veripass-bg-muted" style={{ borderRadius: 20 }}>
                <div className="veripass-row">
                  <div className="veripass-col-12 veripass-col-sm-7 veripass-col-md-7 veripass-mb-3 veripass-mb-sm-0">
                    <small className="veripass-text-uppercase veripass-text-muted veripass-fw-semibold veripass-d-block veripass-mb-2" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>{labels.primaryLogo}</small>
                    <div className="veripass-d-flex veripass-align-items-center veripass-justify-content-center veripass-p-3 veripass-bg-surface" style={{ borderRadius: 16, minHeight: 90 }}>
                      {logoUrl ? (
                        <img src={logoUrl} alt={displayName} style={{ maxHeight: 60, maxWidth: '100%', objectFit: 'contain' }} />
                      ) : (
                        <div className="veripass-d-flex veripass-align-items-center veripass-gap-2">
                          <VeripassOrganizationMonogram name={displayName} size={48} backgroundColor={brandPrimary} fontSize="1.2rem" />
                          <strong style={{ fontSize: '0.75rem', color: THEME_COLORS.textPrimary, lineHeight: 1.2 }}>{displayName?.toUpperCase() || labels.organization}</strong>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="veripass-col-12 veripass-col-sm-5 veripass-col-md-5">
                    <small className="veripass-text-uppercase veripass-text-muted veripass-fw-semibold veripass-d-block veripass-mb-2" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>{labels.coverStyle}</small>
                    <div className="veripass-bg-surface" style={{ height: 90, borderRadius: 16, background: coverUrl ? `url(${coverUrl}) center/cover no-repeat` : undefined, backgroundColor: coverUrl ? undefined : 'var(--veripass-ui-bg-surface, #ffffff)' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {isEditing && (
          <div className="veripass-d-flex veripass-flex-column veripass-gap-3">
            <div className="veripass-row veripass-g-3">
              <div className="veripass-col-12 veripass-col-lg-6">
                <TextField fullWidth label={labels.logoUrl} placeholder="https://example.com/logo.png" value={formData.logo_url} onChange={(e) => setFormData((prev) => ({ ...prev, logo_url: e.target.value }))} size={ui?.inputSize} />
              </div>
              <div className="veripass-col-12 veripass-col-lg-6">
                <TextField fullWidth label={labels.coverUrl} placeholder="https://example.com/cover.png" value={formData.cover_picture_url} onChange={(e) => setFormData((prev) => ({ ...prev, cover_picture_url: e.target.value }))} size={ui?.inputSize} />
              </div>
            </div>
            <div className="veripass-row veripass-g-3">
              <div className="veripass-col-12 veripass-col-lg-4">
                <div className="veripass-d-flex veripass-align-items-center veripass-gap-2">
                  <ColorInput value={formData.brand_colors.primary} onChange={(e) => setFormData((prev) => ({ ...prev, brand_colors: { ...prev.brand_colors, primary: e.target.value } }))} />
                  <div>
                    <small className="veripass-text-muted veripass-d-block" style={{ fontSize: '0.65rem' }}>{labels.primary}</small>
                    <small className="veripass-fw-semibold" style={{ fontSize: '0.75rem' }}>{formData.brand_colors.primary}</small>
                  </div>
                </div>
              </div>
              <div className="veripass-col-12 veripass-col-lg-4">
                <div className="veripass-d-flex veripass-align-items-center veripass-gap-2">
                  <ColorInput value={formData.brand_colors.accent} onChange={(e) => setFormData((prev) => ({ ...prev, brand_colors: { ...prev.brand_colors, accent: e.target.value } }))} />
                  <div>
                    <small className="veripass-text-muted veripass-d-block" style={{ fontSize: '0.65rem' }}>{labels.accent}</small>
                    <small className="veripass-fw-semibold" style={{ fontSize: '0.75rem' }}>{formData.brand_colors.accent}</small>
                  </div>
                </div>
              </div>
              <div className="veripass-col-12 veripass-col-lg-4">
                <div className="veripass-d-flex veripass-align-items-center veripass-gap-2">
                  <ColorInput value={formData.brand_colors.surface} onChange={(e) => setFormData((prev) => ({ ...prev, brand_colors: { ...prev.brand_colors, surface: e.target.value } }))} />
                  <div>
                    <small className="veripass-text-muted veripass-d-block" style={{ fontSize: '0.65rem' }}>{labels.surface}</small>
                    <small className="veripass-fw-semibold" style={{ fontSize: '0.75rem' }}>{formData.brand_colors.surface}</small>
                  </div>
                </div>
              </div>
            </div>
            <div className="veripass-d-flex veripass-justify-content-end veripass-gap-2 veripass-pt-2">
              <Button variant="text" onClick={handleEditCancel} sx={{ textTransform: 'none', color: THEME_COLORS.textSecondary }}>{labels.cancel}</Button>
              <Button variant="contained" onClick={handleSave} disabled={isSaving} sx={{ textTransform: 'none', backgroundColor: THEME_COLORS.action, color: THEME_COLORS.actionForeground, fontWeight: 600, '&:hover': { backgroundColor: THEME_COLORS.actionHover } }}>
                {isSaving ? labels.saving : labels.save}
              </Button>
            </div>
          </div>
        )}
      </SectionCard>
    </>
  );
};
