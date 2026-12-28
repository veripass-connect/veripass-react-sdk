import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { Avatar, Tooltip, IconButton, TextField, InputAdornment, Button } from '@mui/material';
import { ContentCopy as ContentCopyIcon, Check as CheckIcon, EditOutlined as EditOutlinedIcon, Business as BusinessIcon, Language as LanguageIcon } from '@mui/icons-material';
import { VeripassOrganizationMonogram } from '../primitives/VeripassOrganizationMonogram.component';
import { VeripassOrganizationStatusBadge } from '../primitives/VeripassOrganizationStatusBadge.component';
import { SectionCard, NAMESPACE, ACTIONS } from '../VeripassOrganizationCorporateIdentity.styles';
import { THEME_COLORS } from '@constants/theme';
import { corporateIdentityCopyOf } from '../corporate-identity.copy';

import '@styles/fonts.css';
import '@styles/styles.css';

const SECTION_KEY = 'hero';

const CoverBand = styled.div.attrs({ className: 'veripass-bg-muted' })`
  height: 120px;
  ${(props) => props.$coverUrl ? `background: url(${props.$coverUrl}) center/cover no-repeat !important;` : ''}

  @media (max-width: 575px) {
    height: 80px;
  }
`;

const AvatarPosition = styled.div`
  margin-top: -44px;
  margin-left: 24px;
  position: relative;
  z-index: 2;

  @media (max-width: 575px) {
    margin-top: -32px;
    margin-left: 16px;
  }
`;

export const VeripassOrganizationIdentityHero = ({
  ui = {
    showShell: false,
    showLogo: false,
    profilePhoto: { height: '80' },
    inputSize: 'small',
    theme: { brandPrimary: THEME_COLORS.brandPrimary, brandPrimaryForeground: '#ffffff' },
  },
  organization = {},
  mode = 'viewer',
  editingSection = null,
  itemOnAction = () => {},
  updateOnAction = () => {},
  locale = 'en',
  ...props
}) => {
  const copy = corporateIdentityCopyOf({ locale, section: 'hero', copy: ui?.copy });
  // Models
  const profile = organization?.organization_profile || organization?.profile || {};
  const isVerified = profile?.is_verified === true;
  const displayName = profile?.display_name || '';
  const logoUrl = profile?.logo_url || profile?.profile_ui_settings?.profile_picture_url || '';
  const coverUrl = profile?.profile_ui_settings?.cover_picture_url || '';
  const slug = profile?.slug || '';
  const universalId = organization?.identity || '';
  const avatarSize = parseInt(ui?.profilePhoto?.height || '80', 10);
  const brandPrimary = ui?.theme?.brandPrimary || THEME_COLORS.brandPrimary;
  const isEditing = editingSection === SECTION_KEY;
  const editDisabled = editingSection !== null && editingSection !== SECTION_KEY;

  // UI States
  const [copiedField, setCopiedField] = useState(null);
  const [formData, setFormData] = useState({ display_name: '', slug: '' });
  const [isSaving, setIsSaving] = useState(false);

  // Configs
  const publicUrl = slug ? `https://me.veripass.com.co/${slug}` : '';

  // Functions
  const handleCopy = (field, value) => {
    if (!value) return;
    try { navigator.clipboard.writeText(value); } catch (e) { /* silent */ }
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
    itemOnAction({ action: ACTIONS.METADATA_COPY, namespace: NAMESPACE, payload: { field, value } });
  };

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
      setFormData({ display_name: displayName, slug });
    }
  }, [isEditing]);

  useEffect(() => {
    if (!isEditing) setIsSaving(false);
  }, [isEditing]);

  return (
    <SectionCard className="veripass-fields" $showShell={ui?.showShell} {...props}>
      <CoverBand $coverUrl={coverUrl} />

      <AvatarPosition>
        {logoUrl ? (
          <Avatar src={logoUrl} variant="rounded" alt={displayName} sx={{ width: avatarSize, height: avatarSize, bgcolor: 'var(--veripass-ui-bg-surface, #fff)', border: '3px solid var(--veripass-ui-bg-surface, #fff)', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }} />
        ) : (
          <VeripassOrganizationMonogram name={displayName} size={avatarSize} backgroundColor={brandPrimary} style={{ border: '3px solid var(--veripass-ui-bg-surface, #fff)', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }} />
        )}
      </AvatarPosition>

      {!isEditing && (
        <>
          <div className="veripass-d-flex veripass-flex-wrap veripass-align-items-start veripass-justify-content-between veripass-px-3 veripass-pt-3 veripass-gap-2">
            <div className="veripass-overflow-hidden" style={{ minWidth: 0, flex: 1 }}>
              <div className="veripass-d-flex veripass-align-items-center veripass-gap-2 veripass-flex-wrap">
                <h4 className="veripass-fw-bold veripass-mb-0 veripass-text-truncate" style={{ color: THEME_COLORS.textPrimary }}>
                  {displayName || copy.unnamed}
                </h4>
                {isVerified ? <VeripassOrganizationStatusBadge status="verified" locale={locale} /> : <VeripassOrganizationStatusBadge status="pending" locale={locale} />}
                {mode === 'admin' && (
                  <Tooltip title={editDisabled ? copy.finishEditsFirst : copy.editProfile} arrow>
                    <span>
                      <IconButton size="small" onClick={handleEditStart} disabled={editDisabled} sx={{ color: THEME_COLORS.textSecondary, opacity: editDisabled ? 0.4 : 1 }}>
                        <EditOutlinedIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </span>
                  </Tooltip>
                )}
              </div>
              <small className="veripass-text-muted">{copy.subtitle}</small>
            </div>
            {universalId && (
              <div className="veripass-flex-shrink-0">
                <small className="veripass-text-uppercase veripass-text-muted veripass-fw-semibold veripass-d-block veripass-mb-1" style={{ fontSize: '0.65rem', letterSpacing: '0.06em' }}>{copy.organizationId}</small>
                <span className="veripass-d-inline-flex veripass-align-items-center veripass-gap-1 veripass-px-2 veripass-py-1 veripass-rounded-2" style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: THEME_COLORS.textPrimary, backgroundColor: THEME_COLORS.surfaceLight, border: `1px solid ${THEME_COLORS.border}` }}>
                  {universalId}
                  <Tooltip title={copiedField === 'identity' ? copy.copied : copy.copy} arrow>
                    <IconButton size="small" onClick={() => handleCopy('identity', universalId)} sx={{ padding: '2px', color: copiedField === 'identity' ? THEME_COLORS.success : THEME_COLORS.textMuted }}>
                      {copiedField === 'identity' ? <CheckIcon sx={{ fontSize: 12 }} /> : <ContentCopyIcon sx={{ fontSize: 12 }} />}
                    </IconButton>
                  </Tooltip>
                </span>
              </div>
            )}
          </div>
          <hr className="veripass-mx-3 veripass-my-2" style={{ borderColor: THEME_COLORS.borderLight }} />
          <div className="veripass-row veripass-px-3 veripass-pb-3 veripass-g-2">
            <div className="veripass-col-12 veripass-col-sm-7 veripass-col-md-7 veripass-overflow-hidden">
              <small className="veripass-text-uppercase veripass-text-muted veripass-fw-semibold veripass-d-block veripass-mb-1" style={{ fontSize: '0.65rem', letterSpacing: '0.06em' }}>{copy.accessUrl}</small>
              {publicUrl ? (
                <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="veripass-d-block veripass-text-truncate veripass-fw-medium veripass-text-decoration-none" style={{ fontSize: '0.85rem', color: THEME_COLORS.textPrimary }}>{publicUrl}</a>
              ) : (
                <span className="veripass-text-muted veripass-fst-italic" style={{ fontSize: '0.85rem' }}>{copy.notPublished}</span>
              )}
            </div>
            <div className="veripass-col-12 veripass-col-sm-5 veripass-col-md-5 veripass-overflow-hidden">
              <small className="veripass-text-uppercase veripass-text-muted veripass-fw-semibold veripass-d-block veripass-mb-1" style={{ fontSize: '0.65rem', letterSpacing: '0.06em' }}>{copy.publicSlug}</small>
              {slug ? (
                <span className="veripass-d-block veripass-text-truncate veripass-fw-medium" style={{ fontSize: '0.85rem', color: THEME_COLORS.textPrimary }}>{slug}</span>
              ) : (
                <span className="veripass-text-muted veripass-fst-italic" style={{ fontSize: '0.85rem' }}>{copy.notPublished}</span>
              )}
            </div>
          </div>
        </>
      )}

      {isEditing && (
        <div className="veripass-px-3 veripass-pt-3 veripass-pb-3">
          <div className="veripass-d-flex veripass-align-items-center veripass-justify-content-between veripass-mb-3">
            <h5 className="veripass-fw-bold veripass-mb-0" style={{ color: THEME_COLORS.textPrimary }}>{copy.editTitle}</h5>
            <span className="veripass-d-inline-flex veripass-align-items-center veripass-gap-1 veripass-px-2 veripass-py-1 veripass-rounded-pill veripass-fw-semibold" style={{ fontSize: '0.65rem', backgroundColor: 'var(--veripass-ui-done-bg, #f0fdfa)', color: 'var(--veripass-ui-done-fg, #299E9C)', border: `1px solid ${THEME_COLORS.success}40` }}>
              <EditOutlinedIcon sx={{ fontSize: 11 }} /> {copy.editingMode}
            </span>
          </div>
          <div className="veripass-row veripass-g-3 veripass-mb-3">
            <div className="veripass-col-12 veripass-col-sm-6">
              <TextField fullWidth label={copy.displayName} placeholder={copy.displayNamePlaceholder} value={formData.display_name} onChange={(e) => setFormData((prev) => ({ ...prev, display_name: e.target.value }))} slotProps={{ input: { startAdornment: <InputAdornment position="start"><BusinessIcon color="action" /></InputAdornment> } }} size={ui?.inputSize} />
            </div>
            <div className="veripass-col-12 veripass-col-sm-6">
              <TextField fullWidth label={copy.publicSlug} placeholder={copy.slugPlaceholder} value={formData.slug} onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value }))} slotProps={{ input: { startAdornment: <InputAdornment position="start"><LanguageIcon color="action" /></InputAdornment> } }} size={ui?.inputSize} />
            </div>
          </div>
          <div className="veripass-d-flex veripass-justify-content-end veripass-gap-2">
            <Button variant="text" onClick={handleEditCancel} sx={{ textTransform: 'none', color: THEME_COLORS.textSecondary }}>{copy.cancel}</Button>
            <Button variant="contained" onClick={handleSave} disabled={isSaving} sx={{ textTransform: 'none', backgroundColor: THEME_COLORS.action, color: THEME_COLORS.actionForeground, fontWeight: 600, '&:hover': { backgroundColor: THEME_COLORS.actionHover } }}>
              {isSaving ? copy.saving : copy.save}
            </Button>
          </div>
        </div>
      )}
    </SectionCard>
  );
};
