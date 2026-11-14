import styled, { keyframes } from 'styled-components';
import { THEME_COLORS } from '@constants/theme';

export const FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const brandOf = (theme) => theme?.brandPrimary || THEME_COLORS.brandPrimary;

const float = keyframes`
  0%, 100% { transform: translateY(0) rotate(-8deg); }
  50% { transform: translateY(-6px) rotate(-6deg); }
`;

export const WizardShell = styled.section`
  font-family: ${FONT_FAMILY};
  color: ${THEME_COLORS.textPrimary};
  display: grid;
  grid-template-columns: ${(props) => (props.$compact ? '1fr' : '260px minmax(0, 1fr)')};
  width: 100%;
  height: ${(props) => (props.$dialog ? '100%' : 'auto')};
  min-height: ${(props) => (props.$dialog ? '0' : '560px')};
  grid-template-rows: ${(props) => (props.$dialog ? 'minmax(0, 1fr)' : 'auto')};
  overflow: hidden;

  .MuiInputBase-root,
  .MuiInputLabel-root,
  .MuiAutocomplete-option {
    font-size: 0.84rem;
  }

  .MuiFormHelperText-root {
    font-size: 0.72rem;
  }

  @media (max-width: 860px) {
    grid-template-columns: 1fr;
  }
`;

/** The brand side panel: the waitlist banners' language (brand surface, soft rings, a floating card). */
export const Rail = styled.aside`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-height: 0;
  padding: 24px 20px 16px;
  overflow: clip;
  isolation: isolate;
  color: #ffffff;
  background: ${(props) => props.$brand};

  &::before,
  &::after {
    content: '';
    position: absolute;
    z-index: -1;
    border: 1px solid rgba(255, 255, 255, 0.22);
    border-radius: 50%;
  }

  &::before {
    right: -90px;
    bottom: -110px;
    width: 300px;
    height: 300px;
  }

  &::after {
    right: -30px;
    bottom: -50px;
    width: 180px;
    height: 180px;
  }

  @media (max-width: 860px) {
    display: none;
  }
`;

export const RailEyebrow = styled.span`
  display: inline-flex;
  align-self: flex-start;
  margin-bottom: 4px;
`;

export const RailTitle = styled.h2`
  margin: 10px 0 0;
  font-size: 1.2rem;
  font-weight: 600;
  letter-spacing: -0.015em;
  line-height: 1.25;
  color: #ffffff;
`;

export const RailSubtitle = styled.p`
  margin: 6px 0 0;
  font-size: 0.76rem;
  line-height: 1.45;
  color: rgba(255, 255, 255, 0.74);
`;

export const RailArt = styled.div`
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  padding: 0 8px 4px 0;

  & > svg {
    animation: ${float} 6s ease-in-out infinite;
    filter: drop-shadow(0 14px 26px rgba(0, 0, 0, 0.28));
  }

  @media (prefers-reduced-motion: reduce) {
    & > svg {
      animation: none;
      transform: rotate(-8deg);
    }
  }
`;

export const StepListRoot = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

export const StepButton = styled.button`
  all: unset;
  box-sizing: border-box;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.8rem;
  white-space: nowrap;
  font-weight: 500;
  color: ${(props) => (props.$active ? '#ffffff' : 'rgba(255, 255, 255, 0.72)')};
  background: ${(props) => (props.$active ? 'rgba(255, 255, 255, 0.14)' : 'transparent')};
  transition: background 0.15s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
  }

  &:focus-visible {
    outline: 2px solid rgba(255, 255, 255, 0.8);
    outline-offset: 2px;
  }
`;

export const StepStatusText = styled.span`
  margin-left: auto;
  font-size: 0.66rem;
  font-weight: 400;
  color: rgba(255, 255, 255, 0.55);
`;

export const MobileProgress = styled.header`
  display: none;
  margin-bottom: 16px;

  @media (max-width: 860px) {
    display: block;
  }
`;

export const MobileProgressTrack = styled.div`
  display: flex;
  gap: 4px;
  margin-top: 8px;
`;

export const MobileProgressSegment = styled.span`
  flex: 1;
  height: 4px;
  border-radius: 4px;
  background: ${(props) => props.$color};
`;

export const Panel = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  height: ${(props) => (props.$dialog ? '100%' : 'auto')};
`;

export const PanelBody = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: ${(props) => (props.$dialog ? 'auto' : 'visible')};
  padding: 28px 32px 20px;

  @media (max-width: 600px) {
    padding: 18px 16px 16px;
  }
`;

export const StepHeader = styled.header`
  margin-bottom: 20px;
`;

export const StepEyebrow = styled.span`
  display: block;
  margin-bottom: 4px;
  font-size: 0.68rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${THEME_COLORS.textMuted};
`;

export const StepTitle = styled.h3`
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.3;
  color: ${THEME_COLORS.textStrong};
  outline: none;
`;

export const StepSubtitle = styled.p`
  margin: 4px 0 0;
  font-size: 0.78rem;
  line-height: 1.45;
  color: ${THEME_COLORS.textSecondary};
`;

export const FieldStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
`;

export const FieldRow = styled.div`
  display: grid;
  grid-template-columns: ${(props) => props.$columns || '1fr 1fr'};
  gap: 12px;

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
  }
`;

export const FieldRoot = styled.div`
  min-width: 0;
`;

export const HelpTrigger = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  margin-top: 1px;
  border-radius: 50%;
  cursor: ${(props) => (props.$interactive ? 'help' : 'default')};
  color: ${THEME_COLORS.textMuted};

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 1px;
  }
`;

export const WhyText = styled.p`
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 4px 2px 0;
  font-size: 0.72rem;
  line-height: 1.4;
  color: ${THEME_COLORS.textSecondary};
`;

export const SectionLabel = styled.h4`
  margin: 4px 0 0;
  font-size: 0.82rem;
  font-weight: 650;
  color: ${THEME_COLORS.textStrong};
`;

export const Notice = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 0.74rem;
  line-height: 1.45;
  color: ${THEME_COLORS.textBody};
  background: ${THEME_COLORS.surfaceLight};
  border: 1px solid ${THEME_COLORS.borderLight};

  & > svg {
    color: ${THEME_COLORS.textSecondary};
  }
`;

export const Footer = styled.footer`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  padding: 12px 32px;
  border-top: 1px solid ${THEME_COLORS.borderLight};
  background: #ffffff;
  flex-wrap: wrap;

  @media (max-width: 600px) {
    padding: 10px 16px;
  }
`;

export const FooterSpacer = styled.span`
  flex: 1;
`;

export const SaveState = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.72rem;
  color: ${(props) => (props.$error ? THEME_COLORS.warningDark : THEME_COLORS.textMuted)};
`;

export const Card = styled.div`
  border: 1px solid ${THEME_COLORS.borderMuted};
  border-radius: 12px;
  padding: 16px;
  background: #ffffff;
`;

export const CenterState = styled.div`
  flex: 1;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 14px;
  padding: 56px 16px;
  min-height: 320px;
`;

/** Lays out Link Loom's selectors (built on Bootstrap `row`/`col-*`) with or without Bootstrap in the host. */
export const SelectorFrame = styled.div`
  & > section.row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin: 0;
  }

  & > section.row > article {
    flex: 1 1 0;
    min-width: 0;
    width: auto;
    max-width: none;
    padding: 0;
    margin: 0;
  }

  .w-100,
  .MuiAutocomplete-root,
  .MuiFormControl-root {
    width: 100%;
  }

  /* Link Loom's selectors ship their own MUI instance: match the wizard's compact inputs (36px). */
  .MuiAutocomplete-root .MuiOutlinedInput-root {
    padding: 0 39px 0 10px;
    min-height: 36px;
  }

  .MuiAutocomplete-root .MuiOutlinedInput-root .MuiAutocomplete-input {
    padding: 8px 4px;
  }

  .MuiInputLabel-root:not(.MuiInputLabel-shrink) {
    transform: translate(14px, 9px) scale(1);
  }

  ${(props) =>
    props.$error
      ? `
    .MuiOutlinedInput-notchedOutline { border-color: #d32f2f !important; }
    .MuiInputLabel-root { color: #d32f2f !important; }
  `
      : ''}

  @media (max-width: 560px) {
    & > section.row > article {
      flex-basis: 100%;
    }
  }
`;
