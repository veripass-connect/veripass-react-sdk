import React from 'react';
import styled from 'styled-components';
import { Button, IconButton, TextField, Slider, Tooltip } from '@mui/material';
import { AddOutlined, PersonAddAltOutlined, DeleteOutlineOutlined, InfoOutlined } from '@mui/icons-material';
import { THEME_COLORS } from '@constants/theme';
import { KybField } from '../shared/KybField.component';
import { KybPersonDocument } from './KybRepresentativeStep.component';
import { FieldStack, FieldRow, Card, Notice } from '../kyb-wizard.styles';
import { filled, isDocumentNumberValid, ownersTotal } from '../kyb-wizard.helpers';

const OwnerHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 0.85rem;
  font-weight: 600;
  color: ${THEME_COLORS.textStrong};
`;

const ShareRow = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font-size: 0.76rem;
  color: ${THEME_COLORS.textSecondary};
`;

const ShareValue = styled.span`
  font-size: 0.9rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: ${(props) => (props.$error ? '#d32f2f' : THEME_COLORS.textStrong)};
`;

const TotalTrack = styled.div`
  position: relative;
  height: 8px;
  border-radius: 8px;
  background: ${THEME_COLORS.surfaceTrack};
  overflow: hidden;
`;

const TotalFill = styled.span`
  position: absolute;
  inset: 0 auto 0 0;
  width: ${(props) => Math.min(props.$value, 100)}%;
  border-radius: 8px;
  background: ${(props) => props.$color};
  transition: width 0.25s ease;
`;

const TotalRow = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 8px;
  font-size: 0.8rem;
  color: ${(props) => props.$color};
`;

const emptyOwner = () => ({ first_name: '', last_name: '', document_type: '', document_number: '', percentage: '' });

export const KybOwnersStep = ({ draft, update, pack, t, showErrors, touched, touch, size, brand }) => {
  const owners = draft.owners;
  const threshold = pack?.ubo_threshold_percent ?? 25;
  const total = ownersTotal(owners);
  const isOver = total > 100.0001;
  const totalColor = isOver ? THEME_COLORS.errorDark : total > 0 ? brand : THEME_COLORS.textMuted;

  const setOwners = (next) => update('owners', next);
  const setOwner = (index, patch) =>
    setOwners(owners.map((owner, position) => (position === index ? { ...owner, ...patch } : owner)));
  const removeOwner = (index) => setOwners(owners.filter((owner, position) => position !== index));
  const addMe = () =>
    setOwners([
      ...owners,
      {
        ...emptyOwner(),
        first_name: draft.representative.first_name,
        last_name: draft.representative.last_name,
        document_type: draft.representative.document_type,
        document_number: draft.representative.document_number,
      },
    ]);
  const isRepresentativeListed = owners.some(
    (owner) => filled(owner.document_number) && owner.document_number === draft.representative.document_number,
  );

  return (
    <FieldStack>
      <KybField why={t('ownersWhy')}>
        <Notice $tone="neutral">
          <InfoOutlined sx={{ fontSize: 18 }} />
          <span>{t('ownersHelp')}</span>
        </Notice>
      </KybField>

      {!owners.length && (
        <p style={{ margin: 0, color: THEME_COLORS.textSecondary, fontSize: '0.8rem' }}>{t('ownersEmpty', { threshold })}</p>
      )}

      {owners.map((owner, index) => {
        const shows = (key) => showErrors || touched.has(`owners.${index}.${key}`);
        const touchField = (key) => touch(`owners.${index}.${key}`);
        const percentage = Number(owner.percentage);
        const errors = {
          first_name: shows('first_name') && !filled(owner.first_name),
          last_name: shows('last_name') && !filled(owner.last_name),
          document_type: shows('document_type') && !filled(owner.document_type),
          document_number: shows('document_number') && !isDocumentNumberValid(owner.document_number),
          percentage: shows('percentage') && (!filled(owner.percentage) || percentage < threshold || percentage > 100),
        };

        return (
          <Card key={index}>
            <OwnerHeader>
              <span>{t('ownerLabel', { number: index + 1 })}</span>
              <Tooltip title={t('ownerRemoveLabel', { number: index + 1 })}>
                <IconButton
                  size="small"
                  aria-label={t('ownerRemoveLabel', { number: index + 1 })}
                  onClick={() => removeOwner(index)}
                >
                  <DeleteOutlineOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
            </OwnerHeader>
            <FieldStack style={{ gap: 14 }}>
              <FieldRow>
                <TextField
                  size={size}
                  label={t('firstNameLabel')}
                  value={owner.first_name}
                  onChange={(event) => setOwner(index, { first_name: event.target.value })}
                  onBlur={() => touchField('first_name')}
                  error={errors.first_name}
                  helperText={errors.first_name ? t('nameError') : ''}
                  autoFocus={index === owners.length - 1 && !filled(owner.first_name)}
                />
                <TextField
                  size={size}
                  label={t('lastNameLabel')}
                  value={owner.last_name}
                  onChange={(event) => setOwner(index, { last_name: event.target.value })}
                  onBlur={() => touchField('last_name')}
                  error={errors.last_name}
                  helperText={errors.last_name ? t('nameError') : ''}
                />
              </FieldRow>
              <KybPersonDocument
                idPrefix={`kyb-owner-${index}`}
                value={owner}
                onChange={(patch) => setOwner(index, patch)}
                countryCode={draft.location.country_code}
                t={t}
                size={size}
                errors={errors}
                onBlur={touchField}
              />
              <div>
                <ShareRow>
                  <span id={`kyb-owner-${index}-share-label`}>{t('ownerPercentageLabel')}</span>
                  <ShareValue $error={errors.percentage}>{filled(owner.percentage) ? `${percentage} %` : '—'}</ShareValue>
                </ShareRow>
                <Slider
                  size="small"
                  min={0}
                  max={100}
                  step={1}
                  value={Number.isFinite(percentage) ? percentage : 0}
                  onChange={(event, value) => setOwner(index, { percentage: String(value) })}
                  onChangeCommitted={() => touchField('percentage')}
                  marks={[{ value: threshold, label: `${threshold} %` }]}
                  getAriaValueText={(value) => `${value} %`}
                  aria-labelledby={`kyb-owner-${index}-share-label`}
                  sx={{
                    color: brand,
                    mt: 0.5,
                    '& .MuiSlider-markLabel': { fontSize: '0.68rem', color: THEME_COLORS.textMuted },
                  }}
                />
                {errors.percentage && (
                  <p role="alert" style={{ margin: '2px 0 0', fontSize: '0.72rem', color: '#d32f2f' }}>
                    {t('ownerPercentageError', { threshold })}
                  </p>
                )}
              </div>
            </FieldStack>
          </Card>
        );
      })}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button
          variant="outlined"
          startIcon={<AddOutlined />}
          onClick={() => setOwners([...owners, emptyOwner()])}
          sx={{ textTransform: 'none', fontWeight: 500, borderColor: THEME_COLORS.borderMuted, color: brand }}
        >
          {t('ownerAddLabel')}
        </Button>
        {!isRepresentativeListed && filled(draft.representative.first_name) && (
          <Button
            variant="text"
            startIcon={<PersonAddAltOutlined />}
            onClick={addMe}
            sx={{ textTransform: 'none', fontWeight: 500, color: brand }}
          >
            {t('ownerAddMeLabel')}
          </Button>
        )}
      </div>

      {owners.length > 0 && (
        <div aria-live="polite">
          <TotalTrack>
            <TotalFill $value={total} $color={totalColor} />
          </TotalTrack>
          <TotalRow $color={isOver ? THEME_COLORS.errorDark : THEME_COLORS.textSecondary}>
            <strong>{t('ownersTotalLabel', { total: Math.round(total * 100) / 100 })}</strong>
            <span>{isOver ? t('ownersTotalOver') : total < 100 ? t('ownersTotalUnder', { threshold }) : ''}</span>
          </TotalRow>
        </div>
      )}
    </FieldStack>
  );
};
