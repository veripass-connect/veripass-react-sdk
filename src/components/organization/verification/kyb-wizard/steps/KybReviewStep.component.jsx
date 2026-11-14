import React from 'react';
import styled from 'styled-components';
import { Button } from '@mui/material';
import {
  CheckCircle,
  WatchLaterOutlined,
  RadioButtonUnchecked,
  ChevronRightOutlined,
  VerifiedOutlined,
  StorefrontOutlined,
  ErrorOutlineOutlined,
} from '@mui/icons-material';
import { THEME_COLORS } from '@constants/theme';
import { FieldStack } from '../kyb-wizard.styles';
import { findIsicEntry } from '../isic-catalog';
import {
  STEP_KEYS,
  STEP_COPY_KEYS,
  STEP_STATUS,
  LEVELS,
  localize,
  documentTypesFor,
  SIZE_OPTIONS,
  FUNDS_ORIGIN_OPTIONS,
  volumeOptionsFor,
  ownersTotal,
} from '../kyb-wizard.helpers';
import { countryNameOf } from './KybCompanyStep.component';

const Section = styled.section`
  border: 1px solid ${THEME_COLORS.borderMuted};
  border-radius: 12px;
  padding: 14px 16px;
`;

const SectionHead = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  font-weight: 600;
`;

const Rows = styled.dl`
  display: grid;
  grid-template-columns: minmax(120px, 38%) 1fr;
  gap: 6px 12px;
  margin: 10px 0 0;
  font-size: 0.84rem;

  dt {
    color: ${THEME_COLORS.textSecondary};
  }

  dd {
    margin: 0;
    color: ${THEME_COLORS.textPrimary};
    word-break: break-word;
  }

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
    dd {
      margin-bottom: 6px;
    }
  }
`;

export const LevelCard = styled.div`
  display: flex;
  gap: 14px;
  align-items: flex-start;
  padding: 16px;
  border-radius: 12px;
  background: ${(props) => props.$bg};
  border: 1px solid ${(props) => props.$border};
`;

const MissingList = styled.ul`
  list-style: none;
  margin: 8px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const MissingButton = styled.button`
  all: unset;
  box-sizing: border-box;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.84rem;
  color: ${THEME_COLORS.textBody};

  &:hover {
    background: rgba(15, 23, 42, 0.04);
  }

  &:focus-visible {
    outline: 2px solid ${THEME_COLORS.textBody};
    outline-offset: 1px;
  }
`;

export const levelVisual = (level) => {
  if (level === LEVELS.verified) {
    return {
      Icon: VerifiedOutlined,
      color: THEME_COLORS.successDark,
      bg: THEME_COLORS.surfaceLight,
      border: THEME_COLORS.borderMuted,
    };
  }

  if (level === LEVELS.basic) {
    return {
      Icon: StorefrontOutlined,
      color: THEME_COLORS.textBody,
      bg: THEME_COLORS.surfaceLight,
      border: THEME_COLORS.borderMuted,
    };
  }

  return {
    Icon: ErrorOutlineOutlined,
    color: THEME_COLORS.textBody,
    bg: THEME_COLORS.surfaceLight,
    border: THEME_COLORS.borderMuted,
  };
};

export const LEVEL_COPY = {
  unverified: { title: 'levelUnverified', description: 'levelUnverifiedDescription' },
  basic: { title: 'levelBasic', description: 'levelBasicDescription' },
  verified: { title: 'levelVerified', description: 'levelVerifiedDescription' },
};

/** A list of missing items; each one jumps to its step. */
export const KybMissingList = ({ items, t, onGoTo }) => (
  <MissingList>
    {items.map((item) => (
      <li key={`${item.step}-${item.code}`}>
        <MissingButton type="button" onClick={() => onGoTo(item.step)}>
          <RadioButtonUnchecked sx={{ fontSize: 14, color: THEME_COLORS.textMuted }} />
          <span style={{ flex: 1 }}>{t('checks')[item.code] || item.code}</span>
          <ChevronRightOutlined sx={{ fontSize: 18, color: THEME_COLORS.textMuted }} />
        </MissingButton>
      </li>
    ))}
  </MissingList>
);

const statusIcon = (status, brand) => {
  if (status === STEP_STATUS.done) return <CheckCircle sx={{ fontSize: 16, color: brand }} />;
  if (status === STEP_STATUS.skipped) return <WatchLaterOutlined sx={{ fontSize: 16, color: THEME_COLORS.textSecondary }} />;
  return <RadioButtonUnchecked sx={{ fontSize: 16, color: THEME_COLORS.textMuted }} />;
};

const rowsOf = ({ step, draft, pack, locale, t }) => {
  const empty = t('reviewEmptyValue');
  const or = (value) => value || empty;
  const optionLabel = (options, code) => {
    const option = options.find((item) => item.code === code);
    return option ? t(option.copyKey) : code;
  };

  if (step === 'company') {
    return [
      [t('legalNameLabel'), or(draft.company.legal_name)],
      [localize(pack?.tax_id?.label, locale) || t('taxIdLabelFallback'), or(draft.company.tax_id)],
    ];
  }

  if (step === 'location') {
    const address = draft.location.address;
    const addressText = [address.line1, address.line2, address.city, address.region, address.postal_code]
      .filter(Boolean)
      .join(', ');
    return [
      [t('countryLabel'), or(countryNameOf(draft.location.country_code, locale))],
      [t('addressLine1Label'), or(addressText)],
      [t('phoneLabel'), or(draft.location.phone?.international_phone_number || draft.location.phone?.phone_number)],
      [t('websiteLabel'), or(draft.location.website)],
    ];
  }

  if (step === 'activity') {
    const isic = findIsicEntry(draft.activity.isic_code);
    const legalForm = (pack?.legal_forms || []).find((form) => form.code === draft.activity.legal_form);
    return [
      [t('isicLabel'), isic ? `${isic.code} · ${String(locale).startsWith('es') ? isic.es : isic.en}` : empty],
      [t('legalFormLabel'), legalForm ? localize(legalForm.label, locale) : empty],
      [t('incorporatedOnLabel'), or(draft.activity.incorporated_on)],
      [t('sizeLabel'), draft.activity.size ? optionLabel(SIZE_OPTIONS, draft.activity.size) : empty],
    ];
  }

  if (step === 'representative') {
    const representative = draft.representative;
    const volume = volumeOptionsFor({ currency: pack?.currency_code || 'USD', locale, t }).find(
      (option) => option.code === representative.monthly_volume,
    );
    const documentType = documentTypesFor(draft.location.country_code).find(
      (option) => option.code === representative.document_type,
    );
    return [
      [t('stepRepresentative'), or([representative.first_name, representative.last_name].filter(Boolean).join(' '))],
      [
        t('documentNumberLabel'),
        representative.document_number
          ? `${documentType ? t(documentType.copyKey) : representative.document_type} ${representative.document_number}`
          : empty,
      ],
      [t('roleLabel'), or(representative.role)],
      [
        t('fundsOriginLabel'),
        representative.funds_origin ? optionLabel(FUNDS_ORIGIN_OPTIONS, representative.funds_origin) : empty,
      ],
      [t('monthlyVolumeLabel'), volume ? volume.label : empty],
    ];
  }

  if (step === 'owners') {
    if (!draft.owners.length) {
      return [[t('stepOwners'), empty]];
    }

    return [
      ...draft.owners.map((owner, index) => [
        t('ownerLabel', { number: index + 1 }),
        `${[owner.first_name, owner.last_name].filter(Boolean).join(' ') || empty} · ${owner.percentage || 0}%`,
      ]),
      [t('ownersTotalLabel', { total: ownersTotal(draft.owners) }), ''],
    ];
  }

  return (pack?.documents || []).map((document) => {
    const uploaded = draft.documents.find((item) => item.kind === document.kind);
    return [localize(document.label, locale), uploaded ? uploaded.file_name || t('documentUploadedLabel') : empty];
  });
};

export const KybReviewStep = ({ draft, pack, locale, t, statuses, preview, onGoTo, brand }) => {
  const visual = levelVisual(preview.level);
  const LevelIcon = visual.Icon;
  const levelCopy = LEVEL_COPY[preview.level];

  return (
    <FieldStack>
      <LevelCard $bg={visual.bg} $border={visual.border} aria-live="polite">
        <LevelIcon sx={{ color: visual.color, fontSize: 28 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: '0.75rem',
              fontWeight: 500,
              color: THEME_COLORS.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            {t('reviewLevelTitle')}
          </div>
          <div style={{ fontSize: '0.95rem', fontWeight: 650, color: visual.color, marginTop: 2 }}>{t(levelCopy.title)}</div>
          <div style={{ fontSize: '0.85rem', color: THEME_COLORS.textBody, marginTop: 4 }}>{t(levelCopy.description)}</div>

          {preview.basicMissing.length > 0 && (
            <>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, marginTop: 12 }}>{t('reviewMissingBasicTitle')}</div>
              <KybMissingList items={preview.basicMissing} t={t} onGoTo={onGoTo} />
            </>
          )}
          {preview.verifiedMissing.length > 0 ? (
            <>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, marginTop: 12 }}>{t('reviewMissingTitle')}</div>
              <KybMissingList items={preview.verifiedMissing} t={t} onGoTo={onGoTo} />
            </>
          ) : (
            <div style={{ fontSize: '0.78rem', marginTop: 10, color: THEME_COLORS.textSecondary }}>
              {t('reviewNothingMissing')}
            </div>
          )}
        </div>
      </LevelCard>

      {STEP_KEYS.map((step) => (
        <Section key={step} aria-label={t(STEP_COPY_KEYS[step])}>
          <SectionHead>
            {statusIcon(statuses[step], brand)}
            <span>{t(STEP_COPY_KEYS[step])}</span>
            <span style={{ fontSize: '0.74rem', fontWeight: 500, color: THEME_COLORS.textMuted }}>
              {t(
                statuses[step] === STEP_STATUS.done
                  ? 'stepStatusDone'
                  : statuses[step] === STEP_STATUS.skipped
                    ? 'stepStatusSkipped'
                    : 'stepStatusPending',
              )}
            </span>
            <Button
              size="small"
              onClick={() => onGoTo(step)}
              sx={{ ml: 'auto', textTransform: 'none', fontWeight: 500, color: brand }}
            >
              {t('reviewEditLabel')}
            </Button>
          </SectionHead>
          <Rows>
            {rowsOf({ step, draft, pack, locale, t }).map(([label, value], index) => (
              <React.Fragment key={`${step}-${index}`}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </React.Fragment>
            ))}
          </Rows>
        </Section>
      ))}
    </FieldStack>
  );
};
