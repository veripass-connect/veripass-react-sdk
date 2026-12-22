import React, { useMemo, useRef, useState } from 'react';
import { Box, CircularProgress } from '@mui/material';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';

import { SecurityHint } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { PeopleButton } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { KybWhy } from '../shared/KybElements.component';
import { localize, filled, ACCEPTED_DOCUMENT_TYPES, MAX_DOCUMENT_MB, documentOf } from '../kyb-wizard.helpers';

const UPLOADED_GREEN = 'var(--veripass-ui-done-fg, #0f5f59)';

const isTouchDevice = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)')?.matches;

const DocumentRow = ({ document, uploaded, onUpload, onRemove, isMissing, t, locale, colors }) => {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [uploadingName, setUploadingName] = useState('');
  const [error, setError] = useState('');
  const canPhotograph = useMemo(isTouchDevice, []);
  const label = localize(document.label, locale);
  const hint = localize(document.hint, locale);
  const hasFile = filled(uploaded?.file_id);
  const isUploading = Boolean(uploadingName);
  const shownError = error || (isMissing && !hasFile && !isUploading ? t('documentMissingError') : '');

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
    setUploadingName(file.name);
    const isUploaded = await onUpload(document.kind, file);
    setUploadingName('');
    if (!isUploaded) {
      setError(t('documentUploadErrorMessage'));
    }
  };

  const under = isUploading
    ? t('documentUploadingFile', { file: uploadingName })
    : shownError || (hasFile ? uploaded.file_name : hint);

  return (
    <Box
      component="li"
      className="veripass-d-flex veripass-align-items-center veripass-flex-wrap"
      sx={{ gap: '12px', padding: '12px 14px', borderRadius: '10px', backgroundColor: colors.subtle }}
    >
      <Box
        component="span"
        aria-hidden="true"
        className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
        sx={{ width: 36, height: 36, borderRadius: '8px', backgroundColor: colors.tint, color: colors.accent, flex: 'none' }}
      >
        <BadgeOutlinedIcon sx={{ fontSize: 18 }} />
      </Box>
      <Box sx={{ flex: '1 1 180px', minWidth: 0 }}>
        <Box component="h2" sx={{ margin: 0, fontSize: 14, lineHeight: '20px', fontWeight: 600, color: colors.ink }}>
          {label}
        </Box>
        {under && (
          <Box
            component="p"
            role={shownError && !isUploading ? 'alert' : undefined}
            sx={{
              margin: 0,
              fontSize: 13,
              lineHeight: '18px',
              color: shownError && !isUploading ? colors.danger : colors.soft,
              overflowWrap: 'anywhere',
            }}
          >
            {under}
          </Box>
        )}
      </Box>

      <input ref={fileInputRef} type="file" accept={ACCEPTED_DOCUMENT_TYPES.join(',')} hidden onChange={handleFile} />
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" hidden onChange={handleFile} />

      <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '8px', flex: 'none' }}>
        {isUploading && (
          <Box
            component="span"
            role="status"
            className="veripass-d-flex veripass-align-items-center"
            sx={{ gap: '8px', fontSize: 13, lineHeight: '18px', color: colors.soft }}
          >
            <CircularProgress size={18} thickness={5} sx={{ color: colors.accent }} />
            {t('documentUploadingLabel')}
          </Box>
        )}
        {!isUploading && hasFile && (
          <>
            <Box
              component="span"
              className="veripass-d-flex veripass-align-items-center"
              sx={{ gap: '6px', fontSize: 13, lineHeight: '18px', fontWeight: 600, color: UPLOADED_GREEN }}
            >
              <CheckOutlinedIcon aria-hidden="true" sx={{ fontSize: 16 }} />
              {t('documentUploadedLabel')}
            </Box>
            <PeopleButton
              colors={colors}
              aria-label={t('documentReplaceOf', { document: label })}
              onClick={() => fileInputRef.current?.click()}
            >
              {t('documentReplaceLabel')}
            </PeopleButton>
            <PeopleButton
              kind="quiet"
              colors={colors}
              aria-label={t('documentRemoveOf', { document: label })}
              onClick={() => onRemove(document.kind)}
            >
              {t('documentRemoveLabel')}
            </PeopleButton>
          </>
        )}
        {!isUploading && !hasFile && (
          <>
            <PeopleButton
              colors={colors}
              lead={<FileUploadOutlinedIcon sx={{ fontSize: 16 }} />}
              aria-label={t('documentUploadOf', { document: label })}
              onClick={() => fileInputRef.current?.click()}
            >
              {t('documentUploadLabel')}
            </PeopleButton>
            {canPhotograph && (
              <PeopleButton
                kind="quiet"
                colors={colors}
                lead={<PhotoCameraOutlinedIcon sx={{ fontSize: 16 }} />}
                aria-label={t('documentPhotoOf', { document: label })}
                onClick={() => cameraInputRef.current?.click()}
              >
                {t('documentPhotoLabel')}
              </PeopleButton>
            )}
          </>
        )}
      </Box>
    </Box>
  );
};

export const KybDocumentsStep = ({ draft, update, pack, locale, t, showErrors, look, onUpload }) => {
  const { colors } = look;
  const documents = pack?.documents || [];

  const handleRemove = (kind) =>
    update(
      'documents',
      draft.documents.filter((item) => item !== documentOf(draft, kind)),
    );

  if (!documents.length) {
    return <SecurityHint colors={colors}>{t('documentsNone')}</SecurityHint>;
  }

  return (
    <>
      <Box
        component="ul"
        className="veripass-d-flex veripass-flex-column"
        sx={{ listStyle: 'none', margin: 0, padding: 0, gap: '8px' }}
      >
        {documents.map((document) => (
          <DocumentRow
            key={document.kind}
            document={document}
            uploaded={documentOf(draft, document.kind)}
            onUpload={onUpload}
            onRemove={handleRemove}
            isMissing={showErrors}
            t={t}
            locale={locale}
            colors={colors}
          />
        ))}
      </Box>
      <KybWhy colors={colors}>{t('documentsWhy', { size: MAX_DOCUMENT_MB })}</KybWhy>
    </>
  );
};
