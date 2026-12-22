import React from 'react';
import { Box } from '@mui/material';
import GppGoodOutlinedIcon from '@mui/icons-material/GppGoodOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';

import { AccessMark } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { GUIDED_PHONE } from '@components/shared/guided/VeripassGuidedDialog.component';
import { PeopleButton } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { phoneTextOf } from '@components/user/user-management/shared/people-flow';

import { languageOf } from '../../../../../i18n/locale.js';

import { KybBlock } from '../shared/KybElements.component';
import { findIsicEntry } from '../isic-catalog';
import {
  STEP_KEYS,
  STEP_COPY_KEYS,
  LEVELS,
  dateTextOf,
  localize,
  documentTypesFor,
  documentOf,
  filled,
} from '../kyb-wizard.helpers';
import { countryNameOf } from './KybCompanyStep.component';
import { totalTextOf } from './KybOwnersStep.component';

const OUTCOMES = {
  [LEVELS.verified]: { tone: 'done', glyph: GppGoodOutlinedIcon, title: 'reviewVerifiedTitle', body: 'reviewVerifiedBody' },
  [LEVELS.basic]: { tone: 'warn', glyph: null, title: 'reviewBasicTitle', body: 'reviewBasicBody' },
  [LEVELS.unverified]: { tone: 'warn', glyph: null, title: 'reviewUnverifiedTitle', body: 'reviewUnverifiedBody' },
};

/** What is missing, as the lines of the review name it: a document by its own name, the rest by its check. */
export const missingTextOf = ({ item, pack, locale, t }) => {
  if (item.code === 'owners_present') {
    return t('missingOwners', { threshold: pack?.ubo_threshold_percent ?? 25 });
  }

  if (item.code === 'formal_business') {
    return t('missingFormal');
  }

  const document = (pack?.documents || []).find((entry) => `document_${entry.kind}` === item.code);

  return document ? localize(document.label, locale) : t('checks')[item.code] || item.code;
};

const rowsOf = ({ step, draft, pack, locale, t, skippedSteps }) => {
  const empty = t('reviewEmptyValue');
  const or = (value) => value || empty;

  if (step === 'company') {
    return [
      [t('legalNameLabel'), or(draft.company.legal_name)],
      [localize(pack?.tax_id?.label, locale) || t('taxIdLabelFallback'), or(draft.company.tax_id)],
      [t('countryLabel'), or(countryNameOf(draft.location.country_code, locale))],
    ];
  }

  if (step === 'location') {
    const address = draft.location.address;
    return [
      [t('reviewAddressLabel'), or([address.line1, address.line2].filter(Boolean).join(', '))],
      [t('cityLabel'), or([address.city, address.region].filter(Boolean).join(', '))],
      [t('reviewPhoneLabel'), or(phoneTextOf(draft.location.phone))],
      ...(filled(draft.location.website) ? [[t('websiteLabel'), draft.location.website]] : []),
    ];
  }

  if (step === 'activity') {
    const isic = findIsicEntry(draft.activity.isic_code);
    const legalForm = (pack?.legal_forms || []).find((form) => form.code === draft.activity.legal_form);
    return [
      [t('reviewActivityLabel'), isic ? `${isic.code} ${isic[languageOf(locale)] || isic.en}` : empty],
      [t('legalFormLabel'), legalForm ? localize(legalForm.label, locale) : empty],
      [t('reviewIncorporatedLabel'), or(draft.activity.incorporated_on && dateTextOf(draft.activity.incorporated_on, locale))],
    ];
  }

  if (step === 'representative') {
    const representative = draft.representative;
    const documentType = documentTypesFor(draft.location.country_code).find(
      (option) => option.code === representative.document_type,
    );
    return [
      [t('reviewNameLabel'), or([representative.first_name, representative.last_name].filter(Boolean).join(' '))],
      [
        t('reviewDocumentLabel'),
        representative.document_number
          ? `${documentType ? t(documentType.copyKey) : representative.document_type} ${representative.document_number}`.trim()
          : empty,
      ],
      [t('reviewRoleLabel'), or(representative.role)],
    ];
  }

  if (step === 'owners') {
    if (!draft.owners.length) {
      return [[empty, skippedSteps.has('owners') ? t('reviewLaterValue') : '']];
    }

    return draft.owners.map((owner, index) => [
      [owner.first_name, owner.last_name].filter(Boolean).join(' ') || t('ownerLabel', { number: index + 1 }),
      `${totalTextOf(Number(owner.percentage) || 0, locale)} %`,
    ]);
  }

  const asked = pack?.documents || [];
  const count = asked.filter((document) => documentOf(draft, document.kind)).length;

  return [[t('reviewUploadedLabel'), t('reviewUploadedCount', { count, total: asked.length })]];
};

export const KybReviewStep = ({ draft, pack, locale, t, preview, onGoTo, look, skippedSteps }) => {
  const { colors } = look;
  const outcome = OUTCOMES[preview.level] || OUTCOMES[LEVELS.unverified];
  const missing = preview.level === LEVELS.unverified ? preview.basicMissing : preview.verifiedMissing;
  const lines = [...new Set(missing.map((item) => missingTextOf({ item, pack, locale, t })))];

  return (
    <>
      <Box
        component="section"
        aria-live="polite"
        className="veripass-d-flex veripass-flex-column"
        sx={{ gap: '10px', padding: '14px', border: `1px solid ${colors.hair}`, borderRadius: '10px' }}
      >
        <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '12px' }}>
          <AccessMark tone={outcome.tone} glyph={outcome.glyph} />
          <Box sx={{ minWidth: 0 }}>
            <Box component="h2" sx={{ margin: 0, fontSize: 16, lineHeight: '22px', fontWeight: 700, color: colors.ink }}>
              {t(outcome.title)}
            </Box>
            <Box component="p" sx={{ margin: '2px 0 0', fontSize: 13, lineHeight: '18px', color: colors.soft }}>
              {t(outcome.body)}
            </Box>
          </Box>
        </Box>
        {lines.length > 0 && (
          <Box
            component="ul"
            className="veripass-d-flex veripass-flex-column"
            sx={{ listStyle: 'none', margin: 0, padding: '0 0 0 60px', gap: '4px', [GUIDED_PHONE]: { paddingLeft: 0 } }}
          >
            {lines.map((line) => (
              <Box
                key={line}
                component="li"
                className="veripass-d-flex veripass-align-items-center"
                sx={{ gap: '8px', fontSize: 14, lineHeight: '20px', color: colors.ink }}
              >
                <ScheduleOutlinedIcon aria-hidden="true" sx={{ fontSize: 15, color: colors.soft, flex: 'none' }} />
                {line}
              </Box>
            ))}
          </Box>
        )}
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
          gap: '10px',
          [GUIDED_PHONE]: { gridTemplateColumns: 'minmax(0, 1fr)' },
        }}
      >
        {STEP_KEYS.map((step) => (
          <KybBlock
            key={step}
            as="section"
            colors={colors}
            sx={{ gap: '8px', padding: '10px 14px 14px' }}
            aria-label={t(STEP_COPY_KEYS[step])}
          >
            <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '10px' }}>
              <Box
                component="h2"
                sx={{ flex: 1, margin: 0, fontSize: 14, lineHeight: '20px', fontWeight: 700, color: colors.ink }}
              >
                {t(STEP_COPY_KEYS[step])}
              </Box>
              <PeopleButton
                kind="quiet"
                colors={colors}
                aria-label={t('reviewEditOf', { step: t(STEP_COPY_KEYS[step]) })}
                onClick={() => onGoTo(step)}
                sx={{ height: 28, padding: '0 8px', marginRight: '-8px' }}
              >
                {t('reviewEditLabel')}
              </PeopleButton>
            </Box>
            <Box component="dl" className="veripass-d-flex veripass-flex-column" sx={{ margin: 0, gap: '4px' }}>
              {rowsOf({ step, draft, pack, locale, t, skippedSteps }).map(([label, value], index) => (
                <Box
                  key={`${step}-${index}`}
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 42%) minmax(0, 1fr)',
                    gap: '12px',
                    fontSize: 14,
                    lineHeight: '20px',
                  }}
                >
                  <Box component="dt" sx={{ fontWeight: 400, color: colors.soft, overflowWrap: 'anywhere' }}>
                    {label}
                  </Box>
                  <Box component="dd" sx={{ margin: 0, color: colors.ink, overflowWrap: 'anywhere' }}>
                    {value}
                  </Box>
                </Box>
              ))}
            </Box>
          </KybBlock>
        ))}
      </Box>
    </>
  );
};
