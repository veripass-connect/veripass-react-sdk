import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, CircularProgress, Dialog, DialogContent, IconButton, useMediaQuery } from '@mui/material';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CloseOutlined, CheckOutlined, CloudOffOutlined, StorefrontOutlined, ChevronRightOutlined } from '@mui/icons-material';
import { THEME_COLORS } from '@constants/theme';
import IdentityVerificationService from '@services/identity/identity-verification/identity-verification.service';
import { VeripassActionButton } from '@components/shared/buttons/VeripassActionButton.component';
import { mergeKybCopy, createKybTranslator } from './kyb-wizard.copy';
import {
  NAMESPACE,
  ACTIONS,
  VERIFICATION_EVENTS,
  ALL_STEPS,
  STEP_KEYS,
  STEP_COPY_KEYS,
  STEP_STATUS,
  LEVELS,
  nameOf,
  packOf,
  draftFromCase,
  emptyDraft,
  payloadOfStep,
  previewLevel,
  statusOfStep,
  stepOfCheck,
  dispatchVerificationEvent,
} from './kyb-wizard.helpers';
import {
  brandOf,
  FONT_FAMILY,
  WizardShell,
  RailEyebrow,
  RailTitle,
  RailSubtitle,
  RailArt,
  PanelBody,
  StepEyebrow,
  Rail,
  MobileProgress,
  MobileProgressTrack,
  MobileProgressSegment,
  Panel,
  StepHeader,
  StepTitle,
  StepSubtitle,
  Notice,
  Footer,
  FooterSpacer,
  SaveState,
  CenterState,
} from './kyb-wizard.styles';
import { KybStepArt } from './shared/KybStepArt.component';
import { KybRailArt } from './shared/KybRailArt.component';
import { KybVeripassMark } from './shared/KybVeripassMark.component';
import { KybVerifiedCelebration } from './shared/KybVerifiedCelebration.component';
import { KybStepList } from './shared/KybStepList.component';
import { KybCompanyStep } from './steps/KybCompanyStep.component';
import { KybLocationStep } from './steps/KybLocationStep.component';
import { KybActivityStep } from './steps/KybActivityStep.component';
import { KybRepresentativeStep } from './steps/KybRepresentativeStep.component';
import { KybOwnersStep } from './steps/KybOwnersStep.component';
import { KybDocumentsStep } from './steps/KybDocumentsStep.component';
import { KybReviewStep, KybMissingList, LevelCard, levelVisual, LEVEL_COPY } from './steps/KybReviewStep.component';

import '@styles/fonts.css';
import '@styles/styles.css';

const STEP_COMPONENTS = {
  company: KybCompanyStep,
  location: KybLocationStep,
  activity: KybActivityStep,
  representative: KybRepresentativeStep,
  owners: KybOwnersStep,
  documents: KybDocumentsStep,
  review: KybReviewStep,
};

// The country (location) is written before the company so Veripass types the tax id with the right pack.
const SAVE_ORDER = ['location', 'company', 'activity', 'representative', 'owners', 'documents'];

const SMALL = { defaultProps: { size: 'small' } };

/** Every input of the wizard is compact, including the ones of Link Loom's selectors (they take no size prop). */
const compactInputsTheme = (outerTheme) =>
  createTheme(outerTheme && outerTheme.palette ? outerTheme : {}, {
    components: {
      MuiTextField: SMALL,
      MuiAutocomplete: SMALL,
      MuiFormControl: SMALL,
      MuiButton: {
        defaultProps: { size: 'small', disableElevation: true },
        styleOverrides: { root: { textTransform: 'none', fontWeight: 500, fontSize: '0.8rem', borderRadius: 8 } },
      },
    },
  });

const isEnvelopeOk = (envelope) =>
  Boolean(envelope) && envelope.success !== false && envelope.result !== undefined && envelope.result !== null;

const isTouchDevice = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)')?.matches;

/**
 * Business verification (KYB) wizard. The business enters its data step by step (any step can be skipped), every
 * change is saved automatically, and on submit Veripass decides the level: `unverified`, `basic` (registered, not
 * verified) or `verified`. Works as a page (`mode="page"`) or a dialog (`mode="dialog"`).
 */
export const VeripassKybWizard = ({
  organizationId,
  organization = null,
  user = null,
  mode = 'page',
  open = true,
  onClose,
  onEvent,
  locale = 'en',
  defaultCountryCode = '',
  initialStep = '',
  autosaveDelay = 900,
  services = {},
  apiKey = '',
  environment,
  ui = {},
}) => {
  // Models
  const copy = useMemo(() => mergeKybCopy(ui.copy), [ui.copy]);
  const t = useMemo(() => createKybTranslator(copy), [copy]);
  const brand = brandOf(ui.theme);
  const size = 'small';
  const isDialog = mode === 'dialog';
  const isPhone = useMediaQuery('(max-width: 600px)');
  const verificationService = useMemo(
    () =>
      services.verification ||
      new IdentityVerificationService({ apiKey, settings: { session: true, ...(environment ? { environment } : {}) } }),
    [services.verification, apiKey, environment],
  );

  // UI States
  const [loadState, setLoadState] = useState('loading');
  const [packs, setPacks] = useState([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [currentStep, setCurrentStep] = useState('company');
  const [skippedSteps, setSkippedSteps] = useState(() => new Set());
  const [touched, setTouched] = useState(() => new Set());
  const [errorSteps, setErrorSteps] = useState(() => new Set());
  const [saveState, setSaveState] = useState('idle');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState(null);
  const [caseLevel, setCaseLevel] = useState(LEVELS.unverified);

  // Refs
  const draftRef = useRef(draft);
  const dirtyStepsRef = useRef(new Set());
  const saveChainRef = useRef(Promise.resolve());
  const autosaveTimerRef = useRef(null);
  const panelRef = useRef(null);
  const titleRef = useRef(null);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  const emit = useCallback((action, payload) => {
    onEventRef.current?.({ action, namespace: NAMESPACE, payload });
  }, []);

  // Derived
  const pack = packOf(packs, draft.location.country_code);
  const preview = useMemo(() => previewLevel({ draft, pack }), [draft, pack]);
  const statuses = useMemo(
    () => Object.fromEntries(ALL_STEPS.map((step) => [step, statusOfStep({ step, missing: preview.missing, skippedSteps })])),
    [preview, skippedSteps],
  );
  const hasAllDocuments = !preview.missing.documents.length && Boolean(pack);
  const stepIndex = ALL_STEPS.indexOf(currentStep);

  // ----------------------------------------------------------------------------------------------------------------
  // Load and resume
  // ----------------------------------------------------------------------------------------------------------------

  const load = useCallback(async () => {
    setLoadState('loading');

    const [packsResponse, caseResponse] = await Promise.all([
      verificationService.getCountryPacks(),
      verificationService.getCurrent({ organizationId }),
    ]);

    if (!isEnvelopeOk(packsResponse) || !isEnvelopeOk(caseResponse)) {
      setLoadState('error');
      return;
    }

    const verificationCase = caseResponse.result;
    const loadedDraft = draftFromCase({ verificationCase, organization, user });
    if (!loadedDraft.location.country_code && defaultCountryCode) {
      loadedDraft.location.country_code = String(defaultCountryCode).toUpperCase();
      dirtyStepsRef.current.add('location');
    }

    const loadedPacks = Array.isArray(packsResponse.result) ? packsResponse.result : packsResponse.result?.items || [];
    const loadedSkipped = new Set(
      Object.entries(verificationCase.steps || {})
        .filter(([, status]) => status === STEP_STATUS.skipped)
        .map(([step]) => step),
    );
    const loadedPreview = previewLevel({ draft: loadedDraft, pack: packOf(loadedPacks, loadedDraft.location.country_code) });
    const resumeStep =
      (ALL_STEPS.includes(initialStep) && initialStep) ||
      STEP_KEYS.find((step) => loadedPreview.missing[step].length && !loadedSkipped.has(step)) ||
      'review';

    setPacks(loadedPacks);
    setDraft(loadedDraft);
    draftRef.current = loadedDraft;
    setSkippedSteps(loadedSkipped);
    setCaseLevel(nameOf(verificationCase.level, LEVELS.unverified));
    setCurrentStep(resumeStep);
    setLoadState('ready');
    emit(ACTIONS.LOADED, {
      organization_id: organizationId,
      step: resumeStep,
      level: nameOf(verificationCase.level, LEVELS.unverified),
    });
  }, [verificationService, organizationId, organization, user, defaultCountryCode, initialStep, emit]);

  useEffect(() => {
    if (!organizationId || (isDialog && !open)) {
      return;
    }

    load();
  }, [organizationId, isDialog, open]);

  // ----------------------------------------------------------------------------------------------------------------
  // Autosave
  // ----------------------------------------------------------------------------------------------------------------

  const saveStepNow = useCallback(
    (step, skipped = false) => {
      saveChainRef.current = saveChainRef.current.then(async () => {
        setSaveState('saving');
        const response = await verificationService.saveStep({
          organizationId,
          step,
          data: payloadOfStep(step, draftRef.current),
          skipped,
        });

        if (!isEnvelopeOk(response)) {
          dirtyStepsRef.current.add(step);
          setSaveState('error');
          return;
        }

        setCaseLevel(nameOf(response.result.level, LEVELS.unverified));
        setSaveState('saved');
        emit(skipped ? ACTIONS.STEP_SKIPPED : ACTIONS.STEP_SAVED, { organization_id: organizationId, step });
      });

      return saveChainRef.current;
    },
    [verificationService, organizationId, emit],
  );

  const flushSaves = useCallback(() => {
    clearTimeout(autosaveTimerRef.current);
    const steps = SAVE_ORDER.filter((step) => dirtyStepsRef.current.has(step));
    dirtyStepsRef.current.clear();
    steps.forEach((step) => saveStepNow(step));

    return saveChainRef.current;
  }, [saveStepNow]);

  useEffect(() => {
    if (loadState !== 'ready' || !dirtyStepsRef.current.size) {
      return undefined;
    }

    clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(flushSaves, autosaveDelay);

    return () => clearTimeout(autosaveTimerRef.current);
  }, [draft, loadState, autosaveDelay, flushSaves]);

  const update = useCallback((step, patch) => {
    const previous = draftRef.current;
    const next = { ...previous, [step]: Array.isArray(patch) ? patch : { ...previous[step], ...patch } };
    draftRef.current = next;
    setDraft(next);

    dirtyStepsRef.current.add(step);
    if (step === 'location' && patch.country_code !== undefined) {
      dirtyStepsRef.current.add('company');
    }

    setSkippedSteps((previous) => {
      if (!previous.has(step)) {
        return previous;
      }
      const next = new Set(previous);
      next.delete(step);
      return next;
    });
  }, []);

  const touch = useCallback((key) => {
    setTouched((previous) => (previous.has(key) ? previous : new Set(previous).add(key)));
  }, []);

  // ----------------------------------------------------------------------------------------------------------------
  // Navigation
  // ----------------------------------------------------------------------------------------------------------------

  const goTo = useCallback(
    (step) => {
      flushSaves();
      setResult(null);
      setSubmitError('');
      setCurrentStep(step);
      emit(ACTIONS.STEP_CHANGED, { organization_id: organizationId, step });
    },
    [flushSaves, emit, organizationId],
  );

  const goNext = () => goTo(ALL_STEPS[Math.min(stepIndex + 1, ALL_STEPS.length - 1)]);
  const goBack = () => goTo(ALL_STEPS[Math.max(stepIndex - 1, 0)]);

  const handleSkip = () => {
    setSkippedSteps((previous) => new Set(previous).add(currentStep));
    dirtyStepsRef.current.delete(currentStep);
    flushSaves();
    saveStepNow(currentStep, true);
    goNext();
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setSubmitError('');
    await flushSaves();

    dispatchVerificationEvent(VERIFICATION_EVENTS.submitted, {
      organization_id: organizationId,
      status: 'submitted',
      level: caseLevel,
      checks: [],
    });
    emit(ACTIONS.SUBMITTED, { organization_id: organizationId, level: caseLevel });

    const response = await verificationService.submit({ organizationId });
    setIsSubmitting(false);

    if (!isEnvelopeOk(response)) {
      setSubmitError(t('submitErrorMessage'));
      return;
    }

    const decision = {
      organization_id: organizationId,
      status: nameOf(response.result.case_status || response.result.status, 'submitted'),
      level: nameOf(response.result.level, LEVELS.unverified),
      checks: response.result.checks || [],
    };

    setCaseLevel(decision.level);
    setResult(decision);
    dispatchVerificationEvent(VERIFICATION_EVENTS.decided, decision);
    emit(ACTIONS.DECIDED, decision);
  };

  const handleContinue = () => {
    if (currentStep === 'review') {
      handleSubmit();
      return;
    }

    if (preview.missing[currentStep]?.length) {
      setErrorSteps((previous) => new Set(previous).add(currentStep));
      requestAnimationFrame(() => panelRef.current?.querySelector('[aria-invalid="true"], [role="alert"]')?.focus?.());
      return;
    }

    goNext();
  };

  const handleClose = async () => {
    await flushSaves();
    emit(ACTIONS.CLOSED, { organization_id: organizationId, level: caseLevel });
    onClose?.();
  };

  const handleUpload = async (kind, file) => {
    const response = await verificationService.uploadDocument({ organizationId, file, kind });
    const fileId = response?.result?.id || response?.result?.file_id;
    if (!isEnvelopeOk(response) || !fileId) {
      return false;
    }

    const uploaded = {
      kind,
      file_id: fileId,
      file_name: response.result.filename || file.name,
      country_code: draftRef.current.location.country_code,
    };
    const sameSlot = (item) => item.kind === kind && item.country_code === uploaded.country_code;
    update('documents', [...draftRef.current.documents.filter((item) => !sameSlot(item)), uploaded]);
    await flushSaves();
    emit(ACTIONS.DOCUMENT_UPLOADED, { organization_id: organizationId, kind, file_id: fileId });

    return true;
  };

  const handleKeyDown = (event) => {
    if (event.defaultPrevented || event.nativeEvent?.defaultPrevented) {
      return;
    }

    const target = event.target;
    const isComboboxOpen = target?.getAttribute?.('aria-expanded') === 'true';

    if (event.key === 'Escape' && !isDialog && onClose && !isComboboxOpen) {
      event.preventDefault();
      handleClose();
      return;
    }

    if (event.key !== 'Enter' || event.shiftKey || isComboboxOpen) {
      return;
    }

    const tagName = target?.tagName;
    if (tagName === 'TEXTAREA' || tagName === 'BUTTON' || tagName === 'A' || target?.type === 'file') {
      return;
    }

    event.preventDefault();
    if (!result && !isSubmitting) {
      handleContinue();
    }
  };

  // Focus the first field of each step (not on touch screens, to keep the keyboard closed).
  useEffect(() => {
    if (loadState !== 'ready') {
      return;
    }

    // Every step starts at its top: the body keeps no scroll from the previous one.
    const body = panelRef.current?.firstElementChild;
    if (body) {
      body.scrollTop = 0;
    }

    if (isTouchDevice()) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      const field = panelRef.current?.querySelector('input:not([type="hidden"]):not([type="file"]):not([disabled]), textarea');
      if (field && currentStep !== 'review') {
        field.focus({ preventScroll: true });
        return;
      }
      titleRef.current?.focus({ preventScroll: true });
    });

    return () => cancelAnimationFrame(frame);
  }, [currentStep, loadState, result]);

  useEffect(() => () => clearTimeout(autosaveTimerRef.current), []);

  // ----------------------------------------------------------------------------------------------------------------
  // Render
  // ----------------------------------------------------------------------------------------------------------------

  const stepProps = {
    draft,
    update,
    pack,
    packs,
    locale,
    t,
    size,
    brand,
    touched,
    touch,
    showErrors: errorSteps.has(currentStep),
    statuses,
    preview,
    onGoTo: goTo,
    onUpload: handleUpload,
  };

  const renderSaveState = () => {
    if (saveState === 'saving') {
      return (
        <SaveState>
          <CircularProgress size={10} sx={{ color: THEME_COLORS.textMuted }} />
          {t('savingLabel')}
        </SaveState>
      );
    }

    if (saveState === 'saved') {
      return (
        <SaveState>
          <CheckOutlined sx={{ fontSize: 14 }} />
          {t('savedLabel')}
        </SaveState>
      );
    }

    if (saveState === 'error') {
      return (
        <SaveState $error>
          <CloudOffOutlined sx={{ fontSize: 14 }} />
          {t('saveErrorLabel')}
        </SaveState>
      );
    }

    return null;
  };

  const unverifiedNotice = !hasAllDocuments && (
    <Notice role="note" style={{ marginBottom: 16 }}>
      <StorefrontOutlined sx={{ fontSize: 18, mt: '1px' }} />
      <span>{t('unverifiedNotice')}</span>
    </Notice>
  );

  const renderMobileProgress = () => (
    <MobileProgress>
      <span style={{ fontSize: '0.74rem', color: THEME_COLORS.textSecondary, fontWeight: 500 }}>
        {t('stepCounter', { current: stepIndex + 1, total: ALL_STEPS.length })} · {t(STEP_COPY_KEYS[currentStep])}
      </span>
      <MobileProgressTrack aria-hidden="true">
        {ALL_STEPS.map((step) => (
          <MobileProgressSegment
            key={step}
            $color={
              step === currentStep
                ? brand
                : statuses[step] === STEP_STATUS.done
                  ? `${brand}66`
                  : statuses[step] === STEP_STATUS.skipped
                    ? THEME_COLORS.borderMuted
                    : THEME_COLORS.surfaceTrack
            }
          />
        ))}
      </MobileProgressTrack>
    </MobileProgress>
  );

  // The verified result takes the whole dialog: the celebration needs no step list.
  const isVerifiedResult = result?.level === LEVELS.verified;

  const renderResult = () => {
    const visual = levelVisual(result.level);
    const failing = result.checks.filter((check) => check.ok === false);
    const titleKey =
      result.level === LEVELS.verified
        ? 'resultVerifiedTitle'
        : result.level === LEVELS.basic
          ? 'resultBasicTitle'
          : 'resultUnverifiedTitle';
    const bodyKey =
      result.level === LEVELS.verified
        ? 'resultVerifiedBody'
        : result.level === LEVELS.basic
          ? 'resultBasicBody'
          : 'resultUnverifiedBody';
    const failingBasic = failing.filter((check) =>
      ['company', 'location', 'activity', 'representative'].includes(stepOfCheck(check)),
    );
    const shownFailing = result.level === LEVELS.unverified && failingBasic.length ? failingBasic : failing;
    const hasActions = result.level !== LEVELS.verified || Boolean(onClose) || isDialog;

    return (
      <>
        <PanelBody $dialog={isDialog}>
          {result.level === LEVELS.verified ? (
            <KybVerifiedCelebration
              t={t}
              draft={draft}
              pack={pack}
              locale={locale}
              titleRef={titleRef}
              theme={ui.theme}
              action={ui.verifiedAction}
              onClose={onClose || isDialog ? handleClose : undefined}
            />
          ) : (
            <>
              <StepHeader>
                <StepTitle ref={titleRef} tabIndex={-1}>
                  {t(titleKey)}
                </StepTitle>
                <StepSubtitle>{t(bodyKey)}</StepSubtitle>
              </StepHeader>

              <LevelCard $bg={visual.bg} $border={visual.border} aria-live="polite">
                <visual.Icon sx={{ color: visual.color, fontSize: 26 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, color: visual.color }}>{t(LEVEL_COPY[result.level].title)}</div>
                  <div style={{ fontSize: '0.85rem', marginTop: 4, color: THEME_COLORS.textBody }}>
                    {t(LEVEL_COPY[result.level].description)}
                  </div>
                  {shownFailing.length > 0 && (
                    <>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, marginTop: 12 }}>{t('resultChecksTitle')}</div>
                      <KybMissingList
                        items={shownFailing.map((check) => ({ code: check.code, step: stepOfCheck(check) }))}
                        t={t}
                        onGoTo={goTo}
                      />
                    </>
                  )}
                </div>
              </LevelCard>
            </>
          )}
        </PanelBody>

        {hasActions && !isVerifiedResult && (
          <Footer>
            <FooterSpacer />
            {result.level === LEVELS.basic && (
              <Button
                onClick={() => goTo('documents')}
                endIcon={<ChevronRightOutlined />}
                sx={{ textTransform: 'none', fontWeight: 500, color: brand }}
              >
                {t('resultRaiseLabel')}
              </Button>
            )}
            {result.level === LEVELS.unverified && shownFailing[0] && (
              <Button
                onClick={() => goTo(stepOfCheck(shownFailing[0]))}
                sx={{ textTransform: 'none', fontWeight: 500, color: brand }}
              >
                {t('resultFixLabel')}
              </Button>
            )}
            {(onClose || isDialog) && (
              <VeripassActionButton
                customTheme={ui.theme}
                variant="contained"
                disableElevation
                onClick={handleClose}
                size="small"
                sx={{ px: 2.5, fontSize: '0.8rem', fontWeight: 500, textTransform: 'none', borderRadius: '8px' }}
              >
                {t('resultDoneLabel')}
              </VeripassActionButton>
            )}
          </Footer>
        )}
      </>
    );
  };

  const renderStep = () => {
    const StepComponent = STEP_COMPONENTS[currentStep];
    const subtitle =
      currentStep === 'owners'
        ? t('ownersSubtitle', { threshold: pack?.ubo_threshold_percent ?? 25 })
        : t(`${currentStep}Subtitle`);

    return (
      <>
        <PanelBody $dialog={isDialog}>
          {renderMobileProgress()}
          <StepHeader>
            <StepEyebrow>{t('stepCounter', { current: stepIndex + 1, total: ALL_STEPS.length })}</StepEyebrow>
            <StepTitle ref={titleRef} tabIndex={-1}>
              {t(`${currentStep}Title`)}
            </StepTitle>
            <StepSubtitle>{subtitle}</StepSubtitle>
          </StepHeader>

          {currentStep === 'documents' && unverifiedNotice}

          <StepComponent {...stepProps} />

          {submitError && (
            <Notice role="alert" style={{ marginTop: 16 }}>
              <span>{submitError}</span>
            </Notice>
          )}
        </PanelBody>

        <Footer>
          {stepIndex > 0 && (
            <Button onClick={goBack} sx={{ textTransform: 'none', color: THEME_COLORS.textSecondary, fontWeight: 500 }}>
              {t('backLabel')}
            </Button>
          )}
          {renderSaveState()}
          <FooterSpacer />
          {currentStep !== 'review' && (
            <Button onClick={handleSkip} sx={{ textTransform: 'none', color: THEME_COLORS.textBodyMuted, fontWeight: 500 }}>
              {t('skipLabel')}
            </Button>
          )}
          <VeripassActionButton
            customTheme={ui.theme}
            variant="contained"
            disableElevation
            onClick={handleContinue}
            disabled={isSubmitting}
            size="small"
            sx={{ px: 2, fontSize: '0.8rem', fontWeight: 500, textTransform: 'none', borderRadius: '8px' }}
          >
            {isSubmitting && <CircularProgress size={16} sx={{ color: 'inherit', mr: 1 }} />}
            {currentStep === 'review'
              ? isSubmitting
                ? t('submittingLabel')
                : t('submitLabel')
              : currentStep === 'documents'
                ? t('reviewLabel')
                : t('continueLabel')}
          </VeripassActionButton>
        </Footer>
      </>
    );
  };

  const renderBody = () => {
    if (loadState === 'loading') {
      return (
        <CenterState>
          <KybStepArt step="company" tint={brand} />
          <CircularProgress size={22} sx={{ color: brand }} />
          <span style={{ color: THEME_COLORS.textSecondary, fontSize: '0.8rem' }}>{t('loadingLabel')}</span>
        </CenterState>
      );
    }

    if (loadState === 'error') {
      return (
        <CenterState role="alert">
          <KybStepArt step="company" tint={THEME_COLORS.textSecondary} />
          <strong style={{ fontSize: '0.95rem' }}>{t('loadErrorTitle')}</strong>
          <span style={{ color: THEME_COLORS.textSecondary, fontSize: '0.8rem', maxWidth: 380 }}>{t('loadErrorBody')}</span>
          <VeripassActionButton customTheme={ui.theme} variant="contained" disableElevation onClick={load}>
            {t('retryLabel')}
          </VeripassActionButton>
        </CenterState>
      );
    }

    return (
      <WizardShell $dialog={isDialog} $compact={ui.compact || isVerifiedResult} onKeyDown={handleKeyDown}>
        {!ui.compact && !isVerifiedResult && (
          <Rail $brand={THEME_COLORS.veripassBrand}>
            <div>
              <RailEyebrow>
                <KybVeripassMark />
              </RailEyebrow>
              <RailTitle>{ui.title || t('title')}</RailTitle>
              <RailSubtitle>{t('subtitle')}</RailSubtitle>
            </div>
            <KybStepList steps={ALL_STEPS} currentStep={currentStep} statuses={statuses} onSelect={goTo} t={t} />
            <RailArt>
              <KybRailArt brand={THEME_COLORS.veripassBrand} />
            </RailArt>
          </Rail>
        )}

        <Panel ref={panelRef} $dialog={isDialog}>
          {result ? renderResult() : renderStep()}
        </Panel>
      </WizardShell>
    );
  };

  if (isDialog) {
    return (
      <Dialog
        open={open}
        onClose={handleClose}
        fullWidth
        maxWidth="md"
        fullScreen={isPhone}
        aria-label={ui.title || t('title')}
        PaperProps={{
          sx: {
            borderRadius: isPhone ? 0 : '14px',
            fontFamily: FONT_FAMILY,
            overflow: 'hidden',
            height: isPhone ? '100%' : 'min(600px, calc(100% - 48px))',
          },
        }}
      >
        <IconButton
          aria-label={t('closeLabel')}
          onClick={handleClose}
          size="small"
          sx={{ position: 'absolute', top: 12, right: 12, color: THEME_COLORS.textSecondary, zIndex: 1 }}
        >
          <CloseOutlined />
        </IconButton>
        <DialogContent sx={{ p: 0, display: 'flex', overflow: 'hidden' }}>
          <ThemeProvider theme={compactInputsTheme}>{renderBody()}</ThemeProvider>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <section
      className="veripass-kyb-wizard"
      style={
        ui.showShell === false
          ? undefined
          : {
              border: `1px solid ${THEME_COLORS.borderLight}`,
              borderRadius: 14,
              background: '#ffffff',
              overflow: 'hidden',
              boxShadow: '0 0.75rem 6rem rgba(56, 65, 74, 0.03)',
            }
      }
    >
      <ThemeProvider theme={compactInputsTheme}>{renderBody()}</ThemeProvider>
    </section>
  );
};

export { NAMESPACE as KYB_WIZARD_NAMESPACE, ACTIONS as KYB_WIZARD_ACTIONS, VERIFICATION_EVENTS };
