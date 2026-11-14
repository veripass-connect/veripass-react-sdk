import React from 'react';
import styled, { keyframes } from 'styled-components';
import { LockOutlined, AllInclusiveOutlined, EditNoteOutlined } from '@mui/icons-material';
import { Button } from '@mui/material';
import { THEME_COLORS } from '@constants/theme';
import { VeripassActionButton } from '@components/shared/buttons/VeripassActionButton.component';
import { KybVeripassMark } from './KybVeripassMark.component';
import { localize } from '../kyb-wizard.helpers';
import { countryNameOf } from '../steps/KybCompanyStep.component';

const NAVY = THEME_COLORS.veripassBrand;
const CORAL = '#f67676';

const ripple = keyframes`
  0% { transform: scale(0.6); opacity: 0.55; }
  100% { transform: scale(1.9); opacity: 0; }
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const pop = keyframes`
  0% { transform: scale(0.4); opacity: 0; }
  60% { transform: scale(1.08); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
`;

const draw = keyframes`
  to { stroke-dashoffset: 0; }
`;

const rise = keyframes`
  from { transform: translateY(8px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
`;

const Root = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 0;

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation: none !important;
    }
  }
`;

const Seal = styled.div`
  position: relative;
  width: 112px;
  height: 112px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 14px;
`;

const Ripple = styled.span`
  position: absolute;
  inset: 16px;
  border-radius: 50%;
  border: 1.5px solid ${NAVY};
  opacity: 0;
  animation: ${ripple} 1.8s ease-out ${(props) => props.$delay}s 2 both;
`;

const DashedRing = styled.svg`
  position: absolute;
  inset: 0;
  animation: ${spin} 24s linear infinite;
`;

const Core = styled.div`
  position: relative;
  width: 76px;
  height: 76px;
  border-radius: 50%;
  background: ${NAVY};
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10px 28px ${NAVY}40;
  animation: ${pop} 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
`;

const Check = styled.path`
  stroke-dasharray: 40;
  stroke-dashoffset: 40;
  animation: ${draw} 0.5s ease-out 0.45s forwards;
`;

const Eyebrow = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: ${NAVY}0d;
  color: ${NAVY};
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  animation: ${rise} 0.4s ease-out 0.5s both;
`;

const Actions = styled.div`
  width: 100%;
  max-width: 460px;
  margin-top: 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  animation: ${rise} 0.45s ease-out 1.05s both;
`;

const Title = styled.h3`
  margin: 10px 0 0;
  font-size: 1.35rem;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: ${THEME_COLORS.textStrong};
  outline: none;
  animation: ${rise} 0.4s ease-out 0.6s both;
`;

const Body = styled.p`
  margin: 6px 0 0;
  max-width: 420px;
  font-size: 0.82rem;
  line-height: 1.5;
  color: ${THEME_COLORS.textSecondary};
  animation: ${rise} 0.4s ease-out 0.7s both;
`;

const Credential = styled.dl`
  width: 100%;
  max-width: 460px;
  margin: 18px 0 0;
  padding: 16px 18px;
  border-radius: 12px;
  border: 1px solid ${THEME_COLORS.borderLight};
  background: #ffffff;
  box-shadow: 0 8px 24px rgba(16, 28, 66, 0.06);
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px 16px;
  text-align: left;
  overflow: hidden;
  animation: ${rise} 0.45s ease-out 0.8s both;
`;

const CredentialTitle = styled.span`
  grid-column: 1 / -1;
  margin-bottom: 2px;
  font-size: 0.66rem;
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: ${THEME_COLORS.textMuted};
`;

const Term = styled.dt`
  font-size: 0.74rem;
  color: ${THEME_COLORS.textSecondary};
`;

const Detail = styled.dd`
  margin: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 0.8rem;
  font-weight: 500;
  color: ${THEME_COLORS.textStrong};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Benefits = styled.ul`
  list-style: none;
  margin: 18px 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 18px;
  animation: ${rise} 0.45s ease-out 0.95s both;
`;

const Benefit = styled.li`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.74rem;
  color: ${THEME_COLORS.textSecondary};

  & > svg {
    font-size: 15px;
    color: ${NAVY};
  }
`;

/**
 * The verified result: a seal in Veripass's color, the credential (company, tax id, country, date) and what it unlocks.
 * Motion plays once on arrival and stops when the person asks for less motion.
 */
export const KybVerifiedCelebration = ({ t, draft, pack, locale, titleRef, action, onClose, theme }) => {
  const countryCode = draft.location.country_code;
  const taxIdLabel = pack?.tax_id?.type || localize(pack?.tax_id?.label, locale) || t('verifiedTaxIdLabel');
  const today = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  return (
    <Root>
      <Seal aria-hidden="true">
        <Ripple $delay={0.5} />
        <Ripple $delay={1.1} />
        <DashedRing viewBox="0 0 112 112" width="112" height="112">
          <circle cx="56" cy="56" r="52" fill="none" stroke={NAVY} strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="2 6" />
        </DashedRing>
        <Core>
          <svg width="40" height="40" viewBox="0 0 40 40">
            <Check
              d="M11 21 L17.5 27.5 L29.5 14"
              fill="none"
              stroke={CORAL}
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Core>
      </Seal>

      <Eyebrow>
        {t('verifiedEyebrow')}
        <KybVeripassMark height={12} wordmarkColor={NAVY} />
      </Eyebrow>
      <Title ref={titleRef} tabIndex={-1}>
        {t('verifiedTitle')}
      </Title>
      <Body>{t('verifiedBody')}</Body>

      <Credential aria-label={t('verifiedCredentialLabel')}>
        <CredentialTitle>{t('verifiedCredentialLabel')}</CredentialTitle>
        <Term>{t('verifiedCompanyLabel')}</Term>
        <Detail>{draft.company.legal_name}</Detail>
        {draft.company.tax_id && (
          <>
            <Term>{taxIdLabel}</Term>
            <Detail>{draft.company.tax_id}</Detail>
          </>
        )}
        {countryCode && (
          <>
            <Term>{t('verifiedCountryLabel')}</Term>
            <Detail>
              <img
                src={`https://flagcdn.com/w20/${countryCode.toLowerCase()}.png`}
                width="18"
                height="12"
                alt=""
                style={{ borderRadius: 2 }}
              />
              {countryNameOf(countryCode, locale)}
            </Detail>
          </>
        )}
        <Term>{t('verifiedDateLabel')}</Term>
        <Detail>{today}</Detail>
      </Credential>

      <Benefits>
        <Benefit>
          <AllInclusiveOutlined />
          {t('verifiedBenefitLimits')}
        </Benefit>
        <Benefit>
          <LockOutlined />
          {t('verifiedBenefitPrivate')}
        </Benefit>
        <Benefit>
          <EditNoteOutlined />
          {t('verifiedBenefitUpdate')}
        </Benefit>
      </Benefits>

      <Actions>
        <VeripassActionButton
          customTheme={theme}
          variant="contained"
          disableElevation
          fullWidth
          onClick={action?.onClick || onClose}
          sx={{ py: 1, fontSize: '0.84rem', fontWeight: 500, textTransform: 'none', borderRadius: '10px' }}
        >
          {action?.label || t('resultDoneLabel')}
        </VeripassActionButton>
        {action && onClose && (
          <Button onClick={onClose} sx={{ color: THEME_COLORS.textSecondary }}>
            {t('closeLabel')}
          </Button>
        )}
      </Actions>
    </Root>
  );
};
