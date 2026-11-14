import React, { useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { Button, CircularProgress } from '@mui/material';
import {
  UploadFileOutlined,
  PhotoCameraOutlined,
  CheckCircle,
  LockOutlined,
  VisibilityOutlined,
  VisibilityOffOutlined,
} from '@mui/icons-material';
import { THEME_COLORS } from '@constants/theme';
import { KybField } from '../shared/KybField.component';
import { FieldStack, Card, Notice } from '../kyb-wizard.styles';
import { localize, filled, ACCEPTED_DOCUMENT_TYPES, MAX_DOCUMENT_MB, documentOf } from '../kyb-wizard.helpers';

const DocumentHeader = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
`;

const DocumentTitle = styled.p`
  margin: 0;
  font-size: 0.84rem;
  font-weight: 600;
  color: ${THEME_COLORS.textStrong};
`;

const DocumentHint = styled.p`
  margin: 4px 0 0;
  font-size: 0.82rem;
  line-height: 1.45;
  color: ${THEME_COLORS.textSecondary};
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 14px;
`;

const FileLine = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.76rem;
  color: ${THEME_COLORS.textSecondary};
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const ErrorLine = styled.p`
  margin: 10px 0 0;
  font-size: 0.8rem;
  color: ${THEME_COLORS.errorDark};
`;

const Example = styled.div`
  display: flex;
  gap: 16px;
  align-items: center;
  margin-top: 14px;
  padding: 12px;
  border-radius: 10px;
  background: ${THEME_COLORS.surfaceLight};
  border: 1px dashed ${THEME_COLORS.borderDashed};

  @media (max-width: 560px) {
    flex-direction: column;
    align-items: flex-start;
  }
`;

/** An abstract sample of each kind of document (no real data), to show what a valid one looks like. */
const DocumentSample = ({ kind, tint }) => {
  if (kind === 'representative_id') {
    return (
      <svg width="132" height="84" viewBox="0 0 132 84" aria-hidden="true">
        <rect x="1" y="1" width="130" height="82" rx="8" fill="#fff" stroke={THEME_COLORS.borderMuted} />
        <rect x="1" y="1" width="130" height="16" rx="8" fill={`${tint}1a`} />
        <rect x="10" y="26" width="30" height="38" rx="4" fill={`${tint}14`} stroke={`${tint}33`} />
        <circle cx="25" cy="40" r="7" fill={`${tint}33`} />
        <rect x="16" y="50" width="18" height="9" rx="4" fill={`${tint}26`} />
        {[28, 38, 48, 58].map((y, index) => (
          <rect key={y} x="50" y={y} width={index % 2 ? 54 : 70} height="5" rx="2.5" fill={THEME_COLORS.surfaceSecondary} />
        ))}
        <rect x="50" y="68" width="40" height="6" rx="3" fill={`${tint}26`} />
      </svg>
    );
  }

  return (
    <svg width="84" height="108" viewBox="0 0 84 108" aria-hidden="true">
      <rect x="1" y="1" width="82" height="106" rx="6" fill="#fff" stroke={THEME_COLORS.borderMuted} />
      <rect x="10" y="10" width="44" height="7" rx="3.5" fill={`${tint}33`} />
      <rect x="10" y="21" width="30" height="4" rx="2" fill={THEME_COLORS.surfaceSecondary} />
      {(kind === 'tax_registration' ? [34, 44, 54, 64, 74] : [34, 41, 48, 55, 62, 69]).map((y, index) =>
        kind === 'tax_registration' ? (
          <g key={y}>
            <rect x="10" y={y} width="28" height="7" rx="2" fill={THEME_COLORS.surfaceCard} stroke={THEME_COLORS.borderMuted} />
            <rect x="42" y={y} width="32" height="7" rx="2" fill={THEME_COLORS.surfaceCard} stroke={THEME_COLORS.borderMuted} />
          </g>
        ) : (
          <rect key={y} x="10" y={y} width={index % 3 === 2 ? 46 : 64} height="4" rx="2" fill={THEME_COLORS.surfaceSecondary} />
        ),
      )}
      <circle cx="62" cy="90" r="10" fill="none" stroke={`${tint}66`} strokeWidth="1.5" strokeDasharray="3 2" />
      <rect x="10" y="88" width="30" height="4" rx="2" fill={`${tint}33`} />
    </svg>
  );
};

const isTouchDevice = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)')?.matches;

const DocumentCard = ({ document, uploaded, onUpload, onRemove, t, locale, brand }) => {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [isExampleOpen, setIsExampleOpen] = useState(false);
  const canPhotograph = useMemo(isTouchDevice, []);
  const label = localize(document.label, locale);
  const hint = localize(document.hint, locale);
  const hasFile = filled(uploaded?.file_id);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    if (file.type && !ACCEPTED_DOCUMENT_TYPES.includes(file.type)) {
      setError(t('documentTypeErrorMessage'));
      return;
    }

    if (file.size > MAX_DOCUMENT_MB * 1024 * 1024) {
      setError(t('documentSizeErrorMessage', { size: MAX_DOCUMENT_MB }));
      return;
    }

    setError('');
    setIsUploading(true);
    const isUploaded = await onUpload(document.kind, file);
    setIsUploading(false);
    if (!isUploaded) {
      setError(t('documentUploadErrorMessage'));
    }
  };

  const buttonSx = { textTransform: 'none', fontWeight: 500 };

  return (
    <Card>
      <DocumentHeader>
        {hasFile ? (
          <CheckCircle sx={{ color: THEME_COLORS.textSecondary, fontSize: 20, mt: '1px' }} />
        ) : (
          <UploadFileOutlined sx={{ color: THEME_COLORS.textMuted, fontSize: 20, mt: '1px' }} />
        )}
        <div style={{ minWidth: 0, flex: 1 }}>
          <DocumentTitle>{label}</DocumentTitle>
          {hint && <DocumentHint>{hint}</DocumentHint>}
          {hasFile && (
            <FileLine title={uploaded.file_name}>
              {t('documentUploadedLabel')} · {uploaded.file_name}
            </FileLine>
          )}
        </div>
      </DocumentHeader>

      <input ref={fileInputRef} type="file" accept={ACCEPTED_DOCUMENT_TYPES.join(',')} hidden onChange={handleFile} />
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" hidden onChange={handleFile} />

      <Actions>
        <Button
          variant={hasFile ? 'outlined' : 'contained'}
          disableElevation
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          startIcon={isUploading ? <CircularProgress size={14} /> : <UploadFileOutlined />}
          sx={{
            ...buttonSx,
            ...(hasFile
              ? { color: brand, borderColor: THEME_COLORS.borderMuted }
              : {
                  backgroundColor: brand,
                  '&:hover': { backgroundColor: `${brand}cc` },
                  '&.Mui-disabled': { backgroundColor: `${brand}99`, color: '#ffffff' },
                }),
          }}
        >
          {isUploading ? t('documentUploadingLabel') : hasFile ? t('documentReplaceLabel') : t('documentUploadLabel')}
        </Button>
        {canPhotograph && !isUploading && (
          <Button
            variant="outlined"
            onClick={() => cameraInputRef.current?.click()}
            startIcon={<PhotoCameraOutlined />}
            sx={{ ...buttonSx, color: brand, borderColor: THEME_COLORS.borderMuted }}
          >
            {t('documentPhotoLabel')}
          </Button>
        )}
        {hasFile && !isUploading && (
          <Button variant="text" onClick={() => onRemove(document.kind)} sx={{ ...buttonSx, color: THEME_COLORS.textSecondary }}>
            {t('documentRemoveLabel')}
          </Button>
        )}
        <Button
          variant="text"
          onClick={() => setIsExampleOpen((open) => !open)}
          aria-expanded={isExampleOpen}
          startIcon={isExampleOpen ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
          sx={{ ...buttonSx, color: THEME_COLORS.textSecondary, ml: 'auto' }}
        >
          {isExampleOpen ? t('documentExampleHide') : t('documentExampleLabel')}
        </Button>
      </Actions>

      {!hasFile && !error && (
        <DocumentHint style={{ marginTop: 8 }}>{t('documentDropHint', { size: MAX_DOCUMENT_MB })}</DocumentHint>
      )}
      {error && <ErrorLine role="alert">{error}</ErrorLine>}

      {isExampleOpen && (
        <Example>
          <DocumentSample kind={document.kind} tint={brand} />
          <div>
            <DocumentTitle style={{ fontSize: '0.85rem' }}>{t('documentExampleTitle')}</DocumentTitle>
            <DocumentHint>
              {label}. {hint}
            </DocumentHint>
            <DocumentHint>{t('documentExampleTips')}</DocumentHint>
          </div>
        </Example>
      )}
    </Card>
  );
};

export const KybDocumentsStep = ({ draft, update, pack, locale, t, brand, onUpload }) => {
  const documents = pack?.documents || [];

  const handleRemove = (kind) =>
    update(
      'documents',
      draft.documents.filter((item) => item !== documentOf(draft, kind)),
    );

  return (
    <FieldStack>
      <KybField why={t('documentsWhy')}>
        <Notice $tone="neutral">
          <LockOutlined sx={{ fontSize: 18 }} />
          <span>{t('documentsPrivacy')}</span>
        </Notice>
      </KybField>

      {documents.map((document) => (
        <DocumentCard
          key={document.kind}
          document={document}
          uploaded={documentOf(draft, document.kind)}
          onUpload={onUpload}
          onRemove={handleRemove}
          t={t}
          locale={locale}
          brand={brand}
        />
      ))}
    </FieldStack>
  );
};
